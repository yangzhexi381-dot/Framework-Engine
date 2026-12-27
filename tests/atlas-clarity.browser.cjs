// FE_STATIC_DIR=./dist WBS_CHROMIUM=/usr/bin/chromium node tests/atlas-clarity.browser.cjs
// Read the backing buffer during real touch gestures, including a turn with
// no walking velocity. Frame-time adaptation is covered in cinema.test.js.
const assert=require('node:assert/strict');
const path=require('node:path');
const {chromium}=require('playwright');
const base=process.env.FE_DREAM_URL||'http://127.0.0.1:8002/';
const dir=process.env.FE_STATIC_DIR;
const args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'];

async function check(browser,id){
  const passage=id==='coast'||id==='river';
  const page=await browser.newPage({viewport:{width:390,height:760},hasTouch:true,isMobile:true,deviceScaleFactor:2,reducedMotion:'reduce'});
  const errors=[];
  try{
    page.setDefaultTimeout(150000);
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(/GL_INVALID|Shader Error|WebGL.*[Ee]rror/.test(m.text()))errors.push(m.text())});
    if(dir)await page.route('**/*',route=>{
      const url=new URL(route.request().url());
      if(url.origin!==new URL(base).origin)return route.abort();
      if(url.pathname==='/favicon.ico')return route.fulfill({status:204});
      return route.fulfill({path:path.join(dir,url.pathname)});
    });
    // Advance the product renderer one frame per sample. This avoids losing
    // the short gesture to a long screenshot or a queue of software frames.
    await page.addInitScript(()=>{
      const raf=requestAnimationFrame.bind(window);
      window.requestAnimationFrame=callback=>{
        if(!['Og','draw'].includes(callback.name))return raf(callback);
        window.sceneFrame=callback;
        return 1;
      };
    });
    const file=passage?'passage.html?route='+id+'&from=0':'dream-atlas/index.html?dev=1&world='+id;
    await page.goto(new URL('studio/worlds/'+file,base).href,{waitUntil:'domcontentloaded'});
    if(!passage)await page.locator('#start').tap();
    await page.waitForFunction(()=>window.sceneFrame&&(window.atlasDev?.ready()||document.body.dataset.passageReady==='true'));
    const sample=()=>page.evaluate(()=>{
      window.sceneFrame(performance.now());
      const canvas=document.querySelector('#view canvas')||document.querySelector('#view');
      const gl=canvas.getContext('webgl2'),s=window.atlasDev?.state();
      return {size:[canvas.width,canvas.height],gl:gl.getError(),lost:gl.isContextLost(),
        x:s?.x,z:s?.z,yaw:s?.yaw,tier:s?.quality,walking:document.body.hasAttribute('data-walking')};
    });
    const cdp=await page.context().newCDPSession(page);
    const touch=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]});
    const rest=await sample();
    const pad=await page.locator(passage?'#move':'#stick').boundingBox();
    const x=pad.x+pad.width/2,y=pad.y+pad.height/2;
    await touch('touchStart',x,y);
    if(!passage)await touch('touchMove',x,y-37);
    const move=await sample();
    await touch('touchEnd');
    const release=await sample();
    if(passage)assert.ok(move.walking&&!release.walking);
    else assert.ok(Math.hypot(rest.x-move.x,rest.z-move.z)>.001,id+' joystick moves the player');
    await touch('touchStart',291,384);
    await touch('touchMove',215,381);
    const turn=await sample();
    await touch('touchEnd');
    const stop=await sample();
    if(!passage)assert.ok(Math.abs(turn.yaw-release.yaw)>.01,id+' finger pans the camera');
    assert.ok(rest.size[0]>390,id+' samples above CSS resolution in Auto');
    for(const s of [rest,move,release,turn,stop]){
      assert.equal(s.gl,0);assert.equal(s.lost,false);
      assert.equal(s.tier,rest.tier);assert.deepEqual(s.size,rest.size,id+' keeps its drawing buffer');
    }
    assert.deepEqual(errors,[]);
    console.log(id,JSON.stringify({rest,move,release,turn,stop}));
  }finally{await page.close()}
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.WBS_CHROMIUM,args});
  try{
    const ids=process.argv.slice(2);
    for(const id of ids.length?ids:['city','fields','night','coast','river'])await check(browser,id);
  }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
