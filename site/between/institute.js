import * as T from './vendor/three.module.min.js';

const porcelain = 0xdbded6;
const rail = 0x40525a;
const ceramic = 0x435a6a;

export function buildInstitute({scene,box,shape,material,blocked}) {
  const exhibit = new T.Group();
  exhibit.name = 'Institute · exhibit architecture';
  scene.add(exhibit);
  const add = object => { exhibit.add(object); return object; };
  const block = (...args) => add(box(...args));
  const round = (geo,mat,x,y,z) => add(shape(geo,mat,x,y,z));
  const lit = color => new T.MeshBasicMaterial({color,toneMapped:false});
  const ink = lit(0xa3ced5);
  const soft = lit(0xd1ebf0);
  const haze = new T.MeshBasicMaterial({color:0x94d5e5,transparent:true,opacity:.15,depthWrite:false,side:T.DoubleSide});
  const thinGlass = new T.MeshStandardMaterial({roughness:.11,metalness:.06,color:0xc2e4e9,transparent:true,opacity:.26,depthWrite:false,side:T.DoubleSide});
  const ring = new T.TorusGeometry(1,.055,12,64);
  ring.rotateX(-Math.PI/2);
  const labels = new T.CanvasTexture(makeLabels());
  labels.colorSpace=T.SRGBColorSpace;
  const label = new T.MeshBasicMaterial({map:labels,transparent:true,depthWrite:false,toneMapped:false});

  // Anodized side strips stay outside the existing gate and well below its sign.
  for(const z of [-4.79,.81]){
    block(11.16,1.67,z,.14,3.24,.23,rail);
    const strip=block(11.075,1.67,z,.016,2.87,.031,rail);
    strip.material=ink;
  }
  for(const [x,z] of [[14,-5.83],[22.37,2.30]]){
    const frame=block(x,.48,z,2.62,.92,.96,ceramic);
    frame.name='Institute · exhibit plinth';
    block(x,.95,z,2.64,.055,.98,porcelain);
    block(x,2.01,z,2.64,.072,.98,rail);
    block(x,1.46,z+(z<0?-.45:.45),2.64,1.04,.07,rail);
    for(const xx of [x-1.28,x+1.28])for(const zz of [z-.44,z+.44]){
      block(xx,1.47,zz,.035,1.03,.035,rail);
    }
    for(const xx of [x-1.28,x+1.28]){
      round(new T.PlaneGeometry(.87,.96),haze,xx,1.47,z).rotation.y=Math.PI/2;
    }
    const light=block(x,1.972,z,2.24,.02,.045,porcelain);
    light.material=soft;
    blocked.push([x-1.32,x+1.32,z-.49,z+.49]);
  }

  function beaker(x,y,z,warm) {
    const body=round(new T.CylinderGeometry(.244,.211,.54,64,1,true),thinGlass,x,y+.27,z);
    body.name='Institute · fluorescent beaker';
    round(ring,soft,x,y+.542,z).scale.set(.24,.18,.24);
    round(ring,thinGlass,x,y+.020,z).scale.set(.21,.25,.21);
    const tintA=warm?0xd76536:0x416d9d,tintB=warm?0xf09b88:0x8ad9cf;
    const liquidMat=(color,emissive)=>new T.MeshStandardMaterial({color,emissive,emissiveIntensity:.23,roughness:.35});
    round(new T.CylinderGeometry(.223,.200,.232,32),liquidMat(tintA,tintA),x,y+.136,z);
    round(new T.CylinderGeometry(.231,.221,.092,32),liquidMat(tintB,tintB),x,y+.296,z);
    round(new T.PlaneGeometry(.23,.34),label,x,y+.305,z+.245);
  }
  block(14,1.034,-5.89,1.78,.10,.68,0x263640);
  block(13.55,1.096,-5.89,.71,.035,.52,0x63727a);
  block(14.45,1.096,-5.89,.71,.035,.52,0x63727a);
  beaker(13.55,1.114,-5.89,true);
  beaker(14.45,1.114,-5.89,false);

  block(22.04,1.07,2.30,1.36,.16,.53,0x25485e);
  block(22.04,1.34,2.30,1.39,.052,.52,0x3e7d9f);
  const tube = new T.CylinderGeometry(.065,.055,.50,32,1,true);
  const purple = new T.MeshStandardMaterial({color:0xa263b6,emissive:0x5e3574,emissiveIntensity:.16,roughness:.38});
  const liquid=new T.CylinderGeometry(.051,.049,.15,12);
  const cap=new T.CylinderGeometry(.075,.075,.069,12);
  for(let i=0;i<7;i++){
    const x=21.49+.181*i;
    const sample=round(tube,thinGlass,x,1.432,2.28);
    sample.name='Institute · capped sample tube';
    round(liquid,purple,x,1.277,2.28);
    round(cap,material(0x345788),x,1.707,2.28);
  }
  const pipette=round(new T.CylinderGeometry(.065,.053,.42,20),material(porcelain),23.18,1.51,2.32);
  pipette.name='Institute · pipette';
  round(new T.CylinderGeometry(.061,.018,.166,16),material(0x326485),23.18,1.23,2.32);
  round(new T.CylinderGeometry(.043,.043,.12,16),material(0x465f75),23.18,1.77,2.32);
  block(23.18,1.25,2.61,.045,.48,.06,rail);
  block(23.18,1.47,2.48,.18,.037,.25,rail);
  return exhibit;
}

function makeLabels(){
  const canvas=document.createElement('canvas');
  canvas.width=576;canvas.height=840;
  const ctx=canvas.getContext('2d');
  ctx.scale(3,3);
  ctx.strokeStyle='#f4f4dc';
  ctx.fillStyle='#f4f4dc';
  ctx.font='21px monospace';
  ctx.lineWidth=3;
  for(let i=0;i<7;i++){
    const y=43+i*32;
    ctx.beginPath();ctx.moveTo(12,y);ctx.lineTo(i%2===0?64:38,y);ctx.stroke();
    if(i%2===0)ctx.fillText(String(80-i*10),71,y+7);
  }
  ctx.fillText('mL',123,17);
  return canvas;
}
