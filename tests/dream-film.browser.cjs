const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
const {chromium}=require('playwright');

const base=process.env.FE_DREAM_URL||'http://127.0.0.1:8002/';
const out=process.env.FE_FILM_OUTPUT||'dream-film-views';
const atlas=new URL('studio/worlds/dream-atlas/index.html',base);
const shots={
  departure:null,train:[0,13.1,.014,0],fields:[0,31,-.17,0],
  city:[.3,35,-.12,0],stairs:null,night:[.1,12.6,0,0],school:[.95,5.9,0,0],
};
const args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'];
const captureErrors=(page,errors)=>{
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error'&&/THREE|WebGL|shader/i.test(m.text()))errors.push(m.text())});
  page.on('response',r=>{if(r.url().startsWith(base)&&r.status()>=400)errors.push(r.status()+' '+r.url())});
};
async function visit(page,id,mode,touch=false){
  const url=new URL(atlas);url.searchParams.set('world',id);url.searchParams.set('dev','1');
  if(mode==='depth')url.searchParams.set('art','depth');
  await page.goto(url.href,{timeout:90000});
  const start=page.locator('#start:enabled');
  if(touch)await start.tap({timeout:60000});else await start.click({timeout:60000});
  await page.locator('#hud').waitFor();
  await page.waitForFunction(id=>window.atlasDev?.ready()&&atlasDev.state().id===id,id);
  assert.equal(await page.locator('#fault').isVisible(),false);
}
async function afterFrames(page){
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
}
(async()=>{
 await fs.mkdir(out,{recursive:true});
 const browser=await chromium.launch({executablePath:process.env.WBS_CHROMIUM,args});
 try{
  const metrics=[],errors=[];
  // Actual WebGL drawing buffer during a camera-only turn on an emulated
  // high-density handset. No walk velocity or geometry quality changes.
  const handset=await browser.newPage({viewport:{width:393,height:736},hasTouch:true,isMobile:true,deviceScaleFactor:2});
  captureErrors(handset,errors);
  for(const worldId of ['city','fields']){
  await visit(handset,worldId,'film',true);
  await handset.evaluate(()=>atlasDev.quality('low'));
  await handset.waitForFunction(()=>atlasDev.ready()&&atlasDev.state().quality==='low');
  const settled=await handset.evaluate(async()=>{
    await new Promise(r=>setTimeout(r,650));
    const c=document.querySelector('#view canvas');
    return {width:c.width,height:c.height,uhd:document.querySelector('#last-day-uhd').checked,...atlasDev.state()};
  });
  if(worldId==='city')assert.equal(settled.uhd,false,'handset starts adaptive unless UHD was selected');
  assert.ok(settled.draws>0&&settled.width>393,'handset static buffer uses its display density');
  const during=await handset.evaluate(async()=>{
    const before=atlasDev.state(),c=document.querySelector('#view canvas');
    // Keep turning over successive real frames; software rendering can take
    // longer than the motion hold, so one isolated sample can miss it.
    let sample;const frames=[];
    for(let i=0;i<8;i++){
      atlasDev.move(before.x,before.z,before.yaw+.08*(i+1),before.pitch);
      await new Promise(r=>requestAnimationFrame(r));
      const next={width:c.width,height:c.height,...atlasDev.state()};
      frames.push([next.width,next.yaw,next.draws,next.resolutionActive]);
      if(!sample||next.width<sample.width)sample=next;
    }
    return {...sample,frames};
  });
  assert.ok(during.width<settled.width&&during.draws>0,worldId+' camera-only turn adapts the real buffer: '+settled.width+' -> '+during.width+' '+JSON.stringify(during.frames));
  assert.equal(during.quality,settled.quality,'geometry tier stays unchanged during turn');
  await handset.waitForFunction(w=>document.querySelector('#view canvas').width===w,settled.width,{timeout:60000});
  assert.equal(await handset.locator('#fault').isVisible(),false);
  metrics.push({id:worldId+'-handset-turn',rest:[settled.width,settled.height],motion:[during.width,during.height],quality:during.quality});
  }
  await handset.close();
  const page=await browser.newPage({viewport:{width:832,height:520}});captureErrors(page,errors);
  await page.addInitScript(()=>{try{localStorage.clear()}catch{}});
  await page.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
  for(const [id,pose] of Object.entries(shots)){
    const files=[];const samples=[];
    for(const mode of ['depth','film']){
      await visit(page,id,mode);
      if(pose)await page.evaluate(p=>atlasDev.move(...p),pose);
      if(id==='train')await page.evaluate(()=>atlasDev.scenery(26,6.29));
      await afterFrames(page);
      const s=await page.evaluate(()=>atlasDev.state());
      assert.ok(s.draws>0&&s.triangles>2,id+' has a real WebGL frame');
      samples.push(s);metrics.push({id,mode,calls:s.draws,triangles:s.triangles,quality:s.quality});
      const file=path.join(out,id+'-'+mode+'.png');
      const png=await page.locator('#view canvas').screenshot({path:file,timeout:60000});files.push(png);
    }
    if(id==='stairs'){
      await page.evaluate(()=>atlasDev.move(0,.78,0,0));
      await page.keyboard.press('KeyE');
      await page.waitForFunction(()=>document.querySelector('#travel').textContent.includes('楼梯上'));
      await page.keyboard.press('KeyE');
      await page.waitForFunction(()=>document.querySelector('#travel').textContent.includes('吃草的积分号'));
    }
    if(id==='city'){
      await page.evaluate(()=>atlasDev.move(2.5,31,0,0));
      for(const mode of ['bike','walk']){
        await page.keyboard.press('KeyE');
        await page.waitForFunction(m=>atlasDev.state().mode===m,mode);
      }
      for(const [x,z] of [[-6.48,-46],[-4.72,-127.5]]){
        await page.evaluate(([x,z])=>atlasDev.move(x,z,0,0),[x,z]);
        await page.keyboard.press('KeyE');
        await page.waitForFunction(()=>atlasDev.state().seated);
        await page.keyboard.press('KeyE');
        await page.waitForFunction(()=>!atlasDev.state().seated);
        const back=await page.evaluate(()=>atlasDev.state());
        assert.ok(Math.hypot(back.x-x,back.z-z)<.1,'stand beside the seat');
      }
    }
    if(id==='night'){
      await page.evaluate(()=>atlasDev.move(11,-112,-Math.PI/2,0));
      await page.keyboard.down('KeyW');
      try{await page.waitForFunction(()=>atlasDev.state().x>15,null,{timeout:30000});}finally{await page.keyboard.up('KeyW');}
      await page.evaluate(()=>atlasDev.move(11,-116,-Math.PI/2,0));
      await page.keyboard.down('KeyW');
      try{
        await page.waitForFunction(()=>atlasDev.state().x>13.4,null,{timeout:30000});
        await page.waitForTimeout(700);
        assert.ok((await page.evaluate(()=>atlasDev.state().x))<14,'store wall blocks walking');
      }finally{await page.keyboard.up('KeyW');}
      await page.evaluate(()=>atlasDev.move(-27,-134,Math.PI,0));
      await page.keyboard.down('KeyW');
      try{await page.waitForFunction(()=>atlasDev.state().y>1.5,null,{timeout:30000});}finally{await page.keyboard.up('KeyW');}
      await page.evaluate(()=>atlasDev.move(-.7,-156.5,0,.14));
      await page.keyboard.down('KeyW');
      try{await page.waitForFunction(()=>atlasDev.state().z< -159,null,{timeout:30000});}
      finally{await page.keyboard.up('KeyW');}
      await page.evaluate(()=>atlasDev.move(-.7,-161.13));
      await page.keyboard.press('KeyE');
      assert.ok(await page.evaluate(()=>atlasDev.state().seated));
      await afterFrames(page);
      const seatedView=await page.locator('#view canvas').screenshot({path:path.join(out,'night-starry-seat.png'),timeout:60000});
      // A seat can remain interactive even with the camera facing a solid wall.
      const colors=await page.evaluate(async data=>{
        const img=new Image();
        img.src='data:image/png;base64,'+data;
        await img.decode();
        const canvas=document.createElement('canvas');
        canvas.width=48;canvas.height=32;
        const ctx=canvas.getContext('2d');
        ctx.drawImage(img,0,0,48,32);
        return new Set(new Uint32Array(ctx.getImageData(0,0,48,32).data.buffer)).size;
      },seatedView.toString('base64'));
      assert.ok(colors>32,'Starry River seat must see the interior, not a blank wall');
      await page.keyboard.press('KeyE');
      const stood=await page.evaluate(()=>atlasDev.state());
      assert.ok(!stood.seated&&Math.abs(stood.x+.7)<.01&&Math.abs(stood.z+161.13)<.01);
      await page.evaluate(()=>atlasDev.move(-20.33,-115.87,-.43,.1));
      await page.keyboard.press('KeyE');
      const scope=page.locator('#roof-scope');
      await scope.waitFor();
      await scope.getByRole('button',{name:'放大'}).click();
      assert.equal(await scope.locator('output').textContent(),'4×');
      await page.screenshot({path:path.join(out,'night-eyepiece.png')});
      await page.keyboard.press('Escape');
      const restored=await page.evaluate(()=>atlasDev.state());
      assert.ok(!restored.seated&&Math.abs(restored.yaw+.43)<.001&&!restored.paused);
      for(const side of [-1,1]){
        await page.evaluate(x=>atlasDev.move(x,-127.1,0,.1),18.1*side);
        await page.keyboard.press('KeyE');
        assert.ok(await page.evaluate(()=>atlasDev.state().seated),'quay seat');
        await page.keyboard.press('KeyE');
        const back=await page.evaluate(()=>atlasDev.state());
        assert.ok(!back.seated&&Math.abs(back.z+127.1)<.01&&Math.abs(back.x-18.1*side)<.01);
      }
      for(const [name,x,z] of [['water',56.7,-134.7],['arbour',53,-152],['terrace',-18,-109]]){
        await page.evaluate(([x,z])=>atlasDev.move(x,z,0,0),[x,z]);
        await afterFrames(page);
        await page.keyboard.press('KeyE');
        await afterFrames(page);
        assert.ok(await page.evaluate(()=>atlasDev.state().seated),name+' seated');
        await page.screenshot({path:path.join(out,'night-'+name+'.png')});
        await page.keyboard.press('KeyE');
        const back=await page.evaluate(()=>atlasDev.state());
        assert.ok(!back.seated&&Math.hypot(back.x-x,back.z-z)<.06,name+' standing');
      }
      for(const [name,pose] of [['east-arch',[46,-143,0,.07]],['avenue-books',[0,11,.78,0]],['avenue-market',[0,-56,.61,0]],['glasshouse',[-14,-126,1.43,.08]],['river-books',[14,-126,-1.5,0]],['quay',[0,-135,1.54,.05]],['telescope',[-21.75,-112.4,-.44,.18]],['starry-river',[-.7,-158.7,-.14,.18]],['shelter',[.6,-31,-.86,0]],['garden',[11,-112,-Math.PI/2,0]],['store',[16,-112,-Math.PI/2,0]],['river',[0,-135,-.18,-.06]],['roof',[-20,-113.5,-Math.PI/2,-.15]]]){
        await page.evaluate(p=>atlasDev.move(...p),pose);await afterFrames(page);
        const state=await page.evaluate(()=>atlasDev.state());
        assert.ok(Math.abs(state.x-pose[0])<.6&&Math.abs(state.z-pose[1])<.6,name+' is reachable in expanded layout');
        await page.locator('#view canvas').screenshot({path:path.join(out,'night-'+name+'.png'),timeout:60000});
      }
    }
    if(id==='fields'||id==='train'){
      assert.equal(await page.evaluate(()=>typeof window.atlasValley),'function');
      await page.evaluate(world=>{
        if(world==='fields')atlasDev.move(-7,-16,-1.2,-.06);
        else {atlasDev.move(0,4.35,1.32,-.092);atlasDev.scenery(293,17.61)}
      },id);
      await afterFrames(page);
      await page.locator('#view canvas').screenshot({path:path.join(out,id+'-valley.png'),timeout:60000});
    }
    assert.ok(!files[0].equals(files[1]),id+' screenshot changes');
    assert.ok(samples[1].draws<=samples[0].draws+35,id+' uses bounded added draw calls: '+samples[1].draws+' <= '+(samples[0].draws+35));
    assert.ok(samples[1].triangles<=samples[0].triangles*2.9+8000,id+' uses bounded added geometry: '+samples[1].triangles+' <= '+Math.floor(samples[0].triangles*2.9+8000));
  }
  await page.close();
  const phone=await browser.newPage({viewport:{width:393,height:736},hasTouch:true,isMobile:true,deviceScaleFactor:1});
  captureErrors(phone,errors);
  for(const [width,height] of [[393,736],[736,393]]){
    await phone.setViewportSize({width,height});await visit(phone,'train','film',true);
    await phone.evaluate(()=>atlasDev.quality('low'));await afterFrames(phone);
    assert.ok(await phone.evaluate(()=>atlasDev.state().quality==='low'&&atlasDev.state().draws>1));
    await phone.locator('#station-toggle').tap();await phone.locator('#stations[open]').waitFor();
    await phone.locator('#station-close').tap();await phone.locator('#stations[open]').waitFor({state:'hidden'});
  }
  await phone.close();
  assert.deepEqual(errors,[]);
  await fs.writeFile(path.join(out,'metrics.json'),JSON.stringify(metrics,null,2));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
