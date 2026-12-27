import * as T from './vendor/three.module.min.js';
import { floorField, floorObstacles, lightFloor, lampHalos } from './floor-light.js';

// Immutable opaque components only. Keep signs, glass and interactive meshes separate.
export function batchSolids(parent, ...geometries) {
  const groups = new Map();
  for (const mesh of parent.children) {
    if (
      !geometries.includes(mesh.geometry) ||
      mesh.material.transparent ||
      !(mesh.material.isMeshLambertMaterial || mesh.material.isMeshStandardMaterial)
    )
      continue;
    // A single city-wide bounding sphere defeats Three's frustum culling.
    const cell = parent.isScene ? 14 : 11;
    const key = [
      Math.floor(mesh.position.x / cell),
      Math.floor(mesh.position.z / cell),
      mesh.geometry.id,
      mesh.material.type, mesh.material.roughness, mesh.material.metalness,
      mesh.material.map?.id,
      mesh.material.emissive.getHex(),
      mesh.castShadow
    ].join('/');
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(mesh);
  }
  for (const list of groups.values()) {
    if (list.length < 2) continue;
    const first = list[0];
    const batch = new T.InstancedMesh(first.geometry, first.material.clone(), list.length);
    batch.material.color.set(0xffffff);
    batch.castShadow = first.castShadow;
    batch.receiveShadow = true;
    list.forEach((mesh, i) => {
      mesh.updateMatrix();
      batch.setMatrixAt(i, mesh.matrix);
      batch.setColorAt(i, mesh.material.color);
      parent.remove(mesh);
    });
    parent.add(batch);
  }
}

export const profiles = {
  blue: {
    horizon: 0x567da0,
    zenith: 0x163654,
    mist: 0x496483,
    density: 0.022,
    sky: 0xc2dafa,
    ground: 0x877377,
    fill: 1.17,
    sun: 0xffcfaa,
    power: 0.63,
    lamps: 1.45
  },
  sun: {
    horizon: 0xfff0ce,
    zenith: 0x69b4dc,
    mist: 0xd9e3d4,
    density: 0.015,
    sky: 0xe6f5ff,
    ground: 0xa59979,
    fill: 2.15,
    sun: 0xffe3af,
    power: 2.65,
    lamps: 0.32
  }
};

