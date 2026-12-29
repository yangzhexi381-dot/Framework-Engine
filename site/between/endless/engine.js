import '../../cinema.js?v=5';
import * as T from '../vendor/three.module.min.js';
import { studio } from './art.js?v=materials3';
import { alley, bend, fork, reflector } from './rain.js?v=materials3';
import { work } from './work.js';
import { stickVector } from '../joystick.js';
import { lookAngles } from '../look.js';
import { motionBudget, motionRatio } from './motion-budget.js';

export function engine(canvas, stick) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: false });
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;
  const camera = new T.PerspectiveCamera(68, 1, 0.035, 130);
  let connected,
    notifyZone,
    lastZone,
    scene,
    water,
    animate,
    zone,
    high,
    heading,
    pitch,
    paused = true,
    last = 0,
    clock = 0,
    frozen = false;
  let previous = '',
    lastWater = 0;
  let keys = new Set(),
    axis = {},
    drag,
    thumb,
    blocks = [],
    frame;
  const clamp = T.MathUtils.clamp;
  const motion=motionBudget();
  const poseNow=()=>[camera.position.x,camera.position.z,heading,pitch];
  let sized;
  function reset() {
    heading = 0;
    pitch = zone === 'bar' ? 0.17 : -0.035;
  }
  function resize() {
    const rest=feCinema.ratio(renderer,innerWidth,innerHeight,Math.min(devicePixelRatio,high?1.8:.86),!high);
    const ratio=motionRatio(rest,innerWidth,innerHeight,high,feCinema.enabled,motion.moving);
    const size=[innerWidth,innerHeight,ratio].join(',');
    if(size===sized)return;
    sized=size;
    renderer.setPixelRatio(ratio);
    renderer.setSize(innerWidth, innerHeight, false);
    previous='';
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
  }
  function dispose() {
    connected?.dispose();
    connected = null;
    scene?.userData.release?.();
    water?.dispose();
    water = null;
    const resources = new Set();
    scene?.traverse((o) => {
      if (o.isInstancedMesh) resources.add(o);
      if (o.geometry) resources.add(o.geometry);
      if (o.material) {
        resources.add(o.material);
        if (o.material.map) resources.add(o.material.map);
      }
      if (o.shadow) resources.add(o.shadow);
    });
    resources.forEach((r) => r.dispose());
  }
  async function load(id, quality, pose) {
    pause(true);
    target = null;
    dispose();
    zone = id;
    high = quality;
    blocks = [];
    reset();
    scene = new T.Scene();
    const wet = id === 'alley' || id === 'roads';
    scene.background = new T.Color(work.scenes[id][4]);
    scene.fog = new T.Fog(scene.background, wet ? 8 : 14, id === 'roads' ? 86 : 36);
    scene.add(
      new T.HemisphereLight(
        wet ? 0xbcd4ff : 0xffeae1,
        wet ? 0x596973 : 0x997973,
        wet ? 0.81 : id === 'debate' ? 2.35 : 1.12,
      ),
    );
    renderer.shadowMap.enabled = high;
    renderer.shadowMap.type = T.PCFShadowMap;
    const s = studio(scene, high);
    if (wet) {
      animate = alley(s, id === 'roads');
      water = reflector(s, renderer, camera);
    } else {
      const { interior } = await import('./inside.js?v=materials3');
      animate = interior(s, id, blocks);
    }
    s.finish();
    scene.userData.prepare?.(renderer);
    camera.position.set(0, 1.57, id === 'theatre' ? -1 : id === 'backstage' ? -15 : 1);
    if (id === 'backstage') {
      camera.position.x = -1.95;
      heading = 0.07;
    }
    if (
      Array.isArray(pose) &&
      pose.every(Number.isFinite) &&
      pose.length === 4 &&
      allowed(pose[0], pose[1]) &&
      Math.abs(pose[3]) <= 1.48
    ) {
      camera.position.x = pose[0];
      camera.position.z = pose[1];
      heading = pose[2];
      pitch = pose[3];
    }
    motion.reset(poseNow());resize();
    draw();
  }
  async function loadConnected(quality, pose, zoneChanged, start) {
    pause(true);
    target = null;
    dispose();
    const { connectedWorld } = await import('./continuous.js?v=materials3');
    scene = new T.Scene();
    scene.add(new T.HemisphereLight(0xd9e6ff,0x7b625d,1.14));
    high = quality;
    zone = 'connected';
    lastZone = null;
    notifyZone = zoneChanged;
    reset();
    renderer.shadowMap.enabled = false;
    connected = connectedWorld(scene, high);
    const valid = pose?.length === 4 && pose.every(Number.isFinite) &&
      connected.allowed(pose[0],pose[1]) && Math.abs(pose[3])<=1.48;
    camera.position.set(valid?pose[0]:start[0],1.57,valid?pose[1]:start[1]);
    if(valid) [heading,pitch] = pose.slice(2);
    motion.reset(poseNow());resize();
    draw();
  }
  function allowed(x, z) {
    if(connected) return connected.allowed(x,z);
    if (water) {
      if (z > 2.45 || (zone === 'alley' && z < -25)) return false;
      if (z > -27) return Math.abs(x - bend(z)) < 0.99;
      return Math.abs(Math.abs(x) - fork(z)) < 1.89;
    }
    const half = zone === 'bar' ? 2.17 : zone === 'debate' ? 5.7 : z < -12 ? 5.6 : 6.5;
    return (
      Math.abs(x) < half &&
      z < 2.52 &&
      z > (zone === 'bar' ? -13.5 : zone === 'debate' ? -14.55 : -18.5) &&
      !blocks.some(([a, b, c, d]) => x > a && x < b && z > c && z < d)
    );
  }
  function draw(force = true) {
    const signature = [...camera.position, heading, pitch, camera.fov, innerWidth, innerHeight].join(',');
    if (!force && previous === signature && (!water || frozen || clock - lastWater < (high ? 0.12 : 0.25)))
      return;
    previous = signature;
    lastWater = clock;
    camera.rotation.set(pitch, -heading, 0, 'YXZ');
    if(connected) {
      connected.draw(camera,renderer);
      const current=connected.at(camera.position.z);
      if(lastZone!==current.id) { lastZone=current.id; notifyZone?.(current); }
    } else {
      animate?.(camera, clock);
      water?.update(clock);
    }
    feCinema.finish(T,renderer,scene,zone,resize);
    renderer.render(scene, camera);
  }
  let target = null;
  function loop(now) {
    if (paused || document.hidden) return;
    frame = requestAnimationFrame(loop);
    if (now - last < (high ? 16 : 32)) return;
    const dt = Math.min(connected ? .26 : .08, (now - last) * 0.001);
    last = now;
    const k = (a, b) => +(keys.has(a) || keys.has(b));
    const f = (axis.forward || 0) + k('w', 'arrowup') - k('s', 'arrowdown');
    const h = (axis.right || 0) + k('d', 'arrowright') - k('a', 'arrowleft');
    const speed = (dt * 2.45) / Math.max(1, Math.hypot(f, h));
    const p = camera.position,
      dx = speed * (Math.cos(heading) * h + Math.sin(heading) * f),
      dz = speed * (Math.sin(heading) * h - Math.cos(heading) * f);
    if (f || h) target = null;
    if (target !== null) {
      const z = p.z + clamp(target - p.z, -1.55 * dt, 1.55 * dt);
      const center = water ? bend(z) * clamp((z + 28) / 2, 0, 1) : zone === 'bar' ? -0.58 : 0;
      const x = p.x + clamp(center - p.x, -dt, dt);
      if (allowed(x, p.z)) p.x = x;
      if (allowed(p.x, z)) p.z = z;
    }
    const slices=connected?Math.max(1,Math.ceil(dt/.043)):1;
    for(let i=0;i<slices;i++) {
      const sx=dx/slices,sz=dz/slices;
      if (allowed(p.x+sx,p.z)) p.x+=sx;
      if (allowed(p.x,p.z+sz)) p.z+=sz;
    }
    if (!frozen) clock += dt;
    if(motion.update(poseNow(),now))resize();
    draw(false);
  }
  function release() {
    axis = {};
    keys.clear();
    thumb = drag = null;
    stick.firstElementChild.style.transform = '';
  }
  function pause(value) {
    paused = value;
    cancelAnimationFrame(frame);
    release();
    last=performance.now();
    if (!paused&&!document.hidden) frame = requestAnimationFrame(loop);
  }
  addEventListener('resize', () => {
    if (scene && canvas.offsetWidth) {
      resize();
      draw();
    }
  });
  addEventListener('blur', release);
  document.addEventListener('visibilitychange', () => pause(paused));
  addEventListener('keydown', (e) => {
    if (!paused) keys.add(e.key.toLowerCase());
  });
  addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
  for (const node of [stick, canvas]) {
    node.onpointerdown = (e) => {
      if (paused || (node === stick ? thumb : drag)) return;
      node.setPointerCapture(e.pointerId);
      const b = node.getBoundingClientRect();
      if (node === stick) thumb = { id: e.pointerId, x: b.left + b.width / 2, y: b.top + b.height / 2 };
      else drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
    };
    node.onpointermove = (e) => {
      if (e.pointerId === thumb?.id) {
        const x = e.clientX - thumb.x,
          y = e.clientY - thumb.y,
          m = 30 / Math.max(30, Math.hypot(x, y));
        axis = stickVector(x, y, 36);
        stick.firstElementChild.style.transform = 'translate(' + x * m + 'px,' + y * m + 'px)';
      } else if (e.pointerId === drag?.id) {
        const dx = e.clientX - drag.x,
          dy = e.clientY - drag.y;
        heading = lookAngles(heading, pitch, dx, dy).heading;
        pitch = clamp(pitch - dy * 0.004, -1.38, 1.48);
        drag.x = e.clientX;
        drag.y = e.clientY;
      }
    };
    node.onlostpointercapture =
      node.onpointercancel =
      node.onpointerup =
        (e) => {
          if (e.pointerId === thumb?.id) {
            thumb = null;
            axis = {};
            stick.firstElementChild.style.transform = '';
          }
          if (e.pointerId === drag?.id) drag = null;
        };
  }
  return {
    load,
    loadConnected,
    pause,
    reset,
    follow: (z) => {
      target = z;
    },
    pose: poseNow,
    // A non-persisted page is leaving permanently. Stop the RAF before
    // surrendering its GPU context; BFCache pages must keep their world.
    leave(persisted) {
      pause(true);
      if(!persisted){renderer.forceContextLoss();renderer.dispose();}
    },
    freeze: (v) => {
      frozen = v;
    },
    fov: (v) => {
      camera.fov = v;
      camera.updateProjectionMatrix();
    },
    shot() {
      motion.reset(poseNow());resize();
      draw();
      return canvas.toDataURL('image/jpeg', 0.94);
    },
  };
}
