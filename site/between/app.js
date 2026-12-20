import '../cinema.js?v=2';
import { layers, locationFrom, outgoing, rooms, spaces, validPose } from './network.js?v=valley-route1';

import { createBrowserEmergence } from '../emergence/browser.js?v=2';
import { archivePossibility } from '../emergence/engine.js?v=2';
import { bindEmergence } from './emergence.js?v=2';
import { bindArchive } from './archive.js?v=3';
import { archiveWorks, validateArchiveWorks } from './archive-catalog.js?v=2';
import { bindVisits } from './visits.js?v=53';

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
const cinemaToggle=byId('cinema-toggle');
const qualityToggle = byId('quality-toggle');
const index = byId('index');
const archive = byId('narrative-archive');
const reader = bindArchive(archive);
const archiveRoute = '#archive';
const workRoute = id => '#archive=' + id;
const archiveWork = (hash = location.hash) => archiveWorks.find(work => hash === workRoute(work.id));
const inArchive = () => location.hash === archiveRoute || Boolean(archiveWork());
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
const visits = bindVisits(index, moveTo);
const emergence = bindEmergence();
const sfEmergence=createBrowserEmergence('between','archive');
const sfShelf=document.createElement('details');
sfShelf.id='sf-possible-records';
byId('archive-public').append(sfShelf);
let selectedPossibility=null;
function renderPossibilities(){
  const records=sfEmergence.records().filter(event=>event.snapshot.area==='archive');
  sfShelf.hidden=!records.length;
  const summary=document.createElement('summary');
  summary.textContent='未发生记录 · 非正史';
  const entries=records.slice().sort((a,b)=>Number(!!b.favorite)-Number(!!a.favorite)).map(record=>{
    const data=archivePossibility(record);
    const details=document.createElement('details');
    details.open=record.id===selectedPossibility;
    const name=document.createElement('summary');
    name.textContent=(record.favorite?'★ ':'')+data.label+' · '+new Date(record.createdAt).toISOString().slice(0,16)+'Z';
    const copy=document.createElement('p');
    copy.textContent=data.detail+' '+data.timing+' 这是由公开世界规则组合出的假想，不是个人记录。';
    const favorite=document.createElement('button');
    favorite.type='button';
    favorite.textContent=record.favorite?'取消收藏':'收藏这份记录';
    favorite.onclick=()=>{sfEmergence.favorite(record.id);selectedPossibility=record.id;renderPossibilities();};
    const revisit=document.createElement('a');
    revisit.href='?emergence-replay='+encodeURIComponent(record.id)+'#space=archive';
    revisit.textContent='重访三维陈列处';
    details.append(name,copy,favorite,' ',revisit);
    return details;
  });
  const backup=document.createElement('button');
  backup.type='button';backup.textContent='备份异常记录 JSON';backup.onclick=()=>downloadLedger(sfEmergence);
  sfShelf.replaceChildren(summary,...entries,backup);
}
function inspectPossibility(event){
  if(!event)return;
  sfEmergence.discover(event);
  selectedPossibility=event.id;
  sfShelf.open=true;
  openArchive(null);
  sfShelf.scrollIntoView({block:'nearest'});
}
function downloadLedger(session){
  const href=URL.createObjectURL(new Blob([session.export()],{type:'application/json'}));
  const link=document.createElement('a');link.href=href;link.download='fe-emergence.json';link.click();
  setTimeout(()=>URL.revokeObjectURL(href),1500);
}
let leaveZero = false;
if (emergence.diagnostics) window.feEmergence = Object.freeze({diagnostics:emergence.diagnostics});
const eventActive = () => Boolean(emergence.active());
const eventRoom = () => id === 'zero';
function anomalyPanel(){
  const details=document.createElement('details');
  const summary=document.createElement('summary');
  summary.textContent='Siding Records and Settings';
  details.append(summary);
  const button=(label,action)=>{
    const element=document.createElement('button');
    element.type='button';element.textContent=label;element.onclick=action;
    details.append(element);return element;
  };
  button(emergence.enabled()?'Disable Anomalies':'Enable Anomalies',()=>{emergence.toggle();scene?.refresh();updatePanel(id);});
  for(const record of emergence.records().slice(0,8)){
    if(record.snapshot.area==='archive')continue; // SF owns narrative records.
    if(record.snapshot.world==='train'){
      const link=document.createElement('a');
      link.href='./studio/worlds/dream-atlas/gallery.html?emergence-replay='+encodeURIComponent(record.id);
      link.textContent='Revisit the Lightbound Siding Broadcast';
      details.append(link,document.createElement('br'));
      continue;
    }
    if(record.snapshot.world==='fields'){
      const link=document.createElement('a');
      link.href='./studio/worlds/dream-atlas/index.html?world=fields&emergence-replay='+encodeURIComponent(record.id);
      link.textContent='Revisit the Lakeside Star Map';
      details.append(link,document.createElement('br'));
      continue;
    }
    button('Replay Platform Zero · '+new Date(record.createdAt).toISOString().slice(0,16).replace('T',' ')+' UTC',()=>{
      emergence.replay(record.id);scene?.refresh();updatePanel(id);
    }).disabled=!emergence.enabled();
  }
  if(emergence.records().length)button('Export Records (JSON)',()=>downloadLedger(emergence));
  const label=document.createElement('label');label.textContent='Import Siding Records (JSON) ';
  const input=document.createElement('input');input.type='file';input.accept='.json,application/json';
  const status=document.createElement('span');status.setAttribute('role','status');
  input.onchange=async()=>{
    try{const file=input.files[0];if(!file)return;if(file.size>262144)throw Error();
      emergence.import(await file.text());updatePanel(id);
    }catch{status.textContent='Could not read the file. Existing records were not changed.';}
  };
  label.append(input);details.append(label,status);return details;
}
function stationTone() {
  // A brief distant resonant cue when the user walks in; no persistent audio graph.
  try{
    const C=window.AudioContext||window.webkitAudioContext;if(!C)return;
    const audio=new C();
    if(audio.state!=='running'){audio.close();return;}
    const wave=audio.createOscillator(), gain=audio.createGain();
    wave.type='sine';wave.frequency.value=138.59;gain.gain.setValueAtTime(.0001,audio.currentTime);
    gain.gain.exponentialRampToValueAtTime(.035,audio.currentTime+.09);
    gain.gain.exponentialRampToValueAtTime(.0001,audio.currentTime+1.24);
    wave.connect(gain).connect(audio.destination);wave.start();wave.stop(audio.currentTime+1.25);
    wave.onended=()=>audio.close();
  }catch{}
}
const appLinks = new Map(Array.from(document.querySelectorAll('[data-portal-app]'),
  link => [link.dataset.portalApp, link.getAttribute('href')]));
