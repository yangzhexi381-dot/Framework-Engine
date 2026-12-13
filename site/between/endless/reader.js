const BOOK_KEY = 'fe.endless.reader.book';
const POSITION_KEY = 'fe.endless.reader.position';
const SETTINGS_KEY = 'fe.endless.reader.settings';
const MAX_FILE = 32 * 1024 * 1024;
const MAX_XML = 8 * 1024 * 1024;
const MAX_TEXT = 1024 * 1024;
const MAX_LINES = 20_000;

let book;

function readStored(key) {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
}

function store(key, value) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

function parseBook(text) {
  const lines = text.replace(/^\uFEFF/, '').split(/\r\n?|\n/);
  if (text.length > MAX_TEXT || lines.length > MAX_LINES) throw new Error('正文超出导入大小限制。');
  if (!text.trim()) throw new Error('文件中没有可读正文。');

  const sections = [{ number: 0, heading: '卷首', lines: [] }];
  const numbers = new Set();
  for (const line of lines) {
    const match = /^\s*(?:Chapter\s*[.．:：]?\s*(\d+)|第\s*(\d+)\s*章)\s*$/i.exec(line);
    const number = match ? Number(match[1] ?? match[2]) : 0;
    if (number > 0 && !numbers.has(number) && Number.isSafeInteger(number)) {
      numbers.add(number);
      sections.push({ number, heading: line, lines: [] });
    } else {
      sections.at(-1).lines.push(line);
    }
  }
  return sections.filter(({ number, lines }) => number || lines.some((line) => line.trim()));
}

function getBook() {
  if (book !== undefined) return book;
  const text = readStored(BOOK_KEY);
  try {
    book = typeof text === 'string' ? parseBook(text) : [];
  } catch {
    book = [];
  }
  return book;
}

export function excerpt(number) {
  const section = getBook().find((entry) => entry.number === number);
  if (!section) return '';
  const text = section.lines.join(' ').replace(/\s+/g, ' ').trim();
  return text.length > 86 ? `${text.slice(0, 86)}…` : text;
}

function documentMember(buffer) {
  const data = new DataView(buffer);
  const bytes = new Uint8Array(buffer);
  const invalid = () => new Error('无法读取这个 DOCX 文件。');
  const endLimit = Math.max(0, bytes.length - 22 - 65_535);
  let end = bytes.length - 22;
  for (; end >= endLimit; end -= 1) {
    if (
      data.getUint32(end, true) === 0x06054b50 &&
      end + 22 + data.getUint16(end + 20, true) === bytes.length
    )
      break;
  }
  if (end < endLimit) throw invalid();

  const entryCount = data.getUint16(end + 10, true);
  const directoryEnd = data.getUint32(end + 12, true) + data.getUint32(end + 16, true);
  let entry = data.getUint32(end + 16, true);
  if (
    data.getUint32(end + 4, true) ||
    data.getUint16(end + 8, true) !== entryCount ||
    directoryEnd > end ||
    entryCount > 4096
  )
    throw invalid();

  const nameBytes = new TextEncoder().encode('word/document.xml');
  for (let index = 0; index < entryCount; index += 1) {
    if (entry + 46 > directoryEnd || data.getUint32(entry, true) !== 0x02014b50) throw invalid();
    const nameLength = data.getUint16(entry + 28, true);
    const next =
      entry + 46 + nameLength + data.getUint16(entry + 30, true) + data.getUint16(entry + 32, true);
    if (next > directoryEnd) throw invalid();
    const isDocument =
      nameLength === nameBytes.length && nameBytes.every((byte, i) => bytes[entry + 46 + i] === byte);
    if (isDocument) {
      const size = data.getUint32(entry + 24, true);
      const compressedSize = data.getUint32(entry + 20, true);
      const method = data.getUint16(entry + 10, true);
      const local = data.getUint32(entry + 42, true);
      const directoryStart = data.getUint32(end + 16, true);
      if (
        size > MAX_XML ||
        !size ||
        (method !== 0 && method !== 8) ||
        data.getUint16(entry + 8, true) & 1 ||
        local + 30 > directoryStart ||
        data.getUint32(local, true) !== 0x04034b50
      )
        throw invalid();
      const start = local + 30 + data.getUint16(local + 26, true) + data.getUint16(local + 28, true);
      if (start + compressedSize > directoryStart || (method === 0 && size !== compressedSize))
        throw invalid();
      return { bytes: bytes.subarray(start, start + compressedSize), size, method };
    }
    entry = next;
  }
  throw invalid();
}

