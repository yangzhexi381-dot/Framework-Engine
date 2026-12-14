import { findDream, railStops, roadBranches, worlds } from './catalog.js?v=51';

function element(tag, text) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  return node;
}

for (const id of railStops) {
  const world = findDream(id);
  const stop = element('li');
  const link = element('a', world.category ? world.title : world.title + ' · ' + world.name);
  link.href = world.launch;
  stop.append(link);
  document.querySelector('#rail-stops').append(stop);
}

document.querySelector('#road-branches').textContent = roadBranches.map(branch =>
  branch.label + ' · ' + branch.between.map(id => findDream(id).title).join(' ↔ ')).join(' / ');

const destinations = [...worlds.filter(world => world.category === 'dream'),
  ...worlds.filter(world => world.category !== 'dream')];
for (const world of destinations) {
  const card = element('a');
  card.className = 'dream-card';
  card.href = world.launch;
  const cover = element('img');
  cover.src = world.cover;
  cover.alt = '';
  cover.loading = 'lazy';
  cover.width = 640;
  cover.height = 360;
  const copy = element('div');
  copy.className = 'card-copy';
  const name = element('small', world.name);
  name.lang = 'en';
  const action = element('span', world.category === 'transit' ? '登车 ↗' : '进入 ↗');
  action.className = 'card-action';
  action.setAttribute('aria-hidden', 'true');
  copy.append(element('h3', world.title), name, element('p', world.description), action);
  card.append(cover, copy);
  document.querySelector('#world-cards').append(card);
}

const canvas = document.querySelector('#gateway-canvas');
const status = document.querySelector('#gateway-status');
try {
  if (!canvas.getContext('webgl2', { alpha: false, antialias: true })) throw new Error('WebGL 2 unavailable');
  const { mountGateway } = await import('./gateway.js?v=walk1');
  mountGateway(canvas, [...destinations, ...railStops.map(findDream).filter(world => !world.category)]);
} catch {
  status.textContent = '这台设备未能开启 3D。下方仍可直接进入各个梦境。';
  document.querySelector('#gateway').classList.add('gateway-fallback');
}
