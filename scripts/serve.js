import { hostedWorld, hostedWorlds } from './hosted-atlas.mjs';
import { cinemaPage } from './hosted-cinema.mjs';
import { englishLightbound } from './lightbound-english.mjs';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { loadPortal } from './portal-registry.mjs';

const contentTypes = {
  html: 'text/html; charset=utf-8',
  css: 'text/css; charset=utf-8',
  js: 'text/javascript; charset=utf-8',
  jpg: 'image/jpeg',
  svg: 'image/svg+xml',
  webp: 'image/webp',
  woff2: 'font/woff2'
};

export async function serveDemo(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { Allow: 'GET, HEAD' }).end();
    return;
  }
  const pathname = (req.url ?? '').split('?')[0];
  if (pathname === '/apps.json' || pathname === '/' || pathname === '/index.html') {
    try {
      const { registry, html } = loadPortal();
      const json = pathname === '/apps.json';
      res.writeHead(200, { 'Content-Type': json ? 'application/json; charset=utf-8' : contentTypes.html });
      res.end(req.method === 'HEAD' ? undefined : json ? JSON.stringify(registry, null, 2) + '\n' : html);
    } catch {
      res.writeHead(500).end();
    }
    return;
  }
  const path = pathname.endsWith('/') ? pathname + 'index.html' : pathname;
  const match = /^\/(?:[a-z0-9-]+\/)*[a-z0-9_-]+\.(html|css|js|jpg|svg|webp|woff2)$/i.exec(path);
  if (!match) {
    res.writeHead(404).end();
    return;
  }
  const lightbound=path==='/studio/worlds/dream-atlas/lightbound.html';
  const source = lightbound ? '/site/studio/worlds/dream-atlas/index.html' : path === '/index.html' ? '/playground/index.html'
    : /^\/(?:examples|playground|src)\//.test(path) ? path : '/site' + path;

  try {
    const raw = await readFile(new URL('..' + source, import.meta.url));
    const id = hostedWorlds.find(world => path === '/studio/worlds/' + world + '/index.html');
    const legacy=hostedWorlds.find(world=>world!=='dream-atlas'&&path==='/studio/worlds/'+world+'/legacy.html');
    // Development and Pages must execute the same cinema hooks, including silence.
    const bytes = lightbound ? englishLightbound(cinemaPage('dream-atlas',hostedWorld('dream-atlas',raw.toString())))
      : id ? cinemaPage(id,hostedWorld(id,raw.toString()))
      : legacy ? cinemaPage(legacy,raw.toString()) : raw;
    res.writeHead(200, { 'Content-Type': contentTypes[match[1].toLowerCase()] });
    res.end(req.method === 'HEAD' ? undefined : bytes);
  } catch (error) {
    res.writeHead(error.code === 'ENOENT' ? 404 : 500).end();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number(process.argv[2] ?? 8000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new RangeError('Expected a port between 1 and 65535');
  }
  createServer(serveDemo).listen(port, '127.0.0.1', () => {
    console.log(`Framework Engine: http://127.0.0.1:${port}/`);
  });
}
