const assert = require('node:assert/strict');
const { chromium } = require('playwright');

const base = process.env.FE_DREAM_URL || 'http://127.0.0.1:8000/';
const atlas = new URL('studio/worlds/dream-atlas/', base).href;
const stops = [
  ['fields', '四季原野'], ['city', '最后一天'], ['stairs', '无限楼层'],
  ['night', '透明之夜'], ['school', '铃声之后'], ['departure', '始发站台'],
];
const visible = (page, id) => page.locator(id).waitFor({ timeout: 60000 });

async function launch(page, id, local = false) {
  await page.goto(atlas + 'index.html?world=' + id + (local ? '&dev=1' : ''), { waitUntil: 'commit', timeout: 60000 });
  await page.locator('#start:enabled').click({ timeout: 60000 });
  await visible(page, '#hud');
  assert.equal(await page.locator('#fault').isVisible(), false);
}

async function world(page, label) {
  // The station updates the DOM on a timer. Waiting for a WebGL animation
  // frame can stall this check during shader compilation on software GPUs.
  await page.waitForFunction(label =>
    document.querySelector('#place').textContent === label &&
    !document.querySelector('#veil').classList.contains('on'),
    label, { polling: 100, timeout: 60000 });
  assert.equal(await page.locator('#fault').isVisible(), false, label);
}

function snapshot(page) {
  return page.evaluate(() => new Promise((resolve, reject) => {
    const frame = document.querySelector('#viewport iframe');
    const id = 81720;
    const timer = setTimeout(() => { window.removeEventListener('message', receive); reject(new Error('Missing WBS snapshot')); }, 15000);
    function receive(event) {
      if (event.source !== frame.contentWindow || event.origin !== location.origin ||
          event.data?.channel !== 'wbs-v1' || event.data?.id !== id) return;
      clearTimeout(timer);
      window.removeEventListener('message', receive);
      if (event.data.error) reject(new Error(event.data.error));
      else resolve(event.data.result);
    }
    window.addEventListener('message', receive);
    frame.contentWindow.postMessage({ channel: 'wbs-v1', type: 'request', id, action: 'snapshot' }, location.origin);
  }));
}

