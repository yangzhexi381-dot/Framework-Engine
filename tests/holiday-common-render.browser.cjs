const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
const {chromium}=require('playwright');

(async()=>{
 const out=process.env.FE_COMMON_OUTPUT||'holiday-common-render';
 await fs.mkdir(out,{recursive:true});
 const browser=await chromium.launch({executablePath:process.env.WBS_CHROMIUM,
   args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const records=[];
 try{
  for(const [label,base] of [['before',process.env.FE_COMMON_BEFORE],['after',process.env.FE_COMMON_AFTER]]){
   assert.ok(base,'missing '+label+' URL');
   for(const shot of [
    {name:'school-qhd',id:'school',pose:[.95,5.9,0,0],width:1920,height:1200,uhd:false},
    {name:'train-uhd',id:'train',pose:[0,13.1,.014,0],width:960,height:540,uhd:true}
   ]){
    const ctx=await browser.newContext({viewport:{width:shot.width,height:shot.height},deviceScaleFactor:1,reducedMotion:'reduce'});
    await ctx.addInitScript(()=>{
      window.feEvidenceSamples=[];
      window.feEvidenceFormats=[];
      const formats=WebGL2RenderingContext.prototype.getInternalformatParameter;
      WebGL2RenderingContext.prototype.getInternalformatParameter=function(target,format,pname){
        const result=formats.call(this,target,format,pname);
        if(pname===this.SAMPLES)window.feEvidenceFormats.push({format,counts:Array.from(result||[])});
        return result;
      };
      const method=WebGL2RenderingContext.prototype.renderbufferStorageMultisample;
      WebGL2RenderingContext.prototype.renderbufferStorageMultisample=function(target,samples,format,width,height){
        window.feEvidenceSamples.push({samples,format,width,height});
        return method.call(this,target,samples,format,width,height);
      };
    });
    const page=await ctx.newPage(),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(m.type()==='error'&&/THREE|WebGL|shader/i.test(m.text()))errors.push(m.text())});
    page.on('response',r=>{if(r.url().startsWith(base)&&r.status()>=400)errors.push(r.status()+' '+r.url())});
    const url=new URL('studio/worlds/dream-atlas/index.html',base);
    url.searchParams.set('world',shot.id);url.searchParams.set('dev','1');
    if(shot.uhd)url.searchParams.set('quality','4k');
    await page.goto(url.href,{timeout:90000});
    await page.locator('#start:enabled').click({timeout:90000});
    await page.waitForFunction(id=>window.atlasDev?.ready()&&atlasDev.state().id===id,shot.id,{timeout:90000});
    await page.evaluate(({pose,id})=>{atlasDev.quality('high');atlasDev.move(...pose);if(id==='train')atlasDev.scenery(26,6.29)},shot);
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    const report=await page.evaluate(async()=>{
      const c=document.querySelector('#view canvas'); const frames=[];
      let last=performance.now(); for(let i=0;i<5;i++){const now=await new Promise(r=>requestAnimationFrame(r));if(now>=last)frames.push(now-last);last=now}
      const gl=c.getContext('webgl2');
      const hdr=!!gl.getExtension('EXT_color_buffer_float');
      const candidates=[gl.RGBA16F,gl.RGBA8,gl.DEPTH_COMPONENT24].map(format=>({format,counts:Array.from(gl.getInternalformatParameter(gl.RENDERBUFFER,format,gl.SAMPLES)||[])}));
      return {buffer:[c.width,c.height],state:atlasDev.state(),samples:window.feEvidenceSamples,formats:window.feEvidenceFormats,capabilities:{hdr,deviceMemory:navigator.deviceMemory||8,maxSamples:gl.getParameter(gl.MAX_SAMPLES),candidates},frameMs:frames.sort((a,b)=>a-b)};
    });
    assert.ok(report.state.draws>0&&report.state.triangles>2,'actual scene rendered');
    assert.equal(report.state.quality,'high');
    if(shot.uhd)assert.equal(Math.max(...report.buffer),3840,'UHD render target');
    assert.equal(await page.locator('#fault').isVisible(),false);
    // Preserve evidence even if software compositing is slow. Capture the
    // viewport directly from Chromium rather than waiting for an animated
    // canvas element to satisfy Playwright's scroll/stability heuristics.
    records.push({label,name:shot.name,...report});
    await fs.writeFile(path.join(out,'metrics.json'),JSON.stringify(records,null,2));
    console.log('Rendered',label,shot.name,JSON.stringify({buffer:report.buffer,draws:report.state.draws,triangles:report.state.triangles,frameMs:report.frameMs}));
    const devtools=await ctx.newCDPSession(page);
    const capture=await devtools.send('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:false});
    assert.ok(capture.data.length>1000,'nonempty compositor screenshot');
    await fs.writeFile(path.join(out,label+'-'+shot.name+'.png'),Buffer.from(capture.data,'base64'));
    await devtools.detach();
    assert.deepEqual(errors,[],label+' '+shot.name+' browser/shader errors');
    await ctx.close();
   }
  }
  await fs.writeFile(path.join(out,'metrics.json'),JSON.stringify(records,null,2));
  console.log(JSON.stringify(records.map(({label,name,buffer,state,samples,frameMs})=>({label,name,buffer,draws:state.draws,triangles:state.triangles,allocations:samples.filter(s=>s.width===buffer[0]&&s.height===buffer[1]),frameMs})),null,2));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