async function readDocument(file) {
  const member = documentMember(await file.arrayBuffer());
  let xmlBytes = member.bytes;
  if (member.method === 8) {
    const stream = new Blob([member.bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
    const reader = stream.getReader();
    xmlBytes = new Uint8Array(member.size);
    let offset = 0;
    try {
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        if (offset + value.length > xmlBytes.length) {
          await reader.cancel();
          throw new Error('DOCX 正文超出导入大小限制。');
        }
        xmlBytes.set(value, offset);
        offset += value.length;
      }
      if (offset !== member.size) throw new Error('DOCX 正文不完整。');
    } finally {
      reader.releaseLock();
    }
  }
  const xmlText = new TextDecoder('utf-8', { fatal: true }).decode(xmlBytes);
  if (/<!DOCTYPE|<!ENTITY/i.test(xmlText)) throw new Error('DOCX 正文包含不支持的 XML 声明。');
  const xml = new DOMParser().parseFromString(xmlText, 'application/xml');
  const namespace = xml.documentElement.namespaceURI;
  if (
    namespace !== 'http://schemas.openxmlformats.org/wordprocessingml/2006/main' &&
    namespace !== 'http://purl.oclc.org/ooxml/wordprocessingml/main'
  ) {
    throw new Error('无法读取 DOCX 正文。');
  }
  const body = xml.getElementsByTagNameNS(namespace, 'body')[0];
  if (!body) throw new Error('DOCX 中没有正文。');
  const paragraphs = [];
  const openParagraphs = [];
  let node = body.firstElementChild;
  while (node && node !== body) {
    if (node.namespaceURI === namespace) {
      if (node.localName === 'p') {
        if (paragraphs.length >= MAX_LINES) throw new Error('正文超出导入大小限制。');
        const parts = [];
        openParagraphs.push(parts);
        paragraphs.push(parts);
      }
      const parts = openParagraphs.at(-1);
      if (parts) {
        if (node.localName === 't') parts.push(node.textContent);
        if (node.localName === 'tab') parts.push('\t');
        if (node.localName === 'br' || node.localName === 'cr') parts.push('\n');
      }
    }
    if (node.firstElementChild) {
      node = node.firstElementChild;
      continue;
    }
    while (node !== body) {
      if (node.localName === 'p' && node.namespaceURI === namespace) openParagraphs.pop();
      if (node.nextElementSibling) {
        node = node.nextElementSibling;
        break;
      }
      node = node.parentElement;
    }
  }
  return paragraphs.map((parts) => parts.join('')).join('\n');
}

function bound(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export function setupReader(onVisit) {
  const dialog = document.createElement('dialog');
  dialog.className = 'endless-reader';
  dialog.setAttribute('aria-labelledby', 'endless-reader-title');
  dialog.innerHTML = `
    <header class="endless-reader__header">
      <h2 id="endless-reader-title">无尽</h2>
      <span class="endless-reader__location"></span>
      <button type="button" class="endless-reader__close" aria-label="关闭阅读器" autofocus>×</button>
    </header>
    <div class="endless-reader__meter" aria-hidden="true"><div></div></div>
    <section class="endless-reader__empty">
      <h3>打开手稿</h3>
      <p>导入《无尽》的 DOCX 或 UTF-8 文本，正文和阅读进度只保存在此浏览器。</p>
      <button type="button" data-import>导入正文</button>
    </section>
    <div class="endless-reader__content" hidden>
      <details class="endless-reader__contents">
        <summary>目录</summary>
        <nav aria-label="章节目录"></nav>
      </details>
      <div class="endless-reader__scroll" tabindex="0" role="region" aria-label="正文"><article></article></div>
    </div>
    <footer class="endless-reader__footer" hidden>
      <div class="endless-reader__settings" aria-label="阅读设置">
        <button type="button" data-size="-1" aria-label="减小字号">A−</button>
        <button type="button" data-size="1" aria-label="增大字号">A+</button>
        <label>行距
          <select aria-label="行距">
            <option value="1.65">紧凑</option>
            <option value="1.95">适中</option>
            <option value="2.3">宽松</option>
          </select>
        </label>
      </div>
      <div class="endless-reader__actions">
        <button type="button" data-import>更换正文</button>
        <button type="button" data-forget>清除正文</button>
        <button type="button" data-visit>前往场景 <span aria-hidden="true">↗</span></button>
      </div>
    </footer>
    <p class="endless-reader__note" role="status" hidden></p>
    <input type="file" accept=".docx,.txt" hidden>
  `;
  document.body.append(dialog);

  const $ = (selector) => dialog.querySelector(selector);
  const empty = $('.endless-reader__empty');
  const content = $('.endless-reader__content');
  const footer = $('.endless-reader__footer');
  const contents = $('details');
  const toc = $('nav');
  const scroll = $('.endless-reader__scroll');
  const article = $('article');
  const location = $('.endless-reader__location');
  const bar = $('.endless-reader__meter div');
  const visit = $('[data-visit]');
  const fileInput = $('input');
  const note = $('.endless-reader__note');
  const spacing = $('select');
  const smaller = $('[data-size="-1"]');
  const bigger = $('[data-size="1"]');
  const preferences = readStored(SETTINGS_KEY);
  let size = Number.isFinite(preferences?.size) ? bound(preferences.size, 15, 26) : 18;
  spacing.value = ['1.65', '1.95', '2.3'].includes(preferences?.spacing) ? preferences.spacing : '1.95';

  let sections = [];
  let nodes = [];
  let tocButtons = [];
  let active = 0;
  let requested = 0;
  let destination = 0;
  let scrollFrame = 0;
  let saveTimer = 0;

  function setNote(message) {
    note.hidden = !message;
    note.textContent = message;
  }

  function setPreferences(save = true) {
    dialog.style.setProperty('--endless-font-size', `${size}px`);
    dialog.style.setProperty('--endless-line-height', spacing.value);
    smaller.disabled = size <= 15;
    bigger.disabled = size >= 26;
    if (save) store(SETTINGS_KEY, { size, spacing: spacing.value });
  }

  function topOf(index) {
    return nodes[index].getBoundingClientRect().top - scroll.getBoundingClientRect().top + scroll.scrollTop;
  }

  function updateLocation() {
    const chapter = sections[active];
    location.textContent = chapter ? chapter.heading : '';
    visit.hidden = !chapter?.number || chapter.number === 11;
    tocButtons.forEach((button, index) => {
      if (index === active) button.setAttribute('aria-current', 'location');
      else button.removeAttribute('aria-current');
    });
    const scrollLength = scroll.scrollHeight - scroll.clientHeight;
    bar.style.scale = `${scrollLength > 0 ? bound(scroll.scrollTop / scrollLength, 0, 1) : 0} 1`;
  }

  function savePosition() {
    clearTimeout(saveTimer);
    const node = nodes[active];
    if (!node) return;
    const fraction = bound((scroll.scrollTop - topOf(active)) / Math.max(1, node.offsetHeight), 0, 1);
    store(POSITION_KEY, { number: sections[active].number, fraction });
  }

  function updateFromScroll() {
    scrollFrame = 0;
    if (!dialog.open || !nodes.length) return;
    const line = scroll.getBoundingClientRect().top + 20;
    const next = nodes.findLastIndex((node) => node.getBoundingClientRect().top <= line);
    active = Math.max(0, next);
    updateLocation();
    clearTimeout(saveTimer);
    saveTimer = setTimeout(savePosition, 220);
  }

  function jump(index, fraction = 0) {
    if (!nodes[index]) return;
    active = index;
    scroll.scrollTop = topOf(index) + nodes[index].offsetHeight * fraction;
    updateLocation();
  }

  function render() {
    sections = getBook();
    article.replaceChildren();
    toc.replaceChildren();
    nodes = [];
    tocButtons = [];
    empty.hidden = sections.length > 0;
    content.hidden = !sections.length;
    footer.hidden = !sections.length;
    dialog.classList.toggle('endless-reader--empty', !sections.length);
    active = 0;
    for (const section of sections) {
      const index = nodes.length;
      const heading = document.createElement('h3');
      heading.textContent = section.heading;
      const block = document.createElement('section');
      block.append(heading);
      for (const line of section.lines) {
        const paragraph = document.createElement('p');
        paragraph.classList.toggle('endless-reader__blank', !line.trim());
        paragraph.textContent = line;
        block.append(paragraph);
      }
      nodes.push(block);
      article.append(block);

      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = section.heading;
      button.addEventListener('click', () => {
        if (matchMedia('(max-width: 650px)').matches) contents.open = false;
        jump(index);
        scroll.focus({ preventScroll: true });
        savePosition();
      });
      tocButtons.push(button);
      toc.append(button);
    }
    updateLocation();
  }

  scroll.addEventListener('scroll', () => {
    if (!scrollFrame) scrollFrame = requestAnimationFrame(updateFromScroll);
  });
  function close() {
    savePosition();
    dialog.close();
  }
  $('.endless-reader__close').addEventListener('click', close);
  dialog.addEventListener('cancel', savePosition);
  dialog.addEventListener('close', () => {
    clearTimeout(saveTimer);
    if (destination) {
      const chapter = destination;
      destination = 0;
      onVisit?.(chapter);
    }
  });
  visit.addEventListener('click', () => {
    const number = sections[active]?.number;
    if (!number || number === 11) return;
    destination = number;
    close();
  });
  smaller.addEventListener('click', () => {
    size = bound(size - 1, 15, 26);
    setPreferences();
  });
  bigger.addEventListener('click', () => {
    size = bound(size + 1, 15, 26);
    setPreferences();
  });
  spacing.addEventListener('change', () => setPreferences());
  for (const trigger of dialog.querySelectorAll('[data-import]')) {
    trigger.addEventListener('click', () => fileInput.click());
  }
  $('[data-forget]').addEventListener('click', () => {
    importVersion += 1;
    store(BOOK_KEY, null);
    store(POSITION_KEY, null);
    clearTimeout(saveTimer);
    book = [];
    requested = 0;
    render();
    setNote('已清除本机正文和阅读进度。');
    empty.querySelector('button').focus();
  });

  let importVersion = 0;
  fileInput.addEventListener('change', async () => {
    const file = fileInput.files[0];
    fileInput.value = '';
    if (!file) return;
    const version = ++importVersion;
    setNote('正在读取正文…');
    let text;
    let imported;
    try {
      if (file.size > MAX_FILE) throw new Error('文件超过 32 MB，无法导入。');
      if (/\.docx$/i.test(file.name)) text = await readDocument(file);
      else if (/\.txt$/i.test(file.name)) {
        if (file.size > MAX_TEXT * 4) throw new Error('文本文件超出导入大小限制。');
        text = new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer());
      } else throw new Error('请选择 DOCX 或 UTF-8 格式的 TXT 文件。');
      imported = parseBook(text);
    } catch (error) {
      if (version === importVersion)
        setNote(error instanceof TypeError ? '文件编码无法读取，请检查文件格式。' : error.message);
      return;
    }
    if (version !== importVersion) return;

    book = imported;
    clearTimeout(saveTimer);
    store(POSITION_KEY, null);
    const persisted = store(BOOK_KEY, text);
    render();
    jump(
      Math.max(
        0,
        sections.findIndex(({ number }) => number === requested),
      ),
    );
    setNote(persisted ? '' : '已打开正文。浏览器存储空间不足，本次正文仅在页面打开期间保留。');
    scroll.focus({ preventScroll: true });
  });

  setPreferences(false);

  return function open(chapter = 0) {
    requested = chapter;
    setNote('');
    render();
    if (!dialog.open) {
      contents.open = !matchMedia('(max-width: 650px)').matches;
      dialog.showModal();
    }
    const position = chapter ? null : readStored(POSITION_KEY);
    const target = chapter || position?.number || 0;
    const index = sections.findIndex(({ number }) => number === target);
    const fraction = index >= 0 && Number.isFinite(position?.fraction) ? bound(position.fraction, 0, 1) : 0;
    jump(Math.max(0, index), fraction);
  };
}
