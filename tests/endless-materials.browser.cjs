// Same camera, viewport, quality and scene launch for both material revisions.
// The base art module is supplied by Git rather than a separate deployment.
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
const {chromium}=require('playwright');
const url=process.env.FE_ENDLESS_URL||'http://127.0.0.1:8000/between/endless/';
const baseline=process.env.FE_ENDLESS_BASE;
const output=process.env.FE_ENDLESS_ART_OUTPUT||'endless-material-views';
(async()=>{
 await fs.mkdir(output,{recursive:true});
 const browser=await chromium.launch({args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const metrics=[];
 try {
  for(const scene of ['theatre','backstage','debate','bar','alley','roads']){
   for(const mode of ['before','after']){
    const page=await browser.newPage({viewport:{width:832,height:520},deviceScaleFactor:1,reducedMotion:'reduce'});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
    if(mode==='before'){
      await page.route('**/endless/art.js?*',r=>r.fulfill({path:baseline,contentType:'application/javascript'}));
      await page.route('**/endless/inside.js*',r=>r.fulfill({path:process.env.FE_ENDLESS_BASE_INSIDE,contentType:'application/javascript'}));
    }
    try {
      await page.addInitScript(seed=>localStorage.setItem('fe-endless-v1',JSON.stringify(seed)),scene==='roads'?{high:true,mode:'world',chapter:12,pose:[3.7,-121,0,-.035]}:{high:true});
      await page.goto(url,{waitUntil:'domcontentloaded',timeout:90000});
      const start=Date.now();
      await page.locator(scene==='roads'?'#resume':'[data-id="'+scene+'"]').click({timeout:90000});
      await page.locator('#hud').waitFor({timeout:90000});
      await page.locator('#loading').waitFor({state:'hidden',timeout:90000});
      await page.locator('canvas').waitFor({timeout:90000});
      assert.equal(await page.locator('#preview').isVisible(),false);
      const frame=await page.evaluate(()=>new Promise(resolve=>{
        let stamps=[];function step(t){stamps.push(t);if(stamps.length<11)requestAnimationFrame(step);
        else resolve({w:document.querySelector('canvas').width,h:document.querySelector('canvas').height,
          medianFrameMs:stamps.slice(1).map((x,i)=>x-stamps[i]).sort((a,b)=>a-b)[5]});}requestAnimationFrame(step);
      }));
      await page.locator('#photo').click();
      await page.locator('#freeze').check();
      await page.locator('canvas').screenshot({path:path.join(output,scene+'-'+mode+'.png'),timeout:90000});
      assert.deepEqual(errors,[]);
      assert.ok(frame.w>=832&&frame.h>=520,'actual rendering buffer');
      metrics.push({scene,mode,...frame,elapsedMs:Date.now()-start});
    } finally{await page.close();}
   }
  }
  // Mobile: enter the six-place walk via the real start button, move forward
  // with its on-screen joystick and verify that the scene leaves the same pose.
  const phone=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
  const errors=[];phone.on('pageerror',e=>errors.push(e.message));
  await phone.addInitScript(()=>localStorage.setItem('fe-endless-v1',JSON.stringify({high:false})));
  await phone.goto(url,{waitUntil:'domcontentloaded',timeout:90000});
  await phone.locator('#connected').click({timeout:90000});
  await phone.locator('#hud').waitFor({timeout:90000});
  await phone.locator('#loading').waitFor({state:'hidden',timeout:90000});
  assert.equal(await phone.locator('#preview').isVisible(),false);
  const stick=await phone.locator('#stick').boundingBox();
  assert.ok(stick&&stick.width>0);
  const before=await phone.evaluate(()=>JSON.parse(localStorage.getItem('fe-endless-v1')).pose);
  const session=await phone.context().newCDPSession(phone);
  const x=stick.x+stick.width/2,y=stick.y+stick.height/2;
  await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
  await session.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y-stick.height*.39}]});
  await phone.waitForTimeout(2800);
  await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await phone.locator('#settings').click();
  const after=await phone.evaluate(()=>JSON.parse(localStorage.getItem('fe-endless-v1')).pose);
  assert.ok(before&&after&&Math.hypot(before[0]-after[0],before[1]-after[1])>.05,'touch moves player');
  assert.deepEqual(errors,[]);
  await phone.close();
  await fs.writeFile(path.join(output,'metrics.json'),JSON.stringify(metrics,null,2));
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1});
