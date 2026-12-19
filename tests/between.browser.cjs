const assert = require('node:assert/strict');
const { chromium, devices } = require('playwright');

const target = process.env.BETWEEN_TEST_URL || 'http://127.0.0.1:8001/dist/';
const launch = {
  executablePath: process.env.CHROMIUM_EXECUTABLE || undefined,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']
};
if (process.env.BETWEEN_BROWSER_PROXY) launch.proxy = { server: process.env.BETWEEN_BROWSER_PROXY };
const hud = page => page.locator('#spatial-hud');
async function openHud(page) {
  if ((await hud(page).getAttribute('open')) === null) await hud(page).locator(':scope > summary').click();
}
const room = (page, name) => page.locator('#map-plan').getByRole('button', { name, exact: true });
const assertRoute = (page, id) => page.waitForFunction(room => location.hash === `#space=${room}`, id);
const action = (page, name) => page.locator('#location-actions').getByRole('link', { name, exact: true });

async function monitor(browser, options, check) {
  const context = await browser.newContext({ ...options, ignoreHTTPSErrors: true });
  const failures = [];
  try {
    const page = await context.newPage();
    page.on('pageerror', error => failures.push(error.message));
    page.on('response', response => {
      if (response.status() >= 400) failures.push(`${response.status()} ${response.url()}`);
    });
    const response = await page.goto(target);
    assert.ok(response.ok());
    await check(page);
    assert.deepEqual(failures, []);
  } finally {
    await context.close();
  }
}

async function walkWest(page) {
  await page.locator('#open-index').click();
  await room(page, '站西街').click();
  await assertRoute(page, 'west');
  await page.locator('[data-state="ready"]').waitFor();
  const canvas = page.locator('#spatial-viewer canvas');
  await canvas.focus();
  await page.keyboard.down('KeyS');
  await assertRoute(page, 'station');
  await page.keyboard.up('KeyS');
  // Observe the live camera. history.state is saved every 800 ms, so using
  // it as input feedback can make a long stride overshoot the west gate.
  await page.evaluate(async () => {
    const { PerspectiveCamera } = await import('./between/vendor/three.module.min.js');
    const update = PerspectiveCamera.prototype.updateMatrixWorld;
    PerspectiveCamera.prototype.updateMatrixWorld = function (...args) {
      const result = update.apply(this, args);
      if (this.fov === 62 && this.far === 85) window.westWalkPose = [this.position.x, this.position.z];
      return result;
    };
  });
  // Continue from the west entrance into the waiting hall, then turn toward
  // Platform 01. The new fixtures must not interrupt either walking route.
  const move = async (key, axis, sign, boundary) => {
    await page.keyboard.down(key);
    try {
      await page.waitForFunction(([axis, sign, boundary]) =>
        window.westWalkPose && sign * (window.westWalkPose[axis] - boundary) > 0,
      [axis, sign, boundary]);
    } finally {
      await page.keyboard.up(key);
    }
  };
  await move('KeyS', 0, 1, -1.45);
  await move('KeyD', 1, -1, -20.2);
  await openHud(page);
  assert.match(await action(page, 'Valley Platform').getAttribute('href'), /dream-atlas\/gallery\.html$/);
  await hud(page).locator(':scope > summary').click();
  await canvas.focus();
  await move('KeyA', 1, 1, -16.13);
  const returnZ = await page.evaluate(() => window.westWalkPose[1]);
  assert.ok(returnZ > -17.3 && returnZ < -13.7, 'return walk stays inside the west gate opening');
  await page.keyboard.down('KeyW');
  await assertRoute(page, 'west');
  await page.waitForFunction(() => history.state.between.pose[0] < -32);
  await page.keyboard.up('KeyW');
  await openHud(page);
  await page.locator('#street-sky').selectOption('sun');
  await page.reload();
  await page.locator('[data-state="ready"]').waitFor();
  assert.equal(await page.locator('#street-sky').inputValue(), 'sun');
  assert.equal(await page.evaluate(() => history.state.between.id), 'west');
}

