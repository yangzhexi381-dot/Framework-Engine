const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
const {chromium}=require('playwright');

(async()=>{
 const out=process.env.FE_TREE_OUTPUT||'last-day-branchlets';
 await fs.mkdir(out,{recursive:true});
 const browser=await chromium.launch({executablePath:process.env.WBS_CHROMIUM,
   args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const portrait=process.env.FE_TREE_PROFILE==='portrait',quality=portrait?'medium':'high';
 const viewport=portrait?{width:393,height:780}:{width:960,height:600};
 const shots=portrait?[
   {name:'street-canopy',pose:[-2.7,31.8,1.2,.62]},
   {name:'right-crown',pose:[2.6,26.5,-1.26,.58]}
 ]:[
   {name:'avenue',pose:[.3,35,-.12,.13]},
   {name:'underside',pose:[-2.7,31.8,1.2,.62]}
 ];
 const records=[];
 try{
  for(const [label,base] of [['before',process.env.FE_TREE_BEFORE],['after',process.env.FE_TREE_AFTER]]){
   assert.ok(base,'missing '+label+' URL');
   const ctx=await browser.newContext({viewport,deviceScaleFactor:1,isMobile:portrait,hasTouch:portrait,reducedMotion:'reduce'});
   const page=await ctx.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   page.on('console',m=>{if(m.type()==='error'&&/THREE|WebGL|shader/i.test(m.text()))errors.push(m.text())});
   page.on('response',r=>{if(r.url().startsWith(base)&&r.status()>=400)errors.push(r.status()+' '+r.url())});
   const url=new URL('studio/worlds/dream-atlas/index.html?world=city&dev=1',base);
   await page.goto(url.href,{timeout:90000});
   await page.locator('#start:enabled').click({timeout:90000});
   await page.waitForFunction(()=>window.atlasDev?.ready()&&atlasDev.state().id==='city',null,{timeout:90000});
   await page.evaluate(q=>atlasDev.quality(q),quality);
   await page.waitForFunction(q=>atlasDev.ready()&&atlasDev.state().quality===q,quality,{timeout:90000});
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
     console.log('Rendered',label,shot.name,JSON.stringify(report));
     assert.deepEqual(errors,[],label+' '+shot.name+' shader/browser errors');
   }
   await devtools.detach();await ctx.close();
  }
  for(const before of records.filter(m=>m.label==='before')){
    const after=records.find(m=>m.label==='after'&&m.name===before.name);
    assert.deepEqual(after.buffer,before.buffer,'same buffer '+before.name);
    assert.ok(after.state.draws<=before.state.draws+4,'bounded draw growth '+before.name);
    // Actual new foliage triangles replace alpha overdraw; rate samples
    // on SwiftShader remain indicative only, never a handset FPS claim.
    assert.ok(after.state.triangles<=before.state.triangles+(portrait?175000:300000),'bounded triangles '+before.name);
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
