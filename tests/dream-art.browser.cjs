const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const { chromium } = require('playwright');
const base = process.env.FE_DREAM_URL || 'http://127.0.0.1:8000/';
const output = process.env.FE_ART_OUTPUT || 'dream-art-views';
const atlas = new URL('studio/worlds/dream-atlas/index.html',base);
const views = {
 train: [[0,13.1,.014,0],[0,4.35,-Math.PI/2,.03]],
 fields: [[0,31,-.17,0],[-7,-16,-1.2,-.06]],
 night: [[.1,12.6,0,0],[.1,-12,.22,.1]],
 school: [[.95,5.9,0,0],[.9,1.6,-Math.PI/2,.04]],
 city: [[.3,35,-.12,0],[0,5,.08,0]],
};
(async()=>{
 await fs.mkdir(output,{recursive:true});
 const browser=await chromium.launch({args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try {
  const page=await browser.newPage({viewport:{width:960,height:600}});
  await page.addInitScript(()=>{try{localStorage.clear()}catch{}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',r=>{if(r.url().startsWith(base)&&r.status()>=400)errors.push(r.status()+' '+r.url())});
  await page.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
  const metrics=[];
  for(const [world,poses] of Object.entries(views)){
   for(const mode of ['first','depth']){
    const u=new URL(atlas);u.searchParams.set('world',world);u.searchParams.set('dev','1');if(mode==='first')u.searchParams.set('art','first');
    await page.goto(u.href);
    await page.locator('#start:enabled').click({timeout:60000});
    await page.locator('#hud').waitFor();
    await page.waitForFunction(id=>window.atlasDev?.ready()&&atlasDev.state().id===id,world);
    assert.equal(await page.locator('#fault').isVisible(),false);
    for(let i=0;i<poses.length;i++){
     await page.evaluate(p=>atlasDev.move(...p),poses[i]);
     await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
     const state=await page.evaluate(()=>atlasDev.state());
     assert.ok(state.draws>0&&state.triangles>0,'real rendered scene');
     metrics.push({world,mode,view:i+1,draws:state.draws,triangles:state.triangles});
     await page.locator('#view canvas').screenshot({path:path.join(output,world+'-'+mode+'-'+(i+1)+'.png')});
    }
   }
  }
  assert.deepEqual(errors,[]);
  for(const world of ['train','fields','night','school']){
    const first=metrics.find(m=>m.world===world&&m.mode==='first');
    const depth=metrics.find(m=>m.world===world&&m.mode==='depth');
    assert.ok(depth.triangles>first.triangles,world+' has additional rendered geometry');
    assert.ok(depth.draws<=first.draws+12,world+' uses bounded extra draw calls');
  }
  await fs.writeFile(path.join(output,'metrics.json'),JSON.stringify(metrics,null,2));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
