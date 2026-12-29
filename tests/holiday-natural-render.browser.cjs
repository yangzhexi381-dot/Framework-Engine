const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
const {chromium}=require('playwright');
(async()=>{
 const out=process.env.FE_NATURAL_OUTPUT||'holiday-natural-render';
 await fs.mkdir(out,{recursive:true});
 const browser=await chromium.launch({args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const records=[];
 const profile=process.env.FE_NATURAL_PROFILE||'desktop';
 const portrait=profile!=='desktop',quality=portrait?'medium':'high';
 const shots=profile==='portrait'?[
   {name:'meadow-inner',pose:[-20,-28,1.57,-.27]},
   {name:'meadow-outer',pose:[-27,-39,1.57,-.24]}
 ]:profile==='relief'?[
   {name:'near-crag',pose:[-19,-9,-.10,.18]},
   {name:'far-range',pose:[-28,0,1.57,.02]}
 ]:profile==='crown'?[
   {name:'tree-from-below',pose:[-4.6,32,0,.37]},
   {name:'midrange-forest',pose:[-17,-26,0,.08]}
 ]:[
   {name:'overlook',pose:[23,32,0,-.48]},
   {name:'bank',pose:[16,24,0,-.28]},
   {name:'cascade',pose:[19,-25,0,-.03,6]}
 ];
 try{
  for(const [label,base] of [['before',process.env.FE_NATURAL_BEFORE],['after',process.env.FE_NATURAL_AFTER]]){
   assert.ok(base,'missing '+label+' URL');
   const ctx=await browser.newContext({viewport:portrait?{width:393,height:780}:{width:960,height:600},deviceScaleFactor:1,reducedMotion:'reduce',isMobile:portrait,hasTouch:portrait});
   const page=await ctx.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   page.on('console',m=>{if(m.type()==='error'&&/THREE|WebGL|shader/i.test(m.text()))errors.push(m.text())});
   page.on('response',r=>{if(r.url().startsWith(base)&&r.status()>=400)errors.push(r.status()+' '+r.url())});
   const url=new URL('studio/worlds/dream-atlas/index.html?world=fields&dev=1',base);
   await page.goto(url.href,{timeout:90000});
   await page.locator('#start:enabled').click({timeout:90000});
   await page.waitForFunction(()=>window.atlasDev?.ready()&&atlasDev.state().id==='fields',null,{timeout:90000});
   await page.evaluate(q=>atlasDev.quality(q),quality);
   const devtools=await ctx.newCDPSession(page);
   for(const shot of shots){
     await page.evaluate(p=>atlasDev.move(...p),shot.pose);
     await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
     const report=await page.evaluate(async()=>{
       const c=document.querySelector('#view canvas'),frames=[];
       let last=performance.now();
       for(let i=0;i<5;i++){const now=await new Promise(r=>requestAnimationFrame(r));if(now>=last)frames.push(now-last);last=now;}
       return {state:atlasDev.state(),buffer:[c.width,c.height],frameMs:frames.sort((a,b)=>a-b)};
     });
     assert.ok(report.state.draws>0&&report.state.triangles>2);
     assert.equal(report.state.quality,quality);
     assert.ok(Math.abs(report.state.x-shot.pose[0])<.5&&Math.abs(report.state.z-shot.pose[1])<.5);
     assert.equal(await page.locator('#fault').isVisible(),false);
     records.push({label,name:shot.name,...report});
     await fs.writeFile(path.join(out,'metrics.json'),JSON.stringify(records,null,2));
     const capture=await devtools.send('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:false});
     assert.ok(capture.data.length>1000);
     await fs.writeFile(path.join(out,label+'-'+shot.name+'.png'),Buffer.from(capture.data,'base64'));
     assert.deepEqual(errors,[],label+' '+shot.name+' shader/browser errors');
   }
   await devtools.detach();await ctx.close();
  }
  for(const before of records.filter(m=>m.label==='before')){
    const after=records.find(m=>m.label==='after'&&m.name===before.name);
    assert.deepEqual(after.buffer,before.buffer,'same buffer '+before.name);
    assert.ok(after.state.draws<=before.state.draws+12,'bounded draw growth '+before.name);
    assert.ok(after.state.triangles<=before.state.triangles+(portrait?170000:260000),'bounded triangles '+before.name);
    console.log(before.name,JSON.stringify({before:before.state,after:after.state,beforeFrames:before.frameMs,afterFrames:after.frameMs}));
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
