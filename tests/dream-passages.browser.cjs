const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const base=process.env.FE_DREAM_URL||'http://127.0.0.1:8000/';
const atlas=id=>new URL('studio/worlds/dream-atlas/index.html?world='+id+'&dev=1',base).href;
const studio=id=>new URL('studio/?world='+id,base).href;
const wait={waitUntil:'commit',timeout:90000};
async function request(page,action,value){
  return page.evaluate(({action,value})=>new Promise((resolve,reject)=>{
    const frame=document.querySelector('#viewport iframe');
    const id=89391;
    const onMessage=e=>{
      if(e.origin!==location.origin||e.source!==frame.contentWindow||e.data?.id!==id)return;
      clearTimeout(timer);removeEventListener('message',onMessage);
      e.data.error?reject(new Error(e.data.error)):resolve(e.data.result);
    };
    const timer=setTimeout(()=>{removeEventListener('message',onMessage);reject(new Error(action+' timed out'));},25000);
    addEventListener('message',onMessage);
    frame.contentWindow.postMessage({channel:'wbs-v1',type:'request',id,action,value},location.origin);
  }),{action,value});
}
async function ready(page){
  await page.waitForFunction(()=>!document.querySelector('#stage-ui')?.inert&&document.querySelector('#stage-status')?.hidden,null,{timeout:90000});
}
async function walkTo(page,predicate){
  await page.keyboard.down('KeyW');
  try{await page.waitForURL(predicate,wait);}
  finally{await page.keyboard.up('KeyW');}
}
(async()=>{
 const b=await chromium.launch({executablePath:process.env.WBS_CHROMIUM,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{
  const c=await b.newContext({viewport:{width:760,height:520}});
  const p=await c.newPage(),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',m=>{if(m.type()==='error'&&/shader|WebGL|THREE/i.test(m.text()))errors.push(m.text());});
  if(/^http:\/\/127\.0\.0\.1/.test(base))await c.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
  const specs=[
   {id:'last-summer',pair:'coast',from:'0',target:'city',pose:[74.5,2.93,2],yaw:-Math.PI/2,arrive:[-1.6,-124.4]},
   {id:'city',pair:'coast',from:'1',target:'last-summer',pose:[-1.6,-122.5,0],yaw:0,arrive:[76.4,2]},
   {id:'two-seventeen',pair:'river',from:'0',target:'night',pose:[5.05,1.72,-27.05],yaw:Math.PI,arrive:[0,-131.9]},
   {id:'night',pair:'river',from:'1',target:'two-seventeen',pose:[0,-130,0],yaw:0,arrive:[3.1,-27.55]},
  ];
  for(const {id,pair,from,target,pose,yaw,arrive} of (process.env.FE_PASS_MOBILE_ONLY?[]:specs)){
   if(process.env.FE_PASS_ONLY && id!==process.env.FE_PASS_ONLY)continue;
   if(from==='0'){
    await p.goto(studio(id),wait);await ready(p);
    await request(p,'setCamera',{position:pose,rotation:[yaw,0,0]});
    await p.frameLocator('#viewport iframe').locator(id==='last-summer'?'#view':'#world').click({timeout:90000});
   }else{
    await p.goto(atlas(id),wait);await p.locator('#start:enabled').click({timeout:90000});
    await p.waitForFunction(()=>window.atlasDev?.ready());
    await p.evaluate(()=>atlasDev.quality("low"));
    await p.evaluate(([x,z,yaw])=>atlasDev.move(x,z,yaw,0),[pose[0],pose[1],yaw]);
   }
   console.log('At approach:',id);
   const crossing=u=>u.pathname.endsWith('/passage.html')&&u.searchParams.get('route')===pair&&u.searchParams.get('from')===from;
   if(from==='1'){
    const transitioned=p.waitForURL(crossing,wait);
    const walked=p.evaluate(()=>atlasDev.walkPassageSteps());
    await Promise.all([transitioned,walked.catch(error=>{
      if(!/context was destroyed|frame was detached/i.test(error.message))throw error;
    })]);
   }else await walkTo(p,crossing);
   await p.locator('body[data-passage-ready=true]').waitFor({timeout:90000});
   await p.waitForTimeout(230);
   assert.ok(new URL(p.url()).pathname.endsWith('/passage.html'),'bridge is a walkable scene, not an automatic jump');
   if(process.env.FE_PASSAGE_VIEWS)await p.locator('#view').screenshot({path:process.env.FE_PASSAGE_VIEWS+'/'+id+'.png',timeout:90000});
   await walkTo(p,u=>u.searchParams.get('world')===target&&u.searchParams.get('passage-arrival')===pair);
   if(from==='1'){
    await ready(p);
    const s=await request(p,'snapshot');
    assert.ok(Math.hypot(s.camera.position[0]-arrive[0],s.camera.position[2]-arrive[1])<.9, target+' arrives beside the matching walk');
   }else{
    await p.locator('#hud').waitFor({timeout:90000});
    assert.equal(await p.locator('#place').textContent(),target==='city'?'最后一天':'透明之夜');
   }
   console.log('Walked',id,'→',pair,'→',target);
  }
  await c.close();
  if(process.env.FE_PASS_ONLY)return;
  const phone=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:3,isMobile:true,hasTouch:true});
  const mobile=await phone.newPage();
  await mobile.addInitScript(()=>{
    const u=new URL(location.href);
    if(['localhost','127.0.0.1'].includes(u.hostname)&&u.pathname.endsWith('/dream-atlas/index.html')){
      u.searchParams.set('dev','1');history.replaceState(history.state,'',u);
    }
  });

  for(const [id,sel] of [['last-summer','#view'],['two-seventeen','#world']]){
    await mobile.goto(studio(id),wait);await ready(mobile);
    const frame=mobile.frameLocator('#viewport iframe');
    await frame.locator(sel).waitFor({timeout:90000});
    const width=await frame.locator(sel).evaluate(canvas=>new Promise((resolve,reject)=>{
      let attempts=0;
      function check(){
        if(canvas.width>=740)resolve(canvas.width);
        else if(++attempts>80)reject(new Error('Drawing buffer stayed at '+canvas.width+'px'));
        else setTimeout(check,200);
      }
      check();
    }));
    assert.ok(width>=740,id+' stationary phone drawing buffer must sharpen ('+width+')');
    console.log(id,width,'px wide at DPR 3');
  }
  await mobile.goto(new URL('studio/worlds/passage.html?route=coast&from=1',base).href,wait);
  await mobile.locator('body[data-passage-ready=true]').waitFor({timeout:90000});
  const back=await mobile.getByRole('button',{name:'按住沿步道退回'}).boundingBox(),cdp=await phone.newCDPSession(mobile);
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:back.x+back.width/2,y:back.y+back.height/2}]});
  try{await mobile.waitForURL(u=>u.searchParams.get('world')==='city'&&u.searchParams.get('passage-arrival')==='coast',wait);}
  finally{await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
  // Keep the same touch contact across the real corridor-to-world navigation,
  // then release it and start a new gesture on the destination joystick.
  for(const [route,from,id,stickId,thumb] of [
   ['coast','0','city','#stick','#knob'],['river','0','night','#stick','#knob'],
   ['coast','1','last-summer','#mobileMove','#mobileMove i'],['river','1','two-seventeen','#joystick','#thumb'],
  ]){
    if(process.env.FE_TOUCH_ONLY&&id!==process.env.FE_TOUCH_ONLY)continue;
    // dev=1 is for reading the position locally, never for driving input.
    await mobile.goto(new URL('studio/worlds/passage.html?route='+route+'&from='+from,base).href,wait);
    await mobile.locator('body[data-passage-ready=true]').waitFor({timeout:90000});
    const move=await mobile.locator('#move').boundingBox();
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:move.x+move.width/2,y:move.y+move.height/2}]});
    try{await mobile.waitForURL(u=>u.searchParams.get('world')===id&&u.searchParams.get('passage-arrival')===route,wait);}
    finally{await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
    const embedded=from==='1',frame=embedded?mobile.frameLocator('#viewport iframe'):mobile;
    if(embedded)await ready(mobile);
    const stick=frame.locator(stickId);
    await stick.waitFor({timeout:90000});
    const getPos=()=>embedded?request(mobile,'snapshot').then(s=>s.camera.position):mobile.evaluate(()=>[atlasDev.state().x,atlasDev.state().y,atlasDev.state().z]);
    const initial=await getPos(),box=await stick.boundingBox();
    const x=box.x+box.width/2,y=box.y+box.height/2;
    if(id==='two-seventeen'){
      assert.equal(await mobile.evaluate(([x,y])=>document.elementFromPoint(x,y)?.id,[x,y]),'river-controls');
    }
    if(embedded){
      // Reproduce an interrupted press with no matching release or capture.
      await stick.evaluate(el=>{
        const b=el.getBoundingClientRect();
        el.dispatchEvent(new PointerEvent('pointerdown',{pointerId:9999,pointerType:'touch',
          clientX:b.left+b.width/2,clientY:b.top+b.height/2,bubbles:true}));
      });
    }
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
    await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y-35}]});
    let moved=false;
    try{
      assert.match(await frame.locator(thumb).evaluate(e=>e.style.transform),/translate/);
      for(let n=0;n<24&&!moved;n++){
        await mobile.waitForTimeout(400);
        const position=await getPos();
        moved=Math.hypot(position[0]-initial[0],position[2]-initial[2])>(id==='two-seventeen'?4:.35);
      }
    }finally{await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
    if(embedded)assert.equal(await frame.locator(thumb).evaluate(e=>e.style.transform),'',id+' releases the stick');
    if(id==='two-seventeen'){
      const yaw=async()=> (await request(mobile,'snapshot')).camera.rotation[0];
      const facing=await yaw();
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:290,y:420}]});
      await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:208,y:420}]});
      await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      assert.ok(Math.abs(await yaw()-facing)>.1,'can look around after walking off the bridge');
    }
    assert.ok(moved,id+' joystick must move the player after arriving from the crossing');
    console.log('Touch can walk onward after arriving:',id);
  }
  assert.deepEqual(errors,[]);
  console.log('Touch can turn back without finishing the walk.');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
