import { findDream, railStops, roadBranches, worlds } from './catalog.js?v=51';

const stops = document.querySelector('#rail-stops');
for (const id of railStops) {
  const world = findDream(id);
  const stop = document.createElement('li');
  const link = document.createElement('a');
  link.href = world.launch;
  link.textContent = world.name;
  stop.append(link);
  stops.append(stop);
}
document.querySelector('#road-branches').textContent = roadBranches.map(branch =>
  'Lakeside Road · ' + branch.between.map(id => findDream(id).name).join(' ↔ ')).join(' / ');

const trainLink = document.querySelector('.train-link');
const replay = new URLSearchParams(location.search).get('emergence-replay');
if (replay) trainLink.href += '&emergence-replay=' + encodeURIComponent(replay);

const canvas = document.querySelector('#gateway-canvas');
const status = document.querySelector('#gateway-status');
function fallback() {
  canvas.hidden = true;
  document.querySelector('#gateway-start').hidden = true;
  document.querySelector('#gateway-walk').hidden = true;
  document.querySelector('#gateway-enter').hidden = true;
  status.textContent = '3D is unavailable on this device. Choose a destination from Departures.';
  document.querySelector('#gateway').classList.add('gateway-fallback');
  document.querySelector('#departures').open = true;
}
canvas.addEventListener('webglcontextlost', fallback, { once: true });
try {
  if (!canvas.getContext('webgl2', { alpha: false, antialias: true })) throw new Error('WebGL 2 unavailable');
  const { mountGateway } = await import('./gateway.js?v=valley-route1');
  mountGateway(canvas, [...worlds.map(world => world.id === 'train' ? { ...world, launch: trainLink.getAttribute('href') } : world), ...railStops.map(findDream).filter(world => !world.category)]);
} catch {
  fallback();
}
