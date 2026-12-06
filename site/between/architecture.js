import * as THREE from './vendor/three.module.min.js';
import { outgoing, rooms, spaces } from './network.js';

const white = 0xd9d9cc;
const stone = 0xa5b1a3;
const trim = 0x53675c;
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

  function material(color, opacity = 1) {
    const id = `${color}-${opacity}`;
    if (!materials.has(id)) {
      materials.set(id, new THREE.MeshLambertMaterial({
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

  function sign({ x, y, z, rotation = 0, width = 3.7, title, english, target }) {
    const art = document.createElement('canvas');
    art.width = 640;
    art.height = 192;
    const ctx = art.getContext('2d');
    ctx.fillStyle = '#344d44';
    ctx.fillRect(0, 0, art.width, art.height);
    ctx.strokeStyle = '#9eb4a4';
    ctx.lineWidth = 2;
    ctx.strokeRect(12, 12, art.width - 24, art.height - 24);
    ctx.fillStyle = '#f2f0e5';
    ctx.textAlign = 'center';
    ctx.font = '50px sans-serif';
    ctx.fillText(title, art.width / 2, 84);
    ctx.font = '28px Georgia';
    ctx.fillText(english, art.width / 2, 139);
    const texture = new THREE.CanvasTexture(art);
    texture.colorSpace = THREE.SRGBColorSpace;
    textures.push(texture);
    const mesh = shape(new THREE.PlaneGeometry(width, width * 0.3),
      new THREE.MeshBasicMaterial({ map: texture }), x, y, z);
    mesh.rotation.y = rotation;
    if (target) {
      mesh.userData.target = target;
      clickable.push(mesh);
    }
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
    const bottom = 0.72;
    const top = height - 0.85;
    const middle = (start + end) / 2;
    slice(middle, bottom / 2, length, bottom, 0.22, stone);
    slice(middle, (top + height) / 2, length, height - top, 0.22, white);
    slice(middle, (bottom + top) / 2, length, top - bottom, 0.04, glass, 0.12);
    const count = Math.ceil(length / 2.25);
    for (let i = 0; i <= count; i++) {
      slice(start + i * length / count, height / 2, 0.1, height, 0.23, trim);
    }
    slice(middle, bottom, length, 0.12, 0.24, trim);
  }

  function createRoom(id, { floor: [left, right, north, south] }) {
    const hall = id === 'threshold';
    const width = right - left;
    const depth = south - north;
    const height = hall ? 7.6 : 4.8;
    const x = (left + right) / 2;
    const z = (north + south) / 2;
    box(x, -0.17, z, width, 0.34, depth, id === 'archive' ? 0xa9917a : 0xc6c7b6);
    for (let stripe = left + 2; stripe < right; stripe += 2) {
      box(stripe, 0.002, z, 0.012, 0.005, depth, 0x929c8f);
    }
    // The open atrium roof is framed around a large skylight.
    if (hall) {
      box(x - 8.5, height, z, 5, 0.32, depth, white);
      box(x + 8.5, height, z, 5, 0.32, depth, white);
      box(x, height, z - 7.2, 12, 0.32, 4.6, white);
      box(x, height, z + 7.2, 12, 0.32, 4.6, white);
      for (let beam = -4; beam <= 4; beam += 2) {
        box(beam, height, z, 0.13, 0.2, 10.2, trim);
      }
    } else {
      box(x, height, z, width, 0.26, depth, white);
    }
    const roomGates = outgoing(id).filter(edge => edge.gate);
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
      } else {
        wall(axis, at, start, end, height, windows);
      }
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
    for (let i = 0; i < count; i++) {
      const angle = i * arc;
      const y = (i + 1) * rise;
      const tread = shape(treads, material(i % 3 === 0 ? 0xb6beaf : white), x, y, z);
      tread.rotation.y = -angle;
      const rx = x + Math.cos(angle) * outer;
      const rz = z + Math.sin(angle) * outer;
      box(rx, y + 0.48, rz, 0.045, 0.96, 0.045, trim);
      rail.push(new THREE.Vector3(rx, y + 0.96, rz));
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

  const foliage = new THREE.IcosahedronGeometry(1, 1);
  const trunk = new THREE.CylinderGeometry(0.10, 0.18, 1, 7);
  const shades = [0x4d6951, 0x69886a, 0x7f9171, 0x567561, 0x8b9d77];
  let seed = 371;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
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
        height * (0.98 - i * 0.067) + (inRoom ? 0.3 : 0), z + Math.sin(angle) * spread);
      leaves.scale.setScalar(height * (0.19 + random() * 0.07));
      leaves.scale.y *= 1.4;
      leaves.rotation.y = angle;
    }
  }

  function doorwayLabels() {
    const signs = [
      ['station', 0, -8.72, 0], ['institute', 10.73, -2, -Math.PI / 2],
      ['archive', -10.73, -2, Math.PI / 2]
    ];
    for (const [id, x, z, rotation] of signs) {
      const space = spaces[id];
      sign({ x, y: 4.17, z, rotation, title: space.name, english: space.english, target: id });
    }
    // Signs inside each room locate the original applications.
    sign({ x: 0, y: 2.4, z: -21.65, width: 5.2, title: '永光列车', english: 'Lightbound', target: 'train' });
    sign({ x: -3, y: 2.16, z: -18.4, rotation: Math.PI / 2, title: '世界大厅', english: 'Worlds Between Studio', target: 'worlds' });
    sign({ x: 24.72, y: 2.7, z: -3.5, rotation: -Math.PI / 2, width: 5.1, title: '化学知识大厅', english: 'Chemistry Framework', target: 'cf' });
    sign({ x: 24.72, y: 2.7, z: 0.85, rotation: -Math.PI / 2, width: 3.3, title: '文献阅读室', english: 'CF Literature', target: 'literature' });
    sign({ x: -24.72, y: 2.7, z: -2.3, rotation: Math.PI / 2, width: 5.1, title: '无条件内鬼', english: 'Story Framework', target: 'traitor' });
  }

  for (const [id, space] of rooms) createRoom(id, space);
  spiral();
  doorwayLabels();
  for (let i = 0; i < 48; i++) {
    const x = (random() - 0.5) * 85;
    const z = (random() - 0.55) * 70;
    if (rooms.some(([, { floor }]) => x > floor[0] - 1 && x < floor[1] + 1
      && z > floor[2] - 1 && z < floor[3] + 1)) continue;
    tree(x, z, 2.7 + random() * 4);
  }
  tree(7.7, -5.9, 3.1, true);
  tree(-8.9, 7.55, 2.9, true);
  tree(8.7, 7.5, 3.4, true);
  tree(22.7, 1.55, 2.7, true);
  tree(-22.7, 1.55, 2.7, true);
  bench(5.8, 5.7, 2.8);
  bench(4.1, -16, 3.1, Math.PI / 2);
  bench(-21, 0, 2.8);
  for (let i = 0; i < 4; i++) {
    // Low shelves remain outside the path from the archive entrance.
    box(-17 - i * 1.65, 0.62, -6.4, 1.25, 1.24, 0.42, 0x876e5a);
    blocked.push([-17 - i * 1.65 - 0.78, -17 - i * 1.65 + 0.78, -6.85, -6.02]);
  }
  box(0, -0.45, 0, 180, 0.34, 180, 0x82957b);
  // Station safety strip and north-facing platform window.
  box(0, 0.009, -20.55, 9.64, 0.014, 0.09, 0x9c793e);
  const light = new THREE.DirectionalLight(0xfff2d2, 2.1);
  light.position.set(-14, 20, 10);
  light.castShadow = true;
  light.shadow.mapSize.set(1536, 1536);
  Object.assign(light.shadow.camera, { left: -31, right: 31, top: 28, bottom: -28, far: 80 });
  light.shadow.normalBias = 0.032;
  scene.add(light);
  scene.add(new THREE.HemisphereLight(0xf1faff, 0xa4a293, 1.45));

  return {
    clickable,
    blocked,
    dispose() {
      const geometries = new Set();
      const usedMaterials = new Set();
      scene.traverse(object => {
        if (object.geometry) geometries.add(object.geometry);
        if (object.material) usedMaterials.add(object.material);
      });
      for (const texture of textures) texture.dispose();
      for (const geometry of geometries) geometry.dispose();
      for (const mat of usedMaterials) mat.dispose();
      scene.clear();
    }
  };
}