async function desktop(page) {
  const viewer = page.locator('#spatial-viewer');
  await viewer.locator('canvas').waitFor();
  await page.locator('[data-state="ready"]').waitFor();
  assert.equal(await hud(page).getAttribute('open'), null);
  const canvas = await viewer.locator('canvas').boundingBox();
  assert.equal(canvas.x, 0);
  assert.equal(canvas.width, await page.evaluate(() => document.documentElement.clientWidth));
  assert.equal(canvas.height, await page.evaluate(() => innerHeight));
  await viewer.locator('canvas').focus();
  await page.keyboard.down('KeyW');
  await assertRoute(page, 'station');
  await page.keyboard.up('KeyW');
  await page.keyboard.down('KeyS');
  await assertRoute(page, 'threshold');
  await page.keyboard.up('KeyS');
  await openHud(page);
  await page.locator('#movement-hint.faded').waitFor();
  await page.getByRole('button', { name: 'Controls' }).click();
  assert.equal(await hud(page).getAttribute('open'), null);
  assert.equal(await page.locator('#movement-hint.faded').count(), 0);
  const index = page.locator('#index');
  const search = page.locator('#index-search');
  await page.locator('#open-index').click();
  await page.waitForURL('**/#index');
  assert.equal(await viewer.isVisible(), false);
  assert.equal(await page.locator('#index-location').textContent(), '中界大厅');
  const saved = await page.evaluate(() => history.state.between.pose);
  await page.getByRole('button', { name: 'L−1 地下层' }).click();
  const planned = index.getByText('地下实验设施', { exact: true });
  await planned.waitFor();
  assert.equal(await planned.locator('xpath=ancestor::a').count(), 0);
  await page.getByRole('button', { name: 'L∞ 边界层' }).click();
  await index.getByRole('link', { name: '进入梦境群落' }).waitFor();
  await search.fill('cf literature');
  await index.getByRole('link', { name: 'CF Literature', exact: true }).waitFor();
  assert.equal(await index.getByRole('link', { name: '进入梦境群落' }).count(), 0);
  await search.fill('no-such-site');
  await index.getByText('未找到匹配的空间或应用。').waitFor();
  await page.keyboard.press('Escape');
  await assertRoute(page, 'threshold');
  assert.deepEqual(await page.evaluate(() => history.state.between.pose), saved);
  await page.locator('#open-index').click();
  await room(page, '研究所').click();
  await assertRoute(page, 'institute');
  await openHud(page);
  assert.match(await action(page, 'Chemistry Framework').getAttribute('href'), /\/Chemistry-Framework\/$/);
  assert.match(await action(page, 'CF Literature').getAttribute('href'), /\/literature\/read\.html$/);
  await page.reload();
  await page.locator('[data-state="ready"]').waitFor();
  await page.locator('#open-index').click();
  assert.equal(await room(page, '研究所').getAttribute('aria-current'), 'location');
  await room(page, '叙事档案馆').click();
  await openHud(page);
  assert.equal(await action(page, '《无条件内鬼》').getAttribute('href'), '#archive=NA-006');
  assert.equal(await action(page, '《无尽》').getAttribute('href'), '#archive=NA-005');
  await page.goBack();
  await page.waitForURL('**/#index');
  assert.equal(await page.locator('#index-location').textContent(), '研究所');
  await room(page, 'Central Station').click();
  await openHud(page);
  assert.equal(await action(page, 'World Hall').getAttribute('href'), './studio/');
  assert.equal(await action(page, 'Valley Platform').getAttribute('href'),
    './studio/worlds/dream-atlas/gallery.html');
  await page.getByRole('button', { name: 'Turn Off 3D' }).click();
  assert.equal(await viewer.locator('canvas').count(), 0);
  await page.reload();
  await page.locator('[data-state="off"]').waitFor();
  await openHud(page);
  await page.getByRole('button', { name: 'Turn On 3D' }).click();
  await page.locator('[data-state="ready"]').waitFor();
  assert.equal(await viewer.locator('canvas').count(), 1);
}

async function archivePeers(page) {
  await page.goto(new URL('#space=archive', target).href);
  await page.locator('[data-state="ready"]').waitFor();
  const exhibit = async z => {
    const screen = await page.evaluate(async z => {
      const { PerspectiveCamera, Vector3 } = await import('./between/vendor/three.module.min.js');
      const [x, depth, heading] = history.state.between.pose;
      const b = document.querySelector('#scene-host canvas').getBoundingClientRect();
      const camera = new PerspectiveCamera(62, b.width / b.height, .08, 85);
      camera.rotation.order = 'YXZ';
      camera.position.set(x, 1.65, depth);
      camera.rotation.set(-.045, -heading, 0);
      camera.updateMatrixWorld();
      const uv = new Vector3(-24.72, 2.35, z).project(camera);
      return [b.x + (uv.x + 1) * b.width / 2, b.y + (1 - uv.y) * b.height / 2];
    }, z);
    await page.mouse.click(...screen);
  };
  const start = await page.evaluate(() => history.state.between.pose);
  await exhibit(-3.775);
  await page.waitForURL('**/#archive=NA-005');
  assert.equal(await page.locator('#archive-work-title').textContent(), '《无尽》');
  assert.match(await page.locator('#archive-work-launch').getAttribute('href'), /between\/endless\/index\.html\?from=archive$/);
  await page.locator('#archive-work-back').click();
  await page.waitForURL('**/#archive');
  const titles = await page.locator('#archive-works li > a').allTextContents();
  assert.deepEqual(titles, ['《无尽》', '《无条件内鬼》']);
  await page.locator('#close-archive').click();
  await assertRoute(page, 'archive');
  assert.deepEqual(await page.evaluate(() => history.state.between.pose), start);
  await exhibit(-.225);
  await page.waitForURL('**/#archive=NA-006');
  await page.locator('#archive-work-launch').click();
  await page.waitForURL('**/playground/story.html?from=archive');
  await page.goBack();
  await page.waitForURL('**/#archive=NA-006');
}
async function journal(page) {
  await page.locator('[data-state="ready"]').waitFor();
  await page.locator('#open-index').click();
  await room(page, 'Central Station').click();
  await openHud(page);
  await page.getByRole('button', { name: 'Dream Atlas Route Map' }).click();
  const fields = page.locator('.index-directory [data-world="fields"]');
  await fields.waitFor();
  assert.equal(await page.locator('[data-world="school"]').count(), 0);
  await page.getByRole('button', { name: '收藏 四季原野' }).click();
  await page.reload();
  await fields.waitFor();
  assert.equal(await page.getByRole('button', { name: '收藏 四季原野' }).getAttribute('aria-pressed'), 'true');
  await fields.click();
  await page.locator('#intro a[href$="space=station"]').click();
  await assertRoute(page, 'station');
  await page.locator('#open-index').click();
  await room(page, '叙事档案馆').click();
  await openHud(page);
  await page.getByRole('button', { name: '查看探索档案' }).click();
  await page.locator('#visited a[data-world="fields"]').waitFor();
  const exported = page.waitForEvent('download');
  await page.locator('#visit-export').click();
  const file = await (await exported).path();
  page.on('dialog', dialog => dialog.accept());
  await page.locator('#visit-clear').click();
  assert.equal(await page.locator('#visit-count').textContent(), '0');
  await page.locator('#visit-import').setInputFiles(file);
  await page.locator('#favorites a[data-world="fields"]').waitFor();
  await page.locator('#visit-import').setInputFiles({
    name: 'bad.json', mimeType: 'application/json', buffer: Buffer.from('{"version":1,"room":"private"}')
  });
  await page.locator('#visit-status').getByText(/无效/).waitFor();
  assert.equal(await page.locator('#visit-count').textContent(), '1');
  await page.locator('#close-archive').click();
  await assertRoute(page, 'archive');
}

