const assert = require('node:assert/strict');
const { chromium, devices } = require('playwright');

const profiles = [
  ['Android phone', { ...devices['Pixel 7'], viewport: { width: 390, height: 850 } }],
  ['touch tablet', { viewport: { width: 768, height: 960 }, hasTouch: true, isMobile: true }],
  ['desktop', { viewport: { width: 1280, height: 900 } }]
];

async function verify(browser, target, [name, options]) {
  const context = await browser.newContext(options);
  try {
    await context.route('https://yangzhexi381-dot.github.io/Chemistry-Framework/**', route =>
      route.fulfill({
        status: 200,
        contentType: 'text/html; charset=utf-8',
        body: '<!doctype html><h1>CF Daniell model destination</h1>'
      })
    );
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));

    await page.goto(new URL('?framework=chemistry', target).href);
    await page.getByRole('heading', { name: 'CF Daniell model destination' }).waitFor();
    assert.equal(new URL(page.url()).hash, '#model.daniell');

    await page.goto(new URL('?framework=constructor', target).href);
    await page.getByRole('heading', { name: 'CF Daniell model destination' }).waitFor();
    assert.equal(new URL(page.url()).hash, '#model.daniell');

    await page.goto(new URL('?framework=story', target).href);
    await page.locator('#newBtn').waitFor();
    assert.match(page.url(), /\/playground\/story\.html$/);
    assert.equal(await page.getByText('灯塔值守', { exact: true }).count(), 0);
    assert.deepEqual(errors, []);
    console.log(`${name} passed: legacy model and story links redirect without the retired demo channel (${options.viewport.width}px)`);
  } finally {
    await context.close();
  }
}

async function main() {
  const target = new URL(process.env.FE_TEST_URL ?? 'http://127.0.0.1:8000/examples/');
  const browser = await chromium.launch({ executablePath: process.env.FE_CHROMIUM });
  try {
    for (const profile of profiles) await verify(browser, target, profile);
  } finally {
    await browser.close();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
