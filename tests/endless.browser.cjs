const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const verifyWorld = require('./endless-world.browser-helper.cjs');
const root = process.env.BETWEEN_TEST_URL || 'http://127.0.0.1:8001/dist/';
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_EXECUTABLE,
    args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
  });
  try {
    await verifyWorld(browser, root);
    const p = await browser.newPage({ viewport: { width: 640, height: 450 } });
    const errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text());
    });
    const pending=new Map();
    p.on('request',r=>pending.set(r,Date.now()));
    for(const name of ['requestfinished','requestfailed'])p.on(name,r=>pending.delete(r));
    async function reloadChecked(){
      try {await p.reload();}
      catch(error){
        console.error('ENDLESS reload diagnostic',p.url(),
          [...pending].map(([r,t])=>({url:r.url(),age:Date.now()-t})),errors);
        throw error;
      }
    }
    await p.goto(root + '#archive');
    await p.click('[href="#archive=NA-005"]');
    // Hold the entry module so a real pointer click cannot be silently lost
    // between HTML paint and event-handler registration.
    let releaseModule;
    const moduleGate = new Promise(resolve => releaseModule = resolve);
    await p.route('**/between/endless/main.js?*', async route => {
      await moduleGate;
      await route.continue();
    });
    const launch = p.click('#archive-work-launch');
    try {
      await p.waitForSelector('#journey[disabled]', { timeout: 60000 });
      for (const id of ['connected', 'journey', 'book', 'resume'])
        assert.equal(await p.locator('#' + id).isDisabled(), true);
    } finally { releaseModule(); }
    await launch;
    await p.unroute('**/between/endless/main.js?*');
    await p.waitForSelector('#journey:enabled', { timeout: 60000 });
    const click = (id) => p.click('#' + id);
    const ready = () => p.waitForSelector('#loading', { state: 'hidden', timeout: 60000 });
    // Initial loading can already be hidden before the async visit begins,
    // and SwiftShader on a contended runner can finish after 30 seconds.
    // Wait for the actual usable scene (or fail immediately on a fallback).
    const readyScene=async()=>{
      try {
        await p.waitForFunction(()=>document.querySelector('#preview').open||
          (!document.querySelector('#hud').hidden&&document.querySelector('#loading').hidden&&
           !document.querySelector('canvas').hidden),null,{timeout:90000,polling:100});
      } catch (error) {
        console.error('ENDLESS readiness failed:', errors, await p.evaluate(()=>({
          loading:document.querySelector('#loading')?.textContent,
          loadingHidden:document.querySelector('#loading')?.hidden,
          hudHidden:document.querySelector('#hud')?.hidden,
          canvasHidden:document.querySelector('canvas')?.hidden,
          visibility:document.visibilityState,
          animations:document.querySelector('#loading')?.getAnimations().map(a=>({state:a.playState,time:a.currentTime}))
        })).catch(e=>String(e)));
        throw error;
      }
      assert.equal(await p.locator('#preview[open]').count(),0,'unexpected WebGL fallback: '+errors.join('; '));
      await p.locator('#hud').waitFor({state:'visible',timeout:60000});
      await ready();
      assert.deepEqual(errors,[]);
    };
    await click('journey');
    await readyScene();
    assert.equal(await p.isVisible('#next'), false);
    const passage = await p.textContent('#lines');
    await click('captions');
    assert.equal(await p.isVisible('#story'), false);
    await click('captions');
    assert.equal(await p.textContent('#lines'), passage);
    for (const [width, height] of [
      [390, 844],
      [844, 390],
      [1150, 655],
    ]) {
      await p.setViewportSize({ width, height });
      const box = await p.locator('#story').boundingBox();
      assert.ok(box.y > height * 0.75 && box.y + box.height <= height);
    }
    await p.setViewportSize({ width: 640, height: 450 });
    await click('auto');
    await click('next');
    assert.match(await p.textContent('#label'), /Ch. 1/);
    await click('prev');
    for (let i = 0; i < 3; i++) await click('next');
    await ready();
    assert.match(await p.textContent('#label'), /Ch. 2/);
    await reloadChecked();
    // A decorative loading fade can be suspended by the compositor. Verify
    // the actual world still finishes the visit and controls are unlocked.
    await p.evaluate(()=>{
      document.querySelector('#loading').animate=()=>({
        finished:new Promise(()=>{}),playState:'pending',cancel(){}
      });
    });
    await click('resume');
    await readyScene();
    assert.match(await p.textContent('#label'), /Ch. 2/);
    assert.equal(await p.textContent('#auto'), '继续连播');
    await click('home');
    // Run free exploration and its restore path independently of the journey bookmark.
    await p.evaluate(() => localStorage.removeItem('fe-endless-v1'));
    await reloadChecked();
    for (const id of ['alley', 'bar', 'backstage', 'debate', 'roads']) {
      await p.click('[data-id="' + id + '"]');
      await readyScene();
      await click('photo');
      const download = p.waitForEvent('download');
      await click('shot');
      assert.match((await download).suggestedFilename(), /\.jpg$/);
      await click('exit');
      if (id === 'alley') {
        await click('settings');
        await click('quality');
        await ready();
        await p.keyboard.down('w');
        await p.evaluate(
          () =>
            new Promise((r) =>
              requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r))),
            ),
        );
        await p.keyboard.up('w');
        await click('settings');
        const position = await p.evaluate(() => JSON.parse(localStorage['fe-endless-v1']).pose);
        assert.ok(position[1] < 1);
        await click('go');
        await reloadChecked();
        await click('resume');
        await ready();
        await click('read');
        await p.waitForSelector('.endless-reader[open]');
        await p.keyboard.press('Escape');
      }
      await click('home');
      console.log('PASS', id);
    }
    await p.click('#cover a');
    await p.waitForSelector('#archive-works');
    assert.deepEqual(errors, []);
    const q = await browser.newPage();
    await q.addInitScript(() => {
      HTMLCanvasElement.prototype.getContext = () => null;
    });
    await q.goto(root + 'between/endless/');
    await q.click('[data-id="alley"]');
    await q.waitForSelector('#preview[open]');
    await q.click('#preview button');
    await q.click('#book');
    await q.waitForSelector('.endless-reader[open]');
    console.log('PASS archive and WebGL fallback');
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