async function touch(page) {
  await page.locator('[data-state="ready"]').waitFor();
  const stick = page.getByRole('button', { name: 'Movement stick' });
  await stick.waitFor();
  const before = await page.evaluate(() => history.state.between.pose[1]);
  await stick.scrollIntoViewIfNeeded();
  const rect = await stick.boundingBox();
  const cdp = await page.context().newCDPSession(page);
  const center = { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2, id: 1 };
  const send = (type, touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
  // Read the rendered camera, independently of the input math.
  await page.evaluate(async () => {
    const { PerspectiveCamera } = await import('./between/vendor/three.module.min.js');
    const update = PerspectiveCamera.prototype.updateMatrixWorld;
    PerspectiveCamera.prototype.updateMatrixWorld = function (...args) {
      const result = update.apply(this, args);
      window.viewY = -this.matrixWorld.elements[9];
      return result;
    };
  });
  // The scene sleeps between inputs. Request a frame without moving.
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await page.waitForFunction(() => Number.isFinite(window.viewY));
  async function swipe(dy, sign) {
    const start = await page.evaluate(() => window.viewY);
    await send('touchStart', [{ x: 240, y: 380, id: 2 }]);
    await send('touchMove', [{ x: 240, y: 380 + dy, id: 2 }]);
    await send('touchEnd', []);
    await page.waitForFunction(([y, direction]) => (window.viewY - y) * direction > .08, [start, sign]);
  }
  await swipe(-60, 1);
  await swipe(60, -1);
  await openHud(page);
  await page.locator('#touch-pitch').tap();
  await hud(page).locator(':scope > summary').tap();
  await swipe(-60, -1);
  await swipe(60, 1);
  await send('touchStart', [{ ...center, x: center.x + 3 }]);
  assert.equal(await stick.getAttribute('data-direction'), null);
  await send('touchEnd', []);
  const touchPoints = [{ ...center, x: center.x + 5, y: rect.y + rect.height * .14 }];
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints });
  await page.waitForFunction(value => history.state.between.pose[1] < value - 0.75, before);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  assert.equal(await stick.getAttribute('data-direction'), null);
  await page.locator('#open-index').tap();
  const [x, z] = await page.evaluate(() => history.state.between.pose);
  assert.ok(Math.abs(x) < .001 && z < before);
  await room(page, '研究所').tap();
  await send('touchStart', [center]);
  await send('touchMove', [{ ...center, y: center.y - 45 }]);
  await page.waitForFunction(() => history.state.between.pose[0] > 14.3);
  assert.equal(await stick.getAttribute('data-direction'), '前进');
  await send('touchMove', [{ ...center, x: center.x + 32, y: center.y - 32 }]);
  await page.waitForFunction(() => document.querySelector('.touch-stick').dataset.direction === '右前');
  await send('touchCancel', []);
  await page.waitForFunction(() => !document.querySelector('.touch-stick').dataset.direction);
  await cdp.detach();
  await page.locator('#open-index').tap();
  await room(page, 'Central Station').tap();
  await openHud(page);
  await assertRoute(page, 'station');
  await page.setViewportSize({ width: 844, height: 390 });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  assert.equal(await page.getByRole('button', { name: 'Low Quality' }).getAttribute('aria-pressed'), 'true');
  await page.getByRole('button', { name: 'Low Quality' }).tap();
  assert.equal(await page.getByRole('button', { name: 'Low Quality' }).getAttribute('aria-pressed'), 'false');
}

