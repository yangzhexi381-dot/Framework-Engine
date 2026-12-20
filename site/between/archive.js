const legacyKey = 'fe-narrative-local-v1';
const legacyPosition = legacyKey + '-position';
export const libraryKey = 'fe-narrative-library-v2';
export const positionsKey = 'fe-narrative-positions-v2';
export const MAX_MANUSCRIPT_BYTES = 512 * 1024;
const maxLibraryBytes = 2 * 1024 * 1024;
const maxEntries = 40;
const validId = /^[a-zA-Z0-9-]{1,80}$/;
const fileTitle = /\.(txt|md|markdown)$/i;
const byteSize = value => new TextEncoder().encode(value).length;
const empty = () => ({ version: 2, active: null, entries: [] });
const validText = text => typeof text === 'string' && text.trim() && !text.includes('\0') &&
  text.length <= MAX_MANUSCRIPT_BYTES && byteSize(text) <= MAX_MANUSCRIPT_BYTES;
const validPosition = n => Number.isFinite(n) && n >= 0 && n <= 1e8;

export async function readManuscript(file) {
  if (!fileTitle.test(file.name) || file.name.length > 255) throw new Error('请选择 TXT 或 Markdown 文件。');
  if (!file.size || file.size > MAX_MANUSCRIPT_BYTES) throw new Error('文件必须非空，且不超过 512 KiB。');
  let text;
  try { text = new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer()); }
  catch { throw new Error('无法读取。请确认文件使用 UTF-8 编码。'); }
  if (!validText(text)) throw new Error('文件没有有效的文本正文。');
  return { version: 1, id: crypto.randomUUID(), title: file.name, text };
}

export function validateLibrary(value) {
  if (value?.version !== 2 || !Array.isArray(value.entries) || value.entries.length > maxEntries) throw new Error('invalid library');
  const ids = new Set();
  const texts = new Set();
  const entries = value.entries.map(entry => {
    if (typeof entry?.id !== 'string' || !validId.test(entry.id) || ids.has(entry.id) ||
        typeof entry.title !== 'string' || !entry.title.trim() || entry.title.length > 255 ||
        !validText(entry.text) || texts.has(entry.text)) throw new Error('invalid manuscript');
    ids.add(entry.id);
    texts.add(entry.text);
    return { id: entry.id, title: entry.title, text: entry.text };
  });
  if (entries.length ? !ids.has(value.active) : value.active !== null) throw new Error('invalid selection');
  const state = { version: 2, active: value.active, entries };
  if (byteSize(JSON.stringify(state)) > maxLibraryBytes) throw new Error('library too large');
  return state;
}

export function migrateLegacy(doc, position) {
  if (doc?.version !== 1) throw new Error('invalid legacy manuscript');
  const state = validateLibrary({ version: 2, active: doc.id, entries: [doc] });
  return { state, positions: position?.id === doc.id && validPosition(position.progress) ?
    { [doc.id]: position.progress } : {} };
}

export function validateBackup(value) {
  const state = validateLibrary(value?.library);
  if (value?.format !== 'FE-local-narrative' || value.version !== 1 ||
      !value.positions || Array.isArray(value.positions) || typeof value.positions !== 'object') {
    throw new Error('invalid backup');
  }
  const positions = {};
  for (const entry of state.entries) {
    const n = Object.hasOwn(value.positions, entry.id) ? value.positions[entry.id] : undefined;
    if (n === undefined) continue;
    if (!validPosition(n)) throw new Error('invalid progress');
    Object.defineProperty(positions, entry.id, { value: n, enumerable: true, writable: true, configurable: true });
  }
  return { state, positions };
}

