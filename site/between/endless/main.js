import { work } from './work.js';
import { setupReader, excerpt } from './reader.js';

const $ = (id) => document.getElementById(id);
const canvas = document.querySelector('canvas'),
  audio = document.querySelector('audio');
const saveKey = 'fe-endless-v1';
let state = {};
try {
  state = JSON.parse(localStorage.getItem(saveKey)) || {};
} catch {}
let high = state.high ?? !matchMedia('(pointer: coarse)').matches;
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
  state = { chapter, mode, high, pose: game.pose(), visits: { ...state.visits, [key(chapter)]: true } };
  try {
    localStorage.setItem(saveKey, JSON.stringify(state));
  } catch {
    $('note').textContent = '当前浏览器无法保存探索进度。';
  }
  $('resume').hidden = false;
}
function pause() {
  game?.pause(!active || busy || !!document.querySelector('dialog[open]'));
}
const reader = setupReader((n) => {
  if (!info(n)) return;
  if ($('page').open) $('page').close();
  visit(n, 'free');
});
document.querySelectorAll('dialog').forEach((d) => d.addEventListener('close', pause));
function read(n) {
  save();
  game?.pause(true);
  reader(n);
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
async function visit(n, kind, pose) {
  if (busy || !info(n)) return;
  busy = true;
  $('loading').hidden = false;
  await new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(res)));
  try {
    if (!canvas.getContext('webgl2', { antialias: true })) {
      preview(n, 'WebGL 2 不可用，显示运行截图');
      return;
    }
    game ??= (await import('./engine.js')).engine(canvas, $('stick'));
    await game.load(key(n), high, pose);
    chapter = n;
    mode = kind;
    active = true;
    $('marker').hidden = true;
    $('cover').hidden = true;
    canvas.hidden = $('hud').hidden = false;
    $('label').textContent = (mode === 'journey' ? 'Ch. ' + n + '　' : '') + info(n)[0];
    $('next').hidden = mode !== 'journey';
    $('next').textContent = n === 12 ? '回到作品' : '下一章 →';
    $('place').textContent = info(n)[0] + ' · ' + info(n)[3];
    $('quality').textContent = '画质 · ' + (high ? '高' : '低');
  } catch (error) {
    console.error(error);
    preview(n, '场景加载失败，显示运行截图');
  } finally {
    busy = false;
    $('loading').hidden = true;
    pause();
    save();
  }
}
function leaf(n) {
  if (n > 12) return home();
  save();
  game?.pause(true);
  const d = $('page');
  $('chapter').textContent = 'CHAPTER　' + String(n).padStart(2, '0') + '　/　12';
  $('caption').textContent = n === 11 ? '地点留白' : info(n)[0];
  $('quote').textContent = excerpt(n) || '可通过「原作阅读」导入本机原稿，显示这一章的片段。';
  $('enter').textContent = n === 11 ? '前往第十二章' : '进入空间';
  $('enter').onclick = () => {
    d.close();
    if (n === 11) return leaf(12);
    const same = active && key(n) === key(chapter);
    if (same) {
      chapter = n;
      mode = 'journey';
      $('label').textContent = 'Ch. ' + n + '　' + info(n)[0];
      save();
      return;
    }
    visit(n, 'journey');
  };
  $('full').onclick = () => {
    read(n);
    document.querySelector('.endless-reader').addEventListener(
      'close',
      () => {
        if (d.open && excerpt(n)) $('quote').textContent = excerpt(n);
      },
      { once: true },
    );
  };
  $('back').onclick = () => d.close();
  d.showModal();
}
$('journey').onclick = () => leaf(1);
$('next').onclick = () => leaf(chapter + 1);
$('resume').hidden = !info(state.chapter);
$('resume').onclick = () => visit(state.chapter, state.mode, state.pose);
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
  $('menu').close();
  visit(chapter, mode, game.pose());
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
  if (e.key === 'p') $(photo ? 'exit' : 'photo').click();
  if (e.key === 'r') game.reset();
});
addEventListener('pagehide', save);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) save();
});
setInterval(save, 6000);
// Labels are optional. They never advance the book or expose later chapters.
const marker = $('marker');
setInterval(() => {
  if (!active || busy || photo || document.querySelector('dialog[open]')) return;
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
    if (label === '酒馆出口') return mode === 'journey' ? leaf(11) : home();
    read(mode === 'journey' ? chapter : theatre ? (z < -15 ? 4 : z < -8 ? 1 : 4) : chapter);
  };
}, 500);