async function nativeArchive(page) {
  await page.locator('[data-state="ready"]').waitFor();
  const canvas = page.locator('#scene-host canvas');
  await canvas.focus();
  await page.keyboard.down('e');
  try {
    await page.waitForFunction(() => Math.abs(history.state.between.pose[2]) > .1);
  } finally { await page.keyboard.up('e'); }
  await page.locator('#open-index').click();
  const pose = await page.evaluate(() => history.state.between.pose);
  await page.getByRole('link', { name: '打开叙事档案馆' }).click();
  const dialog = page.getByRole('dialog', { name: '叙事档案馆' });
  await dialog.waitFor();
  const body = dialog.locator('#archive-text');
  const fixture = '虚构测试文本。\n<script>只是原稿文字</script>\n\n' + '测试段落。\n'.repeat(120);
  let manuscriptRequests = 0;
  const imported = request => {
    if (request.postData()?.includes('虚构测试文本')) manuscriptRequests++;
  };
  page.on('request', imported);
  await dialog.locator('#archive-import').setInputFiles({
    name: '虚构测试.md', mimeType: 'text/markdown', buffer: Buffer.from(fixture)
  });
  await dialog.getByText('已导入，仅保存在当前浏览器。').waitFor();
  assert.equal(await body.textContent(), fixture);
  assert.equal(await body.locator('script').count(), 0);
  await body.evaluate(node => { node.scrollTop = 240; });
  await page.waitForFunction(() => Object.values(JSON.parse(localStorage.getItem('fe-narrative-positions-v2') ?? '{}')).includes(240));
  await page.reload();
  await dialog.waitFor();
  assert.equal(await body.textContent(), fixture);
  assert.equal(await body.evaluate(node => node.scrollTop), 240);
  await dialog.locator('#archive-import').setInputFiles({
    name: 'bad.txt', mimeType: 'text/plain', buffer: Buffer.from([255, 255])
  });
  await dialog.getByText(/UTF-8 编码/).waitFor();
  assert.equal(await body.textContent(), fixture);
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => location.hash === '#index');
  await dialog.waitFor({ state: 'hidden' });
  await page.goForward();
  await dialog.waitFor();
  await dialog.getByRole('button', { name: '返回', exact: true }).click();
  await page.waitForFunction(() => location.hash === '#index');
  await page.locator('#close-index').click();
  await assertRoute(page, 'threshold');
  await page.locator('[data-state="ready"]').waitFor();
  assert.deepEqual(await page.evaluate(() => history.state.between.pose), pose);
  assert.equal(manuscriptRequests, 0);
}

async function fullArchive(page) {
  await page.addInitScript(() => {
    if (localStorage.getItem('fixture-seeded')) return;
    localStorage.setItem('fixture-seeded', 'yes');
    localStorage.setItem('fe-narrative-local-v1', JSON.stringify({
      version: 1, id: 'legacy-demo', title: '旧版虚构.txt', text: '虚构旧版\n'.repeat(120)
    }));
    localStorage.setItem('fe-narrative-local-v1-position', JSON.stringify({ id: 'legacy-demo', progress: 210 }));
    localStorage.setItem('unconditional_traitor_illustrated_autosave_v1', 'test-only independent key');
  });
  await page.goto(new URL('#archive', target).href);
  await page.reload();
  const dialog = page.getByRole('dialog', { name: '叙事档案馆' });
  const body = dialog.locator('#archive-text');
  await dialog.locator('#archive-title').getByText('旧版虚构.txt').waitFor();
  assert.equal(await body.evaluate(node => node.scrollTop), 210);
  const input = dialog.locator('#archive-import');
  const fixture = { name: '另一个虚构.txt', mimeType: 'text/plain', buffer: Buffer.from('独特正文内容') };
  await input.setInputFiles(fixture);
  await dialog.getByText('已导入，仅保存在当前浏览器。').waitFor();
  await input.setInputFiles({ ...fixture, name: '文件别名.txt' });
  await dialog.getByText(/没有重复添加/).waitFor();
  const shelf = dialog.locator('#archive-shelf');
  assert.equal(await shelf.getByRole('button').count(), 2);
  await dialog.locator('#archive-search').fill('旧版');
  await shelf.getByRole('button', { name: '旧版虚构.txt' }).click();
  assert.equal(await shelf.getByRole('button').count(), 1);
  assert.equal(await body.evaluate(node => node.scrollTop), 210);
  await dialog.getByText('本地备份', { exact: true }).click();
  const download = page.waitForEvent('download');
  await dialog.locator('#archive-backup').click();
  const backup = await (await download).path();
  page.on('dialog', popup => popup.accept());
  await dialog.locator('#archive-remove').click();
  await dialog.getByText('已删除该本地副本。').waitFor();
  let storage = await page.evaluate(() => JSON.stringify(localStorage));
  assert.ok(!storage.includes('虚构旧版'));
  assert.ok(storage.includes('test-only independent key'));
  await dialog.locator('#archive-restore').setInputFiles(backup);
  await dialog.getByText('已恢复本地书架。').waitFor();
  assert.equal(await body.evaluate(node => node.scrollTop), 210);
  await dialog.getByRole('link', { name: '《无条件内鬼》', exact: true }).click();
  const link = dialog.getByRole('link', { name: '打开互动小说' });
  await link.waitFor();
  await page.waitForURL('**/#archive=NA-006');
  await page.reload();
  await link.click();
  await page.waitForURL('**/playground/story.html?from=archive');
  await page.locator('#newBtn').waitFor();
  await page.locator('#story-archive-return').click();
  await page.waitForURL('**/#archive=NA-006');
  await dialog.getByRole('link', { name: '← 藏书厅' }).click();
  await page.waitForURL('**/#archive');
  await body.waitFor();
  assert.equal(await body.evaluate(node => node.scrollTop), 210);
}

