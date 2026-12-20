import { createJsonDocument } from '../src/data/json-document.js';
import { rooms } from './network.js?v=52';

const empty = () => ({ version: 1, room: 'threshold', visited: [], favorites: [] });

export function validateVisits(value, destinations) {
  const ids = list => Array.isArray(list) && list.length <= destinations.size &&
    list.every(id => destinations.has(id)) && new Set(list).size === list.length;
  if (value?.version !== 1 || !rooms.some(([id]) => id === value.room) ||
      !ids(value.visited) || !ids(value.favorites)) throw new Error('Invalid exploration record');
  return { version: 1, room: value.room, visited: [...value.visited], favorites: [...value.favorites] };
}

export function bindVisits(index, moveTo) {
  const links = new Map([...index.querySelectorAll('a[data-world]')].map(a => [a.dataset.world, a]));
  const key = 'fe-between-v1-visits';
  const record = createJsonDocument({ getStorage: () => localStorage, key });
  const byId = id => document.getElementById(id);
  const status = byId('visit-status');
  const stars = new Map();
  let state = empty();
  function load() {
    try { state = validateVisits(record.read() ?? empty(), links); }
    catch { status.textContent = '无法读取本地记录，仍可浏览。'; }
  }
  function render() {
    for (const [id, star] of stars) {
      const chosen = state.favorites.includes(id);
      star.textContent = chosen ? '★' : '☆';
      star.setAttribute('aria-pressed', String(chosen));
    }
    for (const field of ['favorites', 'visited']) {
      const list = byId(field);
      list.replaceChildren();
      if (!state[field].length) list.textContent = '暂无记录';
      for (const id of state[field]) {
        const link = document.createElement('a');
        link.href = links.get(id).href;
        link.dataset.world = id;
        if (link.origin !== location.origin) {
          link.target = '_blank';
          link.rel = 'noopener';
        }
        link.textContent = links.get(id).querySelector('strong').textContent;
        list.append(link);
      }
    }
    byId('visit-count').textContent = String(state.visited.length);
    byId('last-room').textContent = rooms.find(([id]) => id === state.room)[1].name;
  }
  function persist(next) {
    state = next;
    try { record.replace(state); status.textContent = ''; }
    catch { status.textContent = '当前浏览器无法保存，记录仅在本页有效。'; }
    render();
  }
  for (const [id, link] of links) {
    const star = document.createElement('button');
    star.type = 'button';
    star.className = 'star';
    star.setAttribute('aria-label', '收藏 ' + link.querySelector('strong').textContent);
    star.addEventListener('click', () => {
      const favorites = state.favorites.filter(item => item !== id);
      if (favorites.length === state.favorites.length) favorites.push(id);
      persist({ ...state, favorites });
    });
    link.after(star);
    stars.set(id, star);
  }
  byId('last-room').onclick = () => moveTo(state.room);
  byId('visit-export').onclick = () => {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' }));
    link.download = 'FE-exploration.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  };
  byId('visit-import').onchange = async event => {
    const file = event.target.files[0];
    event.target.value = '';
    if (!file) return;
    try {
      if (file.size > 32768) throw new Error('Oversized file');
      const next = validateVisits(JSON.parse(await file.text()), links);
      if (confirm(window.feLanguage.translate('用备份替换本机的 FE 探索记录与收藏？'))) persist(next);
    } catch { status.textContent = '备份格式或世界编号无效，已保留原记录。'; }
  };
  byId('visit-clear').onclick = () => {
    if (!confirm(window.feLanguage.translate('清除 FE 探索记录与收藏？各作品存档独立保存。'))) return;
    try {
      record.remove();
      state = empty();
      render();
      status.textContent = '探索记录已清除。';
    }
    catch { status.textContent = '浏览器拒绝清除本地记录。'; }
  };
  load();
  render();
  byId('journal').hidden = false;
  window.addEventListener('pageshow', event => { if (event.persisted) { load(); render(); } });
  window.addEventListener('storage', event => {
    if (!event.key || event.key === key) { load(); render(); }
  });
  return {
    room(id) { if (id !== state.room) persist({ ...state, room: id }); },
    visit(id) {
      if (links.has(id)) persist({ ...state, visited: [id, ...state.visited.filter(item => item !== id)] });
    }
  };
}
