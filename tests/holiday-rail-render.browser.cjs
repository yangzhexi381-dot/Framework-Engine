const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
const {chromium}=require('playwright');
(async()=>{
 const out=process.env.FE_RAIL_OUTPUT||'holiday-rail-render';
 await fs.mkdir(out,{recursive:true});
 const browser=await chromium.launch({args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const portrait=process.env.FE_RAIL_PROFILE==='portrait',quality=portrait?'medium':'high';
 const records=[];
 try{
  for(const [label,base] of [['before',process.env.FE_RAIL_BEFORE],['after',process.env.FE_RAIL_AFTER]]){
   assert.ok(base);
   const ctx=await browser.newContext({viewport:portrait?{width:393,height:780}:{width:960,height:600},deviceScaleFactor:1,
     isMobile:portrait,hasTouch:portrait,reducedMotion:'reduce'});
   const page=await ctx.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   page.on('console',m=>{if(m.type()==='error'&&/THREE|WebGL|shader/i.test(m.text()))errors.push(m.text())});
   page.on('response',r=>{if(r.url().startsWith(base)&&r.status()>=400)errors.push(r.status()+' '+r.url())});
   await page.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
   await page.goto(new URL('studio/worlds/dream-atlas/index.html?world=train&dev=1',base).href,{timeout:90000,waitUntil:'domcontentloaded'});
   const start=page.locator('#start:enabled');
   if(portrait)await start.tap({timeout:90000});else await start.click({timeout:90000});
   await page.waitForFunction(()=>window.atlasDev?.ready()&&atlasDev.state().id==='train',null,{timeout:90000});
   await page.evaluate(q=>atlasDev.quality(q),quality);
   const cdp=await ctx.newCDPSession(page);
   const frames=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
   for(const [name,distance,hour,pose] of [
     ['snow-dawn',26,6.29,[0,4.35,1.32,-.092]],
     ['bloom-dusk',293,17.61,[0,4.35,1.32,-.092]],
     ['flower-meadow',660,13.3,[0,4.35,-1.57,-.12]]
   ]){
     await page.evaluate(({d,h,p})=>{atlasDev.move(...p);atlasDev.scenery(d,h)},{d:distance,h:hour,p:pose});await frames();
     const report=await page.evaluate(async()=>{
       const frames=[];let then=performance.now();
       for(let k=0;k<3;k++){let now=await new Promise(r=>requestAnimationFrame(r));frames.push(now-then);then=now;}
       const c=document.querySelector('#view canvas');return {state:atlasDev.state(),buffer:[c.width,c.height],frameMs:frames};
     });
     assert.equal(report.state.id,'train');assert.equal(report.state.quality,quality);
     assert.ok(report.state.draws>0&&report.state.triangles>2);
     assert.ok(Math.abs(report.state.x-pose[0])<.4&&Math.abs(report.state.z-pose[1])<.4);
     assert.equal(await page.locator('#fault').isVisible(),false);
     records.push({label,name,...report});await fs.writeFile(path.join(out,'metrics.json'),JSON.stringify(records,null,2));
     const capture=await cdp.send('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:false});
     assert.ok(capture.data.length>1000);
     await fs.writeFile(path.join(out,label+'-'+name+'.png'),Buffer.from(capture.data,'base64'));
     assert.deepEqual(errors,[],label+' '+name+' shader/browser errors');
   }
   // Existing route controls remain functional; no new behavior or collision.
   if(portrait)await page.locator('#station-toggle').tap();else await page.locator('#station-toggle').click();
   await page.locator('#stations[open]').waitFor();
   if(portrait)await page.locator('#station-close').tap();else await page.locator('#station-close').click();
   await page.locator('#stations[open]').waitFor({state:'hidden'});
   assert.deepEqual(errors,[]);
   await cdp.detach();await ctx.close();
  }
  for(const before of records.filter(m=>m.label==='before')){
   const after=records.find(m=>m.label==='after'&&m.name===before.name);
   assert.ok(after);
   assert.deepEqual(after.buffer,before.buffer);
   assert.equal(after.state.landscape,before.state.landscape);
   assert.ok(after.state.draws<=before.state.draws+8,'bounded batch growth');
   assert.ok(after.state.triangles<=before.state.triangles+(portrait?100000:155000),'bounded middle-distance geometry');
   console.log(before.name,JSON.stringify({before:before.state,after:after.state,beforeFrames:before.frameMs,afterFrames:after.frameMs}));
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