function destinationLink(link, world) {
  link.dataset.world = world;
  if (link.origin !== location.origin) {
    link.target = '_blank';
    link.rel = 'noopener';
    link.title = '在新标签页打开，关闭该页可回到中界';
  }
}
for (const link of index.querySelectorAll('a[data-world]')) destinationLink(link, link.dataset.world);
validateArchiveWorks(archiveWorks, spaces, appLinks);
function workLink(work) {
  const link = document.createElement('a');
  link.href = workRoute(work.id);
  link.textContent = work.title ?? spaces[work.adaptation].name;
  link.addEventListener('click', event => {
    if (modifiedClick(event)) return;
    event.preventDefault();
    openArchive(null, workRoute(work.id));
  });
  return link;
}
const works = byId('archive-works');
for (const work of archiveWorks) {
  const item = document.createElement('li');
  const description = work.kind === 'spatial-literature'
    ? ` · ${work.author} · ${work.date} · 空间文学`
    : ' · 互动视觉小说';
  item.append(workLink(work), description);
  works.append(item);
}

function showArchiveWork() {
  const work = archiveWork();
  const showingWork = Boolean(work);
  for (const id of ['archive-public', 'archive-local', 'journal']) byId(id).hidden = showingWork;
  byId('archive-work-detail').hidden = !showingWork;
  if (!work) { reader.restoreProgress(); renderPossibilities(); return; }
  const entry = work.adaptation ? spaces[work.adaptation] : null;
  byId('archive-work-title').textContent = work.title ?? entry.name;
  const launch = byId('archive-work-launch');
  launch.removeAttribute('data-world');
  byId('archive-work-title').nextElementSibling.textContent = work.kind === 'spatial-literature'
    ? 'HCHO.x · 2024.06.28 · 空间文学。原文仅从本机导入。'
    : '现有公开版本：互动视觉小说。私人原稿不会在这里公开。';
  const href = new URL(work.href ?? appHref(entry), location.href);
  href.searchParams.set('from', 'archive');
  launch.href = href;
  launch.textContent = work.kind === 'spatial-literature' ? '进入空间文学' : '打开互动小说';
  if (entry) destinationLink(launch, entry.app);
}
document.addEventListener('click', event => {
  const link = event.target.closest('a[data-world]');
  if (link && !event.defaultPrevented) {
    save();
    visits.visit(link.dataset.world);
  }
});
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
const climate = byId('street-sky');
climate.value = stored('sky') === 'sun' ? 'sun' : 'blue';
climate.onchange = () => {
  remember('sky', climate.value);
  scene?.setSky(climate.value);
  hud.open = false;
};
const touchToggle = byId('touch-pitch');
let inverted = stored('touchPitch') === 'reverse';
function showPitch() {
  touchToggle.setAttribute('aria-pressed', String(inverted));
  touchToggle.textContent = inverted ? 'Swipe up to look down' : 'Swipe up to look up';
}
showPitch();
touchToggle.addEventListener('click', () => {
  inverted = !inverted;
  remember('touchPitch', inverted ? 'reverse' : 'normal');
  showPitch();
});

