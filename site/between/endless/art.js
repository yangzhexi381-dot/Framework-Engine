import * as T from '../vendor/three.module.min.js';
import { surfaceSample, surfaceTypes, relief } from './surface-fields.js';

export function seeded(seed = 761) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}

export function paint(type) {
  const r = seeded(),
    canvas = document.createElement('canvas');
  const N = type === 'sky' ? 1024 : 512;
  const factor=globalThis.feCinema?.enabled&&['sky','poster','wood','stone','velvet'].includes(type)?2:1;
  canvas.width=canvas.height=N*factor;
  const c = canvas.getContext('2d');
  c.scale(factor,factor);
  function rect(x, y, w, h, color) {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  }
  function cloud(x, y, size, color) {
    const g = c.createRadialGradient(x, y, 0, x, y, size);
    g.addColorStop(0, color);
    g.addColorStop(1, 'transparent');
    rect(x - size, y - size, 2 * size, 2 * size, g);
  }
  if (type === 'glow' || type === 'shadow') {
    cloud(256, 256, 254, type === 'shadow' ? '#000e' : '#ffffff69');
    if (type === 'glow') cloud(256, 256, 65, 'white');
  } else if (type === 'sky') {
    rect(0, 0, N, N, '#090f31');
    c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 710; i++) {
      const x = r() * N,
        y = 460 + 165 * Math.sin(x * 0.006) + (r() + r() + r() - 1.5) * 300;
      cloud(x, y, 8 + r() * 114, x < 520 ? '#137ed814' : '#803cc110');
    }
    for (let i = 0; i < 4400; i++) {
      const x = r() * N,
        y = r() * N,
        s = r() ** 12 * 1.75 + 0.32;
      rect(x, y, s, s, r() < 0.65 ? '#b1ccffce' : '#ffdcabab');
      if (s > 1.96) {
        cloud(x, y, 14, '#62baff');
        rect(x - 6, y, 14, 0.7, '#addfffaa');
        rect(x, y - 6, 0.7, 14, '#fff9');
      }
    }
  } else if (type === 'poster') {
    rect(0, 0, N, N, '#ebce91');
    rect(22, 22, 468, 468, '#892b21');
    c.fillStyle = '#f7d898';
    c.beginPath();
    c.arc(256, 198, 139, 0, 7);
    c.fill();
    for (let i = 0; i < 16; i++) rect(60 + i * 25, 215 + 70 * Math.sin(i * 0.4), 14, 115, '#302328');
    c.font = 'bold 68px Georgia';
    c.fillStyle = '#f6db9f';
    c.fillText('THEATRE', 74, 458);
  } else {
    rect(0, 0, N, N, '#aaa49a');
    const wood = type === 'wood',
      brick = type === 'brick';
    if (brick || type === 'stone' || wood || type === 'tile') {
      const h = wood ? 64 : brick ? 32 : 128,
        w = wood ? 512 : brick ? 96 : 128;
      rect(0, 0, N, N, '#393637');
      for (let y = 0; y < N; y += h)
        for (let x = brick && y % 64 ? -48 : 0; x < N; x += w) {
          const v = 55 + r() * 28;
          rect(x, y, w - 2, h - 2, 'hsl(35,9%,' + v + '%)');
          rect(x, y, w - 2, 1, '#fff6');
        }
    }
    for (let i = 0; i < 1600; i++) cloud(r() * N, r() * N, 3 + r() * 34, r() < 0.6 ? '#1b191523' : '#fff2');
    for (let i = 0; i < 42000; i++) {
      const x = r() * N,
        y = r() * N;
      rect(
        x,
        y,
        wood ? r() * 94 : 1 + r() * 2,
        brick && i < 900 ? r() * 80 : 1,
        r() < 0.5 ? '#fff2' : '#130e0b33',
      );
    }
    if (type === 'velvet') {
      for(let x=0;x<N*factor;x++){
        const u=x*Math.PI*2/(N*factor);
        const fold=8*u+.69*Math.sin(3*u)+.17*Math.sin(11*u);
        const crease=Math.pow(.5+.5*Math.sin(fold),1.6);
        rect(x/factor,0,1/factor,N,'rgba(22,6,10,'+(.13+.48*crease)+')');
      }
    }
  }
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.anisotropy = 4;
  return map;
}

// The same samples generate albedo (sRGB) and a separately linear,
// RG-packed height/roughness map. Height is R, roughness is G as Three expects.
// Generate at a bounded resolution and share across the six connected sets.
function materialFields(kind,high) {
  const n=high?(globalThis.feCinema?.enabled?1024:512):256;
  const pixels=new Uint8ClampedArray(n*n*4), data=new Uint8ClampedArray(pixels.length);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const {base,height,roughness}=surfaceSample(kind,(x+.5)/n,(y+.5)/n);
    const i=(y*n+x)*4;
    pixels[i]=pixels[i+1]=pixels[i+2]=Math.round(base*255);pixels[i+3]=255;
    data[i]=Math.round(height*255);data[i+1]=Math.round(roughness*255);data[i+2]=0;data[i+3]=255;
  }
  function texture(bytes,colorSpace){
    const canvas=document.createElement('canvas');canvas.width=canvas.height=n;
    canvas.getContext('2d').putImageData(new ImageData(bytes,n,n),0,0);
    const t=new T.CanvasTexture(canvas);
    t.colorSpace=colorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=high?8:4;
    return t;
  }
  return {albedo:texture(pixels,T.SRGBColorSpace),data:texture(data,T.NoColorSpace),users:0};
}
function useFields(material,fields,high,k){
  material.map=fields.albedo;
  material.roughness=1;material.roughnessMap=fields.data;
  if(high){material.bumpMap=fields.data;material.bumpScale=relief[k];}
  fields.users++;
  material.addEventListener('dispose',()=>{
    if(--fields.users===0)fields.data.dispose();
  });
  return material;
}

