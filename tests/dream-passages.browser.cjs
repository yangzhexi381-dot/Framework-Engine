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
   {id:'night',pair:'river',from:'1',target:'two-seventeen',pose:[0,-130,0],yaw:0,arrive:[5.05,-25.15]},
  ];
  for(const {id,pair,from,target,pose,yaw,arrive} of specs){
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
  assert.deepEqual(errors,[]);
  console.log('Touch can turn back without finishing the walk.');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
