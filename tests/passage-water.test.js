import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import * as T from '../site/between/vendor/three.module.min.js';
import {shore,seaLevel,plantShore,shoreLots,shoreHouses} from '../site/studio/worlds/coastal-bank.js';
import {mirrorPass,passageWater,waveMap} from '../site/studio/worlds/passage-water.js';

const window={};
for(const path of ['understory']){
  runInNewContext(readFileSync(new URL('../site/studio/worlds/'+path+'.js',import.meta.url),'utf8'),{window});
}
const center=z=>1.55*Math.sin(Math.PI*z/26);

test('tidal bed depth, foliage and stones follow the same shore triangles on both banks',()=>{
  const terrain=shore(T,center),{ground,bed,height,projection}=terrain;
  const p=ground.attributes.position,idx=ground.index;
  assert.equal(bed.format,T.RedFormat);
  assert.equal(bed.unpackAlignment,1);
  assert.equal(bed.image.width,bed.image.height);
  for(let i=0;i<idx.count;i+=39){
    const v=new T.Vector3();
    for(let k=0;k<3;k++)v.add(new T.Vector3().fromBufferAttribute(p,idx.getX(i+k)));
    v.divideScalar(3);
    assert.ok(Math.abs(height(v.x,v.z)-v.y)<.00001,'interpolate the actual triangle');
  }
  const n=bed.image.width;
  for(let i=0;i<n*n;i+=31){
    const x=((i%n+.5)/n-projection.z)/projection.x;
    const z=((Math.floor(i/n)+.5)/n-projection.w)/projection.y;
    const optical=5*bed.image.data[i]/255;
    assert.ok(Math.abs(optical-T.MathUtils.clamp(seaLevel-height(x,z),0,5))<.01);
    if(i%n===0||i%n===n-1||i<n||i>=n*n-n)assert.equal(optical,5);
  }
  for(const low of [true,false]){
    const scene=new T.Scene(),pose=new T.Matrix4(),root=new T.Vector3();
    const waves=waveMap(T,low);
    plantShore(T,scene,terrain,window.feUnderstory,center,{value:0},waves,low);
    assert.equal(scene.children.length,5);
    let triangles=0;
    for(const mesh of scene.children){
      const g=mesh.geometry;
      triangles+=(g.index?.count??g.attributes.position.count)*(mesh.count??1)/3;
      if(!mesh.isInstancedMesh)continue;
      assert.ok(mesh.count>30,mesh.name);
      for(let j=0;j<mesh.count;j++){
        mesh.getMatrixAt(j,pose);root.setFromMatrixPosition(pose);
        const y=height(root.x,root.z);
        assert.ok(root.y<y&&root.y>=y-.1);
        assert.ok(Math.abs(root.x-center(root.z))>3.24);
        if(mesh.name!=='Tidal rocks')assert.ok(y>seaLevel+.12);
      }
    }
    assert.ok(triangles<(low?82000:116000),'bounded triangle count '+triangles);
  }
});

test('every coastal house has a dry, fully buried footing and a closed ridge above its walls',()=>{
  const {height}=shore(T,center),lots=shoreLots(height),boxes=[];
  assert.equal(lots.length,7);
  assert.deepEqual(shoreLots(()=>seaLevel+.15),[]);
  assert.deepEqual(shoreLots((x,z)=>Math.abs(x)*5),[]);
  for(const {x,z,w,d,bottom,floor} of lots){
    for(let i=0;i<=50;i++)for(let j=0;j<=50;j++){
      const y=height(x+w*(i/50-.5),z+d*(j/50-.5));
      assert.ok(y>seaLevel+.6&&y>bottom+.12&&y<floor-.08);
    }
  }
  const roof=shoreHouses(T,height,(...args)=>boxes.push(args),{});
  const {normal,position}=roof.geometry.attributes;
  assert.equal(position.count,18*lots.length);
  for(let i=0;i<normal.count;i++){
    const lot=lots[Math.floor(i/18)];
    assert.ok(normal.getY(i)>.6);
    assert.ok(position.getY(i)>lot.floor+lot.h-.001);
  }
  for(const [i,{x,z,w,d,floor,bottom}] of lots.entries()){
    assert.deepEqual(boxes[i*10].slice(1),[x,(bottom+floor)/2,z,w,floor-bottom,d]);
  }
  assert.ok(boxes.length*12+position.count/3<900);
});

test('the water follows walking, panning, zoom and resize, and recovers after a lost mirror frame',()=>{
  const scene=new T.Scene(),sky=new T.Object3D(),bank=new T.WebGLRenderTarget(1,1);
  const time={value:0},waves=waveMap(T,false);
  const water=passageWater(T,{terrain:shore(T,center),bank,waves,time,length:26,daylight:1,sunDirection:new T.Vector3(-.3,.15,.9)});
  const camera=new T.PerspectiveCamera(67,16/9,.06,210);
  camera.position.set(1,2,3);camera.rotation.set(-.38,-.14,0,'YXZ');camera.layers.enable(1);
  const main=new T.WebGLRenderTarget(32,32);
  let current=main,calls=0,width=1920,fail=false;
  const renderer={
    getRenderTarget:()=>current,setRenderTarget:t=>{current=t;},
    getDrawingBufferSize:s=>s.set(width,width*9/16),
    render(world,mirror){
      calls++;
      assert.equal(world,scene);
      assert.equal(water.visible,false);
      assert.equal(current,bank);
      assert.equal(mirror.layers.isEnabled(1),false);
      assert.ok(Math.abs(mirror.position.y+camera.position.y-2*seaLevel)<.00001);
      assert.equal(mirror.rotation.x,-camera.rotation.x);
      assert.equal(mirror.rotation.y,camera.rotation.y);
      if(fail)throw Error('interrupted');
    }
  };
  const draw=mirrorPass(T,renderer,scene,water,bank,sky,896);
  draw(camera);time.value+=.15;draw(camera);
  assert.equal(calls,1);
  assert.equal(bank.width,896);
  for(let i=1;i<=35;i++){
    camera.position.z+=.04;
    camera.rotation.y+=.01;
    draw(camera);assert.equal(calls,i+1);
  }
  width=800;draw(camera);
  assert.equal(bank.width,704);assert.equal(calls,37);
  camera.zoom=1.5;camera.updateProjectionMatrix();
  fail=true;assert.throws(()=>draw(camera),/interrupted/);
  assert.equal(current,main);assert.ok(sky.position.equals(camera.position));assert.equal(water.visible,true);
  fail=false;draw(camera);assert.equal(calls,39);
});

test('periodic wave texture scales resolution without changing its filtering contract',()=>{
 const low=waveMap(T,true),high=waveMap(T,false),again=waveMap(T,true);
 assert.equal(low.image.width,128);assert.equal(high.image.width,256);
 assert.deepEqual(low.image.data,again.image.data);
 assert.equal(high.minFilter,T.LinearMipmapLinearFilter);assert.equal(high.generateMipmaps,true);
 low.dispose();high.dispose();again.dispose();
});
