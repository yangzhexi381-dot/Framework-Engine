const assert=require('node:assert/strict');

async function verifyWorld(browser, root) {
  const page=await browser.newPage({viewport:{width:550,height:410},reducedMotion:'reduce'});
  const url=new URL('between/endless/',root).href;
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  try {
    await page.addInitScript(()=>{ if (!localStorage.getItem('fe-endless-v1')) {
      localStorage.setItem('fe-endless-v1',JSON.stringify({high:false}));
    }});
    await page.goto(url,{waitUntil:'domcontentloaded'});
    await page.locator('#connected').click();
    await page.waitForFunction(()=>document.body.dataset.endlessPlace==='theatre',null,{timeout:60000});
    assert.equal(await page.locator('#story').isVisible(),false);
    assert.equal(await page.locator('#read').isVisible(),false);
    for(const [x,z,chapter,out,back] of [
      [0,-11.58,1,'backstage','theatre'],
      [.62,-25.14,5,'alley','backstage'],
      [0,-57.63,7,'debate','alley'],
      [-.62,-82.62,9,'bar','debate'],
      [-.72,-107.63,10,'roads','bar'],
    ]) {
      await page.locator('#home').click();
      await page.evaluate(([x,z,chapter]) =>
        localStorage.setItem('fe-endless-v1',JSON.stringify({chapter,mode:'world',high:false,pose:[x,z,0,-.035]})),
        [x,z,chapter]);
      await page.reload({waitUntil:'domcontentloaded'});
      await page.locator('#resume').click();
      await page.locator('#loading').waitFor({state:'hidden',timeout:60000});
      await page.evaluate(()=>{document.querySelector('canvas').dataset.seamProbe='same-canvas';});
      for(const [key,id] of [['KeyW',out],['KeyS',back]]) {
        await page.keyboard.down(key);
        try {
          await page.waitForFunction(id=>document.body.dataset.endlessPlace===id,id,{timeout:18000});
        } finally {await page.keyboard.up(key);}
        assert.equal(await page.locator('canvas').getAttribute('data-seam-probe'),'same-canvas');
        assert.equal(await page.locator('#story').isVisible(),false);
        assert.equal(await page.locator('#loading').isVisible(),false);
      }
    }
    assert.deepEqual(errors,[]);
  } finally {await page.close();}
}
module.exports=verifyWorld;
