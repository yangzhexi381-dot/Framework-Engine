import * as T from '../vendor/three.module.min.js';
import { studio } from './art.js?v=materials3';
import { interior } from './inside.js?v=materials3';
import { alley, bend, fork } from './rain.js?v=materials3';
import { sections, passages, guide, at, canWalk } from './world-layout.js';

export function connectedWorld(scene, high) {
  const collision={}, chunks=[], maps={};
  for(const section of sections) {
    if (section.id==='backstage') continue; // built with theatre, common doorway
    const group=new T.Group();
    group.position.z=section.origin;
    group.fog=new T.Fog(0x35475f,8,80); // the road animation authors its own hue
    const kit=studio(group,high,maps);
    kit.connected=true;
    const blocks=[];
    const wet=section.id==='alley'||section.id==='roads';
    let tick;
    if(wet) {
      const roads=section.id==='roads';
      tick=alley(kit,roads);
      const begin=roads?-26:3.3,end=roads?-43:-25;
      for(let z=begin;z>end;z-=.52) {
        const zz=Math.max(end,z-.54);
        const mid=(z+zz)/2;
        const center=bend(mid);
        if(roads&&mid<-27) {
          for(const side of [-1,1])kit.box('stone',0x515563,side*fork(mid),-.042,mid,4.2,.08,z-zz+.026);
        } else kit.box('stone',0x58616a,center,-.042,mid,2.31,.08,z-zz+.026);
        if(Math.round((begin-z)/.52)%4===0)
          kit.box('metal',0x575c68,roads&&mid<-28?fork(mid):center,-.019,mid,.42,.032,.45);
      }
    } else interior(kit,section.id,blocks);
    kit.finish();
    collision[section.id]=blocks;
    if(section.id==='theatre')collision.backstage=blocks;
    const localCamera=new T.Object3D();
    chunks.push({section,group,tick,localCamera});
    scene.add(group);
  }
  const seams=studio(scene, false,maps);
  for(const path of passages) {
    const sample=12,height=2.81;
    for(let i=0;i<sample;i++) {
      const za=path.high+(path.low-path.high)*i/sample;
      const zb=path.high+(path.low-path.high)*(i+1)/sample;
      const z=(za+zb)/2,x=guide(path,z), dx=guide(path,za)-guide(path,zb), dz=za-zb;
      const a=Math.atan2(dx,dz), span=Math.hypot(dx,dz);
      seams.box('stone',0x86786b,x,-.079,z,2.6,.15,span+.16,0,a);
      for(const side of [-1,1])
        seams.box('brick',path.tone,x+side*1.33,height/2,z,.28,height,span+.17,0,a);
      seams.box('plaster',path.tone,x,height,z,2.96,.19,span+.18,0,a);
      if(i%4===2)seams.light(x,height-.16,z,0xffce94,5,4.3,.078);
    }
  }
  seams.finish();
  scene.updateMatrixWorld(true);
  const lamps=[];
  scene.traverse(o=>{if(o.isPointLight)lamps.push(o);});
  const location=new T.Vector3();
  const bg=new T.Color(0x35374b), roomHue=new T.Color();
  const colors={theatre:0x463442,backstage:0x52443c,alley:0x344759,debate:0x5d6971,bar:0x473954,roads:0x303754};
  scene.background=bg;
  scene.fog=new T.Fog(bg.clone(),13,70);
  return {
    allowed:(x,z)=>canWalk(x,z,collision),
    at,
    draw(camera,renderer) {
      const current=at(camera.position.z);
      bg.lerp(roomHue.setHex(colors[current.id]),.16);
      scene.fog.color.copy(bg);
      lamps.sort((a,b)=>
        a.getWorldPosition(location).distanceToSquared(camera.position)-
        b.getWorldPosition(location).distanceToSquared(camera.position));
      lamps.forEach((lamp,i)=>{lamp.visible=i<7;});
      for(const {section,group,tick,localCamera} of chunks) {
        const z=camera.position.z;
        group.visible=z<section.high+8 && z>(section.id==='theatre'?-19:section.low)-8;
        const active=section.id==='theatre' ? ['theatre','backstage'].includes(current.id) : current.id===section.id;
        if(tick && group.visible) {
          localCamera.position.copy(camera.position);
          localCamera.position.z-=section.origin;
          tick(localCamera);
        }
        if(group.visible && active && group.userData.prepare && !group.userData.prepared) {
          group.userData.prepared=true;
          scene.updateMatrixWorld(true);
          group.userData.prepare(renderer);
        }
      }
    },
    dispose() {
      for(const {group} of chunks)group.userData.release?.();
    }
  };
}
