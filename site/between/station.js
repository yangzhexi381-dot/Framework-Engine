import * as T from './vendor/three.module.min.js';

// North is Platform 01. Decorative structures fit the existing 10 m by 13 m
// room; the south and west gate boundaries remain owned by network.js.
export const stationFixtures = {
  benches: [[3.77, -12.15], [3.77, -15.4], [-3.82, -11.5]],
  desk: [-3.87, -19.15],
  rails: [-23.32, -24.87],
  platform: -21.25
};

// Faces sit on the concourse side of the brick piers, not at the glazing.
// Keep the route board clear of both the benches and the Platform Zero gate.
export const stationSigns = Object.freeze({
  worldHall: Object.freeze({ x: -4.30, y: 2.20, z: -19.26, rotation: Math.PI / 2, width: 2.34 }),
  directory: Object.freeze({ x: 4.27, y: 2.22, z: -16.55, rotation: -Math.PI / 2, width: 3.48 })
});

export function buildStation({ box, shape, material, panel, sign, blocked, textures }) {
  const iron = 0x334b49;
  const oxidized = 0x45615c;
  const brass = 0xbe9459;
  const oak = 0x825238;
  const ivory = 0xcac3ae;
  const brick = 0x88665a;
  const milk = new T.MeshBasicMaterial({ color: 0xffdb9d, toneMapped: false });
  const unit = new T.BoxGeometry(1, 1, 1);
  function beam(a, b, width, color, depth = width) {
    const delta = new T.Vector3().subVectors(b, a);
    const mid = a.clone().addScaledVector(delta, .5);
    const mesh = box(mid.x, mid.y, mid.z, delta.length(), width, depth, color);
    mesh.quaternion.setFromUnitVectors(new T.Vector3(1, 0, 0), delta.normalize());
  }
  function paint(w, h, draw) {
    const art = document.createElement('canvas');
    art.width = w; art.height = h;
    draw(art.getContext('2d'), w, h);
    return art;
  }
  function stone() {
    let seed = 908;
    const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
    const art = paint(1024, 1024, (ctx) => {
      ctx.scale(4,4);
      ctx.fillStyle = '#776d5e'; ctx.fillRect(0, 0, 256, 256);
      for (let row = 0; row < 4; row++) for (let col = -1; col < 4; col++) {
        const x = 64 * col + (row % 2) * 32;
        const y = row * 64;
        const light = 66 + random() * 10;
        ctx.fillStyle = 'hsl(37 12% ' + light + '%)';
        ctx.fillRect(x + 1, y + 1, 62, 62);
        ctx.fillStyle = '#fff1';
        ctx.fillRect(x + 1, y + 1, 62, 2);
      }
      for (let i = 0; i < 1700; i++) {
        ctx.fillStyle = i % 2 ? '#735d421a' : '#ffffff23';
        ctx.fillRect(random() * 256, random() * 256, 1 + 4 * random(), 1 + 2 * random());
      }
    });
    const texture = new T.CanvasTexture(art);
    texture.anisotropy=4;
    texture.colorSpace = T.SRGBColorSpace;
    texture.wrapS = texture.wrapT = T.RepeatWrapping;
    texture.repeat.set(4, 5);
    textures.push(texture);
    return new T.MeshStandardMaterial({color:0xe0d7c4,map:texture,bumpMap:texture,bumpScale:.014,roughness:.57});
  }
  function pierMasonry() {
    const courses=40,width=256,height=1280,row=height/courses;
    const draw=(relief)=>paint(width,height,(ctx)=>{
      ctx.fillStyle=relief?'#6c6c6c':'#6f6155';
      ctx.fillRect(0,0,width,height);
      let seed=398213;
      const rng=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
      for(let r=0;r<courses;r++){
        const y=r*row;
        for(let col=-1;col<2;col++){
          const x=col*128+(r%2)*64, hue=11+rng()*12,sat=17+rng()*12,l=29+rng()*11;
          ctx.fillStyle=relief?'#b7b7b7':`hsl(${hue} ${sat}% ${l}%)`;
          ctx.fillRect(x+1,y+2,126,row-3);
          ctx.fillStyle=relief?'#d4d4d4':'#ceab9039';
          ctx.fillRect(x+3,y+3,122,relief?row-6:2);
        }
      }
      for(let i=0;i<6500;i++){
        const x=rng()*width,y=rng()*height;
        if((y%row)<3||y%row>row-2)continue;
        ctx.fillStyle=i%2?'#15141328':'#d8cbc61c';
        ctx.fillRect(x,y,1+rng()*3,1+rng()*2);
      }
    });
    const map=new T.CanvasTexture(draw(false));
    const bumpMap=new T.CanvasTexture(draw(true));
    map.colorSpace=T.SRGBColorSpace;map.anisotropy=bumpMap.anisotropy=4;
    textures.push(map,bumpMap);
    return new T.MeshStandardMaterial({color:0xffffff,map,bumpMap,bumpScale:.012,roughness:.86});
  }
  const pier=pierMasonry();
  const floor = shape(new T.PlaneGeometry(9.98, 12.98), stone(), 0, .004, -15.5);
  floor.rotation.x = -Math.PI / 2;
  // Thin inlays form a T: follow the west entrance under the clock, then north.
  for (const x of [-.82, .82]) box(x, .012, -17.24, .035, .012, 8.25, brass);
  for (const z of [-16.29, -14.71]) box(-2.9, .012, z, 4.14, .012, .034, brass);
  box(0, .011, stationFixtures.platform, 9.67, .014, .48, 0xa99b79);
  for (let i = -4.55; i < 4.6; i += .21) box(i, .023, stationFixtures.platform, .092, .018, .22, brass);

  const count = 12;
  const point = (i, z, up = 0) => {
    const angle = Math.PI * i / count;
    return new T.Vector3(-4.99 * Math.cos(angle), 4.8 + 2.11 * Math.sin(angle) + up, z);
  };
  const vertices = [];
  const tint = [];
  const color = new T.Color();
  const ribs = [-22, -18.75, -15.5, -12.25, -9];
  for (const z of ribs) {
    for (let i = 0; i < count; i++) beam(point(i, z), point(i + 1, z), .12, iron, .18);
    if (z > -22 && z < -9) {
      box(0, 4.95, z, 9.84, .08, .11, iron);
      for (const sign of [-1, 1]) {
        beam(new T.Vector3(sign * 3.1, 4.93, z), new T.Vector3(sign * 2.48, 6.55, z), .055, oxidized);
        beam(new T.Vector3(0, 4.93, z), new T.Vector3(sign * 2.48, 6.55, z), .055, oxidized);
      }
    }
  }
  for (let i = 0; i <= count; i++) {
    const p = point(i, -15.5, .09);
    box(p.x, p.y, p.z, i % 3 === 0 ? .085 : .045, .072, 13, oxidized);
    if (i === count) continue;
    for (let j = 0; j < ribs.length - 1; j++) {
      const a = point(i, ribs[j], .12), b = point(i + 1, ribs[j], .12);
      const c = point(i + 1, ribs[j + 1], .12), d = point(i, ribs[j + 1], .12);
      color.setHex([0xa9bdb9, 0xc7d0c0, 0x8cabaa, 0xc4d8d3][(i + j * 3) % 4]);
      for (const p of [a, b, c, a, c, d]) {
        vertices.push(p.x, p.y, p.z);
        tint.push(color.r, color.g, color.b);
      }
    }
  }
  const roof = new T.BufferGeometry();
  roof.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  roof.setAttribute('color', new T.Float32BufferAttribute(tint, 3));
  const roofMaterial = new T.MeshBasicMaterial({
    vertexColors: true, side: T.DoubleSide, transparent: true, opacity: .29, depthWrite: false
  });
  shape(roof, roofMaterial, 0, 0, 0);
  // The two arched end walls have an open fanlight under the steel silhouette.
  for (const z of [-22, -9]) for (let i = 1; i < count; i++) {
    const p = point(i, z);
    box(p.x, (p.y + 4.81) / 2, z, .065, p.y - 4.8, .075, iron);
  }

  // Stone bases, brick piers and iron capitals. None encroaches on a gate.
  for (const [x, positions] of [[-4.79, [-20.7, -18.36, -12.69, -9.52]],
    [4.79, [-20.7, -17.91, -14.62, -11.32, -9.52]]]) {
    for (const z of positions) {
      const column=shape(unit,pier,x,2.4,z);
      column.scale.set(.31,4.8,.5);column.castShadow=true;
      for (const y of [.18, 1.05, 3.66, 4.55]) box(x, y, z, .39, .14, .61, ivory);
      box(x, 4.8, z, .41, .19, .69, iron);
      blocked.push([x - .23, x + .23, z - .27, z + .27]);
    }
  }
  // The west arch stands proud of the brick even when viewed from the street.
  const arch = (x, from, to, y, rise) => {
    const at = (i) => new T.Vector3(x, y + Math.sin(Math.PI * i / 12) * rise,
      (from + to) / 2 - Math.cos(Math.PI * i / 12) * (to - from) / 2);
    for (let i = 0; i < 12; i++) beam(at(i), at(i + 1), .22, i % 4 === 0 ? brass : ivory, .36);
  };
  arch(-5.13, -17.94, -13.06, 3.81, .82);
  arch(-4.87, -17.94, -13.06, 3.81, .82);
  for (const z of [-17.95, -13.05]) {
    box(-5.15, 1.9, z, .38, 3.79, .26, ivory);
    box(-5.2, .21, z, .49, .42, .34, brick);
  }

  for (const [x, z] of stationFixtures.benches) {
    const wallSide = x > 0 ? 1 : -1;
    for (const offset of [-.14, 0, .14]) {
      box(x + offset, .48, z, .12, .07, 2.02, oak);
    }
    for (const y of [.68, .84, 1]) box(x + wallSide * .23, y, z, .065, .115, 2.04, oak);
    for (const offset of [-.8, .8]) {
      box(x, .26, z + offset, .5, .47, .082, iron);
      box(x + wallSide * .23, .75, z + offset, .09, .55, .086, iron);
      box(x, .74, z + offset, .48, .055, .075, brass);
    }
    blocked.push([x - .34, x + .34, z - 1.05, z + 1.05]);
  }

  const [dx, dz] = stationFixtures.desk;
  box(dx, .55, dz, .79, 1.1, 1.56, oak);
  box(dx, 1.12, dz, .96, .11, 1.77, iron);
  for (const z of [dz - .56, dz, dz + .56]) box(dx + .405, .64, z, .04, .03, .16, brass);
  box(dx, 1.23, dz - .25, .35, .13, .38, 0x657064);
  box(dx + .07, 1.183, dz + .35, .37, .012, .27, 0xe2cea8);
  blocked.push([dx - .55, dx + .55, dz - .97, dz + .97]);

  // Brackets anchor the signs to their bays without moving the piers or benches.
  const hall = stationSigns.worldHall;
  box(hall.x - .07, hall.y, hall.z, .10, hall.width * .3 + .06, hall.width + .06, brass);
  for (const offset of [-.78, .78]) box(-4.66, hall.y, hall.z + offset, .56, .12, .12, iron);
  const route = stationSigns.directory;
  box(route.x + .08, route.y, route.z, .12, route.width * 448 / 768 + .08, route.width + .09, brass);
  for (const offset of [-1.19, 1.19]) box(4.64, route.y - .52, route.z + offset, .58, .14, .14, iron);

  const clock = paint(256, 256, (ctx) => {
    const circle = (r, fill) => {
      ctx.beginPath(); ctx.arc(128, 128, r, 0, Math.PI * 2); ctx.fillStyle = fill; ctx.fill();
    };
    ctx.fillStyle = '#30433d'; ctx.fillRect(0, 0, 256, 256);
    circle(125, '#30433d'); circle(113, '#b38c54'); circle(107, '#f1dfbc');
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '23px Georgia'; ctx.fillStyle = '#3d3930';
    for (let i = 1; i <= 12; i++) {
      const a = i * Math.PI / 6;
      ctx.fillText(String(i), 128 + 82 * Math.sin(a), 128 - 82 * Math.cos(a));
    }
    ctx.strokeStyle = '#333d37'; ctx.lineCap = 'round';
    for (const [x, y, w] of [[100, 151, 7], [160, 79, 4]]) {
      ctx.beginPath(); ctx.moveTo(128, 128); ctx.lineTo(x, y); ctx.lineWidth = w; ctx.stroke();
    }
    circle(6, '#9b6039');
  });
  // A circular case extends visibly from both sides of the concourse beam.
  const disc = new T.CylinderGeometry(.49, .49, .19, 32);
  shape(disc, material(iron), 0, 3.78, -17.15).rotation.x = Math.PI / 2;
  for (const [z, rotation] of [[-17.041, 0], [-17.259, Math.PI]]) {
    // Panel is opaque by design; a brass square bezel frames the round dial.
    box(0, 3.78, z, 1.045, 1.045, .024, brass);
    panel(clock, 0, 3.78, z + (rotation ? -.019 : .019), 1.02, rotation);
  }
  box(0, 4.55, -17.15, .083, .52, .096, iron);
  box(0, 4.87, -17.15, 9.65, .11, .15, iron);

  const pendants = [];
  for (const z of [-12.15, -15.5, -19.15, -21.56]) for (const x of [-2.9, 2.9]) {
    box(x, 4.45, z, .062, .85, .062, iron);
    box(x, 4.02, z, .62, .11, .32, iron);
    shape(unit, milk, x, 3.95, z).scale.set(.46, .062, .24);
    pendants.push([x, z, .46, .24]);
  }

  // A second canopy reads as the rail edge, beyond the walkable glazing.
  for (const x of [-4.78, -2.8, 2.8, 4.78]) {
    box(x, 1.51, -21.86, .09, 3.02, .13, iron);
    box(x, 2.96, -23.4, .105, .13, 3.1, iron);
  }
  box(0, 3.05, -23.36, 10, .16, 3.05, oxidized);
  for (const z of stationFixtures.rails) box(0, -.12, z, 26, .085, .074, 0x485557);
  for (let x = -12.4; x < 13; x += .6) box(x, -.175, -24.1, .19, .06, 2.28, oak);
  box(0, -.265, -24.1, 27, .16, 2.85, 0x6a6e63);
  // Far platform and service buildings give the view across the railway a
  // second and third plane. They are set dressing, never navigation targets.
  box(1, -.028, -27.27, 21.5, .22, 2.92, 0x8b8c78);
  box(1, .077, -25.85, 21.5, .06, .15, 0xc7ac7d);
  for (const x of [-9.3, -5.1, -.9, 3.3, 7.5, 11.7]) {
    box(x, 1.45, -28.32, .095, 2.92, .095, oxidized);
    beam(new T.Vector3(x, 2.35, -28.32), new T.Vector3(x, 2.88, -27.68), .068, oxidized);
  }
  box(1.2, 2.96, -27.96, 21.6, .13, 2.28, 0x50615a).rotation.x = -.061;
  for (const [x, z, w, h, d, shade] of [
    [-9.8, -35.4, 7.7, 4.22, 4, 0x8d796a],
    [-2.05, -37.7, 7.1, 5.3, 5.5, 0x907e70],
    [5.6, -35.77, 6.1, 4.4, 4.5, 0x776e63],
    [11.85, -37.3, 5.6, 5.7, 3.8, 0x9a8371]
  ]) {
    const facade = z + d / 2;
    box(x, h / 2, z, w, h, d, shade);
    box(x, .28, facade+.015, w, .56, .05, 0x77796b);
    box(x, h-.39, facade+.034, w, .12, .085, 0xa79680);
    box(x, h+.09, z, w+.24, .2, d+.3, 0x5b665a);
    for (let offset = -w/2 + .78; offset < w/2 - .5; offset += 1.19) {
      box(x+offset, h*.63, facade+.035, .64, 1.16, .075, 0x424c46);
      box(x+offset, h*.63, facade+.08, .045, 1.12, .035, 0x9b8d76);
      box(x+offset, h*.63-.62, facade+.075, .76, .08, .17, 0xb0a08c);
    }
  }
  // Paired signal lights anchor the otherwise fog-softened track direction.
  for (const x of [-11.5, 11.5]) {
    box(x, 1.2, -24.45, .15, 2.4, .16, iron);
    box(x, 2.27, -24.45, .38, .56, .26, iron);
    shape(unit, milk, x, 2.38, -24.28).scale.set(.114, .114, .04);
  }
  box(0, 2.72, -21.82, 4.3, 1.28, .18, iron);
  sign({ x: 0, y: 2.72, z: -21.71, width: 4.15, title: 'Valley Platform',
    english: 'Transfer to Lightbound', marker: 'PLATFORM TRANSFER', target: 'valley', station: true });
  sign({ x: -2.65, y: 2.69, z: -12.9, width: 1.86, title: 'Waiting Hall', english: 'Central Station', station: true });
  return { floor, pendants, ribs };
}
