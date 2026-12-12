const key = 'fe-narrative-local-v1';
const positionKey = key + '-position';
export const MAX_MANUSCRIPT_BYTES = 512 * 1024;

export async function readManuscript(file) {
  if (!/\.(txt|md|markdown)$/i.test(file.name)) throw new Error('请选择 TXT 或 Markdown 文件。');
  if (!file.size || file.size > MAX_MANUSCRIPT_BYTES) throw new Error('文件必须非空，且不超过 512 KiB。');
  let text;
  try { text = new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer()); }
  catch { throw new Error('无法读取。请确认文件使用 UTF-8 编码。'); }
  if (!text.trim() || text.includes('\0')) throw new Error('文件没有有效的文本正文。');
  return { version: 1, id: crypto.randomUUID(), title: file.name, text };
}

export function bindArchive(dialog) {
  const find = selector => dialog.querySelector(selector);
  const input = find('#archive-import');
  const status = find('#archive-status');
  const reading = find('#archive-reading');
  const title = find('#archive-title');
  const body = find('#archive-text');
  let work;
  let progress = 0;
  let pending = 0;
  let saved = false;

  function render() {
    reading.hidden = !work;
    title.textContent = work?.title ?? '';
    body.textContent = work?.text ?? '';
  }

  try {
    const value = JSON.parse(localStorage.getItem(key));
    if (value !== null) {
      if (value.version !== 1 || !['id', 'title', 'text'].every(k => typeof value[k] === 'string') ||
          value.text.length > MAX_MANUSCRIPT_BYTES) throw new Error();
      work = value;
      saved = true;
      const state = JSON.parse(localStorage.getItem(positionKey));
      if (state?.id === work.id && Number.isFinite(state.progress)) progress = Math.max(0, state.progress);
    }
  } catch {
    status.textContent = '无法恢复上次的本地阅览记录。可重新选择原稿。';
  }
  render();

  function saveProgress() {
    if (!work || !dialog.open) return;
    progress = body.scrollTop;
    if (!saved) return;
    try { localStorage.setItem(positionKey, JSON.stringify({ id: work.id, progress })); }
    catch { status.textContent = '无法保存阅读位置，正文仍可阅读。'; }
  }

  body.addEventListener('scroll', saveProgress, { passive: true });
  input.addEventListener('change', async () => {
    const file = input.files[0];
    input.value = '';
    if (!file) return;
    const sequence = ++pending;
    let next;
    try { next = await readManuscript(file); }
    catch (error) {
      if (sequence === pending) status.textContent = error.message;
      return;
    }
    if (sequence !== pending) return;
    work = next;
    progress = 0;
    render();
    body.scrollTop = 0;
    try {
      localStorage.setItem(key, JSON.stringify(work));
      saved = true;
      status.textContent = '已导入，仅保存在当前浏览器。';
    } catch {
      saved = false;
      status.textContent = '浏览器未能保存这份原稿。可在本页阅读，刷新后不会保留本次导入。';
    }
  });

  return { saveProgress, restoreProgress() { body.scrollTop = progress; } };
}
