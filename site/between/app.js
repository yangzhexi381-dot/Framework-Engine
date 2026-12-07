import { layers, locationFrom, outgoing, rooms, spaces, validPose } from './network.js?v=3';

const byId = id => document.getElementById(id);
const host = byId('scene-host');
const viewport = byId('spatial-viewer');
const hud = byId('spatial-hud');
const help = byId('movement-help');
const map = byId('space-map');
const plan = byId('map-plan');
const status = byId('scene-status');
const hint = byId('movement-hint');
const sceneToggle = byId('scene-toggle');
const qualityToggle = byId('quality-toggle');
const index = byId('index');
const openIndex = byId('open-index');
const closeIndex = byId('close-index');
const indexSearch = byId('index-search');
const layerButtons = new Map();
const directory = [...index.querySelectorAll('[data-index-group]')].map(group => ({
  group,
  entries: [...group.querySelectorAll('[data-index-entry]')].map(item => [item, item.textContent.toLowerCase()])
}));
let selectedLayer = 'L0';
const touchControls = viewport.querySelector('.touch-controls');
const stick = touchControls.querySelector('.touch-stick');
const key = 'fe-between-v1';
const mapButtons = new Map();
const appLinks = new Map(Array.from(document.querySelectorAll('[data-portal-app]'),
  link => [link.dataset.portalApp, link.getAttribute('href')]));
let id;
let pose;
let scene;
let loading = false;
let lastSave = 0;
let hintTimer;
let canStartScene = false;

function stored(name) {
  try {
    return localStorage.getItem(`${key}-${name}`);
  } catch {
    return null;
  }
}

function remember(name, value) {
  try {
    localStorage.setItem(`${key}-${name}`, value);
  } catch {
    // Navigation remains available when storage is disabled.
  }
}

let sessionIntroSeen = stored('intro') === 'seen';
const mobile = matchMedia('(pointer: coarse)').matches;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
let low = stored('quality') === null ? mobile || reduced : stored('quality') === 'low';

function appHref(space) {
  return space.href ?? appLinks.get(space.app);
}

function updatePanel(room, floor = 0) {
  const space = spaces[room];
  byId('viewer-room').textContent = space.name;
  byId('index-location').textContent = space.name;
  byId('viewer-level').textContent = floor > 2.8 ? 'L0 · 夹层' : space.layer;
  byId('location-title').textContent = space.name;
  byId('location-english').textContent = space.english;
  byId('location-description').textContent = space.description;
  for (const [name, button] of mapButtons) {
    if (name === room) button.setAttribute('aria-current', 'location');
    else button.removeAttribute('aria-current');
  }
  const actions = outgoing(room).map(edge => {
    const target = spaces[edge.to];
    if (edge.mode === 'walk') {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = `前往${target.name}`;
      button.addEventListener('click', () => moveTo(edge.to));
      return button;
    }
    const href = appHref(target);
    if (!href) return null;
    const link = document.createElement('a');
    link.textContent = target.name;
    link.href = href;
    link.addEventListener('click', save);
    return link;
  });
  byId('location-actions').replaceChildren(...actions.filter(Boolean));
}

function setHistory(method, url = location.href) {
  history[method]({ ...history.state, between: { id, pose } }, '', url);
}

function save() {
  if (id) setHistory('replaceState');
}

function moveTo(room) {
  save();
  id = room;
  pose = spaces[room].arrival;
  if (locationFrom(location.hash) === room) save();
  else setHistory('pushState', `#space=${room}`);
  scene?.position(room, pose);
  updatePanel(room);
  setMode('explore');
}

function restore() {
  const state = history.state?.between;
  const requested = locationFrom(location.hash);
  id = requested ?? (validPose(state?.id, state?.pose) ? state.id : 'threshold');
  pose = state?.id === id && validPose(id, state.pose) ? state.pose : spaces[id].arrival;
  updatePanel(id);
  scene?.position(id, pose);
  const hash = location.hash;
  const section = index.querySelectorAll('[data-index-group]');
  const match = Array.from(section).find(group => '#' + group.id === hash && group.id);
  if (match) selectLayer(match.dataset.indexLayer);
  setMode(hash === '#index' || match ? 'index' : 'explore');
  save();
}

