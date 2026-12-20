import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

// Keep the original self-contained offline novel unchanged. The hosted copy
// uses same-origin modules and separately cached, byte-identical artwork.
export function prepareHostedStory(source) {
  const assets = new Map();
  const unpacked = source.replace(/data:image\/(webp|svg\+xml);base64,([A-Za-z0-9+/=]+)/g, (url, type, encoded) => {
    const bytes = Buffer.from(encoded, 'base64');
    const name = createHash('sha256').update(bytes).digest('hex') + (type === 'webp' ? '.webp' : '.svg');
    assets.set(name, bytes);
    return './story-assets/' + name;
  });
  const pattern = /<script type="module" data-framework-engine="story">([\s\S]*?)<\/script>/g;
  const modules = [...unpacked.matchAll(pattern)];
  if (modules.length !== 1 || !assets.size) throw new Error('Unexpected hosted story source');
  const importPattern = /import \{ createStorySaveStore \} from "data:text\/javascript;base64,[A-Za-z0-9+/=]+";/;
  const original = modules[0][1];
  if (!importPattern.test(original)) throw new Error('Story bootstrap import missing');
  // Keep visual story effects and the reading controls even for old sound-on saves.
  const silent = original
    .replace(/const SOUND=\{ctx:null,[\s\S]*?\n\};/, '')
    .replace(/function renderSettings\(root\)\{[\s\S]*?const row3=/,'function renderSettings(root){const row3=')
    .replace(/if\(which==='(?:strike|rumble|whistle)'\)SOUND\.\w+\(\);/g,'')
    .replace(/SOUND\.(?:tap|match|glitch|ensureOnInteraction)\(\);/g,'');
  if (/SOUND\.|AudioContext|soundToggle/.test(silent)) throw Error('Unexpected story audio hook');
  const runtime = silent.replace(importPattern, "import { createStorySaveStore } from '../src/adapters/story/save-store.js';") +
    "\nconst startupStatus = document.getElementById('story-startup');\nif (startupStatus) startupStatus.hidden = true;\ndocument.querySelector('.menu-actions')?.removeAttribute('inert');\nconst archiveReturn = document.getElementById('story-archive-return');\nif (new URL(location.href).searchParams.get('from') === 'archive' && archiveReturn) {\n  archiveReturn.href = '../#archive=NA-006';\n  const root = new URL('../', location.href);\n  const previous = document.referrer ? new URL(document.referrer) : null;\n  if (previous?.origin === root.origin && previous.pathname === root.pathname) {\n    archiveReturn.addEventListener('click', e => {\n      if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey || history.length < 2) return;\n      e.preventDefault(); history.back();\n    });\n  }\n}\n";
  let html = unpacked.replace(pattern, '<script type="module" data-framework-engine="story" src="./story-runtime.js"></script>');
  if (!html.includes('<nav class="menu-actions" aria-label="主菜单操作">')) throw new Error('Story menu missing');
  html = html.replace('<nav class="menu-actions" aria-label="主菜单操作">', '<p id="story-startup" role="status">正在加载游戏… 若长时间没有响应，请刷新页面或使用系统浏览器打开。</p><nav class="menu-actions" aria-label="主菜单操作" inert>');
  html = html.replace('</head>', '<style>#story-startup{font:12px/1.5 system-ui,sans-serif;color:#e8d5c3;margin:0 0 8px}#story-startup[hidden]{display:none}</style></head>');
  html = html.replace('<div class="menu-topline">', '<div class="menu-topline"><a style="color:inherit;display:inline-block;padding:8px 0" href="../#space=archive" id="story-archive-return">← 返回叙事档案馆</a>　');
  return { html, runtime, assets };
}

export async function writeHostedStory(sourcePath, directory) {
  const prepared = prepareHostedStory(await readFile(sourcePath, 'utf8'));
  const artDirectory = path.join(directory, 'story-assets');
  await mkdir(artDirectory, { recursive: true });
  await Promise.all([
    writeFile(path.join(directory, 'story.html'), prepared.html),
    writeFile(path.join(directory, 'story-runtime.js'), prepared.runtime),
    ...[...prepared.assets].map(([name, bytes]) => writeFile(path.join(artDirectory, name), bytes))
  ]);
}
