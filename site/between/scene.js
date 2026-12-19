import { stickVector } from './joystick.js';
import { lookAngles } from './look.js';
import * as THREE from './vendor/three.module.min.js';
import { buildArchitecture, surfaceAt } from './architecture.js?v=cinema-art-2';
import { contains, passage } from './network.js?v=valley-route1';

const movementKeys = new Set([
  'KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyQ', 'KeyE'
]);

export function createScene({ host, stick, low, sky, invertTouch, anomaly, archiveAnomaly, onPose, onEnter, onTarget, onLost }) {
  const canvas = document.createElement('canvas');
  canvas.tabIndex = 0;
  canvas.setAttribute('aria-label', 'First-person exploration');
  canvas.setAttribute('aria-describedby', 'movement-hint');
  const context = canvas.getContext('webgl2', { antialias: true, powerPreference: low ? 'low-power' : 'high-performance' });
  if (!context) throw new Error('WebGL 2 unavailable');
  const renderer = new THREE.WebGLRenderer({ canvas, context });
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x273f55);
  scene.fog = new THREE.FogExp2(0x273f55, 0.016);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = .9;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const camera = new THREE.PerspectiveCamera(62, 1, 0.08, 85);
  camera.rotation.order = 'YXZ';
  const sceneAssets = buildArchitecture(scene);
  sceneAssets.setSky(sky);
  const keys = new Set();
  const controller = new AbortController();
  const raycaster = new THREE.Raycaster();
  let room;
  let nearStreet;
  let activeAnomaly;
  let x;
  let z;
  let floor = 0;
  let heading;
  let pitch = -0.045;
  let paused = false;
  let frame = 0;
  let last = 0;
  let looking;
  let joystick;
  let horizontal = 0;
  let forward = 0;

  function listen(element, type, handler) {
    element.addEventListener(type, handler, { signal: controller.signal });
  }

  function schedule() {
    if (!paused && !frame && !document.hidden) frame = requestAnimationFrame(draw);
  }

  function centerStick() {
    delete stick.dataset.direction;
    joystick = undefined;
    horizontal = forward = 0;
    stick.style.removeProperty('--joystick-x');
    stick.style.removeProperty('--joystick-y');
    last = 0;
  }

  function halt() {
    keys.clear();
    looking = undefined;
    centerStick();
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
  }

  function tryStep(dx, dz) {
    const nx = x + dx;
    const nz = z + dz;
    const nextRoom = passage(room, x, z, nx, nz, .24, Boolean(activeAnomaly));
    if (!nextRoom || sceneAssets.dossierBlocks(x,z,nx,nz) || sceneAssets.blocked.some(bounds => contains(bounds, nx, nz))) return false;
    const nextFloor = surfaceAt(nx, nz);
    if (nextFloor === null || Math.abs(nextFloor - floor) > 0.24) return false;
    // Keep the camera inside the walkable floor and clear of wall faces.
    const buffer = 0.15;
    if (![[buffer, 0], [-buffer, 0], [0, buffer], [0, -buffer]].every(
      ([ex, ez]) => passage(nextRoom, nx, nz, nx + ex, nz + ez, .24, Boolean(activeAnomaly))
    )) return false;
    x = nx;
    z = nz;
    floor = nextFloor;
    if (nextRoom !== room) {
      room = nextRoom;
      onEnter(room, [x, z, heading]);
    }
    return true;
  }

  function draw(time) {
    frame = 0;
    // Slow frames must not slow walking to a crawl. Cap long stalls and keep
    // each collision probe within the original 45 ms movement budget.
    activeAnomaly = anomaly?.();
    sceneAssets.setAnomaly(activeAnomaly,room);
    sceneAssets.setArchiveAnomaly(archiveAnomaly?.(),room);
    const elapsed = last ? Math.min((time - last) / 1000, .25) : 1 / 60;
    const steps = Math.max(1, Math.ceil(elapsed / .045));
    const dt = elapsed / steps;
    const move = forward + Number(keys.has('KeyW') || keys.has('ArrowUp')) - Number(keys.has('KeyS') || keys.has('ArrowDown'));
    const strafe = horizontal + Number(keys.has('KeyD') || keys.has('ArrowRight')) - Number(keys.has('KeyA') || keys.has('ArrowLeft'));
    const turn = Number(keys.has('KeyE')) - Number(keys.has('KeyQ'));
    const distance = 4.45 * dt / Math.max(1, Math.hypot(move, strafe));
    for (let step = 0; step < steps; step++) {
      heading += turn * dt * 1.6;
      if (!move && !strafe) continue;
      const dx = (Math.sin(heading) * move + Math.cos(heading) * strafe) * distance;
      const dz = (-Math.cos(heading) * move + Math.sin(heading) * strafe) * distance;
      if (!tryStep(dx, dz)) {
        if (dx) tryStep(dx, 0);
        if (dz) tryStep(0, dz);
      }
    }
    camera.position.set(x, floor + 1.65, z);
    camera.rotation.set(pitch, -heading, 0);
    const showStreet = room === 'west' || room === 'station' || (room === 'threshold' && z < -6);
    if (nearStreet !== showStreet) {
      nearStreet = showStreet;
      renderer.shadowMap.needsUpdate = !low;
    }
    sceneAssets.detail(room, low, nearStreet);
    feCinema.finish(THREE,renderer,scene,'between');
    renderer.render(scene, camera);
    onPose(room, [x, z, heading], floor);
    last = move || strafe || turn ? time : 0;
    if (last) schedule();
  }

  function setShadows() {
    renderer.shadowMap.enabled = !low;
    renderer.shadowMap.needsUpdate = !low;
  }

  function resize() {
    const bounds = host.getBoundingClientRect();
    if (joystick !== undefined) centerStick();
    camera.aspect = Math.max(bounds.width, 1) / Math.max(bounds.height, 1);
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(feCinema.ratio(renderer,bounds.width,bounds.height,low ? .78 : Math.min(devicePixelRatio,1.6),low));
    renderer.setSize(bounds.width, bounds.height, false);
    schedule();
  }

  listen(canvas, 'keydown', event => {
    if (!movementKeys.has(event.code) || event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    keys.add(event.code);
    schedule();
  });
  listen(canvas, 'keyup', event => {
    if (keys.delete(event.code)) schedule();
  });
  listen(canvas, 'blur', halt);
  listen(window, 'blur', halt);
  listen(document, 'visibilitychange', () => {
    if (document.hidden) halt();
    else schedule();
  });
  listen(canvas, 'webglcontextlost', event => {
    event.preventDefault();
    onLost();
  });

  listen(canvas, 'pointerdown', event => {
    if (!event.isPrimary && event.pointerType !== 'touch') return;
    if (looking || event.button !== 0) return;
    canvas.focus({ preventScroll: true });
    canvas.setPointerCapture(event.pointerId);
    looking = { id: event.pointerId, x: event.clientX, y: event.clientY, distance: 0 };
  });
  listen(canvas, 'pointermove', event => {
    if (event.pointerId !== looking?.id) return;
    const dx = event.clientX - looking.x;
    const dy = event.clientY - looking.y;
    const reverse = event.pointerType === 'touch' && invertTouch();
    const angles = lookAngles(heading, pitch, dx, reverse ? -dy : dy);
    heading = angles.heading;
    pitch = angles.pitch;
    looking.x = event.clientX;
    looking.y = event.clientY;
    looking.distance += Math.hypot(dx, dy);
    schedule();
  });
  listen(canvas, 'pointerup', event => {
    if (event.pointerId !== looking?.id) return;
    const selectSign = looking.distance < 6;
    looking = undefined;
    if (!selectSign) return;
    const bounds = canvas.getBoundingClientRect();
    const pointer = new THREE.Vector2(
      (event.clientX - bounds.left) / bounds.width * 2 - 1,
      -(event.clientY - bounds.top) / bounds.height * 2 + 1
    );
    raycaster.setFromCamera(pointer, camera);
    const sign = raycaster.intersectObjects(sceneAssets.clickable).find(hit=>hit.object.visible);
    if (sign && sign.distance < 21) onTarget(room, sign.object.userData.target);
  });
  for (const event of ['pointercancel', 'lostpointercapture']) {
    listen(canvas, event, pointer => {
      if (pointer.pointerId === looking?.id) looking = undefined;
    });
  }

  function placeJoystick(event) {
    if (joystick !== event.pointerId) return;
    const rect = stick.getBoundingClientRect();
    const radius = rect.width * .32;
    const vector = stickVector(event.clientX - rect.left - rect.width / 2,
      event.clientY - rect.top - rect.height / 2, radius);
    horizontal = vector.right;
    forward = vector.forward;
    if (vector.label) stick.dataset.direction = vector.label;
    else delete stick.dataset.direction;
    stick.style.setProperty('--joystick-x', `${horizontal * radius}px`);
    stick.style.setProperty('--joystick-y', `${-forward * radius}px`);
    schedule();
  }
  listen(stick, 'pointerdown', event => {
    event.preventDefault();
    if (joystick !== undefined || event.button !== 0) return;
    joystick = event.pointerId;
    stick.setPointerCapture(joystick);
    placeJoystick(event);
  });
  listen(stick, 'pointermove', placeJoystick);
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    listen(stick, event, pointer => {
      if (pointer.pointerId !== joystick) return;
      centerStick();
      schedule();
    });
  }

  const observer = new ResizeObserver(resize);
  host.replaceChildren(canvas);
  observer.observe(host);
  setShadows();
  return {
    position(id, pose) {
      room = id;
      [x, z, heading] = pose;
      floor = surfaceAt(x, z) ?? 0;
      const width = host.clientWidth;
      pitch = width < 470 ? 0.065 : -0.045;
      schedule();
    },
    refresh: schedule,
    setPaused(value) {
      if (paused === value) return;
      paused = value;
      if (paused) halt();
      else schedule();
    },
    setSky(value) {
      sceneAssets.setSky(value);
      setShadows();
      schedule();
    },
    setQuality(value) {
      low = value;
      setShadows();
      resize();
    },
    dispose() {
      halt();
      controller.abort();
      observer.disconnect();
      sceneAssets.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    }
  };
}