async function archiveMobile(page) {
  await page.goto(new URL('#archive', target).href);
  const dialog = page.getByRole('dialog', { name: '叙事档案馆' });
  await dialog.waitFor();
  for (const [width, height] of [[390, 844], [844, 390]]) {
    await page.setViewportSize({ width, height });
    assert.equal(await dialog.evaluate(node => node.scrollWidth <= node.clientWidth), true);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  }
}

async function fallback(page) {
  await page.addInitScript(() => {
    const context = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...options) {
      return type.includes('webgl') ? null : context.call(this, type, ...options);
    };
  });
  await page.reload();
  await page.locator('[data-state="unavailable"]').waitFor({ state: 'attached' });
  await page.locator('#index-heading').waitFor();
  await room(page, '叙事档案馆').click();
  await assertRoute(page, 'archive');
  await openHud(page);
  await action(page, '《无条件内鬼》').waitFor();
  await page.goto(new URL('#archive', target).href);
  const dialog = page.getByRole('dialog', { name: '叙事档案馆' });
  await dialog.waitFor();
  await dialog.locator('#archive-import').setInputFiles({
    name: '无 WebGL.txt', mimeType: 'text/plain', buffer: Buffer.from('仅供测试')
  });
  await dialog.locator('#archive-text').getByText('仅供测试').waitFor();
  await dialog.getByRole('button', { name: '返回', exact: true }).click();
  await page.locator('#index-heading').waitFor();
  await page.goto(new URL('#worlds', target).href);
  await page.getByRole('link', { name: '进入梦境群落' }).waitFor();
}

async function platformZero(browser) {
  const context=await browser.newContext({viewport:{width:832,height:560},ignoreHTTPSErrors:true});
  const failures=[];
  try {
    await context.addInitScript(()=>{
      if(sessionStorage.getItem('fe-zero-test'))return;
      sessionStorage.setItem('fe-zero-test','1');
      history.replaceState({between:{id:'station',pose:[4.35,-19.45,Math.PI/2]}},'','#space=station');
    });
    const page=await context.newPage();
    page.on('pageerror',e=>failures.push(e.message));
    page.on('response',r=>{if(r.status()>=400)failures.push(r.status()+' '+r.url());});
    const url=new URL(target);
    url.searchParams.set('emergence-debug','1');
    url.searchParams.set('seed','zero-proof');
    const {evaluate}=await import('../site/emergence/engine.js');
    const input={world:'between',area:'station'};
    const window=Array.from({length:180},(_,i)=>i).find(window=>evaluate('zero-proof',{...input,window}).event);
    url.searchParams.set('window',window);
    await page.goto(url.href);
    await page.locator('[data-state="ready"]').waitFor({timeout:60000});
    assert.ok(await page.evaluate(()=>feEmergence.diagnostics().event));
    const walk=async(key,id)=>{
      await page.locator('#spatial-viewer canvas').focus();
      await page.keyboard.down(key);
      try{await page.waitForFunction(id=>location.hash==='#space='+id,id,{timeout:35000});}
      finally{await page.keyboard.up(key);}
    };
    await walk('KeyW','zero');
    const entry=await page.evaluate(()=>JSON.parse(localStorage['fe-emergence-v1']).records[0]);
    assert.equal(entry.id,evaluate('zero-proof',{...input,window}).event.id);
    assert.equal(entry.status,'discovered');
    if(process.env.FE_ZERO_IMAGE)await page.locator('#spatial-viewer canvas').screenshot({path:process.env.FE_ZERO_IMAGE,timeout:60000});
    await page.reload();
    await page.locator('[data-state="ready"]').waitFor({timeout:60000});
    await assertRoute(page,'zero');
    await walk('KeyS','station');
    await openHud(page);
    await page.getByText('Siding Records and Settings',{exact:true}).click();
    await page.getByRole('button',{name:'Disable Anomalies',exact:true}).click();
    assert.equal(await page.evaluate(()=>feEmergence.diagnostics().enabled),false);
    assert.deepEqual(failures,[]);
    console.log('Platform Zero: physical entry, ledger, reload, and physical return succeeded.');
  }finally{await context.close();}
}