let low = !feCinema.enabled && (stored('quality') === null ? mobile || reduced : stored('quality') === 'low');
cinemaToggle.setAttribute('aria-pressed',String(feCinema.enabled));
cinemaToggle.addEventListener('click',()=>{
  feCinema.set(!feCinema.enabled);
  cinemaToggle.setAttribute('aria-pressed',String(feCinema.enabled));
  low=false;
  remember('quality','standard');
  qualityToggle.setAttribute('aria-pressed','false');
  scene?.setQuality(false);
});

function appHref(space) {
  return space.href ?? appLinks.get(space.app);
}

function updateLocationDescription(room) {
  byId('location-description').textContent = room === 'station' && eventActive()
    ? spaces.station.description + ' Platform Zero is open. Follow the floor lights under the clock and turn right before the transfer.'
    : spaces[room].description;
}

function updatePanel(room, floor = 0) {
  const space = spaces[room];
  byId('viewer-room').textContent = space.name;
  byId('index-location').textContent = space.name;
  byId('viewer-level').textContent = floor > 2.8 ? 'L0 · 夹层' : space.layer;
  byId('location-title').textContent = space.name;
  byId('location-english').textContent = space.english;
  updateLocationDescription(room);
  for (const [name, button] of mapButtons) {
    if (name === 'zero') button.hidden = !eventActive() && !eventRoom();
    if (name === room) button.setAttribute('aria-current', 'location');
    else button.removeAttribute('aria-current');
  }
  const actions = outgoing(room,eventActive()).filter(edge=>edge.to!=='zero').map(edge => {
    if (room === 'archive' && archiveWorks.some(work => work.adaptation === edge.to)) return null;
    const target = spaces[edge.to];
    if (edge.mode === 'walk') {
      const button = document.createElement('button');
      button.type = 'button';
      const stationLabels = { west: 'Station West', threshold: 'The Threshold' };
      button.textContent = room === 'station' ? 'Go to ' + (stationLabels[edge.to] ?? target.english) : `前往${target.name}`;
      button.addEventListener('click', () => moveTo(edge.to));
      return button;
    }
    const href = appHref(target);
    if (!href) return null;
    const link = document.createElement('a');
    link.textContent = room === 'station' && edge.to === 'worlds' ? 'World Hall' : target.name;
    link.href = href;
    destinationLink(link, target.app ?? edge.to);
    return link;
  });
  if (room === 'station') actions.push(anomalyPanel());
  if (room === 'archive') {
    actions.push(...archiveWorks.map(workLink));
    const event=sfEmergence.active();
    if(event){
      const inspect=document.createElement('button');
      inspect.type='button';inspect.textContent='查阅陈列台上的未发生记录';
      inspect.onclick=()=>inspectPossibility(sfEmergence.active());
      actions.push(inspect);
    }
  }
  if (room === 'archive' || room === 'station') {
    const button = document.createElement('button');
    button.textContent = room === 'archive' ? '查看探索档案' : 'Dream Atlas Route Map';
    button.onclick = () => room === 'archive' ? openArchive('journal') : showDirectory(room);
    actions.push(button);
  }
  byId('location-actions').replaceChildren(...actions.filter(Boolean));
}

