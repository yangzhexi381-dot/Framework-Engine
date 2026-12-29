const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
const {chromium}=require('playwright');
(async()=>{
 const out=process.env.FE_PERF_OUTPUT||'holiday-performance';
 await fs.mkdir(out,{recursive:true});
 const browser=await chromium.launch({args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const records=[];
 try {
  for(const [label,base] of [['before',process.env.FE_PERF_BEFORE],['after',process.env.FE_PERF_AFTER]]){
   const ctx=await browser.newContext({viewport:{width:393,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true,reducedMotion:'reduce'});
   const page=await ctx.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
   await page.addInitScript(()=>{if(!localStorage.getItem('fe-endless-v1'))localStorage.setItem('fe-endless-v1',JSON.stringify({high:true}));});
   await page.goto(new URL('between/endless/',base).href,{timeout:90000});
   await page.locator('[data-id="theatre"]').tap({timeout:60000});
   await page.waitForFunction(()=>!document.querySelector('#hud').hidden&&!document.querySelector('canvas').hidden&&document.querySelector('#loading').hidden,null,{timeout:90000});
   assert.equal(await page.locator('#preview[open]').count(),0);
   const read=()=>page.evaluate(()=>{const c=document.querySelector('canvas');return [c.width,c.height]});
   const rest=await read();
   assert.ok(rest[0]>393,'high quality uses greater than CSS density');
   const cdp=await ctx.newCDPSession(page);
   async function shot(name){
    const r=await cdp.send('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:false});
    await fs.writeFile(path.join(out,label+'-'+name+'.png'),Buffer.from(r.data,'base64'));
   }
   await shot('static');
   const frames=[];let turnCaptured=false;
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:245,y:400}]});
   try{
    for(let i=1;i<=8;i++){
      await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:245+10*i,y:400}]});
      await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
      frames.push(await read());
      if(!turnCaptured&&(label==='before'||frames.at(-1)[0]<rest[0])){await shot('turn');turnCaptured=true;}
    }
    if(!turnCaptured)await shot('turn');
   }finally{await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
   const lowest=frames.reduce((a,b)=>b[0]<a[0]?b:a);
   if(label==='after')assert.ok(lowest[0]<=rest[0]*.85,'moving drawing buffer reduced: '+JSON.stringify({rest,frames}));
   await page.waitForFunction(w=>document.querySelector('canvas').width===w,rest[0],{timeout:60000});
   const restored=await read();assert.deepEqual(restored,rest);
   await shot('restored');
   // The actual same-document save, reload and resume must work with a live GPU scene.
   if(label==='after'){
    await page.locator('#photo').tap();const photo=page.waitForEvent('download');
    await page.locator('#shot').tap();assert.match((await photo).suggestedFilename(),/\.jpg$/);
    assert.deepEqual(await read(),rest,'photo renders at static quality');
    await page.locator('#exit').tap();
    await page.reload();await page.locator('#resume:enabled').tap({timeout:60000});
    await page.waitForFunction(()=>!document.querySelector('#hud').hidden&&!document.querySelector('canvas').hidden&&document.querySelector('#loading').hidden,null,{timeout:90000});
    assert.equal(await page.locator('#preview[open]').count(),0);
   }
   records.push({label,rest,lowest,restored,frames});await fs.writeFile(path.join(out,'metrics.json'),JSON.stringify(records,null,2));
   assert.deepEqual(errors,[],label+' browser errors');
   await cdp.detach();await ctx.close();
  }
  assert.deepEqual(records[0].rest,records[1].rest,'static buffer identical to baseline');
  console.log(JSON.stringify(records));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