async function archivePossibilities(browser){
  const context=await browser.newContext({viewport:{width:1024,height:650}});
  try{
    await context.addInitScript(()=>{
      if(sessionStorage.getItem('fe-sf-test'))return;
      sessionStorage.setItem('fe-sf-test','1');
      history.replaceState({between:{id:'archive',pose:[-18.6,-2.8,0]}},'','#space=archive');
    });
    const page=await context.newPage();
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    const {evaluate}=await import('../site/emergence/engine.js');
    const input={world:'between',area:'archive'},seed='sf-proof';
    const window=Array.from({length:180},(_,i)=>i).find(window=>evaluate(seed,{...input,window}).event);
    const url=new URL(target);
    url.search=new URLSearchParams({'emergence-debug':1,seed,window});
    await page.goto(url.href);
    await page.locator('[data-state="ready"]').waitFor({timeout:60000});
    const canvas=page.locator('#spatial-viewer canvas');
    const bounds=await canvas.boundingBox();
    if(process.env.FE_SF_IMAGE)await canvas.screenshot({path:process.env.FE_SF_IMAGE});
    await canvas.click({position:{x:bounds.width*.50,y:bounds.height*.588}});
    await page.locator('#narrative-archive[open]').waitFor({timeout:12000});
    await page.getByText('这是由公开世界规则组合出的假想，不是个人记录。',{exact:false}).waitFor();
    await page.getByRole('button',{name:'收藏这份记录'}).click();
    const record=await page.evaluate(()=>JSON.parse(localStorage.getItem('fe-emergence-v1')).records[0]);
    assert.equal(record.id,evaluate(seed,{...input,window}).event.id);
    assert.equal(record.favorite,true);
    const download=page.waitForEvent('download');
    await page.getByRole('button',{name:'备份异常记录 JSON'}).click();
    assert.equal((await download).suggestedFilename(),'fe-emergence.json');
    await page.getByRole('link',{name:'重访三维陈列处'}).click();
    await assertRoute(page,'archive');
    await page.locator('[data-state="ready"]').waitFor({timeout:60000});
    await page.addInitScript(()=>{
      const get=HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext=function(type,...args){
        return type.includes('webgl')?null:get.call(this,type,...args);
      };
    });
    await page.reload();
    await page.locator('[data-state="unavailable"]').waitFor({state:'attached'});
    await room(page,'叙事档案馆').click();
    await openHud(page);
    await page.getByRole('button',{name:'查阅陈列台上的未发生记录'}).click();
    await page.getByRole('button',{name:'取消收藏'}).waitFor();
    assert.deepEqual(errors,[]);
    console.log('SF: physical dossier, favorites, shared backup, revisit and no-WebGL reading passed.');
  }finally{await context.close();}
}
async function instituteExhibits(browser){
  for(const viewport of [{width:390,height:690},{width:740,height:390}]){
    await monitor(browser,{viewport,hasTouch:true,isMobile:true},async page=>{
      const url=new URL('#space=institute',target);
      await page.goto(url.href);
      const canvas=page.locator('#spatial-viewer canvas');
      await canvas.waitFor();
      const state=await page.evaluate(async()=>{
        const {Scene,Vector3,Raycaster}=await import('./between/vendor/three.module.min.js');
        return await new Promise(resolve=>{
          const method=Scene.prototype.onBeforeRender;
          const timeout=setTimeout(()=>{Scene.prototype.onBeforeRender=method;resolve({error:'no frame'});},15000);
          Scene.prototype.onBeforeRender=function(renderer,scene,camera){
            const exhibit=scene.getObjectByName('Institute · exhibit architecture');
            if(!exhibit)return method.apply(this,arguments);
            clearTimeout(timeout);Scene.prototype.onBeforeRender=method;
            scene.updateMatrixWorld(true);camera.updateMatrixWorld();
            const children={};
            exhibit.traverseVisible(object=>{if(object.name)children[object.name]=(children[object.name]??0)+1;});
            const obs=[];
            const eye=camera.getWorldPosition(new Vector3());
            for(const name of ['化学知识大厅','文献阅读室']){
              const sign=scene.getObjectByName(name);
              if(!sign){obs.push('missing '+name);continue;}
              const point=sign.getWorldPosition(new Vector3());
              const direction=point.clone().sub(eye);
              const ray=new Raycaster(eye,direction.clone().normalize(),0,direction.length()-.015);
              const opaque=[];
              scene.traverseVisible(o=>{if(o!==sign&&o.isMesh&&!o.material?.transparent)opaque.push(o);});
              if(ray.intersectObjects(opaque,false).length)obs.push(name);
            }
            // Also protect the broad north-wall index from the new case, all across its face.
            const directory=scene.getObjectByName('研究所   /   馆藏索引  →');
            if(!directory)obs.push('missing institute index');
            else {
              const newOpaque=[];
              exhibit.traverseVisible(o=>{if(o.isMesh&&!o.material?.transparent)newOpaque.push(o);});
              const {width,height}=directory.geometry.parameters;
              for(const x of [15,18.65,22.5])for(const u of [-.46,0,.46])for(const v of [-.44,0,.44]){
                const from=new Vector3(x,1.65,-2);
                const pt=directory.localToWorld(new Vector3(width*u,height*v,0)),delta=pt.clone().sub(from);
                const ray=new Raycaster(from,delta.clone().normalize(),0,delta.length()-.015);
                if(ray.intersectObjects(newOpaque,false).length)obs.push('institute directory occluded');
              }
            }
            const links=Array.from(document.querySelectorAll('#location-actions a'),a=>a.getAttribute('href'));
            resolve({children,obs,links});
            return method.apply(this,arguments);
          };
          const canvas=document.querySelector('#spatial-viewer canvas');
          for(const type of ['keydown','keyup'])canvas.dispatchEvent(new KeyboardEvent(type,{code:'KeyQ'}));
        });
      });
      assert.deepEqual(state.obs,[],JSON.stringify(state));
      assert.equal(state.children['Institute · fluorescent beaker'],2);
      assert.equal(state.children['Institute · capped sample tube'],7);
      assert.equal(state.children['Institute · pipette'],1);
      assert.equal(state.links.length,2);
      assert.ok(state.links.every(Boolean));
    });
  }
  console.log('Institute exhibits present, original two application links present and their 3D signs unobstructed on phone layouts.');
}