function showDirectory(room) {
  if (room === 'archive') return openArchive('journal');
  openIndex.click();
  if (room === 'station') {
    selectLayer('L∞');
    save();
  }
  index.scrollTop = 0;
  if (room === 'institute') byId('chemistry').scrollIntoView({ block: 'nearest' });
}

function setHistory(method, url = location.href, extra = {}) {
  history[method]({ ...history.state, ...extra, between: { id, pose, layer: selectedLayer, ...(eventRoom() ? { emergenceId:emergence.active()?.id } : {}) } }, '', url);
}

function openArchive(tab, route = archiveRoute) {
  if (location.hash === route) return;
  save();
  reader.saveProgress();
  setHistory('pushState', route, { archiveFrom: location.hash || `#space=${id}` });
  if (tab === 'journal') byId('journal').open = true;
  setMode(document.body.dataset.mode);
  if (archiveWork()) byId('archive-work-title').focus({ preventScroll: true });
}

function closeArchive() {
  if (!archive.open) return;
  reader.saveProgress();
  if (history.state?.archiveFrom) history.back();
  else {
    setHistory('replaceState', archiveWork() ? archiveRoute : '#index', { archiveFrom: null });
    restore();
  }
}

for (const link of document.querySelectorAll('[data-open-archive]')) {
  link.addEventListener('click', event => {
    if (modifiedClick(event)) return;
    event.preventDefault();
    openArchive();
  });
}
byId('close-archive').addEventListener('click', closeArchive);
byId('archive-work-back').addEventListener('click', event => {
  if (modifiedClick(event)) return;
  event.preventDefault();
  if (history.state?.archiveFrom === archiveRoute) closeArchive();
  else {
    reader.saveProgress();
    setHistory('replaceState', archiveRoute);
    setMode(document.body.dataset.mode);
    byId('archive-heading').focus({ preventScroll: true });
  }
});
archive.addEventListener('cancel', event => {
  event.preventDefault();
  closeArchive();
});

function save() {
  if (id) setHistory('replaceState');
}

function moveTo(room) {
  if(room==='zero')return;
  save();
  if(id==='zero'){emergence.exit();leaveZero=false;}
  const fromArchive = inArchive();
  id = room;
  visits.room(room);
  pose = spaces[room].arrival;
  if (locationFrom(location.hash) === room) save();
  else setHistory(fromArchive ? 'replaceState' : 'pushState', `#space=${room}`, { archiveFrom: null });
  scene?.position(room, pose);
  updatePanel(room);
  setMode('explore');
}

function restore() {
  const state = history.state?.between;
  let requested = locationFrom(location.hash);
  if(requested==='zero' || (!requested && state?.id==='zero')){
    const ready=emergence.resume(state?.emergenceId);
    if(!ready){requested='station';history.replaceState({},'','#space=station');}
    else {emergence.enter();requested='zero';}
  }else{emergence.exit();leaveZero=false;}
  const previousRoom = id;
  const previousPose = pose;
  id = requested ?? (validPose(state?.id, state?.pose) ? state.id : 'threshold');
  pose = state?.id === id && validPose(id, state.pose) ? state.pose : spaces[id].arrival;
  if (requested) visits.room(id);
  updatePanel(id);
  if (id !== previousRoom || !previousPose || pose.some((value, i) => value !== previousPose[i])) {
    scene?.position(id, pose);
  }
  const hash = inArchive() ? history.state?.archiveFrom ?? '#index' : location.hash;
  const section = index.querySelectorAll('[data-index-group]');
  const match = Array.from(section).find(group => '#' + group.id === hash && group.id);
  if (match) selectLayer(match.dataset.indexLayer);
  else if (hash === '#index') selectLayer(history.state?.between?.layer ?? 'L0');
  else if (viewport.dataset.state === 'unavailable') selectLayer('L0');
  const fallback = viewport.dataset.state === 'unavailable';
  setMode(hash === '#index' || match || fallback ? 'index' : 'explore');
  save();
}

