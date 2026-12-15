import { findDream, railStops, roadBranches, worlds } from './catalog.js?v=51';

const stops = document.querySelector('#rail-stops');
for (const id of railStops) {
  const world = findDream(id);
  const stop = document.createElement('li');
  const link = document.createElement('a');
  link.href = world.launch;
  link.textContent = world.title;
  stop.append(link);
  stops.append(stop);
}
document.querySelector('#road-branches').textContent = roadBranches.map(branch =>
  branch.label + ' · ' + branch.between.map(id => findDream(id).title).join(' ↔ ')).join(' / ');

const canvas = document.querySelector('#gateway-canvas');
const status = document.querySelector('#gateway-status');
function fallback() {
  canvas.hidden = true;
  document.querySelector('#gateway-start').hidden = true;
  document.querySelector('#gateway-walk').hidden = true;
  document.querySelector('#gateway-enter').hidden = true;
  status.textContent = '此设备暂时无法显示 3D。可以用站牌直接进入梦境。';
  document.querySelector('#gateway').classList.add('gateway-fallback');
  document.querySelector('#departures').open = true;
}
canvas.addEventListener('webglcontextlost', fallback, { once: true });
try {
  if (!canvas.getContext('webgl2', { alpha: false, antialias: true })) throw new Error('WebGL 2 unavailable');
  const { mountGateway } = await import('./gateway.js?v=hillside1');
  mountGateway(canvas, [...worlds, ...railStops.map(findDream).filter(world => !world.category)]);
} catch {
  fallback();
}
