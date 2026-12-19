import '../../cinema.js?v=1';
import { work } from './work.js';
import { sections } from './world-layout.js';
import { setupReader, chapterText } from './reader.js';

import { sequence, step, track, transitions } from './narrative.js';
const $ = (id) => document.getElementById(id);
const canvas = document.querySelector('canvas'),
  audio = document.querySelector('audio');
const saveKey = 'fe-endless-v1';
let state = {};
try {
  state = JSON.parse(localStorage.getItem(saveKey)) || {};
} catch {}
let high = feCinema.enabled || (state.high ?? !matchMedia('(pointer: coarse)').matches);
let active = false,
  game,
  chapter,
  mode,
  photo = false,
  busy = false,
  ambient,
  url;
const key = (n) => work.chapters[n - 1];
const info = (n) => work.scenes[key(n)];
function save() {
  if (!active || photo || busy) return;
  const visits = { ...state.visits, ...(key(chapter) ? { [key(chapter)]: true } : {}) };
  // A detour through the gallery must not overwrite a story bookmark.
  state =
    mode === 'free' && state.mode === 'journey'
      ? { ...state, visits, high }
      : { chapter, mode, high, index, automatic, follow, pose: chapter === 11 ? null : game.pose(), visits };
  try {
    localStorage.setItem(saveKey, JSON.stringify(state));
  } catch {
    $('note').textContent = '当前浏览器无法保存探索进度。';
  }
  $('resume').hidden = false;
}
function pause() {
  game?.pause(chapter === 11 || !active || busy || !!document.querySelector('dialog[open]'));
}
const reader = setupReader((n) => {
  if (!info(n)) return;
  if (inStory() && n === chapter) return;
  visit(n, inStory() ? 'journey' : 'free');
});
document.querySelectorAll('dialog').forEach((d) => d.addEventListener('close', pause));
function read(n) {
  save();
  game?.pause(true);
  const previous = chapterText(chapter);
  reader(n);
  document.querySelector('.endless-reader').addEventListener(
    'close',
    () => {
      if (inStory() && !busy && previous !== chapterText(chapter)) {
        present(0);
        save();
      }
    },
    { once: true },
  );
}
$('book').onclick = () => read(0);
$('read').onclick = () => read(chapter);
$('home').onclick = home;
function home() {
  save();
  active = false;
  pause();
  canvas.hidden = $('hud').hidden = true;
  $('cover').hidden = false;
  $('hud').classList.remove('spatial-world');
  for (const b of $('gallery').children) b.title = state.visits?.[b.dataset.id] ? '已到访' : '自由探索';
  audio.pause();
  ambient?.suspend();
  $('sound').textContent = '环境声 · 关';
}
function preview(n, message) {
  home();
  const d = $('preview');
  d.querySelector('img').src = 'views/' + key(n) + '.jpg';
  d.querySelector('p').textContent = info(n)[0] + ' · ' + message + '。可返回阅读原文。';
  d.querySelector('button').onclick = () => d.close();
  d.showModal();
}
let index = 0,
  parts = [],
  automatic = true,
  elapsed = 0,
  duration = 0,
  currentScene = null;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
let follow = !reduced;
const inStory = () => active && mode === 'journey';
const connected = (a, b) =>
  a === b || (['theatre', 'backstage'].includes(a) && ['theatre', 'backstage'].includes(b));
