const assert = require('node:assert/strict');
const { chromium, devices } = require('playwright');

(async () => {
  const base = process.env.FE_STORY_HOSTED_URL || 'http://127.0.0.1:8001/dist/';
  const browser = await chromium.launch({ executablePath: process.env.STORY_CHROMIUM });
  try {
    for (const profile of [
      { ...devices['Pixel 7'], viewport: { width: 390, height: 850 } },
      { ...devices['Pixel 7'], viewport: { width: 800, height: 366 } }
    ]) {
      const page = await browser.newPage(profile);
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      page.on('console', m => { if (m.type() === 'error' && /Content Security Policy|Refused to|Failed to load module/i.test(m.text())) errors.push(m.text()); });
      page.on('response', r => { if (r.status() >= 400 && /\/playground\/|\/src\/adapters\/story\/|\/src\/data\//.test(r.url())) errors.push(r.status()+' '+r.url()); });
      // Model restrictive WebViews: same-origin JS is allowed, data: JS is not.
      await page.route('**/playground/story.html', async route => {
        const response = await route.fetch();
        await route.fulfill({response,headers:{...response.headers(),'content-security-policy':"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:"}});
      });
      await page.goto(new URL("#stories", base).href);
      await page.getByRole('link', {name:'《无条件内鬼》',exact:true}).tap();
      await page.waitForURL(new URL('playground/story.html',base).href);
      await page.locator('#story-startup').waitFor({state:'hidden'});
      await page.locator('#newBtn').tap();
      await page.locator('#dialogueBox').waitFor();
      const key='unconditional_traitor_illustrated_autosave_v1';
      const saved=await page.evaluate(k=>localStorage.getItem(k),key);
      assert.ok(saved);
      await page.reload();
      await page.locator('#story-startup').waitFor({state:'hidden'});
      const restored=JSON.parse(await page.evaluate(k=>localStorage.getItem(k),key));
      const original=JSON.parse(saved);
      assert.equal(restored.version,original.version);
      assert.equal(restored.run.node,original.run.node);
      assert.deepEqual(restored.run.history,original.run.history);
      assert.equal(await page.locator('#continueBtn').isEnabled(),true);
      assert.deepEqual(errors,[]);
      await page.close();
    }
  } finally { await browser.close(); }
  console.log('Hosted Story passed: project subpath, narrow and landscape touch layouts, same-origin-only script policy, autosave and reload.');
})().catch(e=>{console.error(e);process.exitCode=1;});