function setMode(mode) {
  const changed = document.body.dataset.mode !== mode;
  closeIndex.textContent = viewport.dataset.state === 'unavailable' ? '空间导航' : '返回探索';
  document.body.dataset.mode = mode;
  const showingIndex = mode === 'index';
  const showingArchive = inArchive();
  byId('spatial-viewer').inert = showingIndex || showingArchive;
  scene?.setPaused(showingIndex || showingArchive);
  if (showingArchive) showArchiveWork();
  if (showingArchive && !archive.open) {
    archive.showModal();
    byId(archiveWork() ? 'archive-work-title' : 'archive-heading').focus({ preventScroll: true });
    reader.restoreProgress();
  } else if (!showingArchive && archive.open) {
    reader.saveProgress();
    archive.close();
  }
  if (!showingArchive && changed && showingIndex) byId('index-heading').focus({ preventScroll: true });
  if (!showingArchive && changed && !showingIndex && viewport.dataset.state !== 'unavailable' && canStartScene && !scene && stored('view') !== 'off') startScene();
  if (!showingArchive && changed && !showingIndex && index.contains(document.activeElement)) {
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
      const matchesLabel = text.includes(query) || item.textContent.toLowerCase().includes(query)
        || (query==='train' && text.includes('列车'))
        || [...item.querySelectorAll('strong,span')].some(node =>
          ['zh','en'].some(lang => window.feLanguage.translate(node.textContent,lang).toLowerCase().includes(query)));
      item.hidden = !inLayer || !matchesLabel;
      if (!item.hidden) matches++;
    }
    group.hidden = matches === 0;
    results += matches;
  }
  map.hidden = Boolean(query || selectedLayer !== 'L0');
  byId('index-empty').hidden = results > 0;
}

