import * as THREE from './vendor/three.module.min.js';
import { outgoing, destinations, rooms, spaces } from './network.js?v=55';

import { archiveWorks } from './archive-catalog.js?v=2';
import { buildStation, stationSigns } from './station.js?v=lighting1';
import { buildInstitute } from './institute.js?v=cinema1';
import { buildStreet, batchSolids } from './street.js?v=lighting1';
import { floorField, floorObstacles, lightFloor, lampHalos } from './floor-light.js';
const white = 0xe1e3dc;
const stone = 0xa7b6ad;
const trim = 0x495b51;
const timber = 0xb0987e;
const darkWood = 0x78634f;
const glass = 0xb6d1d1;
const stairs = { x: -4.9, z: 2, inner: 0.95, outer: 2.75, count: 22, arc: 0.246, rise: 0.16 };

export function surfaceAt(x, z) {
  const localX = x - stairs.x;
  const localZ = z - stairs.z;
  const radius = Math.hypot(localX, localZ);
  if (radius < stairs.inner + 0.12) return null;
  if (radius > stairs.outer) return 0;
  const angle = (Math.atan2(localZ, localX) + 2 * Math.PI) % (2 * Math.PI);
  const step = Math.min(stairs.count, 1 + Math.floor(angle / stairs.arc));
  return step * stairs.rise;
}

