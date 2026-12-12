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
      await activate(page.locator('#open-index'));
      assert.ok(await page.evaluate(() =>
        document.documentElement.scrollWidth <= document.documentElement.clientWidth));
    };

    await openCatalog();
    const chemistry = page.getByRole('region', { name: '化学与科研' });
    const stories = page.getByRole('region', { name: '互动叙事' });
    const knowledge = chemistry.getByRole('region', { name: '学习与阅读' });
    await knowledge.getByRole('link', { name: 'Chemistry Framework', exact: true }).waitFor();
    await knowledge.getByRole('link', { name: 'CF Literature', exact: true }).waitFor();
    assert.equal(await chemistry.getByRole('link').count(), 2, 'chemistry section has only CF and CF Literature');
    assert.equal(await page.getByRole('region', { name: '电化学' }).count(), 0);
    assert.equal(await page.getByRole('link', { name: '结构化学', exact: true }).count(), 0);
    assert.equal(await page.getByRole('link', { name: '丹尼尔电池模型', exact: true }).count(), 0);
    assert.equal(await page.getByRole('link', { name: '灯塔值守', exact: true }).count(), 0);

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
    await activate(page.getByRole('link', { name: '返回叙事档案馆' }));
    await page.waitForURL('**/#space=archive');
    assert.deepEqual(JSON.parse(await readSave()), restored);

    await openCatalog();
    await page.goto(new URL('./playground/structure.html#chapter-4', target).href);
    await page.waitForFunction(() => location.hash === '#chapter-4');
    await page.getByRole('heading', { level: 1, name: '两个状态如何形成分子轨道？', exact: true }).waitFor();
    await activate(page.locator('#nav button').first());
    await page.getByRole('heading', { level: 1, name: '结构化学', exact: true }).waitFor();
    const courseRoot = 'https://yangzhexi381-dot.github.io/Chemistry-Framework/#learn/';
    const chapterDirectory = page.getByRole('region', { name: '从量子到分子' });
    for (const chapter of [4, 5, 6]) {
      assert.equal(await chapterDirectory.getByRole('link', { name: `阅读第 ${chapter} 章` }).getAttribute('href'), courseRoot + `sc.${chapter}.1`);
    }
    for (const label of ['探索一维势阱', '探索原子轨道', '探索光谱项', '探索分子轨道', '探索振动光谱', '探索对称性', '探索 π 轨道']) {
      await chapterDirectory.getByRole('button', { name: label, exact: true }).waitFor();
    }
    await activate(chapterDirectory.getByRole('button', { name: '探索原子轨道' }));
    await page.getByRole('heading', { name: '氢原子：轨道并非电子轨迹', exact: true }).waitFor();
    await activate(page.locator('#nav button').first());
    await chapterDirectory.waitFor({state:'visible'});
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth));
    await activate(chapterDirectory.getByRole('button', { name: '探索一维势阱' }));
    await page.locator('#nBox').fill('5');
    assert.equal(await page.locator('#boxNodes').textContent(), '4');
    assert.equal(await page.locator('#boxEnergy').textContent(), '25 E₁');
    assert.deepEqual(errors, []);
    console.log(`${name} passed: categories, direct demos, Story save and structural chemistry (${options.viewport.width}px)`);
  } finally {
    await context.close();
  }
}


async function verifyWorldEntries(browser, target) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  try {
    const page = await context.newPage();
    for (const [id, label, title] of [
      ['last-summer', '进入夏日小镇', 'Last Summer'],
      ['two-seventeen', '进入 2:17 AM', '2:17 AM']
    ]) {
      const errors = [];
      const recordError = error => errors.push(error.message);
      page.on('pageerror', recordError);
      try {
        assert.ok((await page.goto(target)).ok());
        await page.locator('#open-index').click();
        await page.getByRole('button', { name: 'L∞ 边界层' }).click();
        await page.getByRole('link', { name: label, exact: true }).click();
        const frame = page.locator('#viewport iframe');
        await frame.waitFor({ state: 'attached' });
        assert.equal(await frame.getAttribute('title'), title);
        const source = new URL(await frame.getAttribute('src'), page.url());
        assert.equal(source.pathname, new URL('./studio/worlds/' + id + '/index.html', target).pathname);
        // Require the real world runtime's ready handshake, not just the presence of a link.
        await page.waitForFunction(() => {
          const stage = document.querySelector('#stage');
          const controls = document.querySelector('#stage-ui');
          const status = document.querySelector('#stage-status');
          return stage && !stage.hidden && controls && !controls.inert && status && status.hidden;
        }, null, { timeout: 90000 });
        await page.frameLocator('#viewport iframe').locator('canvas').first().waitFor({ state: 'visible', timeout: 15000 });
        await page.waitForFunction(id => new URL(location.href).searchParams.get('world') === id, id);
        if (id === 'last-summer') {
          await page.reload();
          await page.frameLocator('#viewport iframe').locator('canvas').first().waitFor({ timeout: 60000 });
        }
        await page.locator('#exit').click();
        await page.locator('#library').waitFor({ state: 'visible' });
        await page.getByRole('link', { name: '返回中央车站 · Framework Engine' }).click();
        await page.waitForURL('**/#space=station');
        await page.getByRole('heading', { level: 1, name: 'Framework Engine', exact: true }).waitFor();
        assert.deepEqual(errors, [], id + ' browser errors');
        console.log(id + ' passed: direct entry, real runtime ready, canvas and return to FE');
      } finally {
        page.off('pageerror', recordError);
      }
    }
  } finally {
    await context.close();
  }
}

async function main() {
  const target = process.env.FE_PLAYGROUND_URL ?? 'http://127.0.0.1:8000/';
  const browser = await chromium.launch({ executablePath: process.env.FE_CHROMIUM, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    for (const profile of profiles) await verify(browser, target, profile);
    await verifyWorldEntries(browser, target);
  } finally {
    await browser.close();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
