import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {runInNewContext} from 'node:vm';
const window={};
runInNewContext(readFileSync(new URL('../site/studio/worlds/dream-atlas/last-day.js',import.meta.url),'utf8'),{window});
for(const density of [.48,.72,1])test(`002 coast preserves the mirror through camera motion at ${density}`,()=>{
  const uniforms={bankImage:{value:null},bankVisible:{value:0},time:{value:0}};
  let disposed=false,onDispose,draws=0,target=null;
  const V=class{constructor(x=0,y=0,z=0){this.set(x,y,z)}set(x,y,z){Object.assign(this,{x,y,z});return this}copy(o){return this.set(o.x,o.y,o.z)}clone(){return new V(this.x,this.y,this.z)}};
  const T={Vector3:V,Plane:class{constructor(normal,constant){Object.assign(this,{normal,constant})}},WebGLRenderTarget:class{texture={};setSize(w,h){Object.assign(this,{w,h})}dispose(){disposed=true}}};
  const water={position:new V(0,-8.73,-171.76),visible:true,material:{uniforms,addEventListener(name,fn){assert.equal(name,'dispose');onDispose=fn}}};
  const sky={position:new V(7,3,-116)},scene={userData:{}};const original={};const planes=[{}];
  const camera={position:new V(-1.6,-6.8,-120),rotation:new V(-.1,0,0),aspect:1.6,fov:65,near:.075,far:360,zoom:1,projectionMatrix:{},projectionMatrixInverse:{},clone(){return {position:new V(),rotation:new V(),projectionMatrix:{copy(){}},projectionMatrixInverse:{copy(){}}}}};
  target=original;
  const renderer={shadowMap:{autoUpdate:true},clippingPlanes:planes,getRenderTarget(){return target},setRenderTarget(x){target=x},render(world,mirror){draws++;assert.equal(world,scene);assert.equal(water.visible,false);assert.equal(this.shadowMap.autoUpdate,false);assert.equal(this.clippingPlanes.length,2);assert.equal(mirror.position.y,2*water.position.y-camera.position.y);assert.equal(mirror.rotation.x,-camera.rotation.x);assert.equal(mirror.rotation.y,camera.rotation.y);assert.equal(sky.position.y,mirror.position.y);assert.ok(target.w<=768&&target.h<=768);}};
  window.lastDay.coastReflection(T,scene,water,sky,density);
  function draw(){scene.userData.drawLake(renderer,camera);assert.equal(target,original);assert.equal(renderer.clippingPlanes,planes);assert.equal(renderer.shadowMap.autoUpdate,true);assert.equal(water.visible,true);assert.deepEqual(sky.position,new V(7,3,-116));assert.equal(uniforms.bankVisible.value,1);}
  draw();draw();assert.equal(draws,1);
  for(let i=1;i<36;i++){camera.position.z-=.1;camera.rotation.y=.5*Math.sin(i/20);draw();}assert.equal(draws,36);
  draw();assert.equal(draws,36);uniforms.time.value=.1;draw();assert.equal(draws,37);
  camera.position.z=0;scene.userData.drawLake(renderer,camera);assert.equal(uniforms.bankVisible.value,0);
  camera.position.z=-121;renderer.render=()=>{throw Error('render failed')};assert.throws(()=>scene.userData.drawLake(renderer,camera),/render failed/);
  assert.equal(target,original);assert.equal(renderer.clippingPlanes,planes);assert.equal(water.visible,true);onDispose();assert.equal(disposed,true);
});