async function platformZeroWayfinding(browser){
  for(const viewport of [{width:390,height:690},{width:740,height:390}]){
    const context=await browser.newContext({viewport,hasTouch:true,isMobile:true,ignoreHTTPSErrors:true});
    try{
      const page=await context.newPage();
      const url=new URL(target);
      url.search=new URLSearchParams({'emergence-debug':1,seed:'zero-proof',window:2});
      url.hash='space=station'; // Use the same URL and spawn as a first-time visitor.
      await page.goto(url.href);
      const canvas=page.locator('#spatial-viewer canvas');
      await canvas.waitFor();
      const measure=()=>page.evaluate(async()=>{
        const {Scene,Vector3,Raycaster}=await import('./between/vendor/three.module.min.js');
        const node=document.querySelector('#spatial-viewer canvas');
        return await new Promise(resolve=>{
          const old=Scene.prototype.onBeforeRender;
          const timer=setTimeout(()=>{Scene.prototype.onBeforeRender=old;resolve({error:'no frame'});},15000);
          Scene.prototype.onBeforeRender=function(renderer,scene,camera){
            const route=scene.getObjectByName('Platform Zero approach');
            if(route){
              clearTimeout(timer);Scene.prototype.onBeforeRender=old;
              const sign=route.getObjectByName('Platform Zero ↱');
              scene.updateMatrixWorld(true);camera.updateMatrixWorld();
              const {width,height}=sign.geometry.parameters;
              const eye=camera.getWorldPosition(new Vector3());
              const blockers=[];const clipped=[];
              const opaque=[];
              scene.traverseVisible(o=>{if(o!==sign&&o.isMesh&&!o.material?.transparent)opaque.push(o);});
              const ray=new Raycaster();
              for(const u of [-.48,0,.48])for(const v of [-.46,0,.46]){
                const pt=sign.localToWorld(new Vector3(u*width,v*height,0)),delta=pt.clone().sub(eye);
                ray.set(eye,delta.clone().normalize());ray.far=delta.length()-.012;
                if(ray.intersectObjects(opaque,false).length)blockers.push([u,v]);
                const ndc=pt.project(camera);
                if(Math.abs(ndc.x)>=1||Math.abs(ndc.y)>=1)clipped.push([u,v,ndc.x,ndc.y]);
              }
              resolve({visible:route.visible,blockers,clipped});
            }
            return old.apply(this,arguments);
          };
          for(const type of ['keydown','keyup'])node.dispatchEvent(new KeyboardEvent(type,{code:'KeyQ'}));
        });
      });
      assert.deepEqual(await measure(),{visible:true,blockers:[],clipped:[]});
      assert.match(await page.locator('#location-description').textContent(),/turn right before the transfer/);
      if(viewport.width>viewport.height){
        // Verify the actual centre-aisle route from the public entry, not a seeded pose.
        await page.evaluate(async()=>{
          const {Scene}=await import('./between/vendor/three.module.min.js');
          const node=document.querySelector('#spatial-viewer canvas'),old=Scene.prototype.onBeforeRender;
          window.feTurnVerified=false;
          Scene.prototype.onBeforeRender=function(renderer,scene,camera){
            // The accepted gate span is [-20.13, -18.77]. On a slow frame,
            // the camera may travel another 4.45 m/s * 0.25 s before rendering.
            // Stop early enough to still be inside that span in a single frame.
            if(scene.getObjectByName('Platform Zero approach')&&camera.position.z<=-18.98){
              node.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyW'}));
              window.feTurnVerified=true;
              Scene.prototype.onBeforeRender=old;
            }
            return old.apply(this,arguments);
          };
        });
        await canvas.focus();
        await page.keyboard.down('KeyW');
        try{await page.waitForFunction(()=>window.feTurnVerified,null,{timeout:45000});}
        finally{await page.keyboard.up('KeyW');}
        await page.keyboard.down('KeyD');
        try{await assertRoute(page,'zero');}
        finally{await page.keyboard.up('KeyD');}
        await page.keyboard.down('KeyA');
        try{await assertRoute(page,'station');}
        finally{await page.keyboard.up('KeyA');}
        await page.goto(url.href);
        await canvas.waitFor();
      }
      await openHud(page);
      await page.getByText('Siding Records and Settings',{exact:true}).click();
      await page.getByRole('button',{name:'Disable Anomalies',exact:true}).click();
      assert.equal((await measure()).visible,false);
      assert.doesNotMatch(await page.locator('#location-description').textContent(),/Platform Zero/);
    }finally{await context.close();}
  }
  console.log('Platform Zero wayfinding: clear from phone spawn, physical walking/return, hidden when disabled.');
}