// Batch identical surfaces and silhouettes. All positions are in metres.
function leafBlade() {
  const g = new T.PlaneGeometry(1, 1, 4, 9),
    v = g.attributes.position;
  for (let i = 0; i < v.count; i++) {
    const y = v.getY(i),
      x = v.getX(i);
    v.setXYZ(i, x * Math.cos(y * 3.14) ** 0.78, y, 1.8 * y * y - 0.74 * Math.abs(x));
  }
  g.computeVertexNormals();
  return g;
}
export function studio(scene, high, maps = {}) {
  const
    mats = {},
    groups = new Map(),
    r = seeded();
  const geo = {
    box: new T.BoxGeometry(),
    round: new T.CylinderGeometry(0.5, 0.5, 1, high ? 32 : 20),
    taper: new T.CylinderGeometry(0.23, 0.5, 1, 12),
    ball: new T.SphereGeometry(0.5, high ? 24 : 16, high ? 16 : 10),
    leaf: leafBlade(),
    plane: new T.PlaneGeometry(),
  };
  function texture(k) {
    return (maps[k] ??= paint(k));
  }
  function mat(k) {
    if (mats[k]) return mats[k];
    const fields=surfaceTypes.includes(k)?(maps['surface-'+k]??=materialFields(k,high)):null;
    const map=k==='poster'?texture(k):null;
    if (k === 'lit' || k === 'sky')
      return (mats[k] = new T.MeshBasicMaterial({
        map: k === 'sky' ? texture(k) : null,
        side: T.DoubleSide,
      }));
    if (k === 'shadow')
      return (mats[k] = new T.MeshBasicMaterial({ map: texture(k), transparent: true, depthWrite: false }));
    if(high&&(k==='velvet'||k==='curtain')){
      return (mats[k]=useFields(new T.MeshPhysicalMaterial({
        sheen:.42,sheenColor:0x965358,sheenRoughness:.78
      }),fields,high,k));
    }
    const material = new T.MeshStandardMaterial({
      map,
      roughness: { metal: 0.28, glass: 0.1, liquid: 0.18, wood: 0.39, tile: 0.42 }[k] ?? 0.81,
      metalness: k === 'metal' ? 0.62 : 0.03,
      transparent: k === 'glass' || k === 'liquid',
      opacity: k === 'glass' ? 0.2 : k === 'liquid' ? 0.69 : 1,
      depthWrite: k !== 'glass',
      emissive: k === 'liquid' ? 0x090417 : 0,
    });
    return (mats[k]=fields?useFields(material,fields,high,k):material);
  }
  function put(shape, k, color, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0) {
    if (shape === 'leaf') mat((k = 'foliage')).side = T.DoubleSide;
    const id = shape + k;
    if (!groups.has(id)) groups.set(id, { shape, k, items: [] });
    groups
      .get(id)
      .items.push([
        new T.Matrix4().compose(
          new T.Vector3(x, y, z),
          new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)),
          new T.Vector3(w, h, d),
        ),
        new T.Color(color),
      ]);
  }
  const box = (...a) => put('box', ...a),
    cyl = (...a) => put('round', ...a);
  function shadow(x, z, w, d, y = 0.012) {
    put('plane', 'shadow', 0xffffff, x, y, z, w, d, 1, -Math.PI / 2);
  }
  function light(x, y, z, color, power, range, size = 0.16) {
    if (power) {
      const l = new T.PointLight(color, power, range, 1.65);
      l.position.set(x, y, z);
      scene.add(l);
    }
    put('ball', 'lit', 0xfff5d8, x, y, z, size, size * 1.16, size);
    const s = new T.Sprite(
      new T.SpriteMaterial({
        map: texture('glow'),
        color,
        transparent: true,
        opacity: 0.62,
        blending: T.AdditiveBlending,
        depthWrite: false,
      }),
    );
    s.position.set(x, y, z);
    s.scale.setScalar(size * 8);
    scene.add(s);
  }
  function finish() {
    for (const { shape, k, items } of groups.values()) {
      const mesh = new T.InstancedMesh(geo[shape], mat(k), items.length);
      items.forEach(([m, c], i) => {
        mesh.setMatrixAt(i, m);
        mesh.setColorAt(i, c);
      });
      mesh.castShadow = high && !['lit', 'sky', 'shadow', 'glass'].includes(k);
      mesh.receiveShadow = high;
      scene.add(mesh);
    }
  }
  return { scene, r, put, box, cyl, shadow, light, texture, finish, high };
}
