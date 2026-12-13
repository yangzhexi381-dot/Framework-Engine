const assert=require('node:assert/strict');

async function verifyWorld(browser, root) {
  const url=new URL('between/endless/',root).href;
  async function run(seed, check) {
    // A separate context prevents an outgoing pagehide callback from writing
    // over the incoming seam bookmark, and releases the WebGL context.
    const page=await browser.newPage({viewport:{width:500,height:380},reducedMotion:'reduce'});
    const failures=[];
    page.setDefaultTimeout(60000);
    page.on('pageerror',e=>failures.push(e.message));
    page.on('console',m=>{if(m.type()==='error')failures.push(m.text());});
    try {
      await page.addInitScript(seed=>localStorage.setItem('fe-endless-v1',JSON.stringify(seed)),seed);
      await page.goto(url,{waitUntil:'domcontentloaded'});
      await page.locator(seed.mode?'#resume':'#connected').click();
      await page.locator('#loading').waitFor({state:'hidden'});
      await page.locator('canvas').waitFor();
      await check(page);
      assert.deepEqual(failures,[]);
    } finally {await page.close();}
  }
  await run({high:false},async page=>{
    await page.waitForFunction(()=>document.body.dataset.endlessPlace==='theatre');
    assert.equal(await page.locator('#story').isVisible(),false);
    assert.equal(await page.locator('#read').isVisible(),false);
  });
  for(const [x,z,chapter,out,back] of [
    [0,-11.58,1,'backstage','theatre'],
    [.62,-25.14,5,'alley','backstage'],
    [0,-57.63,7,'debate','alley'],
    [-.62,-82.62,9,'bar','debate'],
    [-.72,-107.63,10,'roads','bar'],
  ]) {
    await run({chapter,mode:'world',high:false,pose:[x,z,0,-.035]},async page=>{
      await page.evaluate(()=>{document.querySelector('canvas').dataset.seamProbe='same-canvas';});
      for(const [key,id] of [['KeyW',out],['KeyS',back]]) {
        await page.keyboard.down(key);
        try {await page.waitForFunction(id=>document.body.dataset.endlessPlace===id,id,{timeout:24000});}
        finally {await page.keyboard.up(key);}
        assert.equal(await page.locator('canvas').getAttribute('data-seam-probe'),'same-canvas');
        assert.equal(await page.locator('#story').isVisible(),false);
        assert.equal(await page.locator('#loading').isVisible(),false);
      }
    });
  }
}
module.exports=verifyWorld;