export function buildStreet({ scene, blocked, textures, light, sky }) {
  let seed = 381;
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const pick = (array) => array[Math.floor(rand() * array.length)];
  function paint(w, h, draw) {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    draw(canvas.getContext('2d'), w, h);
    const tex = new T.CanvasTexture(canvas);
    tex.colorSpace = T.SRGBColorSpace;
    textures.push(tex);
    return tex;
  }
  function masonry(rows, cols, grain) {
    return paint(512, 512, (ctx) => {
      ctx.fillStyle = '#858583';
      ctx.fillRect(0, 0, 512, 512);
      const w = 512 / cols,
        h = 512 / rows;
      for (let j = 0; j < rows; j++)
        for (let i = -1; i < cols; i++) {
          const x = (i + (j % 2) * 0.5) * w;
          const value = 72 + rand() * 25;
          ctx.fillStyle = 'hsl(32 7% ' + value + '%)';
          ctx.fillRect(x + 1, j * h + 1, w - 1, h - 1);
          ctx.fillStyle = '#ffffff70';
          ctx.fillRect(x + 1, j * h + 1, w - 2, 1);
        }
      for (let i = 0; i < 18000; i++) {
        ctx.fillStyle = rand() > 0.5 ? '#291c161c' : '#ffffff30';
        ctx.fillRect(rand() * 512, rand() * 512, rand() * grain, 2);
      }
    });
  }
  const brick = masonry(42, 12, 4),
    timber = masonry(13, 1, 28);
  const stone = masonry(12, 7, 8);
  stone.wrapS = T.RepeatWrapping;
  stone.repeat.x = 5;
  const iron = 0x304043,
    brass = 0xd49b51,
    cream = 0xf2dfb9,
    oak = 0x865137;
  const solid = new T.BoxGeometry(),
    bulb = new T.SphereGeometry(1, 8, 5);
  const leaf = new T.OctahedronGeometry(),
    pole = new T.CylinderGeometry(1, 1, 1, 6, 1, true);
  const district = new T.Group(),
    close = new T.Group();
  scene.add(district);
  district.add(close);
  const mats = new Map();
  function piece(geometry, x, y, z, w, h, d, color, map = null, parent = district) {
    const key = color + ':' + map?.id;
    if (!mats.has(key)) mats.set(key, new T.MeshLambertMaterial({ color, map }));
    const mesh = new T.Mesh(geometry, mats.get(key));
    mesh.position.set(x, y, z);
    mesh.scale.set(w, h, d);
    mesh.castShadow = h > 0.35 && w > 0.12 && d > 0.12;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }
  const box = (...args) => piece(solid, ...args);
  const fine = (...args) => piece(solid, ...args, null, close);
  const warm = new T.MeshLambertMaterial({ color: 0xffcc80, emissive: 0xffa34a });
  function lit(x, y, z, w, h, d, geo = solid) {
    const mesh = new T.Mesh(geo, warm);
    mesh.position.set(x, y, z);
    mesh.scale.set(w, h, d);
    district.add(mesh);
  }
  const up = new T.Vector3(0, 1, 0);
  function rod(a, b, r, c) {
    const v = new T.Vector3(...b).sub(new T.Vector3(...a));
    const m = piece(pole, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, r, v.length(), r, c);
    m.quaternion.setFromUnitVectors(up, v.normalize());
  }
  function barrier(x, z, w, d) {
    blocked.push([x - w / 2 - 0.18, x + w / 2 + 0.18, z - d / 2 - 0.18, z + d / 2 + 0.18]);
  }
  const glow = paint(128, 128, (c) => {
    const fade = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    fade.addColorStop(0, '#ffffff');
    fade.addColorStop(0.5, '#ffffff58');
    fade.addColorStop(1, '#ffffff00');
    c.fillStyle = fade;
    c.fillRect(0, 0, 128, 128);
  });
  const pool = new T.MeshBasicMaterial({
    map: glow,
    transparent: true,
    color: 0xffb75c,
    depthWrite: false,
    blending: T.AdditiveBlending
  });
  const shade = new T.MeshBasicMaterial({
    map: glow,
    transparent: true,
    color: 0x182633,
    opacity: 0.72,
    depthWrite: false
  });
  const plane = new T.PlaneGeometry();
  function wash(x, z, w, d, mat) {
    const mesh = new T.Mesh(plane, mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, 0.018, z);
    mesh.scale.set(w, d, 1);
    district.add(mesh);
  }
  function board(x, y, z, angle, title, sub, color) {
    const texture = paint(512, 144, (c) => {
      c.fillStyle = color;
      c.fillRect(0, 0, 512, 144);
      c.strokeStyle = '#f6ddac';
      c.strokeRect(7, 7, 498, 130);
      c.textAlign = 'center';
      c.fillStyle = '#ffe9b8';
      c.font = 'bold 66px serif';
      c.fillText(title, 256, 82);
      c.font = '23px serif';
      c.fillText(sub, 256, 119);
    });
    const sign = new T.Mesh(plane, new T.MeshBasicMaterial({ map: texture }));
    sign.position.set(x, y, z);
    sign.rotation.y = angle;
    sign.scale.set(2.5, 0.7, 1);
    district.add(sign);
  }

  // A continuous granite lane with edging, brass drain grilles and broken lamplight.
  const paving = box(-22, -0.09, -15.5, 34, 0.18, 8, 0x92999b, stone);
  paving.material = new T.MeshPhongMaterial({
    map: stone,
    color: 0x92999b,
    shininess: 35,
    specular: 0x55514a
  });
  const shops = [
    ['镜川照相馆', 'CAMERA & FILM'],
    ['松叶书房', 'BOOKS'],
    ['白帆钟表', 'HOROLOGY'],
    ['夕凪旅舍', 'INN'],
    ['北街茶室', 'TEA ROOM'],
    ['花信', 'FLOWERS'],
    ['渡口食堂', 'DINING'],
    ['沿线唱片', 'RECORDS'],
    ['榆木工房', 'ATELIER'],
    ['长夜咖啡', 'COFFEE'],
    ['西风邮局', 'POST'],
    ['玻璃屋', 'GLASS']
  ];
  const glowWindows = ['#f4ad5b', '#ffdf8b', '#8bbab4', '#cf8750'].map((color) => {
    const map = paint(256, 256, (c) => {
      const gradient = c.createRadialGradient(135, 74, 8, 130, 100, 182);
      gradient.addColorStop(0, color);
      gradient.addColorStop(0.56, color + 'ae');
      gradient.addColorStop(1, '#271f2e');
      c.fillStyle = '#3b2c23';
      c.fillRect(0, 0, 256, 256);
      c.fillStyle = gradient;
      c.fillRect(0, 0, 256, 256);
      c.fillStyle = '#402d2b66';
      for (let i = 0; i < 5; i++) c.fillRect(i * 62, 0, 6, 256);
      for (let i = 0; i < 2; i++) {
        c.fillRect(0, 136 + i * 80, 256, 6);
        for (let j = 0; j < 29; j++) {
          const h = 8 + rand() * 24;
          c.fillRect(j * 9, 136 + i * 80 - h, 3 + rand() * 6, h);
        }
      }
      c.fillStyle = '#ffffeb25';
      for (let i = 0; i < 4; i++) {
        c.setTransform(1, 0, -0.42, 1, 108 * i, 0);
        c.fillRect(0, 0, 19, 256);
      }
    });
    return new T.MeshBasicMaterial({ map });
  });
  const seedBeforeFoliage = seed;
  const twig = paint(128, 128, (c) => {
    for (let i = 0; i < 94; i++) {
      const a = rand() * Math.PI * 2,
        r = rand() ** 0.55 * 51;
      c.fillStyle = 'hsl(78 18% ' + (54 + rand() * 44) + '%)';
      c.beginPath();
      c.ellipse(
        64 + r * Math.cos(a),
        64 + r * Math.sin(a),
        4 + rand() * 8,
        2 + rand() * 3,
        a,
        0,
        Math.PI * 2
      );
      c.fill();
    }
  });
  seed = seedBeforeFoliage;
  const branches = [];
  function facade(x, s, w, levels, index) {
    const z = -15.5 + s * (4.12 + rand() * 0.32),
      face = (t) => z - s * t;
    const height = 3.65 + levels * 2.95;
    const tint = pick([0xae6852, 0xe3cda6, 0x87a79a, 0xc99777, 0xc2b9a3, 0xa4aead]);
    const accent = pick([0x3c6557, 0xa54736, 0x394f5d, 0x98613d]);
    box(x, height / 2, z + s * 1.9, w, height, 3.8, tint, brick);
    box(x, height, face(-1.8), w + 0.14, 0.26, 4.7, iron);
    box(x, height + 0.5, face(-2), w * 0.69, 0.88, 2.5, tint);
    box(x, 1.62, face(0.08), w - 0.08, 3.2, 0.21, oak, timber);
    barrier(x, face(0.15), w, 0.5);
    // Recessed shop glazing with display shelves, bottles and a separate door.
    const dir = index % 2 ? -1 : 1;
    const dx = x + dir * (w / 2 - 0.87);
    box(dx, 1.28, face(0.21), 1.18, 2.55, 0.1, iron);
    box(dx, 1.65, face(0.28), 0.92, 1.33, 0.05, 0x789693);
    fine(dx + 0.36, 1.02, face(0.34), 0.04, 0.25, 0.04, brass);
    const wx = x - dir * 0.65;
    const display = new T.Mesh(plane, glowWindows[index % 4]);
    display.rotation.y = s > 0 ? Math.PI : 0;
    display.position.set(wx, 1.5, face(0.225));
    display.scale.set(w - 2.04, 1.84, 1);
    district.add(display);
    for (const side of [-1, 1]) {
      const cx = wx + side * (w - 2.04) * 0.25;
      box(cx, 2.21, face(0.34), 0.022, 0.42, 0.025, iron);
      lit(cx, 2, face(0.34), 0.114, 0.1, 0.114, bulb);
    }
    if (index % 3 === 1) {
      box(x, 3.33, face(0.74), 0.095, 0.08, 1.45, iron);
      box(x, 2.97, face(1.38), 0.12, 0.72, 0.52, accent);
      lit(x, 2.98, face(1.38), 0.145, 0.53, 0.37);
    }
    for (const y of [0.57, 1.23, 2.43]) box(wx, y, face(0.36), w - 1.96, 0.09, 0.36, oak);
    for (let j = 0; j < 4; j++) box(wx + (w - 2.04) * (j / 3 - 0.5), 1.5, face(0.39), 0.057, 1.9, 0.07, iron);
    for (let j = 0; j < 20; j++) {
      const h = 0.1 + rand() * 0.36;
      fine(
        wx + (rand() - 0.5) * (w - 2.16),
        (j % 2 ? 0.62 : 1.28) + h / 2,
        face(0.32),
        0.07 + rand() * 0.13,
        h,
        0.13,
        pick([0x556351, brass, oak, 0x954439, cream])
      );
    }
    for (let j = 0; j < 12; j++) {
      if (index % 4 === 2) break;
      const cx = x + ((j - 5.5) * w) / 12;
      const c = index % 3 && j % 2 ? cream : accent;
      box(cx, 2.74, face(0.6), w / 12, 0.07, 1.15, c).rotation.x = -s * 0.27;
      box(cx, 2.51, face(1.14), w / 12, 0.19, 0.045, c);
    }
    board(x, 3.37, face(0.22), s > 0 ? Math.PI : 0, ...shops[index], index % 2 ? '#284d48' : '#773b2b');
    box(x, 3.8, face(0.1), w, 0.16, 0.43, cream);
    piece(pole, x - w / 2 + 0.13, height / 2, face(0.28), 0.054, height, 0.054, iron);
    for (let k = 0; k < levels; k++) {
      const y = 5.16 + k * 2.95;
      const n = w > 5.6 ? 3 : 2;
      for (let j = 0; j < n; j++) {
        const a = x + w * ((j + 0.5) / n - 0.5);
        box(a, y, face(0.075), 1.39, 1.94, 0.18, cream);
        if (rand() > 0.58) lit(a, y, face(0.18), 1.16, 1.69, 0.06);
        else box(a, y, face(0.18), 1.16, 1.69, 0.06, pick([0x34495a, 0x567584, 0x29424c]));
        box(a, y, face(0.23), 0.06, 1.74, 0.055, iron);
        box(a, y + 0.3, face(0.23), 1.21, 0.06, 0.055, iron);
        box(a, y - 0.96, face(0.21), 1.54, 0.11, 0.44, cream);
      }
      if ((index + k) % 3 !== 1) {
        box(x, y - 1.01, face(0.52), w - 0.56, 0.15, 1.12, 0x9b9683);
        for (const dy of [-0.85, -0.15]) box(x, y + dy, face(1.04), w - 0.6, 0.065, 0.07, iron);
        for (let a = -w / 2 + 0.33; a < w / 2 - 0.2; a += 0.24)
          fine(x + a, y - 0.56, face(1.04), 0.031, 0.86, 0.04, iron);
        box(x + 0.47, y - 0.78, face(0.88), 1.22, 0.32, 0.33, 0xa85b3b);
        for (let a = 0; a < 7; a++)
          piece(leaf, x + a * 0.18, y - 0.52 + rand() * 0.15, face(0.92), 0.24, 0.21, 0.27, 0x638342);
      } else {
        box(x, y - 1.19, face(0.25), 0.86, 0.44, 0.42, 0xb4b6ad);
        for (let a = 0; a < 7; a++) fine(x - 0.3 + a * 0.1, y - 1.19, face(0.47), 0.045, 0.33, 0.03, iron);
      }
    }
  }
  function tree(x, z) {
    barrier(x, z, 0.85, 0.85);
    wash(x, z, 3, 2, shade);
    box(x, 0.22, z, 0.86, 0.44, 0.86, 0x98573c, brick);
    rod([x, 0.4, z], [x + 0.12, 3.78, z], 0.11, 0x584234);
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4,
        u = x + Math.cos(a) * 1.17,
        v = z + Math.sin(a) * 1.13,
        y = 3.7 + rand() * 1.7;
      rod([x, 2.5, z], [u, y, v], 0.047, 0x594638);
      for (let j = 0; j < 16; j++) {
        const dx = rand() - 0.5,
          dz = rand() - 0.5;
        const h = rand() - 0.5 - dx * dx - dz * dz;
        const size = j < 5 ? 0.5 : 0.17;
        if (j % 2 === 0) branches.push([u + dx * 2.5, y + h, v + dz * 2.5, dx, dz]);
        piece(
          leaf,
          u + dx * 1.9,
          y + h,
          v + dz * 1.8,
          size,
          size * 0.54,
          size,
          pick(h > 0 ? [0x92aa4d, 0x648340, 0xb5be62] : [0x3d6246, 0x58793f, 0x244d3c]),
          null,
          j < 5 ? district : close
        ).rotation.set(dx, rand() * 3, dz);
      }
    }
  }
  // Fragmented highlights on uneven wet paving, not a screen-space reflection pass.
  const shimmer = pool.clone();
  const oldSeed = seed;
  shimmer.map = paint(512, 128, (c) => {
    for (let i = 0; i < 700; i++) {
      const u = rand() - 0.5,
        v = (rand() + rand() + rand() - 1.5) * 0.28;
      c.fillStyle = 'rgba(255,235,171,' + (1 - 2 * Math.abs(u)) * 0.68 + ')';
      c.fillRect(256 + 512 * u, 64 + 128 * v, rand() * 5 + 1, rand() * 13);
    }
  });
  seed = oldSeed;
  const lanterns = [];
  function lantern(x, z) {
    lanterns.push([x, z, .25, .25]);
    barrier(x, z, 0.36, 0.36);
    piece(pole, x, 1.54, z, 0.062, 3.08, 0.062, iron);
    for (const [y, r, h] of [
      [0.29, 0.15, 0.58],
      [0.61, 0.12, 0.1],
      [2.75, 0.18, 0.11],
      [3.42, 0.32, 0.09],
      [3.53, 0.18, 0.16]
    ]) {
      piece(pole, x, y, z, r, h, r, iron);
    }
    lit(x, 3.08, z, 0.2, 0.29, 0.2, bulb);
    for (const dx of [-0.15, 0.15])
      for (const dz of [-0.15, 0.15]) box(x + dx, 3.08, z + dz, 0.025, 0.6, 0.025, iron);
    wash(x, z, 5, 4, pool);
    wash(x, z, 2.7, 0.32, pool);
    wash(x, z - Math.sign(z + 15.5) * 0.74, 6.8, 1.32, shimmer);
  }
  for (const s of [-1, 1]) {
    let edge = -5;
    for (const [i, w] of (s > 0 ? [6, 5, 4, 7, 5, 7] : [5, 7, 6, 5, 6, 5]).entries()) {
      facade(edge - w / 2, s, w, 1 + ((i + (s > 0 ? 1 : 0)) % 3), i + (s > 0 ? 6 : 0));
      edge -= w;
    }
    const z = -15.5 + s * 2.54;
    box(-22, 0.004, z, 34, 0.014, 0.16, iron);
    for (let i = 0; i < 170; i++) fine(-5.1 - i * 0.2, 0.013, z, 0.13, 0.01, 0.155, 0x858275);
    for (const u of [9, 19, 32]) {
      const x = -u + (s > 0 ? 1 : -1);
      lantern(x, z);
      tree(x - 2, z + s * 0.28);
    }
    for (let x = -7; x > -39; x -= 5) wash(x, z + s, 8, 2.6, shade);
  }
  const canopy = new T.InstancedMesh(
    plane,
    new T.MeshLambertMaterial({
      map: twig,
      alphaTest: 0.46,
      side: T.DoubleSide
    }),
    branches.length
  );
  const sprig = new T.Object3D();
  branches.forEach(([x, y, z, dx, dz], i) => {
    sprig.position.set(x, y, z);
    sprig.rotation.set(dx * 2.7, dz * 4, i * 2.4);
    sprig.scale.set(0.99, 0.84, 1);
    sprig.updateMatrix();
    canopy.setMatrixAt(i, sprig.matrix);
    canopy.setColorAt(i, new T.Color(pick([0x6d9743, 0xc0cf59, 0x4a804d, 0xa7bb49])));
  });
  canopy.castShadow = true;
  district.add(canopy);

  // Street furniture is placed outside the through path.
  for (const [x, z] of [
    [-15, -18.36],
    [-25, -12.6],
    [-35, -18.42]
  ]) {
    barrier(x, z, 2.1, 0.6);
    wash(x, z, 3, 1.8, shade);
    const side = Math.sign(z + 15.5);
    for (const a of [-0.83, 0.83]) {
      box(x + a, 0.22, z, 0.09, 0.44, 0.52, iron);
      box(x + a, 0.67, z + side * 0.23, 0.09, 0.65, 0.075, iron);
    }
    for (let i = 0; i < 4; i++) {
      box(x, 0.47, z - 0.22 + i * 0.14, 2.12, 0.06, 0.124, oak, timber);
      if (i < 3) box(x, 0.63 + i * 0.14, z + side * 0.26, 2.12, 0.12, 0.06, oak, timber);
    }
  }
  for (const [x, z] of [
    [-12, -12.13],
    [-23, -18.91]
  ]) {
    const tire = new T.TorusGeometry(0.31, 0.033, 5, 30);
    for (const a of [-0.51, 0.51]) {
      piece(tire, x + a, 0.33, z, 1, 1, 1, iron);
      for (let i = 0; i < 8; i++) {
        const r = (i * Math.PI) / 8,
          dx = 0.3 * Math.cos(r),
          dy = 0.3 * Math.sin(r);
        rod([x + a - dx, 0.33 - dy, z], [x + a + dx, 0.33 + dy, z], 0.006, cream);
      }
    }
    const path = [
      [-0.51, 0.33],
      [-0.19, 0.76],
      [0, 0.32],
      [-0.51, 0.33],
      [0, 0.32],
      [0.38, 0.74],
      [-0.19, 0.76],
      [-0.22, 0.87]
    ];
    for (let i = 1; i < path.length; i++) {
      const [u, v] = path[i - 1],
        [a, b] = path[i];
      rod([x + u, v, z], [x + a, b, z], 0.025, brass);
    }
    rod([x + 0.51, 0.33, z], [x + 0.33, 1.04, z], 0.026, iron);
    box(x - 0.22, 0.88, z, 0.24, 0.064, 0.14, iron);
    box(x + 0.33, 1.04, z, 0.045, 0.045, 0.46, iron);
    barrier(x, z, 1.65, 0.4);
  }
  // Sagging utility wires span staggered brackets.
  for (let i = 0; i < 6; i++) {
    const x = -8 - i * 5;
    for (const h of [6.7, 7.04]) {
      let prev = [x, h, -19.8];
      for (let j = 1; j <= 12; j++) {
        const t = j / 12;
        const next = [x - t * 3, h - 4.8 * t * (1 - t), -19.8 + t * 8.8];
        rod(prev, next, 0.014, iron);
        prev = next;
      }
    }
  }
  // A riveted gallery joining the upper floors above the street.
  for (const x of [-26, -28]) {
    for (const y of [4.2, 4.48, 5.7]) box(x, y, -15.5, 0.18, 0.16, 9, iron);
    for (let i = 0; i < 8; i++) {
      rod([x, 4.5, -19.5 + i], [x, 5.7, -18.5 + i], 0.045, iron);
      rod([x, 5.7, -19.5 + i], [x, 4.5, -18.5 + i], 0.045, iron);
    }
  }
  box(-27, 4.25, -15.5, 2.1, 0.21, 9, oak, timber);
  // Clock house terminates the vista. The clock is an architectural dial.
  for (const s of [-1, 1]) {
    box(-5.42, 3.45, -15.5 + s * 3.2, 0.13, 6.9, 1.66, 0xe5c39d, brick);
    box(-5.55, 3.26, -15.5 + s * 2.41, 0.39, 6.52, 0.32, iron);
  }
  box(-5.39, 5.58, -15.5, 0.36, 3.58, 8.1, 0xbe8869, brick);
  box(-5.39, 7.4, -15.5, 0.84, 0.26, 8.3, iron);
  box(-41, 3, -15.5, 4, 6, 12, 0xae7351, brick);
  box(-41, 7, -15.5, 3.65, 14, 3.75, 0xc69467, brick);
  for (const y of [3.75, 6, 9, 13.7]) box(-41, y, -15.5, 4.28, 0.22, 4.28, cream);
  piece(new T.ConeGeometry(3.2, 4, 4), -41, 16, -15.5, 1, 1, 1, iron).rotation.y = Math.PI / 4;
  const dial = paint(256, 256, (c) => {
    c.fillStyle = '#ffdfa0';
    c.fillRect(0, 0, 256, 256);
    c.translate(128, 128);
    c.fillStyle = '#3b3328';
    for (let i = 0; i < 12; i++) {
      c.rotate(Math.PI / 6);
      c.fillRect(-3, 90, 6, 23);
    }
    c.rotate(0.95);
    c.fillRect(-5, -63, 10, 68);
    c.rotate(1.1);
    c.fillRect(-3, -94, 6, 101);
  });
  const clock = new T.Mesh(new T.CircleGeometry(1.23, 48), new T.MeshBasicMaterial({ map: dial }));
  clock.rotation.y = Math.PI / 2;
  clock.position.set(-38.94, 11.3, -15.5);
  district.add(clock);
  for (const s of [-1, 0, 1]) {
    box(-38.92, 1.63, -15.5 + s * 2.45, 0.19, 3.26, 2.13, iron);
    lit(-38.8, 1.99, -15.5 + s * 2.45, 0.1, 1.53, 1.78);
    for (const d of [-0.47, 0, 0.47]) box(-38.73, 1.99, -15.5 + s * 2.45 + d, 0.08, 1.55, 0.04, iron);
  }
  barrier(-38.87, -15.5, 0.4, 8);
  board(-38.61, 4.7, -15.5, Math.PI / 2, '西街钟楼', 'STATION WEST', '#2a4746');
  for (let i = 0; i < 15; i++) {
    const h = 7 + rand() * 19;
    box(-49 - rand() * 12, h / 2, -38 + i * 3, 6, h, 4, 0x758490);
  }
  // Copper clock-house canopy, brackets and finial.
  box(-38.22, 3.33, -15.5, 1.68, 0.17, 7.95, 0x375f56);
  box(-37.39, 3.29, -15.5, 0.11, 0.23, 7.95, brass);
  for (const z of [-18.96, -16.74, -14.26, -12.04]) {
    piece(pole, -37.64, 1.61, z, 0.078, 3.22, 0.078, iron);
    rod([-37.64, 2.5, z], [-38.38, 3.3, z], 0.048, iron);
    barrier(-37.64, z, 0.22, 0.22);
  }
  piece(pole, -41, 18.27, -15.5, 0.04, 0.94, 0.04, brass);
  piece(bulb, -41, 18.75, -15.5, 0.12, 0.12, 0.12, brass);
  // Seal the station end of the street outside the original west gate.
  for (const s of [-1, 1]) box(-5.27, 2.35, -15.5 + s * 3.24, 0.29, 4.7, 1.46, 0xac8c73, brick);
  const lane = [-39, -5, -19.5, -11.5];
  const field = floorField(lane, floorObstacles(district), lanterns);
  const lampColor = new T.Color();
  lightFloor(paving, lane, field, sky.color, lampColor, 3.08);
  textures.push(field);
  const halos = lampHalos(district, lanterns.map(([x, z]) => [x, 2.89, z]), lampColor);
  for (const geo of [solid, leaf, pole, bulb]) {
    batchSolids(district, geo);
    batchSolids(close, geo);
  }
  // Emissive parts share a mutable material so both light states update in place.
  for (const geo of [solid, bulb]) {
    const list = district.children.filter((m) => m.material === warm && m.geometry === geo);
    const batch = new T.InstancedMesh(geo, warm, list.length);
    list.forEach((m, i) => {
      m.updateMatrix();
      batch.setMatrixAt(i, m.matrix);
      district.remove(m);
    });
    district.add(batch);
  }
  const dome = new T.Mesh(
    new T.SphereGeometry(69, 32, 20),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: { top: { value: new T.Color() }, bottom: { value: new T.Color() } },
      vertexShader:
        'varying vec3 ray; void main(){ray=position;gl_Position=(projectionMatrix*viewMatrix*vec4(position,0.)).xyww;}',
      fragmentShader: `uniform vec3 top,bottom; varying vec3 ray;
      float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711,.00583))));}
      float cloud(vec2 p){
        vec2 a=floor(p),u=smoothstep(0.,1.,fract(p));
        return mix(mix(hash(a),hash(a+vec2(1,0)),u.x),mix(hash(a+vec2(0,1)),hash(a+1.),u.x),u.y);
      }
      void main(){
        vec3 d=normalize(ray);
        vec2 p=d.xz*vec2(2.,4.)/max(.09,d.y+.08);
        float n=cloud(p)*.49+cloud(p*2.2)*.28+cloud(p*5.3)*.15+cloud(p*13.)*.08;
        float sun=max(0.,dot(d,normalize(vec3(-10.,36.,12.))));
        vec3 c=mix(bottom,top,smoothstep(0.,.8,d.y));
        c+=vec3(1.,.74,.48)*(pow(sun,16.)*.43+pow(sun,500.)*1.6);
        c=mix(c,bottom*1.24,smoothstep(.49,.73,n)*smoothstep(.02,.16,d.y)*.48);
        // Two distant ridgelines share the sky's horizon colours. Sample
        // the unit circle continuously so there is no seam at north.
        vec2 rim = d.xz / max(.01, length(d.xz));
        float distant = .034 + .107 * cloud(7. * rim) + .023 * cloud(35. * rim);
        float nearHill = .018 + .054 * cloud(11. * rim + 4.) + .012 * cloud(72. * rim);
        float aa = max(fwidth(d.y), .001);
        c = mix(bottom * vec3(.68,.78,.89), c, smoothstep(distant-aa,distant+aa,d.y));
        c = mix(bottom * vec3(.36,.57,.61), c, smoothstep(nearHill-aa,nearHill+aa,d.y));
        c = mix(c,bottom,.48 * (1.-smoothstep(-.018,.08,abs(d.y))));
        gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`
    })
  );
  scene.add(dome);
  return {
    setSky(id) {
      const p = profiles[id] ?? profiles.blue;
      dome.material.uniforms.top.value.set(p.zenith);
      dome.material.uniforms.bottom.value.set(p.horizon);
      scene.background.set(p.horizon);
      scene.fog.color.set(p.mist);
      scene.fog.density = p.density;
      sky.color.set(p.sky);
      sky.groundColor.set(p.ground);
      sky.intensity = p.fill;
      light.color.set(p.sun);
      light.intensity = p.power;
      light.position.set(-18, 36, 3);
      light.target.position.set(-8, 0, -9);
      light.target.updateMatrixWorld();
      warm.emissiveIntensity = p.lamps;
      pool.opacity = p.lamps * 0.53;
      lampColor.copy(pool.color).multiplyScalar(p.lamps);
      shimmer.opacity = p.lamps * 0.31;
      for (const mat of glowWindows) mat.color.setScalar(id === 'sun' ? 0.78 : 1.36);
      paving.material.shininess = id === 'sun' ? 16 : 55;
    },
    detail(room, low, nearStreet) {
      // The lane is behind the solid north walls of the archive.
      district.visible = nearStreet;
      halos.visible = !low;
      canopy.visible = !low || room === 'west';
      close.visible = !low && (room === 'west' || room === 'station');
    }
  };
}