function setTravel() {
  if (!game) return;
  game.follow(
    inStory() && !collapsed && chapter !== 11 && automatic && follow && !photo
      ? track(chapter, (index + 1) / parts.length)
      : null,
  );
}
let collapsed = false;
function syncCaptions() {
  const visible = inStory() && !$('story').hidden;
  $('captions').hidden = !visible || chapter === 11;
  $('captions').textContent = collapsed ? '显示字幕' : '收起字幕';
  $('captions').setAttribute('aria-expanded', String(!collapsed));
  $('story').classList.toggle('collapsed', collapsed);
  $('story').classList.toggle('playing', automatic);
  $('auto').textContent = automatic ? '暂停连播' : '继续连播';
  $('auto').title = $('auto').textContent;
  $('hud').classList.toggle('subtitled', visible && !collapsed && chapter !== 11);
}
$('captions').onclick = () => {
  collapsed = !collapsed;
  syncCaptions();
  setTravel();
};
function present(i) {
  const text = chapterText(chapter);
  parts = sequence(chapter, text);
  index = i === -1 ? parts.length - 1 : Math.min(Math.max(0, Number.isInteger(i) ? i : 0), parts.length - 1);
  elapsed = 0;
  duration = Math.max(5300, parts[index].length * 190 + 1250);
  $('source').textContent =
    (text.trim() ? '原作 · HCHO.x' : '改编导读') + '　' + (index + 1) + ' / ' + parts.length;
  $('lines').textContent = parts[index].trim();
  $('lines').scrollTop = 0;
  $('progress').firstElementChild.style.transform = 'scaleX(0)';
  $('prev').disabled = chapter === 1 && index === 0;
  $('next').textContent = chapter === 12 && index === parts.length - 1 ? '留在路上' : '下一段 ›';
  syncCaptions();
  if (!reduced) $('lines').animate([{ opacity: 0.15 }, { opacity: 1 }], { duration: 420 });
  setTravel();
}
async function visit(n, kind, pose, i = 0, force = false) {
  const journey = kind === 'journey',
    interlude = n === 11 && journey;
  if (busy || (!interlude && !info(n))) return;
  const swap = force || !active || !journey || !inStory() || !connected(currentScene, key(n)) || !!pose;
  busy = true;
  game?.pause(true);
  if (swap) {
    $('loading').textContent = journey ? transitions[n] || info(n)?.[0] : info(n)[0];
    $('loading').hidden = false;
    if (!reduced) await $('loading').animate([{ opacity: 0 }, { opacity: 1 }], { duration: 430 }).finished;
  }
  try {
    if (!interlude && swap) {
      if (!canvas.getContext('webgl2', { antialias: true })) {
        preview(n, 'WebGL 2 不可用，显示运行截图');
        return;
      }
      game ??= (await import('./engine.js?v=cinema1')).engine(canvas, $('stick'));
      await game.load(key(n), high, pose);
    }
    currentScene = key(n);
    chapter = n;
    mode = kind;
    active = true;
    $('marker').hidden = true;
    $('cover').hidden = true;
    canvas.hidden = interlude;
    $('hud').hidden = false;
    $('hud').classList.remove('spatial-world');
    $('hud').classList.toggle('interlude', interlude);
    $('story').hidden = !journey;
    if (!journey || interlude || !force) collapsed = false;
    syncCaptions();
    const place = interlude ? '幕间' : info(n)[0];
    $('label').textContent = (journey ? 'Ch. ' + n + '　' : '') + place;
    $('place').textContent = interlude ? '幕间' : place + ' · ' + info(n)[3];
    $('quality').textContent = '画质 · ' + (high ? '高' : '低');
    for (const id of ['quality', 'reset', 'photo', 'stick']) $(id).hidden = interlude;
    if (journey) present(i);
    if (swap && !reduced)
      await $('loading').animate([{ opacity: 1 }, { opacity: 0 }], { duration: 520 }).finished;
  } catch (error) {
    console.error(error);
    if (interlude) home();
    else preview(n, '场景加载失败，显示运行截图');
  } finally {
    busy = false;
    $('loading').hidden = true;
    pause();
    save();
  }
}
function advance(direction) {
  if (!inStory() || busy || photo) return;
  const [n, i] = step(chapter, index, parts.length, direction);
  if (chapter === n && index === i) {
    if (direction > 0) {
      automatic = false;
      $('story').hidden = true;
      syncCaptions();
      setTravel();
      save();
    }
    return;
  }
  if (n === chapter) {
    present(i);
    save();
  } else visit(n, 'journey', undefined, i);
}
async function exploreWorld(n=1,pose) {
  if(busy)return;
  const start=sections.find(c=>c.chapter===n)??sections[0];
  busy=true;
  game?.pause(true);
  $('loading').hidden=false;
  $('loading').textContent='ENDLESS　 ·　 正在进入';
  try {
    if(!canvas.getContext('webgl2',{antialias:true})) {
      preview(start.chapter,'WebGL 2 不可用，显示运行截图');
      return;
    }
    game??=(await import('./engine.js?v=cinema1')).engine(canvas,$('stick'));
    active=true;
    mode='world';
    chapter=start.chapter;
    $('cover').hidden=true;
    canvas.hidden=$('hud').hidden=false;
    $('hud').classList.remove('interlude');
    $('hud').classList.add('spatial-world');
    $('story').hidden=$('marker').hidden=true;
    syncCaptions();
    for(const id of ['quality','reset','photo','stick']) $(id).hidden=false;
    $('quality').textContent='画质 · '+(high?'高':'低');
    await game.loadConnected(high,pose,(section)=>{
      chapter=section.chapter;
      const name=work.scenes[section.id][0];
      $('label').textContent=$('place').textContent=name;
      document.body.dataset.endlessPlace=section.id;
    },[start.x,start.z]);
  } catch(error) {
    console.error(error);
    preview(start.chapter,'空间漫游加载失败，显示运行截图');
  } finally {
    busy=false;
    $('loading').hidden=true;
    pause();
    save();
  }
}
$('connected').onclick=()=>exploreWorld();
$('journey').onclick = () => {
  automatic = true;
  follow = !reduced;
  visit(1, 'journey');
};
$('prev').onclick = () => advance(-1);
$('next').onclick = () => advance(1);
$('auto').onclick = () => {
  automatic = !automatic;
  syncCaptions();
  setTravel();
  save();
};
$('resume').hidden = !info(state.chapter) && state.chapter !== 11;
$('resume').onclick = () => {
  automatic = state.automatic ?? true;
  follow = !reduced && (state.follow ?? true);
  if(state.mode==='world') exploreWorld(state.chapter,state.pose);
  else visit(state.chapter, state.mode, state.pose, state.index);
};
let lastTick = performance.now();
setInterval(() => {
  const now = performance.now(),
    dt = Math.min(400, now - lastTick);
  lastTick = now;
  if (
    !inStory() ||
    collapsed ||
    busy ||
    photo ||
    !automatic ||
    document.hidden ||
    document.querySelector('dialog[open]')
  )
    return;
  elapsed += dt;
  const fraction = Math.min(1, elapsed / duration);
  $('progress').firstElementChild.style.transform = 'scaleX(' + fraction + ')';
  const lines = $('lines');
  if (lines.scrollHeight > lines.clientHeight)
    lines.scrollTop =
      Math.max(0, Math.min(1, (fraction - 0.23) / 0.55)) * (lines.scrollHeight - lines.clientHeight);
  if (elapsed >= duration) {
    if (chapter === 12 && index === parts.length - 1) {
      elapsed = 0;
      $('auto').click();
      return;
    }
    advance(1);
  }
}, 100);
$('lines').addEventListener('pointerdown', () => {
  if (automatic) $('auto').click();
});
function takeControl() {
  if (inStory()) {
    follow = false;
    setTravel();
  }
}
$('stick').addEventListener('pointerdown', takeControl);
addEventListener('keydown', (e) => {
  if (!inStory() || collapsed || photo || busy || $('story').hidden || document.querySelector('dialog[open]'))
    return;
  if (/^(w|a|s|d|ArrowUp|ArrowDown|ArrowLeft|ArrowRight)$/i.test(e.key)) takeControl();
  if (e.code === 'Space' && !e.repeat) {
    e.preventDefault();
    $('auto').click();
  }
});
for (const [id, [name, n, title]] of Object.entries(work.scenes)) {
  const b = document.createElement('button');
  b.dataset.id = id;
  b.innerHTML = '<img alt="" src="views/' + id + '.jpg"><span>' + name + '</span>';
  b.setAttribute('aria-label', name + ' / ' + title);
  b.onclick = () => visit(n, 'free');
  $('gallery').append(b);
}
home();
$('settings').onclick = () => {
  save();
  $('menu').showModal();
  pause();
};
$('go').onclick = () => $('menu').close();
$('reset').onclick = () => {
  game.reset();
  $('menu').close();
};
$('quality').onclick = () => {
  high = !high;
  if(!high&&feCinema.enabled)feCinema.set(false);
  $('menu').close();
  if(mode==='world') exploreWorld(chapter,game.pose());
  else visit(chapter, mode, game.pose(), index, true);
};
$('music').onchange = (e) => {
  const file = e.target.files[0];
  if (!file) return;
  if (url) URL.revokeObjectURL(url);
  audio.src = url = URL.createObjectURL(file);
};
$('sound').onclick = async () => {
  if (!ambient) {
    ambient = new AudioContext();
    const noise = ambient.createBuffer(1, ambient.sampleRate * 3, ambient.sampleRate);
    const samples = noise.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = (Math.random() - 0.5) * 0.047;
    const source = ambient.createBufferSource(),
      filter = ambient.createBiquadFilter();
    filter.frequency.value = 740;
    source.buffer = noise;
    source.loop = true;
    source.connect(filter).connect(ambient.destination);
    source.start();
    await ambient.resume();
  } else if (ambient.state === 'running') await ambient.suspend();
  else await ambient.resume();
  $('sound').textContent = '环境声 · ' + (ambient.state === 'running' ? '开' : '关');
};
$('photo').onclick = () => {
  save();
  photo = true;
  setTravel();
  $('hud').hidden = true;
  $('camera').hidden = false;
};
$('zoom').oninput = (e) => game.fov(+e.target.value);
$('freeze').onchange = (e) => game.freeze(e.target.checked);
$('hide').onclick = () => ($('camera').hidden = true);
canvas.onclick = () => {
  if (photo) $('camera').hidden = false;
};
$('shot').onclick = () => {
  const link = document.createElement('a');
  link.download = 'ENDLESS-' + key(chapter) + '.jpg';
  link.href = game.shot();
  link.click();
};
$('exit').onclick = () => {
  photo = false;
  setTravel();
  $('hud').hidden = false;
  $('camera').hidden = true;
  $('zoom').value = 68;
  $('freeze').checked = false;
  game.fov(68);
  game.freeze(false);
};
addEventListener('keydown', (e) => {
  if (document.querySelector('dialog[open]') || !active || busy) return;
  if (e.key === 'Escape') $(photo ? 'exit' : 'settings').click();
  if (e.key === 'p' && chapter !== 11) $(photo ? 'exit' : 'photo').click();
  if (e.key === 'r' && chapter !== 11) game.reset();
});
addEventListener('pagehide', save);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) save();
});
setInterval(save, 6000);
// Labels are optional. They never advance the book or expose later chapters.
const marker = $('marker');
setInterval(() => {
  if (!active || mode==='world' || inStory() || busy || photo || document.querySelector('dialog[open]')) return;
  const [x, z] = game.pose(),
    id = key(chapter);
  const theatre = id === 'theatre' || id === 'backstage';
  const label = theatre
    ? z < -15
      ? '化妆镜 · 改编'
      : z < -8
        ? '升降台'
        : z < 0
          ? '观众席'
          : ''
    : id === 'bar'
      ? z < -12
        ? '酒馆出口'
        : x > -0.65
          ? '吧台 · 彩色杯盏'
          : ''
      : id === 'debate'
        ? z < -8
          ? '辩手席'
          : '观众席'
        : z < -28
          ? '双路'
          : z < -6
            ? '雨后巷道'
            : '';
  marker.hidden = !label;
  marker.textContent = label + '　↗';
  marker.onclick = () => {
    if (label === '酒馆出口') return home();
    read(mode === 'journey' ? chapter : theatre ? (z < -15 ? 4 : z < -8 ? 1 : 4) : chapter);
  };
}, 500);
