import * as T from '../vendor/three.module.min.js';
import { studio } from './art.js?v=materials3';

export const bend = (z) => 0.74 * Math.sin(z * 0.31);
export const fork = (z) => Math.min(3.7, Math.max(0, (-z - 27) * 0.36));

// Reflect the actual street from below the pavement. Break up the reflection
// with two scales of stone noise so mortar and dry islands remain visible.
export function reflector(s, renderer, camera) {
  const { scene, texture, high } = s;
  const target = new T.WebGLRenderTarget(high ? 640 : 256, high ? 480 : 192);
  const mirror = camera.clone(),
    rock = texture('stone');
  const mat = new T.ShaderMaterial({
    uniforms: { stone: { value: rock }, reflection: { value: target.texture }, time: { value: 0 } },
    vertexShader: `varying vec3 pos; varying vec4 clip;
      void main(){pos=(modelMatrix*vec4(position,1.)).xyz;
        clip=projectionMatrix*viewMatrix*vec4(pos,1.);gl_Position=clip;}`,
    fragmentShader: `uniform sampler2D stone,reflection;uniform float time;
    varying vec3 pos; varying vec4 clip;
    void main(){
      vec2 p=pos.xz;vec2 uv=clip.xy/clip.w*.5+.5;
      float grain=texture2D(stone,p*.31).r;
      float wet=smoothstep(.15,.48,texture2D(stone,p*.132+.21).r);
      // In low quality a stationary view refreshes every .25 s. Keep the
      // travelling wave below half a cycle per refresh, and fade it out
      // below two pixels per cycle before wrapping the world-space cells.
      vec2 cell=p*.34;
      vec2 span=fwidth(cell);
      float resolved=1.-smoothstep(.014,.032,max(span.x,span.y));
      vec2 id=floor(cell);
      vec2 jitter=fract(mat2(.413,.783,.641,.257)*id)-.5;
      vec2 radial=fract(cell)-.5-jitter*.16;
      float radius=length(radial);
      float phase=fract(time*.26+dot(id,vec2(.618,.377)));
      float ripple=radius-phase*.4;
      float rings=sin(ripple*96.)*exp(-abs(ripple)*35.)*resolved
          *smoothstep(0.,.09,phase)*(1.-smoothstep(.62,1.,phase));
      vec2 slope=(mat3(viewMatrix)*vec3(radial.x,0.,radial.y)).xy/max(radius,.02);
      uv.y=1.-uv.y;
      uv+=vec2(grain-.32,texture2D(stone,p*vec2(.8,4.)).r-.32)*vec2(.029,.091)
          +.004*vec2(slope.x,-slope.y)*rings;
      // Distorted rays near the border lose the reflected scene. Fade to
      // the local cool fill instead of stretching the last row of texels.
      vec2 margin=min(uv,1.-uv);
      float confidence=smoothstep(0.,.026,min(margin.x,margin.y));
      vec3 color=mix(vec3(.065,.087,.124),texture2D(reflection,uv).rgb,confidence);
      float grazing=pow(1.-clamp(abs(normalize(cameraPosition-pos).y),0.,1.),5.);
      color=color*(.14+wet*(.48+.3*grazing))*smoothstep(.02,.17,grain)+vec3(.087,.104,.12)*grain;
      if(pos.z < -27.){
        float edge=abs(abs(p.x)-min(3.7,(-p.y-27.)*.36));
        color*=1.-.94*smoothstep(1.86,2.14,edge);
        color+=vec3(.43,.235,.085)*exp(-abs(abs(p.x)-5.3)*1.45)*pow(.5+.5*cos((p.y+43.)*.6283),3.);
        color+=vec3(1.,.63,.32)*smoothstep(36.,100.,clip.w);
      }
      gl_FragColor=vec4(mix(color,vec3(.29,.265,.29),smoothstep(83.,135.,clip.w)),1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  });
  const floor = new T.Mesh(new T.PlaneGeometry(160, 320), mat);
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);
  return {
    dispose: () => {
      target.dispose();
      rock.dispose();
    },
    update(time) {
      mat.uniforms.time.value = time;
      floor.position.z = camera.position.z;
      const limit=high?(window.feCinema?.enabled?1536:896):320;
      const ratio=camera.aspect;
      target.setSize(Math.max(1,Math.round(limit*Math.min(1,ratio))),Math.max(1,Math.round(limit*Math.min(1,1/ratio))));
      mirror.copy(camera);
      mirror.position.y *= -1;
      mirror.rotation.x *= -1;
      floor.visible = false;
      renderer.setRenderTarget(target);
      renderer.render(scene, mirror);
      renderer.setRenderTarget(null);
      floor.visible = true;
    },
  };
}

function garden(s, x, z, side, tree) {
  const { put, cyl, r, high, shadow } = s;
  shadow(x, z, 1.65, 2);
  const H = tree ? 4 + r() * 1.7 : 0.35 + r() * 0.97;
  if (tree) cyl('brick', 0x49342b, x, H / 2, z, 0.185, H, 0.17, 0, 0, -side * 0.058);
  const count = tree ? 17 : 7;
  for (let b = 0; b < count; b++) {
    const a = r() * 6.28,
      L = (tree ? 1.5 : 0.56) * (0.45 + r()),
      y = H * (0.65 + r() * 0.32);
    const dx = Math.cos(a) * L,
      dz = Math.sin(a) * L;
    const base = x + (tree ? side * 0.05 * y : 0);
    put(
      'taper',
      'plain',
      tree ? 0x45352b : 0x465129,
      base + dx * 0.5,
      y + L * 0.29,
      z + dz * 0.5,
      0.038,
      L * 1.17,
      0.038,
      0,
      -a,
      -1.04,
    );
    for (let j = 0; j < (tree ? 34 : 16); j++) {
      const t = r(),
        u = 0.42 + t * 0.65;
      const lx = base + dx * u + (r() - 0.5) * L * 0.75,
        ly = y + L * (0.6 * u + r() * 0.38),
        lz = z + dz * u + (r() - 0.5) * L * 0.68;
      const len = 0.13 + r() * 0.24,
        spin = r() * 6.28,
        angle = r() * 1.45,
        col = [0x5b822b, 0x194d34, 0x338045, 0x91ac42, 0x294627][Math.floor(5 * r())];
      if (high || j % 2 === 0)
        put('leaf', 'plain', col, lx, ly, lz, len * 0.42, len, 0.085, angle, spin, angle);
    }
  }
}

export function alley(s, roads) {
  const { box, cyl, light, put, r, scene, high } = s;
  for (let i = s.connected && roads ? 9 : 0; i < 10; i++) {
    const z = 1.5 - i * 3;
    for (const side of [-1, 1]) {
      const x = bend(z) + side * 1.94,
        H = 6 + r() * 5;
      box('brick', side > 0 ? 0x95654b : 0x726652, x + side * 0.25, H / 2, z, 0.52, H, 3.03);
      box('stone', 0x574d49, x, 0.24, z, 0.2, 0.48, 3.05);
      box('stone', 0x928e7b, x - side * 0.34, 0.075, z, 0.66, 0.15, 3.03);
      cyl('metal', 0x574739, x - side * 0.14, 3, z + 1.35, 0.088, 6, 0.088);
      for (const y of [1.64, 4.48]) {
        box('wood', 0x674332, x - side * 0.04, y, z, 0.17, 1.84, 1.35);
        box('plain', 0x182739, x - side * 0.14, y, z, 0.05, 1.59, 1.1);
        for (let b = -2; b <= 2; b++)
          box('metal', 0x977964, x - side * 0.2, y, z + b * 0.25, 0.04, 1.6, 0.025);
        for (const b of [-0.81, 0, 0.81]) box('wood', 0x775138, x - side * 0.18, y + b, z, 0.18, 0.07, 1.32);
      }
      if (i % 3 === (side > 0 ? 1 : 2)) {
        const a = x - side * 0.49,
          t = z - 0.9,
          warm = side > 0 || i === 5;
        box('metal', 0x614532, x - side * 0.25, 2.67, t, 0.58, 0.055, 0.052);
        put('taper', 'metal', 0xa4783f, a, 2.61, t, 0.48, 0.17, 0.48);
        cyl('metal', 0x59432b, a, 2.24, t, 0.27, 0.06, 0.27);
        for (const j of [-1, 1]) cyl('metal', 0x59432b, a + j * 0.106, 2.4, t, 0.018, 0.32, 0.018);
        light(a, 2.4, t, warm ? 0xffa13c : 0xc2ffd9, warm ? 17 : 9, 6, 0.23);
      }
      for (let j = 0; j < 4; j++)
        garden(
          s,
          x - side * (0.23 + r() * 0.23),
          z - 1.3 + j * 0.76,
          side,
          j === 1 && i % 3 === (side > 0 ? 2 : 1),
        );
    }
  }
  if(!s.connected) box('brick', 0x886e5a, 0, 4, 3.3, 6, 8, 0.6);
  if (!roads) {
    if(s.connected) return;
    const glow = new T.Sprite(
      new T.SpriteMaterial({
        map: s.texture('glow'),
        color: 0xffd0a1,
        opacity: 0.89,
        transparent: true,
        fog: false,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    );
    glow.scale.set(13, 17, 1);
    glow.position.set(0, 2, -29);
    scene.add(glow);
    for (let i = -3; i <= 3; i++)
      light(i * 1.45, 1.65 + r() * 1.3, -29 - r() * 2, 0xffcc83, i === 0 ? 38 : 0, 8, 0.45);
    return;
  }
  const sky = new T.Mesh(
    new T.SphereGeometry(103, 48, 28),
    new T.MeshBasicMaterial({ map: s.texture('sky'), side: T.BackSide, fog: false, color: 0x62638b }),
  );
  scene.add(sky);
  // Each slab keeps its own geometry, but the stone fields and lamp sprite
  // are identical. Use the studio cache local to this road and its lifetime.
  const segments = [], roadMaps = {};
  for (let i = 0; i < 20; i++) {
    const group = new T.Group(),
      kit = studio(group, false, roadMaps);
    for (const side of [-1, 1]) {
      const x = side * 6;
      kit.cyl('metal', 0xc7a683, x, 1.86, 0, 0.101, 3.72, 0.101);
      kit.cyl('metal', 0xa98356, x, 0.36, 0, 0.24, 0.72, 0.24);
      kit.put('taper', 'metal', 0x977452, x, 4, 0, 0.65, 0.26, 0.65);
      kit.light(x, 3.69, 0, 0xffbf67, 0, 0, 0.39);
      for (const j of [-1, 1]) kit.box('stone', 0xcbb7a1, side * 3.7 + j * 2.16, 0.08, 0, 0.18, 0.16, 10);
      for (let j = 0; j < 8; j++)
        kit.put(
          'ball',
          'lit',
          0xffe0ac,
          x + side * (3 + r() * 13),
          r() ** 2 * 2,
          -5 + r() * 10,
          0.06,
          0.06,
          0.06,
        );
    }
    kit.box('plain', 0x151e2c, 0, 0.061, 0, 3, 0.12, 10);
    if(s.connected)for(const side of [-1,1])
      kit.box('stone',0x4c5264,side*3.7,-.034,0,4.43,.064,10);
    for (const side of [-1, 1]) {
      kit.box('plain', 0x172131, side * 25.98, 0.053, 0, 40, 0.106, 10);
      for (let j = 0; j < 24; j++) {
        kit.put(
          'leaf',
          'plain',
          0x586b43,
          side * r() * 1.5,
          0.17,
          r() * 10 - 5,
          0.21,
          0.48,
          0.11,
          r(),
          r() * 4,
          r(),
        );
        kit.put(
          'ball',
          'lit',
          j % 3 ? 0xffc580 : 0xfde5aa,
          side * (6.6 + r() * 14),
          0.37 + r() * 2.8,
          r() * 10 - 5,
          0.126,
          0.11,
          0.12,
        );
      }
    }
    kit.finish();
    scene.add(group);
    segments.push(group);
  }
  return (camera) => {
    sky.position.copy(camera.position);
    const fade = Math.min(1, Math.max(0, (-camera.position.z - 18) / 13));
    scene.fog.color.set(0x34446a).lerp(new T.Color(0xffd6a2), fade * 0.65);
    const start = Math.max(0, Math.floor((-camera.position.z - 38) / 10) - 9);
    // Associate each world slot with a fixed group. Crossing a 10 m boundary
    // recycles only the distant slab, even after a reversal or a saved jump.
    for (let i = 0; i < segments.length; i++) {
      const slot = start + i;
      segments[slot % segments.length].position.z = -43 - slot * 10;
    }
  };
}
