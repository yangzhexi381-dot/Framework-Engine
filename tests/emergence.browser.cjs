const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const base=process.env.FE_DREAM_URL||'http://127.0.0.1:8000/';
const args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'];
const path='studio/worlds/dream-atlas/index.html';
async function launch(page,config,touch){
  const url=new URL(path,base);
  url.search=new URLSearchParams({world:'fields',dev:'1',...config});
  // Retiring the previous WebGL scene can delay navigation on software
  // renderers. Check the new document, start control and scene separately.
  await page.goto(url.href,{waitUntil:'commit',timeout:90000});
  const start=page.locator('#start:enabled');
  if(touch)await start.tap({timeout:60000});else await start.click({timeout:60000});
  await page.waitForFunction(world=>window.atlasDev?.ready()&&atlasDev.state().id===world,config.world??'fields',{timeout:60000});
  if(config.world==='train') await page.evaluate(()=>{atlasDev.scenery(0,5.58);atlasDev.move(0,10.8,0,-.01);});
  else await page.evaluate(()=>atlasDev.move(-7,-16,-1.46,-.19));
}
async function captureFrame(page,path){
  const canvas=page.locator('#view canvas');
  await canvas.waitFor({state:'visible'});
  const clip=await canvas.boundingBox();
  assert.ok(clip&&clip.width>0&&clip.height>0,'render viewport is visible');
  // This canvas fills a fixed viewport; avoid the element screenshot's
  // scroll/stability wait competing with continuous software WebGL frames.
  return page.screenshot({clip,timeout:60000,...(path?{path}:{})});
}
(async()=>{
  const {evaluate}=await import('../site/emergence/engine.js');
  const seed='lake-proof';
  const window=Array.from({length:120},(_,x)=>x).find(window=>evaluate(seed,{world:'fields',area:'lake',window}).event);
  const event=evaluate(seed,{world:'fields',area:'lake',window}).event;
  const request={'emergence-debug':1,seed,window};
  const browser=await chromium.launch({executablePath:process.env.WBS_CHROMIUM,args});
  const errors=[];
  function monitor(page){
    page.on('pageerror',error=>errors.push(error.message));
    page.on('console',m=>{if(m.type()==='error'&&/THREE|WebGL|shader/i.test(m.text()))errors.push(m.text())});
    page.on('response',r=>{if(r.url().startsWith(base)&&r.status()>=400)errors.push(r.status()+' '+r.url())});
    return page.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
  }
  try{
    const context=await browser.newContext({viewport:{width:760,height:480},reducedMotion:'reduce'});
    const page=await context.newPage();await monitor(page);
    await launch(page,request,false);
    await page.waitForFunction(id=>window.atlasEmergence?.diagnostics().discovered===id,event.id,{timeout:12000}).catch(async e=>{
      console.error(await page.evaluate(()=>[window.atlasDev?.state(),window.atlasEmergence?.diagnostics(),document.getElementById('fault').textContent]));
      console.error(errors);throw e;
    });
    let records=await page.evaluate(()=>JSON.parse(localStorage.getItem('fe-emergence-v1')).records);
    assert.equal(records[0].id,event.id);
    const original=await captureFrame(page,process.env.FE_LAKE_IMAGE);
    await page.evaluate(()=>localStorage.setItem('fe-emergence-v1:enabled','off'));
    await launch(page,request,false);
    assert.equal(await page.evaluate(()=>atlasEmergence.diagnostics().visible),false);
    const plain=await captureFrame(page);
    assert.ok(!original.equals(plain),'anomaly alters visible 3D frame');
    await page.evaluate(()=>localStorage.setItem('fe-emergence-v1:enabled','on'));
    await launch(page,{'emergence-debug':1,seed,window:window+1,'emergence-replay':event.id},false);
    await page.waitForFunction(id=>atlasEmergence.diagnostics().active===id,event.id);
    records=await page.evaluate(()=>JSON.parse(localStorage.getItem('fe-emergence-v1')).records);
    assert.equal(records.length,1);
    await page.locator('#pause').click();
    await page.locator('#menu a[href$="space=station"]').click();
    await page.waitForURL('**/#space=station');
    await page.close();
    const rail=await context.newPage();await monitor(rail);
    const railInput={world:'train',area:'fields',light:'night',echoSeen:true};
    const railWindow=Array.from({length:180},(_,i)=>i).find(window=>evaluate(seed,{...railInput,window}).event);
    const railEvent=evaluate(seed,{...railInput,window:railWindow}).event;
    await launch(rail,{...request,world:'train',window:railWindow},false);
    await rail.waitForFunction(id=>atlasEmergence.diagnostics().train.discovered===id&&atlasDev.state().moving,railEvent.id,{timeout:60000});
    const before=await rail.evaluate(()=>atlasDev.state());
    assert.equal(before.stop,'fields');
    assert.ok(before.distance>0);
    if(process.env.FE_TRAIN_IMAGE)await captureFrame(rail,process.env.FE_TRAIN_IMAGE);
    await rail.evaluate(()=>atlasDev.station('fields'));
    await rail.waitForFunction(()=>!atlasEmergence.diagnostics().train.visible&&!atlasDev.state().moving);
    await rail.locator('#station-toggle').click();
    await rail.locator('#stations[open]').waitFor();
    await rail.locator('#station-close').click();
    await rail.close();
    const phone=await browser.newPage({viewport:{width:393,height:736},hasTouch:true,isMobile:true,deviceScaleFactor:1});
    await monitor(phone);await launch(phone,request,true);
    await phone.evaluate(()=>atlasDev.quality('low'));
    await phone.waitForFunction(id=>atlasEmergence.diagnostics().discovered===id&&atlasDev.state().quality==='low',event.id);
    await phone.setViewportSize({width:736,height:393});
    await phone.locator('#stick').waitFor();
    await phone.locator('#pause').tap();
    await phone.locator('#menu:not([hidden])').waitFor();
    assert.ok(await phone.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    assert.equal(await phone.locator('#fault').isVisible(),false);
    assert.deepEqual(errors,[]);
    console.log('Lake echo: real WebGL, discovery, disable, replay, low-quality and phone layouts passed.');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