function setMode(mode) {
  const changed = document.body.dataset.mode !== mode;
  document.body.dataset.mode = mode;
  const showingIndex = mode === 'index';
  byId('spatial-viewer').inert = showingIndex;
  scene?.setPaused(showingIndex);
  if (changed && showingIndex) byId('index-heading').focus({ preventScroll: true });
  if (changed && !showingIndex && canStartScene && !scene && stored('view') !== 'off') startScene();
  if (changed && !showingIndex && index.contains(document.activeElement)) {
    openIndex.focus({ preventScroll: true });
  }
}

function filterIndex() {
  const query = indexSearch.value.trim().toLowerCase();
  let results = 0;
  for (const { group, entries } of directory) {
    const inLayer = query || group.dataset.indexLayer === selectedLayer;
    let matches = 0;
    for (const [item, text] of entries) {
      item.hidden = !inLayer || !text.includes(query);
      if (!item.hidden) matches++;
    }
    group.hidden = matches === 0;
    results += matches;
  }
  map.hidden = Boolean(query || selectedLayer !== 'L0');
  byId('index-empty').hidden = results > 0;
}

function selectLayer(id) {
  selectedLayer = id;
  indexSearch.value = '';
  for (const [layer, button] of layerButtons) button.setAttribute('aria-pressed', String(layer === id));
  filterIndex();
}

function modifiedClick(event) {
  return event.ctrlKey || event.metaKey || event.shiftKey || event.altKey;
}

function bindIndex() {
  for (const layer of layers) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = `${layer.id} ${layer.name}`;
    button.addEventListener('click', () => selectLayer(layer.id));
    layerButtons.set(layer.id, button);
    byId('index-layers').append(button);
  }
  indexSearch.addEventListener('input', filterIndex);
  for (const link of index.querySelectorAll('a[data-index-layer]')) {
    link.addEventListener('click', event => {
      if (modifiedClick(event)) return;
      event.preventDefault();
      setHistory('pushState', link.hash);
      selectLayer(link.dataset.indexLayer);
      document.getElementById(link.hash.slice(1))?.scrollIntoView({ block: 'nearest' });
    });
  }
  for (const link of index.querySelectorAll('a[data-arrival], #home-link')) {
    link.addEventListener('click', event => {
      if (modifiedClick(event)) return;
      event.preventDefault();
      moveTo(link.dataset.arrival ?? 'threshold');
    });
  }
  openIndex.addEventListener('click', event => {
    if (modifiedClick(event)) return;
    event.preventDefault();
    save();
    setHistory('pushState', '#index');
    selectLayer('L0');
    setMode('index');
  });
  closeIndex.addEventListener('click', event => {
    if (modifiedClick(event)) return;
    event.preventDefault();
    setHistory('pushState', `#space=${id}`);
    setMode('explore');
  });
  index.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      event.preventDefault();
      closeIndex.click();
    }
  });
  byId('index-tools').hidden = false;
  closeIndex.hidden = false;
  selectLayer('L0');
}

function renderMap() {
  const short = { threshold: '大厅', station: '车站', institute: '研究所', archive: '档案馆' };
  const width = 54;
  const depth = 36;
  const minX = -27;
  const minZ = -24;
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', `${minX} ${minZ} ${width} ${depth}`);
  svg.setAttribute('preserveAspectRatio', 'none');
  svg.setAttribute('aria-hidden', 'true');
  plan.append(svg);
  for (const [room, space] of rooms) {
    const [left, right, north, south] = space.floor;
    const rect = document.createElementNS(svg.namespaceURI, 'rect');
    for (const [attr, value] of Object.entries({ x: left, y: north, width: right - left, height: south - north })) {
      rect.setAttribute(attr, value);
    }
    svg.append(rect);
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = short[room];
    button.setAttribute('aria-label', space.name);
    button.style.left = `${100 * ((left + right) / 2 - minX) / width}%`;
    button.style.top = `${100 * ((north + south) / 2 - minZ) / depth}%`;
    button.addEventListener('click', () => moveTo(room));
    mapButtons.set(room, button);
    plan.append(button);
  }
  for (const { gate } of outgoing('threshold')) {
    const door = document.createElementNS(svg.namespaceURI, 'line');
    const [a, b] = gate.span;
    const coords = gate.axis === 'x' ? [gate.position, a, gate.position, b] : [a, gate.position, b, gate.position];
    ['x1', 'y1', 'x2', 'y2'].forEach((name, i) => door.setAttribute(name, coords[i]));
    svg.append(door);
  }
}

