const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
const {chromium}=require('playwright');
(async()=>{
 const out=process.env.FE_NIGHT_OUTPUT||'holiday-night-render';
 await fs.mkdir(out,{recursive:true});
 const browser=await chromium.launch({args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const profile=process.env.FE_NIGHT_PROFILE||'street';
 const portrait=profile==='street';
 const quality=profile==='astronomy'?'low':portrait?'medium':'high';
 const records=[];
 try{
  for(const [label,base] of [['before',process.env.FE_NIGHT_BEFORE],['after',process.env.FE_NIGHT_AFTER]]){
   assert.ok(base,'missing '+label+' URL');
   const ctx=await browser.newContext({viewport:portrait?{width:393,height:780}:{width:832,height:520},
     deviceScaleFactor:1,isMobile:portrait,hasTouch:portrait,reducedMotion:profile==='astronomy'?'no-preference':'reduce'});
   const page=await ctx.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   page.on('console',m=>{if(m.type()==='error'&&/THREE|WebGL|shader/i.test(m.text()))errors.push(m.text())});
   page.on('response',r=>{if(r.url().startsWith(base)&&r.status()>=400)errors.push(r.status()+' '+r.url())});
   await page.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
   await page.goto(new URL('studio/worlds/dream-atlas/index.html?world=night&dev=1',base).href,{timeout:90000,waitUntil:'domcontentloaded'});
   const start=page.locator('#start:enabled');
   if(portrait)await start.tap({timeout:90000});else await start.click({timeout:90000});
   await page.waitForFunction(()=>window.atlasDev?.ready()&&atlasDev.state().id==='night',null,{timeout:90000});
   await page.evaluate(q=>atlasDev.quality(q),quality);
   const cdp=await ctx.newCDPSession(page);
   const frames=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
   const move=async pose=>{await page.evaluate(p=>atlasDev.move(...p),pose);await frames();};
   async function shot(name,pose,settle=true){
     if(pose)await move(pose);
     if(settle){await page.waitForTimeout(600);await frames();}
     const report=await page.evaluate(()=>{
       const c=document.querySelector('#view canvas');
       return {state:atlasDev.state(),buffer:[c.width,c.height]};
     });
     assert.equal(report.state.id,'night');assert.equal(report.state.quality,quality);
     assert.ok(report.state.draws>0&&report.state.triangles>2);
     assert.equal(await page.locator('#fault').isVisible(),false);
     records.push({label,name,...report});await fs.writeFile(path.join(out,'metrics.json'),JSON.stringify(records,null,2));
     const capture=await cdp.send('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:false});
     assert.ok(capture.data.length>1000);
     await fs.writeFile(path.join(out,label+'-'+name+'.png'),Buffer.from(capture.data,'base64'));
     assert.deepEqual(errors,[],label+' '+name+' shader/browser errors');
   }
   if(profile==='street'){
     await shot('avenue',[.1,12.6,0,.10]);
     await shot('roof-sky',[-20,-113.5,-Math.PI/2,.16]);
   }else if(profile==='waterfront'){
     await shot('quay',[0,-135,1.54,.05]);
     await move([56.7,-134.7,0,0]);await page.keyboard.press('KeyE');await frames();
     assert.ok(await page.evaluate(()=>atlasDev.state().seated));
     await shot('fountain');await page.keyboard.press('KeyE');await frames();
     assert.ok(!(await page.evaluate(()=>atlasDev.state().seated)));
   }else{
     await shot('telescope',[-21.75,-112.4,-.44,.18]);
     await move([-20.33,-115.87,-.43,.1]);await page.keyboard.press('KeyE');
     const scope=page.locator('#roof-scope');await scope.waitFor({timeout:60000});
     await scope.getByRole('button',{name:'放大'}).click();
     assert.equal(await scope.locator('output').textContent(),'4×');
     await shot('eyepiece');
     await page.keyboard.press('Escape');await frames();
     assert.ok(!(await page.evaluate(()=>atlasDev.state().paused)));
     await move([-1.55,4.4,0,0]);await page.keyboard.press('KeyE');await frames();
     await move([0,-30,0,.05]);
     await page.waitForFunction(()=>document.querySelector('#travel').textContent.includes('街灯渐暗'),null,{timeout:60000});
     await page.keyboard.press('KeyE');
     await page.keyboard.down('Space');
     try{
       await page.waitForFunction(()=>atlasDev.state().y>19,null,{timeout:240000});
       await shot('ascent',null,false);
       await page.waitForFunction(()=>atlasDev.state().y>=47.9,null,{timeout:240000});
     }finally{await page.keyboard.up('Space');}
     await page.waitForFunction(()=>document.querySelector('#travel').textContent.trim()==='星空',null,{timeout:60000});
     await shot('star-trails');await page.keyboard.press('KeyE');await frames();
     const back=await page.evaluate(()=>atlasDev.state());
     assert.ok(Math.abs(back.x)<.5&&Math.abs(back.z+30)<.5&&back.y<2,'return from ascent restores the street pose');
   }
   await cdp.detach();await ctx.close();
  }
  for(const before of records.filter(m=>m.label==='before')){
    const after=records.find(m=>m.label==='after'&&m.name===before.name);
    assert.ok(after,before.name+' has matching render');
    if(['ascent','star-trails'].includes(before.name))continue; // airborne camera changes continuously
    assert.ok(after.state.draws<=before.state.draws+4,'bounded draw growth '+before.name);
    assert.ok(after.state.triangles<=before.state.triangles+2000,'bounded geometry '+before.name);
    console.log(before.name,JSON.stringify({before:before.state,after:after.state,buffers:[before.buffer,after.buffer]}));
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