async function stationSignVisibility(browser){
  const board='DREAM ATLAS  /  ROUTE MAP  →';
  for(const viewport of [{width:390,height:690},{width:740,height:390}]){
    const context=await browser.newContext({viewport,hasTouch:true,isMobile:true,ignoreHTTPSErrors:true});
    try{
      const page=await context.newPage();
      for(const {name,pose} of [
        {name:'World Hall',pose:[-1.25,-19.26,-Math.PI/2]},
        {name:board,pose:[.14,-16.55,Math.PI/2]}
      ]){
        await page.addInitScript(({pose,name})=>{
          if(new URLSearchParams(location.search).get('sign-check')!==name)return;
          history.replaceState({between:{id:'station',pose}},'','#space=station');
        },{pose,name});
        const url=new URL(target);url.searchParams.set('sign-check',name);
        await page.goto(url.href);
        const canvas=page.locator('#spatial-viewer canvas');
        await canvas.waitFor();
        const result=await page.evaluate(async ({name,pose})=>{
          const {Scene,Vector3,Raycaster}=await import('./between/vendor/three.module.min.js');
          let scene,camera;
          const original=Scene.prototype.onBeforeRender;
          Scene.prototype.onBeforeRender=function(renderer,current,view){
            if(current.getObjectByName(name)){scene=current;camera=view;}
            return original.apply(this,arguments);
          };
          const surface=document.querySelector('#spatial-viewer canvas');
          for(const type of ['keydown','keyup'])surface.dispatchEvent(new KeyboardEvent(type,{code:'KeyQ'}));
          try{
            for(let t=0;!scene&&t<100;t++)await new Promise(requestAnimationFrame);
          }finally{Scene.prototype.onBeforeRender=original;}
          if(!scene||!camera)return {error:'No 3D sign'};
          const sign=scene.getObjectByName(name), {width,height}=sign.geometry.parameters;
          const aim=sign.getWorldPosition(new Vector3());
          const ray=new Raycaster();
          const hits=[],opaque=[];
          scene.traverseVisible(object=>{
            if(object!==sign&&object.isMesh&&!object.material?.transparent)opaque.push(object);
          });
          // Check straight on and from both typical diagonal approaches.
          for(const offset of [-1,0,1]){
            const eye=new Vector3(pose[0],1.65,pose[1]+offset);
            for(const u of [-.45,0,.45])for(const v of [-.42,0,.42]){
              const point=sign.localToWorld(new Vector3(u*width,v*height,0));
              const delta=point.clone().sub(eye);
              ray.set(eye,delta.clone().normalize());ray.far=delta.length()-.015;
              const blocker=ray.intersectObjects(opaque,false)[0];
              if(blocker)hits.push([offset,u,v,blocker.object.name||blocker.object.type]);
            }
          }
          const ndc=aim.project(camera);
          return {hits,x:(ndc.x+1)/2,y:(1-ndc.y)/2};
        },{name,pose});
        assert.deepEqual(result.hits,[],JSON.stringify(result));
        assert.ok(result.x>0&&result.x<1&&result.y>0&&result.y<1, name+' fits onscreen');
        const bounds=await canvas.boundingBox();
        await canvas.tap({position:{x:bounds.width*result.x,y:bounds.height*result.y}});
        if(name===board)await page.locator('#index-heading').waitFor();
        else await page.waitForURL('**/studio/');
      }
    }finally{await context.close();}
  }
  console.log('Station signs: full faces clear from three approaches and tappable in both phone orientations.');
}

(async () => {
  const browser = await chromium.launch(launch);
  try {
    if(process.env.FE_SIGNS_ONLY){await stationSignVisibility(browser);return;}
    if(process.env.FE_INSTITUTE_ONLY){await instituteExhibits(browser);return;}
    if(process.env.FE_ZERO_GUIDE_ONLY){await platformZeroWayfinding(browser);return;}
    if(process.env.FE_ZERO_ONLY){await platformZero(browser);return;}
    if(process.env.FE_SF_ONLY){await archivePossibilities(browser);return;}
    await monitor(browser, { viewport: { width: 1360, height: 960 } }, desktop);
    await monitor(browser, { ...devices['Pixel 7'] }, touch);
    await monitor(browser, { viewport: { width: 900, height: 580 } }, walkWest);
    await monitor(browser, { viewport: { width: 1100, height: 720 } }, archivePeers);
    await monitor(browser, {}, journal);
    await monitor(browser, { viewport: { width: 1360, height: 960 } }, nativeArchive);
    await monitor(browser, { ...devices['Pixel 7'] }, archiveMobile);
    await monitor(browser, {}, fullArchive);
    await monitor(browser, {}, fallback);
    await monitor(browser, { javaScriptEnabled: false }, async page => {
      await page.getByRole('link', { name: '进入梦境群落' }).waitFor();
      await page.locator('#chemistry').getByRole('link', { name: 'CF Literature' }).waitFor();
    });
    await stationSignVisibility(browser);
    await platformZero(browser);
    await platformZeroWayfinding(browser);
    await instituteExhibits(browser);
    await archivePossibilities(browser);
    console.log('The Between: desktop walk and return, archive import and resume, touch and landscape, no WebGL and no JS passed.');
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
