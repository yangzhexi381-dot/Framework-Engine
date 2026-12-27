const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
const {chromium}=require('playwright');

(async()=>{
 const root=process.env.FE_PASSAGE_ART_OUTPUT||'passage-art';
 await fs.mkdir(root,{recursive:true});
 const browser=await chromium.launch({executablePath:process.env.WBS_CHROMIUM,
  args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{
  for(const [label,base] of [['before',process.env.FE_PASSAGE_ART_BEFORE],['after',process.env.FE_PASSAGE_ART_AFTER]]){
   if(!base)throw Error('Missing '+label+' site');
   const ctx=await browser.newContext({viewport:{width:832,height:520},deviceScaleFactor:1,reducedMotion:'reduce'});
   const errors=[];const page=await ctx.newPage();
   page.on('pageerror',e=>errors.push(e.message));
   page.on('console',e=>{if(e.type()==='error'&&/shader|WebGL|THREE/i.test(e.text()))errors.push(e.text())});
   page.on('response',r=>{if(r.url().startsWith(base)&&r.status()>=400)errors.push(r.status()+' '+r.url())});
   for(const [route,from] of [['coast',0],['coast',1],['river',0],['river',1]]){
    await page.goto(new URL('studio/worlds/passage.html?route='+route+'&from='+from,base).href,{timeout:90000});
    await page.locator('body[data-passage-ready=true]').waitFor({timeout:90000});
    const canvas=page.locator('#view');
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    const name=route+'-'+from;
    const straight=await canvas.screenshot({path:path.join(root,label+'-'+name+'-forward.png'),timeout:90000});
    await page.mouse.move(416,260);await page.mouse.down();await page.mouse.move(528,281,{steps:5});await page.mouse.up();
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    await page.waitForTimeout(650);
    const turned=await canvas.screenshot({path:path.join(root,label+'-'+name+'-shore.png'),timeout:90000});
    assert.ok(!straight.equals(turned),'camera turn must visibly update '+name);
    assert.equal(new URL(page.url()).searchParams.get('route'),route);
   }
   assert.deepEqual(errors,[],label+' browser/shader errors');
   await ctx.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