async function run() {
  const browser = await chromium.launch({
    executablePath: process.env.WBS_CHROMIUM,
    proxy: process.env.FE_BROWSER_PROXY ? { server: process.env.FE_BROWSER_PROXY } : undefined,
    args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  });
  const local = /^http:\/\/127\.0\.0\.1/.test(base);
  const errors = [];
  function monitor(page) {
    page.on('pageerror', error => errors.push(error.message));
    page.on('response', response => {
      if (response.url().startsWith(base) && response.status() >= 400) {
        errors.push(response.status() + ' ' + response.url());
      }
    });
  }
  try {
    const context = await browser.newContext({
      viewport: { width: 1200, height: 760 }, ignoreHTTPSErrors: Boolean(process.env.FE_BROWSER_PROXY),
    });
    const page = await context.newPage();
    monitor(page);
    if (local) await context.route('**/*', route => route.request().url().startsWith(base) ? route.continue() : route.abort());
    await page.goto(new URL("#worlds", base).href);
    await page.getByRole('link', { name: '进入梦境群落' }).click();
    await page.waitForURL('**/dream-atlas/gallery.html');
    await page.locator('#gateway-start').waitFor();
    assert.ok(await page.evaluate(() => {
      const canvas = document.querySelector('#gateway-canvas');
      const box = canvas.getBoundingClientRect();
      return canvas.checkVisibility() && box.width >= innerWidth - 1
        && box.height >= innerHeight - 1 && !document.querySelector('#world-cards');
    }), 'the station is full-viewport, not a gallery');
    assert.equal(await page.locator('#rail-stops li').count(), 8);
    assert.equal(await page.locator('#departures').getAttribute('open'), null);
    await page.locator('#departures summary').click();
    assert.equal(await page.locator('#rail-stops a').last().getAttribute('href'), '../../?world=two-seventeen');
    const touchStation = await browser.newContext({
      viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2,
      ignoreHTTPSErrors: Boolean(process.env.FE_BROWSER_PROXY),
    });
    const galleryPhone = await touchStation.newPage();
    monitor(galleryPhone);
    const artRequest = galleryPhone.waitForResponse(r => /\/platform-art\.js\?v=/.test(r.url()) && r.ok());
    const prints = new Set();
    galleryPhone.on('response', response => {
      if (response.ok() && response.url().includes('/dream-atlas/prints/')) prints.add(response.url());
    });
    await galleryPhone.goto(new URL('#space=station', base).href);
    const stationHud = galleryPhone.locator('#spatial-hud');
    await stationHud.locator(':scope > summary').tap({ timeout: 60000 });
    assert.doesNotMatch(await stationHud.innerText(), /\p{Script=Han}/u);
    await stationHud.getByRole('link', { name: 'Valley Platform', exact: true }).tap();
    await galleryPhone.waitForURL('**/dream-atlas/gallery.html');
    await artRequest;
    await galleryPhone.locator('#gateway-start').waitFor();
    assert.deepEqual(await galleryPhone.locator('#gateway-canvas').evaluate(c => [c.width, c.height]), [780, 1688]);
    await galleryPhone.locator('#gateway-start').tap();
    const right = galleryPhone.getByRole('button', { name: 'Move Right', exact: true });
    const pad = await right.boundingBox();
    assert.ok(pad);
    assert.ok(await galleryPhone.evaluate(() => document.documentElement.scrollWidth === innerWidth));
    const cdp = await touchStation.newCDPSession(galleryPhone);
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchStart', touchPoints: [{ x: pad.x + pad.width / 2, y: pad.y + pad.height / 2 }],
    });
    try {
      await galleryPhone.getByRole('link', { name: 'Board Lightbound', exact: true }).waitFor({ timeout: 12000 });
    } finally {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    }
    assert.equal(prints.size, 8);
    await galleryPhone.getByRole('link', { name: 'Board Lightbound', exact: true }).tap();
    await galleryPhone.waitForURL('**/dream-atlas/lightbound.html?world=train');
    assert.equal(await galleryPhone.locator('html').getAttribute('lang'), 'en');
    await galleryPhone.locator('#start:enabled').tap();
    await galleryPhone.locator('#hud').waitFor();
    assert.equal(await galleryPhone.locator('#place').textContent(), 'Lightbound');
    assert.doesNotMatch(await galleryPhone.locator('#hud').innerText(), /\p{Script=Han}/u);
    await touchStation.close();
    const fallback = await context.newPage();
    await fallback.addInitScript(() => {
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function(type, ...args) {
        return type === 'webgl2' ? null : original.call(this, type, ...args);
      };
    });
    await fallback.goto(atlas + 'gallery.html');
    assert.ok(await fallback.locator('#departures').evaluate(details => details.open));
    await fallback.getByRole('link', { name: 'The Night Beyond', exact: true }).click();
    await fallback.waitForURL('**/dream-atlas/index.html?world=night', { waitUntil: 'commit' });
    await fallback.close();
    await page.getByRole('link', { name: 'World Hall', exact: true }).click();
    await visible(page, '#enter-two');

    await page.getByRole('link', { name: '进入梦境群落' }).click();
    await page.locator('#departures summary').click();
    await page.getByRole('link', { name: 'Board Lightbound', exact: true }).click();
    await page.waitForURL('**/dream-atlas/lightbound.html?world=train');
    await page.locator('#start:enabled').click({ timeout: 60000 });
    await world(page, 'Lightbound');
    await page.locator('#station-toggle').click();
    assert.equal(await page.locator('#station-list button').count(), 8);
    await page.locator('#station-close').click();

    if (local) {
      // A/B is opt-in and never rewrites the world catalog or stored route.
      await page.goto(atlas + 'index.html?world=stairs&materials=classic&dev=1');
      await page.locator('#start:enabled').click({ timeout: 60000 });
      await world(page, '无限楼层');
      assert.equal(await page.evaluate(() => atlasDev.state().id), 'stairs');
      assert.equal(await page.locator('#fault').isVisible(), false);
      await launch(page, 'train', true);
      const startingZ = await page.evaluate(() => atlasDev.state().z);
      await page.keyboard.down('KeyW');
      await page.waitForFunction(z => atlasDev.state().z < z - 0.3, startingZ);
      await page.keyboard.up('KeyW');
      await page.waitForFunction(() => atlasDev.state().distance > 2);

      for (const [id, label] of stops) {
        await page.locator('#station-toggle').click();
        await page.locator('#station-list').getByRole('button', { name: new RegExp(label) }).click();
        assert.equal(await page.evaluate(() => atlasDev.state().chosen), id);
        await page.evaluate(id => {
          const door = atlasDev.places().portals[0];
          atlasDev.move(door.x, door.z);
          atlasDev.station(id);
        }, id);
        await page.getByRole('button', { name: new RegExp('下车 · ' + label) }).click();
        await world(page, label);
        await page.evaluate(() => {
          const entrance = atlasDev.places().portals.find(portal => portal.to === 'train');
          atlasDev.move(entrance.x, entrance.z);
        });
        await page.getByRole('button', { name: /登车|上车/ }).click();
        await world(page, '永光列车');
      }
      for (const [id, label, next] of [
        ['last-summer', '夏日小镇', 'two-seventeen'],
        ['two-seventeen', '凌晨两点十七分', 'fields'],
      ]) {
        await launch(page, 'train', true);
        await page.locator('#station-toggle').click();
        await page.locator('#station-list').getByRole('button', { name: new RegExp(label) }).click();
        assert.equal(await page.evaluate(() => atlasDev.state().chosen), id);
        await page.evaluate(id => {
          const door = atlasDev.places().portals[0];
          atlasDev.move(door.x, door.z);
          atlasDev.station(id);
        }, id);
        // Assert route commit, followed by the real runtime checks below.
        // The navigated world streams scene assets after the door is activated.
        await page.getByRole('button', { name: new RegExp('下车 · ' + label) }).click({ noWaitAfter: true });
        await page.waitForURL(url => url.pathname.endsWith('/studio/') &&
          url.searchParams.get('world') === id &&
          url.searchParams.get('arrival') === (id === 'two-seventeen' ? 'lightbound' : null),
        { waitUntil: 'commit', timeout: 90000 });
        await page.waitForFunction(() => !document.querySelector('#stage-ui')?.inert &&
          document.querySelector('#stage-status')?.hidden, null, { timeout: 90000 });
        const city = page.frameLocator('#viewport iframe');
        await city.locator('canvas').first().waitFor();
        if (id === 'two-seventeen') {
          await city.locator('body[data-fe-arrival="lightbound-east-quay"]').waitFor();
          const arrived = await snapshot(page);
          assert.ok(Math.abs(arrived.camera.position[2] + 27.55) < 0.4, 'train arrives at the leading edge of the quay stop');
          assert.ok(Math.cos(arrived.camera.rotation[0]) < -0.8, 'arrival faces into the city');
          await page.reload();
          await city.locator('body[data-fe-arrival="lightbound-east-quay"]').waitFor();
          await page.waitForFunction(() => !document.querySelector('#stage-ui')?.inert &&
            document.querySelector('#stage-status')?.hidden, null, { timeout: 90000 });
          await city.locator('canvas').first().click();
          const startZ = (await snapshot(page)).camera.position[2];
          await page.keyboard.down('KeyW');
          try {
            let walked = false;
            for (let step = 0; step < 20 && !walked; step++) {
              await page.waitForTimeout(90);
              walked = (await snapshot(page)).camera.position[2] > startZ + .7;
            }
            assert.ok(walked, 'from the stop the player can walk straight onto the quay');
          } finally {
            await page.keyboard.up('KeyW');
          }
        }
        // Mirror the outbound route check: commit can precede complete
        // scene loading on software GPUs. Still require actual train startup,
        // the world HUD and station state before accepting the round trip.
        await page.locator('#board-train').click({ noWaitAfter: true });
        await page.waitForURL('**/index.html?world=train&from=' + id,
          { waitUntil: 'commit', timeout: 90000 });
        await page.locator('#start:enabled').click({ timeout: 60000 });
        await world(page, '永光列车');
        await page.locator('#station-toggle').click();
        assert.match(await page.locator('#station-list [data-current=true]').textContent(),
          next === 'fields' ? /四季原野/ : /凌晨两点十七分/);
      }
      for (const [from, to, label] of [['fields', 'city', '最后一天'], ['city', 'fields', '四季原野']]) {
        await launch(page, from, true);
        await page.evaluate(to => {
          const road = atlasDev.places().portals.find(portal => portal.to === to);
          atlasDev.move(road.x, road.z);
        }, to);
        await page.locator('#hint').click();
        await world(page, label);
      }
      await page.keyboard.press('Escape');
      await page.reload({ timeout: 90000 });
      // WebGL teardown may outlast Playwright’s default navigation budget.
      await page.locator('#continue').click({ timeout: 60000 });
      await world(page, '四季原野');
    } else {
      for (const [id, label] of stops) {
        await launch(page, id);
        await world(page, label);
      }
    }

    // Click the visible control, then assert navigation independently. The old
    // implicit 30s click/navigation deadline could expire while WebGL shuts down.
    await Promise.all([
      page.waitForURL(new URL('studio/', base).href, { waitUntil: 'commit', timeout: 90000 }),
      page.locator('#hud a').getByText('世界大厅').click({ noWaitAfter: true, timeout: 60000 }),
    ]);
    await visible(page, '#enter');
    await context.close();
    const mobile = await browser.newContext({
      viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true,
      ignoreHTTPSErrors: Boolean(process.env.FE_BROWSER_PROXY),
    });
    const touch = await mobile.newPage();
    monitor(touch);
    await launch(touch, 'train', local);
    await visible(touch, '#stick');
    await touch.locator('#station-toggle').tap();
    await visible(touch, '#stations');
    await touch.setViewportSize({ width: 844, height: 390 });
    assert.equal(await touch.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    await touch.locator('#station-close').tap();
    await touch.locator('#hud a').tap();
    await visible(touch, '#enter');
    for (const [id, width, height] of [['last-summer', 360, 800], ['two-seventeen', 844, 390]]) {
      await touch.setViewportSize({ width, height });
      await touch.goto(new URL('studio/?world=' + id, base).href);
      await touch.waitForFunction(() => document.querySelector('#stage-status')?.hidden &&
        document.querySelector('#stage-ui')?.inert === false, null, { timeout: 90000 });
      if (id === 'two-seventeen') {
        const cityBody = touch.frameLocator('#viewport iframe').locator('body');
        assert.equal(await cityBody.getAttribute('data-fe-arrival'), null, 'direct visit keeps the original arrival');
        await touch.goto(new URL('studio/?world=two-seventeen&arrival=lightbound', base).href);
        await touch.frameLocator('#viewport iframe').locator('body[data-fe-arrival="lightbound-east-quay"]').waitFor();
        await touch.waitForFunction(() => !document.querySelector('#stage-ui')?.inert &&
          document.querySelector('#stage-status')?.hidden, null, { timeout: 90000 });
      }
      const board = touch.locator('#board-train');
      const rect = await board.boundingBox();
      assert.ok(rect && rect.x >= 0 && rect.x + rect.width <= width);
      assert.ok(await touch.evaluate(() => document.querySelector('.top-tools').getBoundingClientRect().right <= innerWidth &&
        document.querySelector('#hide-ui').getBoundingClientRect().right <= innerWidth));
      await board.tap();
      await touch.waitForURL('**/index.html?world=train&from=' + id);
      await touch.locator('#start:enabled').tap();
      await world(touch, '永光列车');
    }
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
  console.log(local
    ? 'Dream Atlas: all eight station round trips, both road directions, refresh, touch and local-only resources passed.'
    : 'Dream Atlas: public FE and WBS, all seven dream entries, touch layout and exit passed.');
}
run().catch(error => { console.error(error); process.exitCode = 1; });