function showHint() {
  hint.hidden = false;
  hint.classList.remove('faded');
  clearTimeout(hintTimer);
  hintTimer = setTimeout(() => hint.classList.add('faded'), 4000);
}

help.addEventListener('click', () => {
  hud.open = false;
  hud.querySelector('summary').focus();
  showHint();
});

function display(state, message = '') {
  viewport.dataset.state = state;
  const ready = state === 'ready';
  qualityToggle.hidden = !ready;
  if (!ready) hint.hidden = true;
  help.hidden = !ready;
  if (ready && !sessionIntroSeen && document.body.dataset.mode === 'explore') {
    sessionIntroSeen = true;
    remember('intro', 'seen');
    const intro = byId('intro-title');
    if (!reduced) {
      intro.hidden = false;
      setTimeout(() => { intro.hidden = true; }, 2600);
    }
    showHint();
  }
  else clearTimeout(hintTimer);
  if (state === 'unavailable' || state === 'off') {
    hud.open = true;
    if (!location.hash) setHistory('replaceState', '#index');
    restore();
  }
  touchControls.hidden = !ready;
  status.hidden = ready;
  status.textContent = message;
  sceneToggle.hidden = false;
  sceneToggle.disabled = state === 'loading';
  sceneToggle.textContent = ready ? '关闭三维' : '开启三维';
}

function stopScene(state, message) {
  scene?.dispose();
  scene = undefined;
  display(state, message);
}

async function startScene() {
  if (scene || loading || document.body.dataset.mode === 'index') return;
  loading = true;
  display('loading', '正在打开中界……');
  try {
    const { createScene } = await import('./scene.js?v=3');
    scene = createScene({
      host, stick, low,
      onPose(room, current, floor) {
        id = room;
        pose = current;
        byId('viewer-level').textContent = floor > 2.8 ? 'L0 · 夹层' : spaces[room].layer;
        const now = performance.now();
        if (now - lastSave > 800) {
          save();
          lastSave = now;
        }
      },
      onEnter(room, current) {
        id = room;
        pose = current;
        setHistory('pushState', `#space=${room}`);
        updatePanel(room);
      },
      onTarget(room, target) {
        const route = outgoing(room).find(edge => edge.to === target);
        if (!route) return;
        if (route.mode === 'walk') moveTo(target);
        else {
          const href = appHref(spaces[target]);
          if (href) {
            save();
            location.assign(href);
          }
        }
      },
      onLost() {
        stopScene('unavailable', '三维画面已中断。可继续使用地图，也可重新开启三维。');
      }
    });
    scene.position(id, pose);
    scene.setPaused(document.body.dataset.mode === 'index');
    display('ready');
  } catch {
    stopScene('unavailable', '当前浏览器无法打开三维。请使用地图或直接访问应用。');
  } finally {
    loading = false;
  }
}

sceneToggle.addEventListener('click', () => {
  if (scene) {
    remember('view', 'off');
    stopScene('off', '三维已关闭。使用地图选择空间。');
  } else {
    remember('view', 'on');
    startScene();
  }
});
qualityToggle.setAttribute('aria-pressed', String(low));
qualityToggle.addEventListener('click', () => {
  low = !low;
  remember('quality', low ? 'low' : 'standard');
  qualityToggle.setAttribute('aria-pressed', String(low));
  scene?.setQuality(low);
});
window.addEventListener('popstate', restore);
window.addEventListener('hashchange', restore);
window.addEventListener('pagehide', save);

renderMap();
bindIndex();
restore();
canStartScene = true;
hud.hidden = false;
sceneToggle.hidden = false;
if (stored('view') === 'off') display('off', '三维已关闭。使用地图选择空间。');
else startScene();
