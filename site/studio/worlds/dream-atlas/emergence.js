import { createBrowserEmergence } from '../../../emergence/browser.js?v=2';
import { hash32, SHARED_SIGNALS, trainBroadcast } from '../../../emergence/engine.js?v=2';

const lake=createBrowserEmergence('fields','lake');
const train=createBrowserEmergence('train','fields');
const motion=matchMedia('(prefers-reduced-motion: reduce)');
const tau=Math.PI*2;
const period=SHARED_SIGNALS['night.sidereal'].period;
let event=null,lastPoll=-Infinity,lastSeen=null,lookedSince=null,strength=0,phase=0,pattern=0;
const sample=[0,0,0,0];

// A glint on the shore alone isn't a discovery. Look down over the body of the lake.
function update(world,camera){
  const time=performance.now();
  if(world!=='fields'){
    lastSeen=null;lookedSince=null;strength=0;
    return null;
  }
  if(time-lastPoll>750){
    lastPoll=time;
    event=lake.active();
  }
  const active=lake.enabled()&&event;
  if(!active){
    lastSeen=null;lookedSince=null;strength=0;
    return null;
  }
  const {x,z}=camera.position;
  const dx=23-x,dz=-17-z,distance=Math.hypot(dx,dz);
  const facing=-(dx*Math.sin(camera.rotation.y)+dz*Math.cos(camera.rotation.y));
  if(distance<72&&facing>distance*.55&&camera.rotation.x<.24&&camera.rotation.x>-.95){
    if(lookedSince===null)lookedSince=time;
    if(time-lookedSince>600&&lastSeen!==active.id){
      lake.discover(active);lastSeen=active.id;
    }
  }else lookedSince=null;
  strength=1;
  pattern=hash32(active.id)/4294967296;
  phase=tau*(pattern+(motion.matches?0:time/1000/period));
  sample[0]=strength;
  sample[1]=phase%tau;
  sample[2]=active.parameters.lights==='silver'?0:1;
  sample[3]=active.parameters.weather==='quiet'?0:1;
  return sample;
}

// A single in-car display and the sky shader, not a popup or a new route.
function carriage(THREE,scene){
  const canvas=document.createElement('canvas');
  canvas.width=640;canvas.height=160;
  const ctx=canvas.getContext('2d');
  if(!ctx)return;
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;
  const mat=new THREE.MeshBasicMaterial({map,side:THREE.DoubleSide,fog:false,toneMapped:false});
  const display=new THREE.Mesh(new THREE.PlaneGeometry(1.33,.3325),mat);
  display.position.set(0,2.37,7.6);
  display.rotation.y=0;
  scene.add(display);
  display.visible=false;
  scene.userData.undelivered=display;
  display.userData.setLines=lines=>{
    ctx.fillStyle='#233735';ctx.fillRect(0,0,640,160);
    ctx.fillStyle='#b6d0bb';ctx.font='24px sans-serif';ctx.fillText(document.documentElement.lang === 'en' ? 'Lightbound · Siding Broadcast' : '永光列车 · 侧线广播',28,36);
    ctx.fillStyle='#fff0bc';ctx.font='36px sans-serif';
    lines.forEach((line,i)=>ctx.fillText(line,28,86+i*49,580));
    map.needsUpdate=true;
  };
  mat.addEventListener('dispose',()=>map.dispose());
}

let trainEvent=null, segment=null, trainAmount=0, lastTrain=null, trainState={};
function drawTrain(scene,camera,route,duration){
  if(scene.userData.initEcho){
    scene.userData.initEcho(window.atlasEmergence);
    delete scene.userData.initEcho;
  }
  const display=scene.userData.undelivered,sky=scene.userData.skyEcho;
  if(!display||!sky)return;
  const inWindow=route.moving&&route.stop==='fields'&&route.phase>duration*.23;
  if(!inWindow||!train.enabled()){
    segment=null;trainEvent=null;trainAmount=0;sky.set(0,0,0,0);display.visible=false;return;
  }
  if(segment!==route.stop){
    segment=route.stop;
    trainState={light:route.hour>=18.8||route.hour<6.8?'night':'day',
      echoSeen:train.records().some(e=>e.snapshot.world==='fields')};
    trainEvent=train.active(trainState);
  }
  if(!trainEvent){display.visible=false;return;}
  const angle=hash32(trainEvent.id)/4294967296*tau;
  trainAmount=Math.min(1,(route.phase-duration*.23)/2,(duration-route.phase)/2)*.80;
  sky.set(trainAmount,angle,trainEvent.parameters.weather==='lake'?1:0,0);
  display.visible=true;
  if(display.userData.event!==trainEvent.id){
    const lines=trainBroadcast(trainEvent);
    display.userData.setLines(lines);display.userData.event=trainEvent.id;
  }
  if(lastTrain!==trainEvent.id&&Math.abs(camera.position.z)<13){
    lastTrain=trainEvent.id;train.discover(trainEvent);
    broadcast(trainBroadcast(trainEvent));
  }
}
function broadcast(lines){
  // Use a local voice when available; the in-car panel always carries the same text.
  if(!document.getElementById('mute')?.checked||!window.speechSynthesis)return;
  try{
    const voice=speechSynthesis.getVoices().find(v=>v.localService&&/^zh/i.test(v.lang));
    if(!voice||speechSynthesis.speaking)return;
    const cue=new SpeechSynthesisUtterance(lines.join('。'));
    cue.voice=voice;cue.lang=voice.lang;cue.rate=.85;cue.volume=.35;
    speechSynthesis.speak(cue);
  }catch{}
}
window.atlasEmergence=Object.freeze({
  carriage,
  draw(world,scene,camera,route,duration){
    if(world==='train')drawTrain(scene,camera,route,duration);
    if(scene.userData.lakeEcho)scene.userData.lakeEcho.set(...(update(world,camera)??[0,0,0,0]));
  },
  ...(lake.diagnostics&&{diagnostics:()=>({...lake.diagnostics(),visible:strength>0,discovered:lastSeen,train:{...train.diagnostics(trainState),visible:trainAmount>0,discovered:lastTrain}})})
});
