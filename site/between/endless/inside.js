import * as T from '../vendor/three.module.min.js';

const walnut = 0x995234,
  brass = 0xe4ad61,
  oak = 0xc88854;
function wallOpening(s,width,z,height,color,x) {
  const left=x-1.13,right=x+1.13;
  if(left>-width)s.box('plaster',color,(left-width)/2,height/2,z,left+width,height,.22);
  if(right<width)s.box('plaster',color,(right+width)/2,height/2,z,width-right,height,.22);
  s.box('wood',walnut,x,(height+2.7)/2,z,2.26,height-2.7,.25);
  for(const a of [left,right])s.box('wood',oak,a,1.35,z,.12,2.7,.25);
}
function room(s, width, near, far, height, wall, ground = 'wood') {
  const { box } = s;
  for (const side of [-1, 1]) {
    for (let z = near - 1; z > far - 1; z -= 2) {
      box('plaster', wall, side * width, height / 2, z, 0.24, height, 2);
      for (const y of [0.16, height - 0.21]) box('wood', walnut, side * (width - 0.14), y, z, 0.14, 0.22, 2);
    }
  }
  for (let z = near - 1; z > far - 1; z -= 2)
    for (let x = -width + 1; x < width; x += 2)
      box(ground, ground === 'wood' ? oak : 0xcbab85, x, -0.061, z, 2, 0.12, 2);
  const bar = s.connected && width === 2.6;
  const debate = s.connected && width === 6 && near === 3;
  if (bar || debate) {
    wallOpening(s,width,near,height,wall,bar?-.62:0);
    wallOpening(s,width,far,height,wall,bar?-.62:5.42);
  } else {
    if (far !== -12 && !(s.connected && near === -12)) box('plaster', wall, 0, height / 2, far, 2 * width, height, 0.22);
    if (near !== -12) box('plaster', wall, 0, height / 2, near, 2 * width, height, 0.22);
  }
  box('plain', wall, 0, height + 0.08, (near + far) / 2, 2 * width, 0.15, near - far);
}
function door(s, x, z) {
  const { box, put } = s;
  box('wood', walnut, x, 1.22, z, 1.51, 2.44, 0.14);
  box('wood', oak, x, 1.15, z + 0.082, 1.27, 2.28, 0.08);
  for (const y of [0.54, 1.65]) box('wood', walnut, x, y, z + 0.14, 1.04, 0.85, 0.033);
  put('ball', 'metal', brass, x + 0.43, 1.1, z + 0.23, 0.1, 0.1, 0.17);
}
function stool(s, x, z, y = 0.75) {
  const { cyl, shadow, box } = s;
  shadow(x, z, 0.94, 0.84);
  cyl('wood', oak, x, y, z, 0.45, 0.085, 0.45);
  cyl('plain', 0x642c27, x, y + 0.057, z, 0.41, 0.055, 0.41);
  for (const a of [-1, 1]) {
    for (const b of [-1, 1])
      cyl('metal', brass, x + a * 0.145, y / 2, z + b * 0.145, 0.035, y, 0.035, 0, 0, a * 0.088);
    box('metal', brass, x, 0.22, z + a * 0.145, 0.34, 0.027, 0.027);
  }
}
function bottle(s, x, y, z, h, drink = false) {
  const { r, cyl, put, box, high } = s,
    w = h * (0.29 + r() * 0.19);
  const colors = [0x48d9de, 0xc74768, 0xfa8733, 0x61d6a3, 0xa77fec, 0xe5d275];
  const color = colors[Math.floor(r() * colors.length)];
  cyl('liquid', color, x, y + h * 0.27, z, w * 0.93, h * 0.53, w * 0.93);
  if (high || drink) cyl('glass', 0xb7efff, x, y + h * 0.32, z, w, h * 0.64, w);
  put('taper', 'glass', 0xc4ebff, x, y + h * 0.7, z, w, h * 0.17, w);
  cyl('glass', 0xe9f7ff, x, y + h * 0.86, z, w * 0.42, h * 0.23, w * 0.42);
  cyl('metal', brass, x, y + h * 0.988, z, w * 0.49, h * 0.075, w * 0.49);
  box('lit', 0xa9ddff, x - w * 0.46, y + h * 0.39, z + w * 0.17, 0.008, h * 0.37, 0.009);
  if (!drink && r() < 0.67) cyl('plain', 0xf2ce92, x, y + h * 0.29, z, w * 1.02, h * 0.19, w * 1.02);
}
function bar(s, blocks) {
  const { box, cyl, light, put, r, scene } = s;
  const env = new T.WebGLCubeRenderTarget(s.high ? 256 : 64);
  const probe = new T.CubeCamera(0.05, 22, env);
  probe.position.set(0.5, 1.6, -3);
  scene.userData.prepare = (renderer) => {
    probe.update(renderer, scene);
    scene.traverse((o) => {
      if (o.material?.isMeshStandardMaterial && o.material.transparent) {
        o.material.envMap = env.texture;
        o.material.envMapIntensity = 2.7;
        o.material.needsUpdate = true;
      }
    });
  };
  scene.userData.release = () => env.dispose();
  room(s, 2.6, 3, -15, 3.8, 0x633525);
  box('sky', 0xffffff, 0, 3.77, -6, 5.1, 0.04, 18);
  if (!s.connected) door(s, 0, -14.77);
  for (const a of [-1, 1]) {
    const x = a * 2.17;
    for (let i = 0; i < 7; i++) {
      const z = 0.44 - i * 2.14;
      box('wood', oak, x + a * 0.22, 1.76, z, 0.16, 3.51, 0.12);
      box('wood', walnut, x, 0.5, z - 0.95, 0.69, 1, 2.14);
      box('wood', oak, x, 1, z - 0.95, 0.79, 0.1, 2.14);
      if (a === -1 && i % 2 === 0) {
        box('wood', brass, x, 2.2, z - 0.94, 0.12, 1.78, 1.24);
        box('poster', 0xffffff, x + 0.08, 2.2, z - 0.94, 0.035, 1.63, 1.12);
        continue;
      }
      for (let j = 0; j < 4; j++) {
        const y = 1.04 + j * 0.56;
        box('wood', oak, x, y, z - 0.99, 0.54, 0.064, 2.08);
        box('lit', j % 2 ? 0x749fb9 : 0x9d6fb1, x + a * 0.18, y + 0.105, z - 0.99, 0.02, 0.08, 1.92);
        for (let b = 0; b < 10; b++)
          bottle(s, x - a * r() * 0.14, y + 0.032, z - 0.12 - b * 0.194, 0.22 + r() * 0.264);
      }
    }
    box('wood', walnut, x, 3.39, -6, 0.64, 0.19, 17.9);
  }
  blocks.push([0.46, 2.55, -13.13, 0.31], [-3, -1.46, -14, 1]);
  for (let j = 0; j < 7; j++) {
    const z = -0.88 - j * 1.73;
    box('wood', walnut, 1.24, 0.52, z, 0.77, 1.04, 1.73);
    box('wood', oak, 1.24, 1.09, z, 1.09, 0.132, 1.73);
    box('metal', brass, 0.7, 1.05, z, 0.027, 0.032, 1.73);
    box('wood', oak, 0.837, 0.56, z, 0.055, 0.71, 1.4);
    stool(s, 0.29, z - 0.54);
    blocks.push([-0.16, 0.78, z - 0.97, z - 0.14]);
    for (let i = 0; i < 4; i++) bottle(s, 1.43, 1.16, z - 0.56 + i * 0.32, 0.3 + r() * 0.3, true);
    cyl('metal', brass, 0.98, 3.23, z, 0.022, 1.13, 0.022);
    put('taper', 'metal', brass, 0.98, 2.71, z, 0.38, 0.19, 0.38);
    light(0.98, 2.49, z, 0xffb65e, j % 2 === 0 ? 5 : 0, 4, 0.174);
    if (j % 2 === 0) {
      const l = new T.PointLight(j === 2 ? 0xb536ff : 0x438bff, 9, 5);
      l.position.set(-0.72, 2.3, z);
      scene.add(l);
    }
  }
  for (let i = 0; i < 3; i++)
    cyl('liquid', [0x9e325a, 0xffab42, 0x52dcf2][i], 0.89, 1.21 + i * 0.079, -1, 0.155, 0.08, 0.155);
  cyl('glass', 0xffffff, 0.89, 1.305, -1, 0.16, 0.29, 0.16);
  cyl('plain', 0xe2846a, 0.89, 1.37, -1, 0.011, 0.4, 0.011, 0, 0, 0.25);
}
function backstage(s, blocks) {
  const { box, cyl, put, light, scene, r } = s;
  room(s, 6, -12, -20, 4.2, 0xe1c496, 'tile');
  if(s.connected) wallOpening(s,6,-19,4.2,0xe1c496,-3.5);
  else box('plaster', 0xe1c496, 0, 2.1, -19, 12, 4.2, 0.22);
  box('curtain', 0x861523, 0, 5.48, -12, 14, 3.28, 0.25);
  if(!s.connected) door(s, -3.5, -18.76);
  for (let i = 0; i < 13; i++) {
    const x = -5.14 + i * 0.84;
    box('wood', i % 2 ? oak : walnut, x, 3.23, -18.81, 0.68 + (i % 2) * 0.15, 0.92 + (i % 3) * 0.15, 0.05);
    box(
      i % 3 ? 'poster' : 'wood',
      [0xb89758, 0xffeabd, 0xaa7f56, 0xd69686][i % 4],
      x,
      3.23,
      -18.77,
      0.61 + (i % 2) * 0.15,
      0.85 + (i % 3) * 0.15,
      0.04,
    );
  }
  for (let i = 0; i < 4; i++) {
    const x = -1.64 + i * 1.82,
      z = -18.18;
    blocks.push([x - 0.92, x + 0.92, -19, -17.55], [x - 0.46, x + 0.46, -17.66, -16.75]);
    box('wood', walnut, x, 0.828, z, 1.83, 0.095, 0.98);
    for (const a of [-1, 1]) {
      box('wood', oak, x + a * 0.81, 0.405, z, 0.12, 0.81, 0.89);
      box('wood', walnut, x + a * 0.52, 0.63, z, 0.49, 0.29, 0.84);
      put('ball', 'metal', brass, x + a * 0.52, 0.63, z + 0.45, 0.083, 0.08, 0.08);
    }
    box('wood', walnut, x, 1.69, z - 0.56, 1.79, 1.68, 0.18);
    box('metal', brass, x, 1.69, z - 0.45, 1.47, 1.48, 0.04);
    box('plain', 0x393132, x, 1.69, z - 0.41, 1.39, 1.38, 0.05);
    for (const a of [-1, 1])
      for (let j = 0; j < 5; j++) light(x + a * 0.757, 1.11 + j * 0.29, z - 0.375, 0xffbc68, 0, 0, 0.09);
    for (let j = -2; j <= 2; j++) light(x + j * 0.306, 2.44, z - 0.37, 0xffbf74, j === 0 ? 4 : 0, 3, 0.088);
    stool(s, x, -17.24, 0.47);
    for (let b = 0; b < 5; b++)
      bottle(s, x - 0.67 + b * 0.106, 0.887, z - 0.12 + r() * 0.23, 0.104 + r() * 0.136);
    for (let j = 0; j < 3; j++)
      cyl('plain', j % 2 ? 0x995855 : 0xe9bd97, x + 0.42, 0.91 + 0.043 * j, z, 0.14, 0.043, 0.14);
    box('poster', 0xf7e6c1, x + 0.18, 0.881, z + 0.23, 0.265, 0.006, 0.32, 0, r(), 0);
  }
  cyl('plain', 0x93ebb7, 0.11, 0.918, -17.89, 0.057, 0.226, 0.057, 0, 0, 1.57);
  put('ball', 'metal', 0xb3e8bc, 0.245, 0.931, -17.89, 0.093, 0.093, 0.093);
  for (const x of [-4, 0, 4]) {
    cyl('metal', brass, x, 3.72, -15, 0.03, 0.92, 0.03);
    put('taper', 'metal', brass, x, 3.29, -15, 0.65, 0.31, 0.65);
    light(x, 3.11, -15, 0xffd297, 10, 6, 0.192);
  }
  // Doorway through the upstage partition. Both spaces share one floor.
  for (const sign of [-1, 1]) {
    box('plaster', 0xe7bc91, sign * 3.59, 2, -12, 4.83, 4, 0.28);
    blocks.push(sign > 0 ? [0.94, 8, -12.35, -11.65] : [-8, -0.94, -12.35, -11.65]);
    box('wood', oak, sign * 1.16, 1.43, -12, 0.13, 2.86, 0.41);
  }
  box('wood', oak, 0, 3.41, -12, 2.32, 1.2, 0.41);
  // A fixed reflection study, updated once per load.
  const target = new T.WebGLCubeRenderTarget(s.high ? 256 : 96);
  const probe = new T.CubeCamera(0.08, 18, target);
  probe.position.set(0.1, 1.67, -18.49);
  scene.add(probe);
  const mirror = new T.MeshBasicMaterial({ envMap: target.texture, color: 0xb09b83 });
  const panes = [];
  for (let i = 0; i < 4; i++) {
    const pane = new T.Mesh(new T.PlaneGeometry(1.38, 1.37), mirror);
    pane.position.set(-1.64 + i * 1.82, 1.69, -18.54);
    pane.visible = false;
    scene.add(pane);
    panes.push(pane);
  }
  scene.userData.prepare = (renderer) => {
    probe.update(renderer, scene);
    panes.forEach((p) => (p.visible = true));
  };
  scene.userData.release = () => target.dispose();
}
function hall(s, debate, blocks) {
  const { box, cyl, put, light, scene } = s;
  room(s, debate ? 6 : 7, 3, debate ? -15 : -12, 7, debate ? 0xd7ceaf : 0x88452b);
  for (const side of [-1, 1]) {
    for (let j = 0; j < 5; j++) {
      const z = 1 - j * 3,
        x = (debate ? 5.8 : 6.72) * side;
      box('wood', oak, x, 3, z, 0.29, 6, 0.32);
      if (debate) {
        box('lit', 0xfff3de, x, 3.27, z - 1.5, 0.11, 3.6, 2.36);
        for (const q of [-1, 0, 1])
          box('wood', oak, x - side * 0.1, 3.27, z - 1.5 + q * 0.86, 0.11, 3.6, 0.059);
        box('wood', oak, x - side * 0.12, 3.27, z - 1.5, 0.11, 0.08, 2.42);
      } else light(x - side * 0.36, 2.82, z, 0xffac57, 4, 5, 0.25);
    }
    for (let j = 0; j < 6; j++) {
      const z = 0.2 - j * 1.18;
      blocks.push(side > 0 ? [0.61, 4.83, z - 0.58, z + 0.61] : [-4.83, -0.61, z - 0.58, z + 0.61]);
      for (let i = 0; i < 5; i++) {
        const x = side * (1.2 + i * 0.804),
          color = debate ? 0x396174 : 0xd34443;
        box('velvet', color, x, 0.55, z, 0.68, 0.18, 0.54);
        box('velvet', color, x, 0.84, z + 0.265, 0.67, 0.79, 0.141, 0.112);
        for (const a of [-1, 1]) {
          box('wood', oak, x + 0.35 * a, 0.38, z, 0.08, 0.76, 0.55);
          box('wood', walnut, x + 0.35 * a, 0.77, z, 0.112, 0.063, 0.61);
        }
        s.shadow(x, z, 1.15, 1);
      }
    }
  }
  if (debate) {
    for (const x of [-3, 0, 3]) {
      const z = x === 0 ? -9.4 : -11.56,
        w = x === 0 ? 1.02 : 3.84;
      box('wood', walnut, x, 0.56, z, w, 1.12, 0.74);
      box('wood', oak, x, 1.15, z, w + 0.11, 0.08, 0.9);
      blocks.push([x - w / 2 - 0.25, x + w / 2 + 0.25, z - 0.69, z + 0.69]);
      for (let i = x ? -1 : 0; i <= (x ? 1 : 0); i++) {
        cyl('metal', 0x555555, x + i, 1.34, z, 0.026, 0.32, 0.026, 0.38);
        put('ball', 'plain', 0x262626, x + i, 1.49, z + 0.06, 0.085, 0.086, 0.157);
        if (x) stool(s, x + i, z - 0.88, 0.5);
      }
    }
    for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const x = side * 3 + (i - 1) * 1.11;
        box('plain', 0xffffe6, x, 1.197, -11.35, 0.31, 0.012, 0.24, 0, 0.14);
        box('wood', oak, x, 1.32, -11.2, 0.46, 0.21, 0.06);
        blocks.push([x - 0.51, x + 0.51, -12.91, -12.12]);
      }
    }
    box('wood', oak, 0, 3.5, -14.75, 8, 3.6, 0.21);
    box('plain', 0x345450, 0, 3.5, -14.59, 7.7, 3.3, 0.1);
    light(0, 5, -9, 0xffeed6, 45, 13, 0.42);
  } else {
    for (const a of [-1, 1]) {
      box('curtain', 0xff2544, 5.24 * a, 3.12, -7.76, 3.16, 6.24, 0.5);
      blocks.push(a > 0 ? [3.31, 7, -8.3, -7.19] : [-7, -3.31, -8.3, -7.19]);
      for (let j = 0; j < 9; j++) cyl('curtain', 0xbc1929, a * (3.82 + j * 0.341), 3, -7.44, 0.42, 6, 0.42);
      const x = a * 2.68;
      box('wood', oak, x, 0.52, -10, 2.05, 1.04, 1);
      blocks.push([x - 1.29, x + 1.29, -10.77, -9.23]);
      for (const sign of [-1, 1]) box('wood', walnut, x + sign * 0.93, 1.45, -10, 0.088, 2.9, 0.1);
      for (let j = 0; j < 10; j++)
        box('plain', j % 2 ? 0xf0572e : 0xffdb83, x - 0.99 + j * 0.22, 2.51, -10, 0.222, 0.15, 1.58, -0.31);
      for (let j = 0; j < 12; j++)
        put(
          'ball',
          'plain',
          j % 2 ? 0xf8612e : 0xffb135,
          x - 0.84 + j * 0.148,
          1.145,
          -9.85,
          0.15,
          0.185,
          0.18,
        );
      const spot = new T.SpotLight(0xffcd88, 145, 16, 0.53, 0.62);
      spot.position.set(a * 2.6, 5.75, -5.2);
      spot.target.position.set(-a, 0, -9.3);
      spot.castShadow = s.high;
      scene.add(spot, spot.target);
      light(a * 2.6, 5.75, -5.2, 0xffbc76, 0, 0, 0.27);
    }
    for (const x of [-4, 0, 4]) {
      const fill = new T.PointLight(0xffad63, 13, 9);
      fill.position.set(x, 3.45, -4.7);
      scene.add(fill);
    }
    for (let j = 0; j < 25; j++) {
      const x = (j - 12) * 0.48;
      put('ball', 'curtain', 0xd32938, x, 4.98 + 0.39 * Math.cos(x * 1.47), -7.13, 1.17, 1.28, 0.48);
      put('ball', 'metal', brass, x, 4.38 + 0.39 * Math.cos(x * 1.47), -7.13, 0.17, 0.17, 0.17);
    }
    box('curtain', 0xbc1929, 0, 5.67, -7.53, 13, 1.82, 0.563);
    cyl('metal', brass, 0, 0.034, -9.35, 2.68, 0.06, 2.68);
    cyl('wood', oak, 0, 0.073, -9.35, 2.5, 0.03, 2.5);
  }
}
export function interior(s, id, blocks) {
  if (id === 'bar') return bar(s, blocks);
  hall(s, id === 'debate', blocks);
  if (id !== 'debate') backstage(s, blocks);
}
