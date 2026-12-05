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
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const activate = locator => options.hasTouch ? locator.tap() : locator.click();
    const openCatalog = async () => {
      const response = await page.goto(target);
      assert.ok(response.ok(), `catalog returned HTTP ${response.status()}`);
      await page.getByRole('heading', { level: 1, name: 'Framework Engine', exact: true }).waitFor();
      assert.ok(await page.evaluate(() =>
        document.documentElement.scrollWidth <= document.documentElement.clientWidth));
    };

    await openCatalog();
    const chemistry = page.getByRole('region', { name: '化学与科研' });
    const stories = page.getByRole('region', { name: '互动叙事' });
    const knowledge = chemistry.getByRole('region', { name: '知识与文献' });
    const experiments = chemistry.getByRole('region', { name: '交互实验' });
    await knowledge.getByRole('link', { name: 'Chemistry Framework', exact: true }).waitFor();
    await knowledge.getByRole('link', { name: 'CF Literature', exact: true }).waitFor();
    await activate(experiments.getByRole('link', { name: '丹尼尔电池模型', exact: true }));
    await page.getByRole('heading', { level: 1, name: 'Daniell 电池' }).waitFor();
    await page.locator('input[name="aZn2"]').fill('10');
    await activate(page.getByRole('button', { name: '更新电势' }));
    await page.locator('.voltage').filter({ hasText: '1.0704' }).waitFor();

    await activate(page.getByRole('link', { name: '返回 Framework Engine 首页' }));
    await activate(stories.getByRole('link', { name: '灯塔值守', exact: true }));
    await page.getByRole('heading', { level: 1, name: '灯塔值守' }).waitFor();
    await activate(page.getByRole('button', { name: '修复主灯' }));
    await page.reload();
    await page.getByRole('button', { name: '继续守灯' }).waitFor();

    await openCatalog();
    const storyLink = stories.getByRole('link', { name: '《无条件内鬼》', exact: true });
    await activate(storyLink);
    await activate(page.locator('#newBtn'));
    await page.locator('#dialogueBox').waitFor();
    const readSave = () => page.evaluate(() => localStorage.getItem('unconditional_traitor_illustrated_autosave_v1'));
    const savedGame = await readSave();
    assert.ok(savedGame, 'the real story writes an autosave');
    await page.reload();
    const restored = JSON.parse(await readSave());
    const original = JSON.parse(savedGame);
    assert.equal(restored.version, original.version);
    assert.equal(restored.run.node, original.run.node);
    assert.deepEqual(restored.run.history, original.run.history);
    assert.equal(await page.locator('#designRevealBtn').isVisible(), false);

    await openCatalog();
    const courseRoot = 'https://yangzhexi381-dot.github.io/Chemistry-Framework/#learn/';
    assert.equal(await knowledge.getByRole('link', { name: '结构化学教材 · 第 4–6 章' }).getAttribute('href'), courseRoot + 'sc.4.1');
    await activate(experiments.getByRole('link', { name: '结构化学实验室', exact: true }));
    const chapterDirectory = page.getByRole('region', { name: '结构化学教材 · 第 4–6 章' });
    for (const [chapter, label] of [[4, '分子对称性'], [5, '多原子分子'], [6, '配位化合物']]) {
      assert.equal(await chapterDirectory.getByRole('link', { name: `第 ${chapter} 章 · ${label}` }).getAttribute('href'), courseRoot + `sc.${chapter}.1`);
    }
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth));
    await activate(page.locator('button[data-goto="1"]'));
    await page.locator('#nBox').fill('5');
    assert.equal(await page.locator('#boxNodes').textContent(), '4');
    assert.equal(await page.locator('#boxEnergy').textContent(), '25 E₁');
    assert.deepEqual(errors, []);
    console.log(`${name} passed: categories, direct demos, Story save and structural chemistry (${options.viewport.width}px)`);
  } finally {
    await context.close();
  }
}

async function main() {
  const target = process.env.FE_PLAYGROUND_URL ?? 'http://127.0.0.1:8000/';
  const browser = await chromium.launch({ executablePath: process.env.FE_CHROMIUM });
  try {
    for (const profile of profiles) await verify(browser, target, profile);
  } finally {
    await browser.close();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