export function bindArchive(dialog) {
  const find = selector => dialog.querySelector(selector);
  const local = find('#archive-local');
  const input = find('#archive-import');
  const status = find('#archive-status');
  const reading = find('#archive-reading');
  const title = find('#archive-title');
  const body = find('#archive-text');
  const search = find('#archive-search');
  const shelf = find('#archive-shelf');
  const restore = find('#archive-restore');
  let state = empty();
  let positions = Object.create(null);
  let pending = 0;
  let timer;
  let dataUnreadable = false;

  function cleanOld() {
    localStorage.removeItem(legacyKey);
    localStorage.removeItem(legacyPosition);
  }

  function parsePosition(key) {
    try { return JSON.parse(localStorage.getItem(key)); }
    catch { return null; }
  }

  try {
    const next = JSON.parse(localStorage.getItem(libraryKey));
    if (next !== null) {
      state = validateLibrary(next);
      const raw = parsePosition(positionsKey);
      for (const item of state.entries) if (Object.hasOwn(raw ?? {}, item.id) && validPosition(raw[item.id])) positions[item.id] = raw[item.id];
    } else {
      const old = JSON.parse(localStorage.getItem(legacyKey));
      if (old !== null) {
        const migrated = migrateLegacy(old, parsePosition(legacyPosition));
        state = migrated.state;
        Object.assign(positions, migrated.positions);
        try {
          localStorage.setItem(positionsKey, JSON.stringify(positions));
          localStorage.setItem(libraryKey, JSON.stringify(state));
          cleanOld();
        } catch { status.textContent = '已打开旧副本，浏览器未能完成保存迁移。'; }
      }
    }
  } catch {
    dataUnreadable = true;
    status.textContent = '无法读取本地书架。原数据未改动；可以从有效备份恢复。';
  }

  function flushPosition() {
    clearTimeout(timer);
    timer = undefined;
    try { localStorage.setItem(positionsKey, JSON.stringify(positions)); }
    catch { status.textContent = '无法保存阅读位置，正文仍可阅读。'; }
  }

  function saveProgress() {
    if (!state.active || !dialog.open || local.hidden) return;
    positions[state.active] = body.scrollTop;
    flushPosition();
  }

  function restoreProgress() { body.scrollTop = positions[state.active] ?? 0; }

  function renderShelf() {
    const q = search.value.trim().toLocaleLowerCase();
    const matches = state.entries.filter(e => !q || e.title.toLocaleLowerCase().includes(q) ||
      e.text.toLocaleLowerCase().includes(q));
    shelf.replaceChildren(...matches.map(e => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = e.title;
      button.setAttribute('aria-pressed', String(state.active === e.id));
      button.onclick = () => {
        if (e.id === state.active) return;
        saveProgress();
        if (write({ ...state, active: e.id })) { render(); title.focus(); }
      };
      return button;
    }));
    if (!matches.length) shelf.textContent = q ? '没有匹配的原稿。' : '书架空着。导入一份本地原稿开始阅读。';
  }

  function render() {
    const work = state.entries.find(e => e.id === state.active);
    reading.hidden = !work;
    title.textContent = work?.title ?? '';
    body.textContent = work?.text ?? '';
    renderShelf();
    if (dialog.open) restoreProgress();
  }

  function write(next, { restoring = false } = {}) {
    if (dataUnreadable && !restoring) {
      status.textContent = '现有书架无法读取。为避免覆盖，请先恢复有效备份。';
      return false;
    }
    try {
      const checked = validateLibrary(next);
      localStorage.setItem(libraryKey, JSON.stringify(checked));
      dataUnreadable = false;
      state = checked;
      return true;
    } catch {
      status.textContent = '无法保存。请检查浏览器存储；书架上限为 40 份或约 2 MiB。原记录未改动。';
      return false;
    }
  }

  body.addEventListener('scroll', () => {
    if (!state.active || !dialog.open || local.hidden) return;
    positions[state.active] = body.scrollTop;
    clearTimeout(timer);
    timer = setTimeout(flushPosition, 160);
  }, { passive: true });
  search.addEventListener('input', renderShelf);

  input.addEventListener('change', async () => {
    const file = input.files[0];
    input.value = '';
    if (!file) return;
    const token = ++pending;
    let next;
    try { next = await readManuscript(file); }
    catch (error) { if (token === pending) status.textContent = error.message; return; }
    if (token !== pending) return;
    saveProgress();
    const duplicate = state.entries.find(e => e.text === next.text);
    const target = duplicate ?? next;
    if (write({ ...state, active: target.id, entries: duplicate ? state.entries : [...state.entries, next] })) {
      search.value = '';
      render();
      status.textContent = duplicate ? '正文相同，已打开书架上的原稿，没有重复添加。' : '已导入，仅保存在当前浏览器。';
    }
  });

  find('#archive-remove').addEventListener('click', () => {
    if (!state.active || !confirm(window.feLanguage.translate('删除书架上的这一份本地副本及进度？不会修改原文件、收藏或游戏存档。'))) return;
    const id = state.active;
    const entries = state.entries.filter(e => e.id !== id);
    // Retired v1 copies must not retain removed content on shared computers.
    if (!write({ ...state, active: entries[0]?.id ?? null, entries })) return;
    ++pending;
    delete positions[id];
    flushPosition();
    render();
    search.focus();
    status.textContent = '已删除该本地副本。';
    try { cleanOld(); } catch { status.textContent = '已从书架移除，浏览器未能确认清理旧版副本。'; }
  });

  find('#archive-backup').addEventListener('click', () => {
    if (dataUnreadable) { status.textContent = '书架无法读取，不能生成完整备份。'; return; }
    saveProgress();
    const link = document.createElement('a');
    const data = { format: 'FE-local-narrative', version: 1, library: state, positions };
    const href = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: 'application/json' }));
    link.href = href;
    link.download = 'FE-private-reading-backup.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(href), 1000);
    status.textContent = '备份包含原稿正文，请妥善保管。';
  });

  restore.addEventListener('change', async () => {
    const file = restore.files[0];
    restore.value = '';
    if (!file) return;
    const token = ++pending;
    let next;
    try {
      if (file.size > maxLibraryBytes + 8192) throw new Error();
      next = validateBackup(JSON.parse(await file.text()));
    } catch {
      if (token === pending) status.textContent = '备份无效，当前书架未改动。';
      return;
    }
    if (token !== pending || !confirm(window.feLanguage.translate('用此备份替换本机书架？不影响探索记录和游戏存档。'))) return;
    if (!write(next.state, { restoring: true })) return;
    positions = Object.assign(Object.create(null), next.positions);
    search.value = '';
    status.textContent = '已恢复本地书架。';
    try { cleanOld(); } catch { status.textContent = '书架已恢复，但浏览器未能清除旧版副本。'; }
    flushPosition();
    render();
  });

  render();
  return { saveProgress, restoreProgress };
}