export function buildArchitecture(scene) {
  const materials = new Map();
  const boxGeometry = new THREE.BoxGeometry(1, 1, 1);
  const clickable = [];
  const textures = [];
  const blocked = [];
  const floors = {};
  const guidedLights = [];
  const hallLamps = [];
  const wingLamps = { archive: [], institute: [] };
  const opal = new THREE.MeshStandardMaterial({
    color: 0xffd598, emissive: 0xffb660, emissiveIntensity: 1.7, roughness: .38
  });

  function material(color, opacity = 1) {
    const id = `${color}-${opacity}`;
    if (!materials.has(id)) {
      materials.set(id, new THREE.MeshStandardMaterial({
        roughness: opacity<1 ? .18 : color===trim ? .39 : color===timber||color===darkWood ? .61 : .83,
        metalness:color===trim ? .42 : .015,
        color, opacity, transparent: opacity !== 1, depthWrite: opacity === 1
      }));
    }
    return materials.get(id);
  }

  function shape(geometry, mat, x, y, z) {
    const mesh = new THREE.Mesh(geometry, mat);
    mesh.castShadow = !mat.transparent && !mat.map;
    mesh.receiveShadow = !mat.transparent;
    mesh.position.set(x, y, z);
    scene.add(mesh);
    return mesh;
  }

  function box(x, y, z, w, h, d, color, opacity = 1) {
    const mesh = shape(boxGeometry, material(color, opacity), x, y, z);
    mesh.scale.set(w, h, d);
    return mesh;
  }

  function panel(art, x, y, z, width, rotation, target) {
    const texture = new THREE.CanvasTexture(art);
    texture.colorSpace = THREE.SRGBColorSpace;
    textures.push(texture);
    const mesh = shape(new THREE.PlaneGeometry(width, width * art.height / art.width),
      new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }), x, y, z);
    mesh.rotation.y = rotation;
    if (target) {
      mesh.userData.target = target;
      clickable.push(mesh);
    }
    return mesh;
  }

  function sign({ x, y, z, rotation = 0, width = 3.7, title, english, target, marker, arrow, station }) {
    const art = document.createElement('canvas');
    art.width = 640;
    art.height = 192;
    const ctx = art.getContext('2d');
    ctx.fillStyle = station ? '#273c38' : '#ecefe4';
    ctx.fillRect(0, 0, art.width, art.height);
    ctx.fillStyle = station ? '#f2dbac' : '#34443f';
    ctx.fillRect(0, 0, 10, 192);
    ctx.textAlign = 'left';
    ctx.font = '24px monospace';
    if (marker) ctx.fillText(marker, 33, 42);
    ctx.font = '48px sans-serif';
    ctx.fillText(title, 32, 109, 513);
    ctx.font = '29px sans-serif';
    ctx.fillText(english, 33, 155, 505);
    if (arrow) {
      ctx.lineWidth = 5;
      ctx.strokeStyle = '#34443f';
      ctx.beginPath();
      ctx.moveTo(560, 100);
      ctx.lineTo(608, 100);
      ctx.lineTo(592, 84);
      ctx.moveTo(608, 100);
      ctx.lineTo(592, 116);
      ctx.stroke();
    }
    const mesh = panel(art, x, y, z, width, rotation, target);
    mesh.name = title;
    return mesh;
  }

  // Each board has one unlit canvas. The route diagram lists public destinations.
  function directoryBoard(x, z, rotation, title, rows, width, accent, y = 2.05) {
    const art = document.createElement('canvas');
    art.width = 768;
    art.height = 448;
    const ctx = art.getContext('2d');
    ctx.fillStyle = '#14272c';
    ctx.fillRect(0, 0, art.width, art.height);
    ctx.fillStyle = accent;
    ctx.fillRect(0, 0, 768, 8);
    ctx.font = 'bold 44px sans-serif';
    ctx.fillText(title, 36, 76);
    ctx.font = '30px sans-serif';
    const step = 305 / rows.length;
    rows.forEach(([label, note], i) => {
      const y = 103 + (i + .7) * step;
      ctx.fillStyle = accent;
      ctx.fillRect(38, y - 16, 10, 10);
      ctx.fillStyle = '#eff2e7';
      ctx.fillText(label, 70, y, 275);
      ctx.fillStyle = '#b0c9c7';
      ctx.fillText(note, 367, y, 375);
    });
    panel(art, x, y, z, width, rotation, 'index').name = title;
  }

  function wall(axis, at, start, end, height, windows) {
    const length = end - start;
    if (length <= 0) return;
    const horizontal = axis === 'z';
    function slice(mid, y, size, h, thickness, color, opacity) {
      box(horizontal ? mid : at, y, horizontal ? at : mid,
        horizontal ? size : thickness, h, horizontal ? thickness : size, color, opacity);
    }
    if (!windows || length < 2.5) {
      slice((start + end) / 2, height / 2, length, height, 0.22, white);
      slice((start + end) / 2, 0.13, length, 0.26, 0.25, trim);
      return;
    }
    const bottom = 0.48;
    const top = height - 0.85;
    const middle = (start + end) / 2;
    slice(middle, bottom / 2, length, bottom, 0.22, stone);
    slice(middle, (top + height) / 2, length, height - top, 0.22, white);
    slice(middle, (bottom + top) / 2, length, top - bottom, 0.03, glass, 0.075);
    const count = Math.ceil(length / 2.25);
    for (let i = 0; i <= count; i++) {
      slice(start + i * length / count, height / 2, 0.1, height, 0.23, trim);
    }
    slice(middle, bottom, length, 0.12, 0.24, trim);
  }

  function interiorSurface(id) {
    const wood=id==='archive', width=1024,height=1024;
    let seed=wood?87249:67405;
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const canvas=()=>Object.assign(document.createElement('canvas'),{width,height});
    const colorCanvas=canvas(),heightCanvas=canvas();
    const c=colorCanvas.getContext('2d'),h=heightCanvas.getContext('2d');
    c.fillStyle=wood?'#79624b':'#868d8b';c.fillRect(0,0,width,height);
    h.fillStyle='#888888';h.fillRect(0,0,width,height);
    const across=wood?12:4, along=wood?3:4;
    for(let x=0;x<across;x++)for(let y=-1;y<along;y++){
      const w=width/across,d=height/along,u=x*w,v=(y+(wood?x%3/3:0))*d;
      const light=(wood?52:68)+rand()*(wood?8:6);
      c.fillStyle=wood?`hsl(32 25% ${light}%)`:`hsl(164 6% ${light}%)`;
      c.fillRect(u+1,v+1,w-2,d-2);
      h.fillStyle='#b5b5b5';h.fillRect(u+1,v+1,w-2,d-2);
      h.fillStyle='#cacaca';h.fillRect(u+3,v+3,w-6,d-6);
      if(wood)for(let k=0;k<24;k++){
        const xx=u+3+rand()*(w-6),amp=(rand()-.5)*3,yy=v+3+rand()*d*.24;
        const len=d*(.28+rand()*.65);
        c.strokeStyle=k%5?'#50362529':'#f7df9e4a';c.lineWidth=.45+rand()*1.75;
        c.beginPath();c.moveTo(xx,yy);
        c.bezierCurveTo(xx+amp,yy+len*.3,xx-amp,yy+len*.58,xx+amp*.5,yy+len);c.stroke();
      }
    }
    for(let i=0;i<(wood?2200:12000);i++){
      const x=rand()*width,y=rand()*height,r=rand();
      c.fillStyle=i%3===0?'#f1efdd40':i%3===1?'#29373538':'#ad8d6741';
      c.beginPath();c.ellipse(x,y, .39+r*(wood?1.1:2),.26+r,rand()*Math.PI,0,Math.PI*2);c.fill();
    }
    const map=new THREE.CanvasTexture(colorCanvas),bumpMap=new THREE.CanvasTexture(heightCanvas);
    map.colorSpace=THREE.SRGBColorSpace;
    for(const texture of [map,bumpMap]){
      texture.wrapS=texture.wrapT=THREE.RepeatWrapping;
      texture.repeat.set(wood?5:3,wood?3:2);texture.anisotropy=4;textures.push(texture);
    }
    return new THREE.MeshStandardMaterial({map,bumpMap,bumpScale:wood?.007:.013,roughness:wood?.64:.74});
  }

  function createRoom(id, { floor: [left, right, north, south] }) {
    const hall = id === 'threshold';
    const width = right - left;
    const depth = south - north;
    const height = hall ? 7.6 : 4.8;
    const x = (left + right) / 2;
    const z = (north + south) / 2;
    const slab=box(x, -0.17, z, width, 0.34, depth, id === 'archive' ? 0xbca78e : 0xd0cfc1);
    if(id==='threshold'||id==='zero'){
      // Aggregate and joints are independent of the room's lighting field.
      const tiles=document.createElement('canvas');
      tiles.width=tiles.height=512;
      const g=tiles.getContext('2d');
      g.scale(512/width,512/depth);
      g.fillStyle='#ffffff';
      g.fillRect(0,0,width,depth);
      for(let row=0;row<depth;row+=1.6){
        for(let col=0;col<width;col+=2){
          const tone=.025+.022*Math.cos(row*13.5+col*22.1);
          g.fillStyle='rgba(77,64,52,'+tone+')';
          g.fillRect(col,row,2,1.6);
          g.fillStyle='rgba(55,45,34,.19)';
          g.fillRect(col,row,2,.021);
        }
      }
      let aggregate = 231;
      const speck = () => (aggregate = (Math.imul(aggregate, 1664525) + 1013904223) >>> 0) / 4294967296;
      for(let i=0;i<width*depth*78;i++){
        g.fillStyle=i%3?'#75593916':'#3651521d';
        g.fillRect(speck()*width,speck()*depth,.014+speck()*.051,.016+speck()*.024);
      }
      const floorMap=new THREE.CanvasTexture(tiles);
      floorMap.colorSpace=THREE.SRGBColorSpace;
      textures.push(floorMap);
      slab.material=slab.material.clone();
      slab.material.map=floorMap;
      slab.material.roughness=.51;
      floors[id] = slab;
    }
    if(id==='institute'||id==='archive'){
      const surface=shape(new THREE.PlaneGeometry(width,depth),interiorSurface(id),x,.004,z);
      surface.rotation.x=-Math.PI/2;
      floors[id] = surface;
    }
    for (let stripe = left + 2; !['station','institute','archive'].includes(id) && stripe < right; stripe += 2) {
      box(stripe, 0.002, z, 0.012, 0.005, depth, 0x929c8f);
    }
    // The open atrium roof is framed around a large skylight.
    if (hall) {
      box(x - 8.5, height, z, 5, 0.32, depth, white);
      box(x + 8.5, height, z, 5, 0.32, depth, white);
      box(x, height, z - 7.2, 12, 0.32, 4.6, white);
      box(x, height, z + 7.2, 12, 0.32, 4.6, white);
      for (let beam = -4; beam <= 4; beam += 2) {
        box(beam, height - 0.08, z, 0.11, 0.22, 10.2, trim);
      }
      for (const support of [-6.15, 6.15]) {
        box(support, height - 0.24, z, 0.28, 0.42, depth, stone);
      }
      for (const side of [-1, 1]) {
        for (const post of [5.6, -4.9]) {
          box(side * 10.18, 3.61, post, 0.42, 7.22, 0.42, white);
          blocked.push([side * 10.18 - .3, side * 10.18 + .3, post - .3, post + .3]);
        }
      }
    } else if (id !== 'station') {
      box(x, height, z, width, 0.26, depth, white);
    }
    const roomGates = outgoing(id, true).filter(edge => edge.gate);
    const sides = [
      ['x', left, north, south], ['x', right, north, south],
      ['z', north, left, right], ['z', south, left, right]
    ];
    for (const [axis, at, start, end] of sides) {
      const gate = roomGates.find(edge => edge.gate.axis === axis && edge.gate.position === at);
      const windows = hall || id === 'station' || (axis === 'z' && at === south);
      if (gate) {
        const [a, b] = gate.gate.span;
        wall(axis, at, start, a, height, windows);
        wall(axis, at, b, end, height, windows);
        const y = (height + 3.78) / 2;
        const middle = (a + b) / 2;
        box(axis === 'z' ? middle : at, y, axis === 'z' ? at : middle,
          axis === 'z' ? b - a : 0.48, height - 3.78, axis === 'z' ? 0.48 : b - a, stone);
        // A contrasting frame marks the opening at walkable scale.
        for (const end of [a, b]) {
          box(axis === 'z' ? end : at, 1.9, axis === 'z' ? at : end, 0.34, 3.8, 0.34, trim);
        }
        if (hall) {
          // Recess the light in the existing jamb, clear of the walking span
          // and the three clickable signs mounted 27–28 cm off the wall.
          const frame = (u, v, inset, w, h, depth, color) => axis === 'z'
            ? box(u, v, at + inset, w, h, depth, color)
            : box(at - Math.sign(at) * inset, v, u, depth, h, w, color);
          const bronze = 0xbf9059;
          for (const end of [a, b]) {
            const lamp = frame(end, 1.99, .196, .058, 2.76, .035, trim);
            lamp.material = opal;
            guidedLights.push([lamp.position.x, lamp.position.z, .2, .2, false]);
            for (const side of [-1, 1]) frame(end + side * .088, 1.99, .193, .025, 2.94, .052, bronze);
            for (const v of [.32, 3.57]) frame(end, v, .205, .29, .16, .10, bronze);
          }
          for (const v of [4.83, 6.84]) frame(middle, v, .285, b - a + .22, .083, .13, bronze);
          for (let i = -9; i <= 9; i++) {
            const h = 1.86 - .88 * Math.abs(i / 9);
            frame(middle + i * .238, 5.83, .281, .105, h, .12, i % 3 ? trim : bronze);
          }
        }
      } else {
        wall(axis, at, start, end, height, windows);
      }
    }
    if (id === 'archive' || id === 'institute') {
      // Keep a continuous opening across the signs, including their margins.
      const side = Math.sign(x), wood = id === 'archive';
      const finish = wood ? darkWood : 0x445c65;
      const fillet = wood ? 0xc0975f : 0x94b7b9;
      const front = side * (Math.abs(x) + width / 2 - .15);
      for (let i = 0; i < depth; i++) {
        const z0 = north + i + .5;
        box(front, .56, z0, .11, .91, .966, finish);
        for (const [y, h] of [[1.28, .38], [4, .73]]) {
          box(front - side * .049, y, z0 - .49, .074, h, .044, fillet);
        }
      }
      for (const end of [north + .16, south - .16]) box(front, 2.54, end, .136, 2.14, .08, finish);
      for (const v of [.14, 1.07, 4.39]) box(front, v, z, .16, .065, depth, fillet);
      for (const v of [1.48, 3.61]) box(front, v, z, .135, .045, depth, finish);
    }
  }

  function arcShape(inner, outer, a, b) {
    const shape = new THREE.Shape();
    shape.moveTo(Math.cos(a) * inner, Math.sin(a) * inner);
    shape.lineTo(Math.cos(a) * outer, Math.sin(a) * outer);
    shape.absarc(0, 0, outer, a, b, false);
    shape.lineTo(Math.cos(b) * inner, Math.sin(b) * inner);
    shape.absarc(0, 0, inner, b, a, true);
    return shape;
  }

  function spiral() {
    const { x, z, inner, outer, count, arc, rise } = stairs;
    shape(new THREE.CylinderGeometry(0.23, 0.3, 4, 18), material(trim), x, 2, z);
    const treads = new THREE.ExtrudeGeometry(arcShape(inner, outer, 0, arc + 0.005),
      { depth: 0.14, bevelEnabled: false, curveSegments: 8 });
    treads.rotateX(Math.PI / 2);
    const rail = [];
    const innerRail = [];
    for (let i = 0; i < count; i++) {
      const angle = i * arc;
      const y = (i + 1) * rise;
      const tread = shape(treads, material(i % 3 === 0 ? 0xb6beaf : white), x, y, z);
      tread.rotation.y = -angle;
      const rx = x + Math.cos(angle) * outer;
      const rz = z + Math.sin(angle) * outer;
      box(rx, y + 0.48, rz, 0.045, 0.96, 0.045, trim);
      rail.push(new THREE.Vector3(rx, y + 0.96, rz));
      const ix = x + Math.cos(angle) * inner;
      const iz = z + Math.sin(angle) * inner;
      innerRail.push(new THREE.Vector3(ix, y + 0.91, iz));
      if (i % 3 === 0) box(ix, y + 0.46, iz, .036, .92, .036, trim);
      if (i % 3 === 1) {
        const brace = box(x + Math.cos(angle) * 0.62, y - 0.16, z + Math.sin(angle) * 0.62,
          1.07, .14, .16, trim);
        brace.rotation.y = -angle;
      }
    }
    const platform = new THREE.ExtrudeGeometry(arcShape(inner, outer, count * arc, 2 * Math.PI),
      { depth: 0.19, bevelEnabled: false, curveSegments: 8 });
    platform.rotateX(Math.PI / 2);
    shape(platform, material(stone), x, rise * count, z);
    for (let i = 0; i <= 5; i++) {
      const angle = count * arc + (2 * Math.PI - count * arc) * i / 5;
      rail.push(new THREE.Vector3(x + Math.cos(angle) * outer, rise * count + 0.96, z + Math.sin(angle) * outer));
    }
    shape(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rail), 64, 0.036, 6, false),
      material(darkWood), 0, 0, 0);
    shape(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(innerRail), 48, 0.031, 6, false),
      material(trim), 0, 0, 0);
    box(x + 1.74, rise * count + 0.48, z - 0.025, 1.64, 0.96, 0.075, trim);
  }

  function bench(x, z, length, rotation = 0) {
    const seat = box(x, 0.49, z, length, 0.16, 0.55, 0x8c7965);
    seat.rotation.y = rotation;
    for (const i of [-1, 1]) {
      box(x + Math.cos(rotation) * i * length * 0.39, 0.23,
        z - Math.sin(rotation) * i * length * 0.39, 0.16, 0.46, 0.45, trim);
    }
    const w = rotation ? 0.4 : length / 2 + 0.15;
    const d = rotation ? length / 2 + 0.15 : 0.4;
    blocked.push([x - w, x + w, z - d, z + d]);
  }

  const foliage = new THREE.IcosahedronGeometry(1, 2);
  // Repeat the same radial displacement for leaf attachment and the
  // underlying canopy. Duplicated vertices along seams must stay together.
  function crownRadius(x,y,z){
    return .94+.112*Math.sin(5*x+3*z)*Math.cos(6*y-2*x)+.065*Math.sin(8*z+4*y);
  }
  const crown=foliage.attributes.position;
  for(let i=0;i<crown.count;i++){
    const x=crown.getX(i),y=crown.getY(i),z=crown.getZ(i),r=crownRadius(x,y,z);
    crown.setXYZ(i,x*r,y*r,z*r);
  }
  foliage.computeVertexNormals();
  const trunk = new THREE.CylinderGeometry(0.10, 0.18, 1, 14);
  const shades = [0x4d6951, 0x69886a, 0x7f9171, 0x567561, 0x8b9d77];
  let seed = 371;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  // Folded leaf pairs break up the crowns without a draw call per branch.
  const tips=[];
  function dressCrown(mesh,angle){
    for(let j=0;j<52;j++){
      const y=1-2*(j+.5)/52,phi=angle+2.39996*j;
      const f=Math.sqrt(1-y*y),r=crownRadius(f*Math.cos(phi+angle),y,f*Math.sin(phi+angle))-.045;
      const at=new THREE.Vector3(f*Math.cos(phi),y,f*Math.sin(phi)).multiply(mesh.scale)
        .multiplyScalar(r).add(mesh.position);
      tips.push({at,phi,y,size:.22*mesh.scale.x*(1.2+.44*Math.cos(j*11.3))});
    }
  }
  function finishTrees(){
    const blade=new THREE.BufferGeometry();
    blade.setAttribute('position',new THREE.Float32BufferAttribute([
      0,0,0, .54,.18,.32, 1,.28,0, .51,.12,-.33, .54,.31,0
    ],3));
    blade.setIndex([0,1,4,1,2,4,2,3,4,3,0,4]);blade.computeVertexNormals();
    const mat=new THREE.MeshLambertMaterial({side:THREE.DoubleSide});
    const leaves=new THREE.InstancedMesh(blade,mat,tips.length*2);
    const obj=new THREE.Object3D(),tint=new THREE.Color();
    tips.forEach(({at,phi,y,size},i)=>{
      for(let k=0;k<2;k++){
        obj.position.copy(at);obj.rotation.set(.4*Math.cos(phi),-phi+(k?-.57:.57),.57*y,'YXZ');
        obj.scale.setScalar(size*(k?1.35:1.75));obj.updateMatrix();
        leaves.setMatrixAt(i*2+k,obj.matrix);
        leaves.setColorAt(i*2+k,tint.setHex(shades[(i+k)%5]).multiplyScalar(.99+.44*y));
      }
    });
    scene.add(leaves);
  }
  function tree(x, z, height, inRoom = false) {
    if (inRoom) {
      box(x, 0.24, z, 1.25, 0.48, 1.25, stone);
      box(x, 0.49, z, 1.08, 0.04, 1.08, 0x6b6251);
      blocked.push([x - 0.8, x + 0.8, z - 0.8, z + 0.8]);
    }
    const stem = shape(trunk, material(0x756854), x, height / 2, z);
    stem.scale.y = height;
    for (let i = 0; i < 5; i++) {
      const angle = i * 2.4 + random();
      const spread = height * (i === 0 ? 0 : 0.28);
      const leaves = shape(foliage, material(shades[i]), x + Math.cos(angle) * spread,
        height * (0.94 - i * 0.12) + (inRoom ? 0.3 : 0), z + Math.sin(angle) * spread);
      leaves.scale.setScalar(height * (0.19 + random() * 0.07));
      leaves.scale.y *= 1.09+.23*Math.cos(angle);
      if(i){
        const start=new THREE.Vector3(x,leaves.position.y-height*.24,z);
        const delta=leaves.position.clone().sub(start);
        const limb=shape(trunk,stem.material,x,0,z);
        limb.position.copy(start).addScaledVector(delta,.5);
        limb.scale.set(.39,delta.length,.39);
        limb.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize());
      }
      leaves.rotation.y = angle;
      dressCrown(leaves,angle);
    }
  }

  function doorwayLabels() {
    const signs = [
      ['station', 0, -8.72, 0], ['institute', 10.73, -2, -Math.PI / 2],
      ['archive', -10.73, -2, Math.PI / 2]
    ];
    for (const [id, x, z, rotation] of signs) {
      const space = spaces[id];
      sign({ x, y: 4.17, z, rotation, title: space.name, english: space.english, marker: space.marker, target: id });
    }
    // Signs inside each room locate the original applications.
    sign({ ...stationSigns.worldHall, title: 'World Hall', english: 'Worlds Between Studio', target: 'worlds' });
    sign({ x: 24.72, y: 2.7, z: -3.5, rotation: -Math.PI / 2, width: 5.1, title: '化学知识大厅', english: 'Chemistry Framework', marker: 'L0 · 03', arrow: true, target: 'cf' });
    sign({ x: 24.72, y: 2.7, z: 0.85, rotation: -Math.PI / 2, width: 3.3, title: '文献阅读室', english: 'CF Literature', marker: 'READING ROOM', arrow: true, target: 'literature' });
    // Public exhibits use the same catalog, order and scale as the reading room.
    const gap = 3.55;
    archiveWorks.forEach((work, i) => sign({
      x: -24.72, y: 2.35, z: -2 + (i - (archiveWorks.length - 1) / 2) * gap,
      rotation: Math.PI / 2, width: 3.36, title: work.title ?? spaces[work.adaptation].name,
      english: work.kind === 'spatial-literature' ? '空间文学' : '互动视觉小说',
      marker: work.id, target: work.id
    }));
  }

  buildInstitute({scene,box,shape,material,blocked});

  const zeroGroup = new THREE.Group();
  zeroGroup.name = 'Platform Zero';
  scene.add(zeroGroup);
  for (const [id, space] of rooms) if (id !== 'west' && !space.anomaly) createRoom(id, space);
  // A quiet object in SF's existing reading room, not a second archive.
  const sfDossier=new THREE.Group();
  sfDossier.name='SF · possible record';
  scene.add(sfDossier);
  sfDossier.add(box(-18.6,.10,-5.62,1.37,.20,.79,0x413044),
    box(-18.6,.54,-5.62,1.16,.71,.67,0x534057),
    box(-18.6,.90,-5.62,1.22,.095,.76,0x605065),
    box(-18.6,.965,-5.58,.56,.024,.33,0xcabbac),
    box(-18.46,.984,-5.47,.26,.018,.14,0x9b8cab),
    box(-18.6,.69,-5.28,.85,.014,.021,0xaa8c69),
    box(-19.15,.87,-5.31,.024,.34,.024,0xaa8c69),
    box(-18.05,.87,-5.31,.024,.34,.024,0xaa8c69));
  const sfSign=sign({x:-18.6,y:1.22,z:-5.57,width:1.22,title:'未发生记录',
    english:'SF · 叙事假想 / 非正史',target:'sf-possible-record',station:true});
  sfDossier.add(sfSign);
  sfDossier.visible=false;
  function dossierBlocks(x,z,nx,nz){
    const within=(a,b)=>Math.abs(a+18.6)<.79&&Math.abs(b+5.62)<.49;
    return sfDossier.visible&&within(nx,nz)&&
      (!within(x,z)||Math.hypot(nx+18.6,nz+5.62)<=Math.hypot(x+18.6,z+5.62));
  }
  function setArchiveAnomaly(event,room) {
    sfDossier.visible=Boolean(event)&&room==='archive';
    sfSign.visible=sfDossier.visible;
  }
  const shut = box(5,1.89,-19.45,.22,3.78,1.84,0x405652);
  // One bounded geometry group; each event changes its palette, not its topology.
  const before = new Set(scene.children);
  createRoom('zero',spaces.zero);
  box(11,.007,-20.85,11.8,.029,1.8,0x303d43);
  for(const z of [-21.36,-20.36])box(11,.08,z,11.8,.12,.045,0x788d93);
  for(let x=5.45;x<17;x+=.62)box(x,.027,-20.85,.19,.041,1.43,0x544e45);
  box(11,.02,-19.79,11.8,.024,.082,0xad9c78);
  blocked.push([5.22,17,-22,-19.98]);
  for(const x of [6.5,9.6,12.7,15.8]){
    box(x,2.35,-21.76,.16,4.7,.16,0x363e52);
    box(x,4.14,-19.75,.12,.12,4.24,0x525a6b);
  }
  for(const x of [12,13.7,15.4]){
    box(x,.44,-17.93,1.2,.10,.45,0x8d6b52);
    box(x,.87,-17.76,1.2,.29,.10,0x8d6b52);
  }
  blocked.push([11.33,16.1,-18.18,-17.6]);
  sign({x:5.03,y:2.56,z:-19.45,rotation:-Math.PI/2,width:1.65,title:'Platform Zero',english:'Unscheduled track',marker:'SIDING',station:true});
  sign({x:5.2,y:3.18,z:-19.45,rotation:Math.PI/2,width:1.57,title:'Central Station',english:'WAY BACK',station:true});
  sign({x:16.87,y:2.31,z:-19.19,rotation:-Math.PI/2,width:2.2,title:'No Scheduled Stop',english:'Platform Zero',station:true});
  for(const object of scene.children.slice())if(!before.has(object))zeroGroup.add(object);
  // Hang the guide beneath the existing station clock, clear of the piers.
  // The thin floor inlays follow the centre aisle before turning into the gate.
  const zeroGuide = new THREE.Group();
  zeroGuide.name = 'Platform Zero approach';
  zeroGuide.visible=false;
  scene.add(zeroGuide);
  zeroGuide.add(sign({x:0,y:2.91,z:-17.028,width:2.16,title:'Platform Zero ↱',
    english:'Turn right before the transfer',station:true}),
    box(0,2.91,-17.068,2.20,.69,.053,0x6c6753),
    box(-.23,3.36,-17.15,.031,.25,.039,0x334b49),
    box(.23,3.36,-17.15,.031,.25,.039,0x334b49));
  const guidePaint=new THREE.MeshBasicMaterial({color:0xbbdaf3});
  const floorGuide=(x,z,w,l)=>{
    const mesh=new THREE.Mesh(boxGeometry,guidePaint);
    mesh.position.set(x,.031,z);mesh.scale.set(w,.008,l);zeroGuide.add(mesh);
  };
  for(let i=0;i<6;i++)floorGuide(.42,-15.85-i*.70,.045,.28);
  for(let i=0;i<6;i++)floorGuide(.42+i*.76,-19.45,.29,.046);
  const zeroLamps=new THREE.MeshBasicMaterial({color:0xbbdaf3});
  const platformLights = [];
  for(const x of [7.08,10.18,13.28,16.38]){
    const lamp=new THREE.Mesh(boxGeometry,zeroLamps);
    lamp.position.set(x,3.8,-19.15);lamp.scale.set(.78,.09,.28);zeroGroup.add(lamp);
    platformLights.push([x, -19.15, .78, .28]);
  }
  const mistCanvas=document.createElement('canvas');
  mistCanvas.width=128;mistCanvas.height=128;
  const mistCtx=mistCanvas.getContext('2d');
  const gradient=mistCtx.createRadialGradient(64,64,3,64,64,62);
  gradient.addColorStop(0,'rgba(182,218,240,.28)');
  gradient.addColorStop(1,'rgba(182,218,240,0)');
  mistCtx.fillStyle=gradient;mistCtx.fillRect(0,0,128,128);
  const mistMap=new THREE.CanvasTexture(mistCanvas);
  textures.push(mistMap);
  const mist=new THREE.Sprite(new THREE.SpriteMaterial({map:mistMap,transparent:true,depthWrite:false}));
  mist.position.set(14.1,.53,-20.85);mist.scale.set(7.5,1.6,1);zeroGroup.add(mist);
  const pool=new THREE.PointLight(0xbbdaf3,14,7,2);
  pool.position.set(11.5,3.55,-19.2);zeroGroup.add(pool);
  zeroGroup.visible=false;
  function setAnomaly(event,room) {
    const open=Boolean(event)||room==='zero';
    zeroGroup.visible=open;
    zeroGuide.visible=Boolean(event)&&room==='station';
    shut.visible=!open;
    const palette=event?.parameters.lights==='amber'?0xffd6a1:0xbbdaf3;
    zeroLamps.color.setHex(palette);
    pool.color.setHex(palette);
    mist.visible=event?.parameters.weather==='mist';
  }
  spiral();
  doorwayLabels();
  for (const [x, z, rotation] of [[0, -9.29, Math.PI], [11.3, -2, Math.PI / 2], [-11.3, -2, -Math.PI / 2]]) {
    sign({ x, z, rotation, y: 4.15, width: 2.9, title: x === 0 ? 'The Threshold' : spaces.threshold.name,
      english: x === 0 ? 'Main Hall' : spaces.threshold.english, marker: 'L0 · 01', target: 'threshold' });
  }
  const routeBoard = stationSigns.directory;
  directoryBoard(routeBoard.x, routeBoard.z, routeBoard.rotation, 'DREAM ATLAS  /  ROUTE MAP  →',
    [['Valley Platform', 'Transfer and boarding'], ...destinations.map(world => [world.name, 'Lightbound stop'])], routeBoard.width, '#ecbf78', routeBoard.y);
  directoryBoard(-18, -6.12, 0, '中界档案   /   探索记录  →', [
    ['原作', '《无条件内鬼》'], ['空间改编', '本馆公共阅读区'], ['跨世界扩展', '中界通行记录']
  ], 3.55, '#e3b88b');
  directoryBoard(18.65, -6.76, 0, '研究所   /   馆藏索引  →', [
    [spaces.cf.name, '知识与科学模型'], [spaces.literature.name, '文献与批注']
  ], 3.9, '#91d6cc');
  // Recessed strips and brass floor inlays follow the three walkable axes.
  for (const side of [-1, 1]) {
    box(side * 1.88, .009, -.95, .036, .008, 16, 0xc9ad76);
    box(side * 6.36, .009, -2, 8.88, .008, .036, 0xc9ad76);
    hallLamps.push([side * 5.95, .4, .14, 17.8]);
    box(side * 5.95, 7.08, .4, .14, .055, 17.8, 0xffdfae).material =
      new THREE.MeshBasicMaterial({ color: 0xffdfae });
  }
  for (let i = 0; i < 58; i++) {
    const x = (random() - 0.5) * 85;
    const z = (random() - 0.55) * 70;
    if (x < -4 && z < -9) continue;
    if (rooms.some(([, { floor }]) => x > floor[0] - 1 && x < floor[1] + 1
      && z > floor[2] - 1 && z < floor[3] + 1)) continue;
    tree(x, z, 2.7 + random() * 4);
  }
  tree(7.7, -5.9, 3.1, true);
  tree(-8.9, 7.55, 2.9, true);
  tree(8.7, 7.5, 3.4, true);
  tree(15.85, 2.03, 2.1, true);
  tree(-22.7, 1.8, 2.2, true);
  finishTrees();
  bench(5.8, 5.7, 2.8);
  bench(-21, 0, 2.8);
  box(0, -0.45, 0, 180, 0.34, 180, 0x82957b);
  function worktable(x, z, w, d, color) {
    box(x, .76, z, w, .08, d, color);
    for (const side of [-1, 1]) {
      for (const end of [-1, 1]) box(x + side * (w / 2 - .14), .37, z + end * (d / 2 - .11), .095, .74, .095, trim);
    }
    blocked.push([x - w / 2 - .15, x + w / 2 + .15, z - d / 2 - .15, z + d / 2 + .15]);
  }

  const station = buildStation({ box, shape, material, panel, sign, blocked, textures });
  floors.station = station.floor;
  sign({ x: -4.58, y: 3.57, z: -15.5, rotation: Math.PI / 2, title: 'Station West', english: 'West Exit', target: 'west', width: 2.35, station: true });
  sign({ x: -5.37, y: 3.57, z: -15.5, rotation: -Math.PI / 2, title: 'Central Station', english: 'East Entrance', target: 'station', width: 2.35, station: true });

  // Reading and study tables leave a straight passage between the east wing doors.
  worktable(18.7, -5.25, 4, 1.1, white);
  worktable(18.6, 1.66, 3.1, 1.0, timber);
  box(18.6, .813, 1.65, .45, .035, .32, 0xe9e7da);
  const model = new THREE.OctahedronGeometry(.36);
  const modelStand = shape(model, material(0x6e9b9d), 18.68, 1.16, -5.26);
  modelStand.rotation.y = .55;
  shape(new THREE.CylinderGeometry(.31, .31, .04, 18), material(trim), 18.68, .82, -5.26);

  // Lattice teaching exhibit, distinct from CF's interactive scientific models.
  const bead = new THREE.SphereGeometry(.075, 10, 8);
  for (const dx of [-.24, .24]) for (const dy of [0, .48]) for (const dz of [-.24, .24]) {
    shape(bead, material(dy ? 0xe2cb9c : 0x75bcc4), 17.45 + dx, .91 + dy, -5.25 + dz);
    if (dy === 0) box(17.45 + dx, 1.15, -5.25 + dz, .025, .48, .025, trim);
    if (dx < 0) box(17.45, .91 + dy, -5.25 + dz, .48, .025, .025, trim);
    if (dz < 0) box(17.45 + dx, .91 + dy, -5.25, .025, .025, .48, trim);
  }
  // Archive shelving, numbered drawers and a timber reading table.
  worktable(-18.2, .98, 3.1, .95, timber);
  box(-18.2, .815, .9, .41, .03, .32, 0xe9e5d3);
  for (const x of [-16.5, -20, -23.5]) {
    box(x, 1.15, -6.61, 2.65, 2.3, .43, darkWood);
    for (let tier = 1; tier <= 3; tier++) {
      const y = .43 + tier * .46;
      box(x, y, -6.35, 2.48, .39, .11, tier === 2 ? timber : 0x9b836b);
      for (const offset of [-.74, 0, .74]) box(x + offset, y, -6.276, .26, .044, .045, trim);
    }
    blocked.push([x - 1.5, x + 1.5, -6.95, -6.13]);
  }
  // Floor-plan board at the edge of the hall, generated from the same room dimensions as the index.
  const mapArt = document.createElement('canvas');
  mapArt.width = 640;
  mapArt.height = 370;
  const mapContext = mapArt.getContext('2d');
  mapContext.fillStyle = '#ecf0e6';
  mapContext.fillRect(0, 0, 640, 370);
  mapContext.fillStyle = '#34443f';
  mapContext.font = '28px sans-serif';
  mapContext.fillText('L0  公共平面图 / Floor plan', 35, 40);
  mapContext.strokeStyle = '#557162';
  for (const [id, room] of rooms) {
    const [left, right, north, south] = room.floor;
    const x = 381 + left * 9;
    const y = 251 + north * 8;
    const w = (right - left) * 9;
    const d = (south - north) * 8;
    mapContext.fillStyle = id === 'threshold' ? '#c4d4c4' : '#f6f7ef';
    mapContext.fillRect(x, y, w, d);
    mapContext.strokeRect(x, y, w, d);
    mapContext.fillStyle = '#34443f';
    mapContext.textAlign = 'center';
    mapContext.font = '16px sans-serif';
    mapContext.fillText(room.name, x + w / 2, y + d / 2 + 6);
  }
  mapContext.fillStyle = '#426d56';
  mapContext.beginPath();
  mapContext.arc(439, 280, 7, 0, 2 * Math.PI);
  mapContext.fill();
  mapContext.font = '18px sans-serif';
  mapContext.textAlign = 'left';
  mapContext.fillText('● 当前位置 / You are here', 35, 347);
  panel(mapArt, 6.5, 1.42, 3.73, 2.42, 0, 'index');
  for (const x of [5.43, 7.57]) box(x, .62, 3.71, .04, 1.24, .04, trim);
  blocked.push([5.24, 7.75, 3.56, 3.86]);

  // Fixed ceiling lamps share one material. No additional shadow passes.
  const diffuser = new THREE.MeshBasicMaterial({ color: 0xffe6b9 });
  for (const x of [-19, 19]) {
    for (const z of [-4.7, .65]) {
      wingLamps[x < 0 ? 'archive' : 'institute'].push([x, z, 8.25, .21]);
      box(x, 4.53, z, 8.4, .12, .32, trim);
      shape(boxGeometry, diffuser, x, 4.456, z).scale.set(8.25, .04, .21);
    }
    const pool = new THREE.PointLight(x < 0 ? 0xffbd80 : 0xcbe7fa, 23, 9, 2);
    pool.position.set(x, 3.9, x < 0 ? -3.8 : -3.3);
    scene.add(pool);
  }
  const light = new THREE.DirectionalLight(0xf6c696, 1.15);
  light.position.set(-16, 24, 9);
  light.castShadow = true;
  light.shadow.mapSize.set(1536, 1536);
  Object.assign(light.shadow.camera, { left: -31, right: 31, top: 28, bottom: -28, far: 80 });
  light.shadow.camera.updateProjectionMatrix();
  light.shadow.normalBias = 0.032;
  scene.add(light);
  const sky = new THREE.HemisphereLight();
  scene.add(sky);
  // Exclude switchable props from permanent contact. The zero platform
  // owns a separate field and its light colour follows the active event.
  const solids = floorObstacles(scene, shut);
  function illuminate(id, lamps, color, height, roof, roofHeight) {
    const bounds = spaces[id].floor;
    const field = floorField(bounds, id === 'zero' ? floorObstacles(zeroGroup) : solids, lamps, roof);
    textures.push(field);
    lightFloor(floors[id], bounds, field, sky.color, color, height, roofHeight);
  }
  const warm = new THREE.Color(0xffc274);
  const halos = lampHalos(scene, station.pendants.map(([x, z]) => [x, 3.88, z]), warm);
  illuminate('threshold', hallLamps.concat(guidedLights), warm, 7.08,
    [0, .5, 12, 9.2, [-4,-2,0,2,4].map(x => [x, .5, .11, 10.2])], 7.6);
  illuminate('station', station.pendants, warm, 3.95,
    [0, -15.5, 9.8, 12.8, station.ribs.map(z => [0, z, 10, .18])], 6.4);
  illuminate('archive', wingLamps.archive, new THREE.Color(0xffd59a), 4.456);
  illuminate('institute', wingLamps.institute, new THREE.Color(0xcbe7fa), 4.456);
  illuminate('zero', platformLights, zeroLamps.color, 3.8);
  const street = buildStreet({ scene, blocked, textures, light, sky });
  batchSolids(scene, boxGeometry, foliage, trunk);

  return {
    ...street,
    detail(room, low, nearStreet) {
      halos.visible = !low;
      street.detail(room, low, nearStreet);
    },
    clickable,
    blocked,
    setAnomaly,
    setArchiveAnomaly,
    dossierBlocks,
    dispose() {
      const geometries = new Set();
      const usedMaterials = new Set();
      scene.traverse(object => {
        if (object.isInstancedMesh) object.dispose();
        if (object.geometry) geometries.add(object.geometry);
        if (object.material) usedMaterials.add(object.material);
      });
      for (const texture of textures) texture.dispose();
      for (const geometry of geometries) geometry.dispose();
      for (const mat of usedMaterials) mat.dispose();
      light.shadow.dispose();
      scene.clear();
    }
  };
}
