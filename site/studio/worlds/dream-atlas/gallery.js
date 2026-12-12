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

for (const world of worlds) {
  const card = element('a');
  card.href = world.launch;
  const cover = element('img');
  cover.src = world.cover;
  cover.alt = '';
  cover.loading = 'lazy';
  cover.width = 640;
  cover.height = 360;
  const copy = element('div');
  const name = element('small', world.name);
  name.lang = 'en';
  copy.append(name, element('h3', world.title), element('p', world.description));
  card.append(cover, copy);
  document.querySelector('#world-cards').append(card);
}