function selectLayer(id) {
  selectedLayer = layerButtons.has(id) ? id : 'L0';
  indexSearch.value = '';
  for (const [layer, button] of layerButtons) button.setAttribute('aria-pressed', String(layer === selectedLayer));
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
    button.addEventListener('click', () => {
      selectLayer(layer.id);
      setHistory('replaceState', '#index');
    });
    layerButtons.set(layer.id, button);
    byId('index-layers').append(button);
  }
  indexSearch.addEventListener('input', filterIndex);
  window.addEventListener('fe-language', filterIndex);
  for (const link of index.querySelectorAll('a[data-index-layer]')) {
    link.addEventListener('click', event => {
      if (modifiedClick(event)) return;
      event.preventDefault();
      selectLayer(link.dataset.indexLayer);
      setHistory('pushState', link.hash);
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
    selectLayer('L0');
    setHistory('pushState', '#index');
    index.scrollTop = 0;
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
  const short = { threshold: '大厅', station: 'Station', institute: '研究所', archive: '档案馆', west: '站西街' };
  const width = 68;
  const depth = 36;
  const minX = -41;
  const minZ = -24;
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', `${minX} ${minZ} ${width} ${depth}`);
  svg.setAttribute('preserveAspectRatio', 'none');
  svg.setAttribute('aria-hidden', 'true');
  plan.append(svg);
  for (const [room, space] of rooms) {
    if(space.anomaly)continue;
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
  const gates = new Set(rooms.flatMap(([id]) => outgoing(id).map(edge => edge.gate).filter(gate=>gate&&gate.position!==5)));
  for (const gate of gates) {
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
  qualityToggle.hidden = cinemaToggle.hidden = !ready;
  climate.hidden = !ready;
  touchToggle.hidden = !ready;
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
    if (state === 'unavailable' || location.hash === '#index') setMode('index');
  }
  touchControls.hidden = !ready;
  status.hidden = ready;
  status.textContent = message;
  sceneToggle.hidden = false;
  sceneToggle.disabled = state === 'loading';
  sceneToggle.textContent = ready ? 'Turn Off 3D' : 'Turn On 3D';
}

function stopScene(state, message) {
  scene?.dispose();
  scene = undefined;
  display(state, message);
}

async function startScene() {
  if (scene || loading || document.body.dataset.mode === 'index' || inArchive()) return;
  loading = true;
  display('loading', 'Opening the Between…');
  try {
    const { createScene } = await import('./scene.js?v=cinema2');
    scene = createScene({
      sky: climate.value,
      host, stick, low, anomaly:()=>emergence.active(), archiveAnomaly:()=>sfEmergence.active(), invertTouch: () => inverted,
      onPose(room, current, floor) {
        id = room;
        pose = current;
        if(leaveZero&&room==='station'&&current[0]<4.7){emergence.exit();leaveZero=false;}
        byId('viewer-level').textContent = floor > 2.8 ? 'L0 · 夹层' : spaces[room].layer;
        const now = performance.now();
        if (now - lastSave > 800) {
          save();
          lastSave = now;
        }
      },
      onEnter(room, current) {
        if(room==='zero'){emergence.enter();stationTone();}
        if(id==='zero'&&room==='station')leaveZero=true;
        id = room;
        visits.room(room);
        pose = current;
        setHistory('pushState', `#space=${room}`);
        updatePanel(room);
      },
      onTarget(room, target) {
        if (target==='sf-possible-record'&&room==='archive')return inspectPossibility(sfEmergence.active());
        if (target === 'index') return showDirectory(room);
        if (room === 'archive' && archiveWorks.some(work => work.id === target)) {
          return openArchive(null, workRoute(target));
        }
        const route = outgoing(room).find(edge => edge.to === target);
        if (!route) return;
        if (route.mode === 'walk') moveTo(target);
        else {
          const href = appHref(spaces[target]);
          if (href) {
            save();
            visits.visit(spaces[target].app ?? target);
            if (new URL(href, location.href).origin === location.origin) location.assign(href);
            else window.open(href, '_blank', 'noopener');
          }
        }
      },
      onLost() {
        stopScene('unavailable', '3D view was interrupted. Use the map or restart 3D.');
      }
    });
    scene.position(id, pose);
    scene.setPaused(document.body.dataset.mode === 'index' || archive.open);
    display('ready');
  } catch {
    stopScene('unavailable', '3D is unavailable. Use the map or open a destination directly.');
  } finally {
    loading = false;
  }
}

sceneToggle.addEventListener('click', () => {
  if (scene) {
    remember('view', 'off');
    stopScene('off', '3D is off. Use the map to choose a destination.');
  } else {
    remember('view', 'on');
    startScene();
  }
});
qualityToggle.setAttribute('aria-pressed', String(low));
qualityToggle.addEventListener('click', () => {
  low = !low;
  if(low){feCinema.set(false);cinemaToggle.setAttribute('aria-pressed','false')}
  remember('quality', low ? 'low' : 'standard');
  qualityToggle.setAttribute('aria-pressed', String(low));
  scene?.setQuality(low);
});
window.addEventListener('popstate', restore);
let lastEmergenceId;
setInterval(()=>{
  if(document.hidden || !['station','zero','archive'].includes(id))return;
  const next=(id==='archive'?sfEmergence:emergence).active()?.id??null;
  if(next!==lastEmergenceId){
    lastEmergenceId=next;scene?.refresh();
    if(id==='archive')updatePanel(id);
    if(id==='station'){
      updateLocationDescription(id);
      const zeroButton=mapButtons.get('zero');
      if(zeroButton)zeroButton.hidden=!eventActive();
    }
  }
},15000);
window.addEventListener('hashchange', restore);
window.addEventListener('pagehide', () => { reader.saveProgress(); save(); });

renderMap();
bindIndex();
restore();
canStartScene = true;
hud.hidden = false;
sceneToggle.hidden = false;
if (stored('view') === 'off') display('off', '3D is off. Use the map to choose a destination.');
else startScene();
