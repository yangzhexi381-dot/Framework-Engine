import assert from 'node:assert/strict';
import { test } from 'node:test';
import { serveDemo } from '../scripts/serve.js';

function request(url, method = 'GET') {
  return new Promise(resolve => {
    let metadata;
    const response = {
      writeHead(status, headers = {}) {
        metadata = { status, headers };
        return this;
      },
      end(body) {
        resolve({ ...metadata, body: body?.toString() });
      }
    };
    return serveDemo({ method, url }, response);
  });
}

test('the site preserves old example URLs as compatibility redirects', async () => {
  const root = await request('/');
  assert.equal(root.status, 200);
  assert.match(root.body, /href="\.\/studio\/\?world=last-summer"/);
  const html = await request('/examples/');
  assert.equal(html.status, 200);
  assert.match(html.headers['Content-Type'], /^text\/html/);
  assert.match(html.body, /type="module" src="\.\/demo\.js"/);
  assert.match(html.body, /示例入口已迁移/);
  assert.match(html.body, /#model\.daniell/);
  const demo = await request('/examples/demo.js');
  assert.match(demo.headers['Content-Type'], /^text\/javascript/);
  assert.match(demo.body, /Chemistry-Framework\/#model\.daniell/);
  assert.match(demo.body, /playground\/story\.html/);
  assert.match(demo.body, /window\.location\.replace/);
  assert.doesNotMatch(demo.body, /灯塔值守/);
});

test('the demo server limits routes to static app resources', async () => {
  assert.equal((await request('/.git/config')).status, 404);
  assert.equal((await request('/scripts/serve.js')).status, 404);
  assert.equal((await request('/studio/?world=two-seventeen')).status, 200);
  assert.equal((await request('/media/last-summer.webp', 'HEAD')).headers['Content-Type'], 'image/webp');
  assert.equal((await request('/examples/../package.json')).status, 404);
  assert.equal((await request('/examples/demo.js', 'POST')).status, 405);
  assert.equal((await request('/examples/demo.js', 'HEAD')).body, undefined);
});
