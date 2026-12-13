import { studioStops } from './worlds/dream-atlas/catalog.js?v=51';

const exit = document.getElementById('exit');
const board = document.createElement('button');
board.id = 'board-train';
board.hidden = true;
board.textContent = '登车';
if (exit) {
  exit.textContent = '← 大厅';
  exit.setAttribute('aria-label', '返回世界大厅 · World Library');
  exit.after(board);
}

// The bundled runner consumes ?world= on startup. Mirror the active frame for reloads.
const home = document.querySelector('.engine-home');
if (home) {
  home.href = '../#space=station';
  home.textContent = '← 中央车站';
  home.setAttribute('aria-label', '返回中央车站 · Framework Engine');
}
const viewport = document.getElementById('viewport');
const stage = document.getElementById('stage');
let hasMountedWorld = false;
function syncWorld() {
  const frame = viewport.querySelector('iframe[src]');
  const url = new URL(location.href);
  const world = frame && new URL(frame.src).pathname.match(/\/worlds\/([a-z0-9-]+)\/index\.html$/)?.[1];
  const stop = studioStops.find(entry => entry.id === world);
  board.hidden = !stop || stage.hidden;
  if (stop) {
    board.textContent = world === 'two-seventeen' ? '↶ 登车' : '登车';
    board.title = stop.title + '站 · 登上永光列车';
    board.setAttribute('aria-label', board.title);
    board.onclick = () => location.assign('./worlds/dream-atlas/index.html?world=train&from=' + stop.id);
  }
  if (!hasMountedWorld && url.searchParams.has('world') && (!world || stage.hidden)) return;
  if (world && !stage.hidden) { url.searchParams.set('world', world); hasMountedWorld = true; }
  else url.searchParams.delete('world');
  if (world !== 'two-seventeen' || stage.hidden) url.searchParams.delete('arrival');
  if (url.href !== location.href) history.replaceState(history.state, '', url);
}
if (viewport && stage) {
  const observer = new MutationObserver(syncWorld);
  observer.observe(viewport, { childList: true, subtree: true, attributes: true, attributeFilter: ['src'] });
  observer.observe(stage, { attributes: true, attributeFilter: ['hidden'] });
  syncWorld();
}
