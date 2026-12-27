import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import test from 'node:test';
const window={}, location=new URL('https://example.test/FE/studio/worlds/passages.html');
const document={currentScript:{src:new URL('passage-runtime.js',location)}};
vm.runInNewContext(readFileSync(new URL('../site/studio/worlds/passage-runtime.js',import.meta.url),'utf8'),{window,location,document,URL,URLSearchParams,navigator:{maxTouchPoints:1}});
const a=window.fePassage;

test('only the two requested bidirectional walking links, with correct hosted-base paths',()=>{
  assert.equal(a.corridor('night').pathname,'/FE/studio/worlds/passage.html');
  assert.equal(a.corridor('night').search,'?route=river&from=1');
  assert.equal(a.world('last-summer').pathname,'/FE/studio/');
  assert.equal(a.world('city').pathname,'/FE/studio/worlds/dream-atlas/index.html');
  assert.equal(a.world('fields'),null);
  assert.equal(a.world('constructor'),null);
  assert.equal(a.arrival('last-summer','?passage-arrival=river'),null);
  assert.equal(a.arrival('two-seventeen','?passage-arrival=river').z,-27.55);
});

test('a route requires walking through the marked approach, does not fire on a side entry or pause',()=>{
  const go=[];
  const p=a.endpoints.city;
  const c=a.crossing('city',id=>go.push(id));
  assert.equal(c(p.x,p.z-6.8,true),false);
  for(let d=0;d<7;d+=.5)c(p.x+2,p.z-d,true);
  c(p.x,p.z-1,true);c(p.x,p.z-3,false);
  for(let d=3;d<=7;d+=.5)c(p.x,p.z-d,true);
  assert.deepEqual(go,[]);
  for(let d=1;d<=7;d+=.5)c(p.x,p.z-d,true);
  assert.deepEqual(go,['city']);
  for(let d=1;d<=7;d+=.5)c(p.x,p.z-d,true);
  assert.deepEqual(go,['city']);
});

test('high-DPR phones retain still-frame detail through movement within each tier',()=>{
  assert.equal(a.density(390,844,3,'low',.8,false),2);
  assert.equal(a.density(844,390,3,'low',.8,true),2);
  assert.ok(a.density(1200,900,3,'balanced',1.05,false)**2*1200*900<=2400001);
  assert.equal(a.density(3840,2160,1,'high',1,false),1);
});

test('arrival starts with a small buffer, sharpens only with headroom, and backs off on slowdown',()=>{
  const landing=a.landing('night','?passage-arrival=river');
  const cap=()=>landing.cap(2,390,844);
  assert.equal(cap(),1);
  let ms=0,resizes=0;
  const advance=(n,dt)=>{for(let i=0;i<n;i++)landing.frame(ms+=dt,()=>resizes++);};
  advance(155,16);
  assert.equal(resizes,2);
  assert.equal(cap(),2);
  advance(10,95);
  assert.equal(cap(),1);
  assert.equal(a.landing('city','?passage-arrival=river').cap(2,390,844),2);
});

test('a 30 Hz touch arrival can recover detail and still retreats under sustained load',()=>{
  for(const [id,{pair}] of Object.entries(a.endpoints)){
    const landing=a.landing(id,'?passage-arrival='+pair);
    let ms=0;
    const changes=[],cap=()=>landing.cap(2,390,760);
    const frame=dt=>landing.frame(ms+=dt,()=>changes.push(cap()));
    for(let i=0;i<180;i++)frame(42);
    assert.equal(cap(),1);
    for(let i=0;i<150;i++)frame(1000/30+(i%2?1:-1));
    assert.deepEqual(changes,[1.3,2],id);
    for(let i=0;i<10;i++)frame(70);
    assert.deepEqual(changes,[1.3,2,1.3,1],id);
  }
});

test('stick recovers after lost release, tracks only its finger and stops when hidden',()=>{
  const handlers=new Map();
  const listen=(type,fn)=>handlers.set(type,fn);
  const emit=(type,event={})=>handlers.get(type)({type, ...event});
  window.addEventListener=document.addEventListener=listen;
  const pad={addEventListener:listen,setPointerCapture(){throw Error('capture unavailable');}};
  const state={id:null};
  let x=0;
  a.bindStick(pad,state,e=>{x=e.clientX;},()=>{x=0;});
  const press=pointerId=>emit('pointerdown',{pointerId,button:0,clientX:3,preventDefault(){}});
  press(1);press(2);
  emit('pointerup',{pointerId:1});
  emit('pointermove',{pointerId:2,clientX:7});
  assert.equal(x,7);
  emit('blur');
  assert.equal(state.id,null);
  const touch=(type,identifier,clientX)=>emit(type,{changedTouches:[{identifier,clientX}]});
  touch('touchstart',3,4);
  touch('touchmove',3,8);
  touch('touchend',4,0);
  assert.equal(x,8);
  touch('touchcancel',3,0);
  assert.equal(x,0);
  press(5);
  document.hidden=true;
  emit('visibilitychange');
  assert.equal(state.id,null);
  assert.equal(x,0);
});
