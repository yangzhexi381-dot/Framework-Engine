const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
const {chromium}=require('playwright');
(async()=>{
 const out=process.env.FE_ABSTRACT_OUTPUT||'holiday-abstract-render';
 await fs.mkdir(out,{recursive:true});
 const browser=await chromium.launch({args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const portrait=process.env.FE_ABSTRACT_PROFILE==='portrait';
 const quality=portrait?'medium':'high';
 const records=[];
 try{
  for(const [label,base] of [['before',process.env.FE_ABSTRACT_BEFORE],['after',process.env.FE_ABSTRACT_AFTER]]){
   assert.ok(base,'missing '+label+' URL');
   const ctx=await browser.newContext({viewport:portrait?{width:393,height:780}:{width:832,height:520},
     deviceScaleFactor:1,isMobile:portrait,hasTouch:portrait,reducedMotion:'reduce'});
   const page=await ctx.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   page.on('console',m=>{if(m.type()==='error'&&/THREE|WebGL|shader/i.test(m.text()))errors.push(m.text())});
   page.on('response',r=>{if(r.url().startsWith(base)&&r.status()>=400)errors.push(r.status()+' '+r.url())});
   await page.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
   await page.goto(new URL('studio/worlds/dream-atlas/index.html?world=stairs&dev=1',base).href,{timeout:90000,waitUntil:'domcontentloaded'});
   const start=page.locator('#start:enabled');
   if(portrait)await start.tap({timeout:90000});else await start.click({timeout:90000});
   await page.waitForFunction(()=>window.atlasDev?.ready()&&atlasDev.state().id==='stairs',null,{timeout:90000});
   await page.evaluate(q=>atlasDev.quality(q),quality);
   const cdp=await ctx.newCDPSession(page);
   const frames=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
   for(const [name,pose] of [['hall',[0,12,0,0]],['stone',[3,8,0,-.34]],['soffit',[0,6.5,0,.34]]]){
    await page.evaluate(p=>atlasDev.move(...p),pose);await frames();await page.waitForTimeout(600);await frames();
    const report=await page.evaluate(()=>{const c=document.querySelector('#view canvas');return {state:atlasDev.state(),buffer:[c.width,c.height]};});
    assert.equal(report.state.id,'stairs');assert.equal(report.state.quality,quality);
    assert.ok(Math.abs(report.state.x-pose[0])<.4&&Math.abs(report.state.z-pose[1])<.4);
    assert.ok(report.state.draws>0&&report.state.triangles>2);
    assert.equal(await page.locator('#fault').isVisible(),false);
    records.push({label,name,...report});await fs.writeFile(path.join(out,'metrics.json'),JSON.stringify(records,null,2));
    const capture=await cdp.send('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:false});
    assert.ok(capture.data.length>1000);
    await fs.writeFile(path.join(out,label+'-'+name+'.png'),Buffer.from(capture.data,'base64'));
    assert.deepEqual(errors,[],label+' '+name+' shader/browser errors');
   }
   // The unchanged stair landing must enter and exit the spiral.
   await page.evaluate(()=>atlasDev.move(0,.78,0,0));await frames();
   await page.keyboard.press('KeyE');
   await page.waitForFunction(()=>document.querySelector('#travel').textContent.includes('楼梯上'),null,{timeout:60000});
   await page.keyboard.press('KeyE');
   await page.waitForFunction(()=>document.querySelector('#travel').textContent.includes('吃草的积分号'),null,{timeout:60000});
   assert.deepEqual(errors,[]);
   await cdp.detach();await ctx.close();
  }
  for(const before of records.filter(m=>m.label==='before')){
   const after=records.find(m=>m.label==='after'&&m.name===before.name);
   assert.ok(after);assert.equal(after.state.draws,before.state.draws,'unchanged draw count '+before.name);
   assert.equal(after.state.triangles,before.state.triangles,'unchanged geometry '+before.name);
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
