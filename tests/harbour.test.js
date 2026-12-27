import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {runInNewContext} from 'node:vm';
import * as T from '../site/between/vendor/three.module.min.js';
import {hostedAtlas} from '../scripts/hosted-atlas.mjs';

const directory=new URL('../site/studio/worlds/dream-atlas/',import.meta.url);
const window={};
runInNewContext(readFileSync(new URL('harbour.js',directory),'utf8'),{window});
const level=-8.73;
function fixture(low=false){
  const root=new T.Group(),tram=new T.Group(),time={value:2};
  const bridge=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshLambertMaterial(),2);
  for(const [i,z] of [-149,35].entries()){
    bridge.setMatrixAt(i,new T.Matrix4().makeTranslation(-3,level+2,z));
    bridge.setColorAt(i,new T.Color(0xc4b9a5));
  }
  root.add(bridge);
  const sky=new T.Mesh(new T.SphereGeometry(),new T.MeshBasicMaterial());
  const boats=[[4.21,-123.64,'#bd5440'],[-11.1,-129,'#429494'],[19,-142,'#d78b50']];
  const hulls=window.atlasHarbour.hulls(T,boats,level,low);
  const coast=window.atlasHarbour.headlands(T,level,low);
  root.add(hulls,coast.mesh);
  const water=window.atlasHarbour.create(T,{sky,root,tram,time,low,level,boats,hulls,coast,
    sun:new T.DirectionalLight(),fill:new T.HemisphereLight(),mountains:new T.MeshBasicMaterial()});
  const camera=new T.PerspectiveCamera(67,16/9,.05,360);
  camera.position.set(-4,level+2.29,-131);
  camera.lookAt(-4,level,-149);camera.updateMatrixWorld(true);
  const photo=new T.WebGLRenderTarget(10,10);
  let current=photo;
  const draws=[];
  const renderer={
    info:{autoReset:true},
    getRenderTarget:()=>current,setRenderTarget:t=>{current=t},
    getDrawingBufferSize:size=>size.set(3840,2160),
    render(scene,mirror){
      draws.push({target:current,scene,mirror});
      assert.equal(this.info.autoReset,false);
    },
  };
  return {camera,water,time,draws,renderer,photo,hulls,coast,draw:()=>water.onBeforeRender(renderer,null,camera)};
}

test('viaduct slopes share their geometry with the reflection, tree roots and optical depths',()=>{
  for(const low of [true,false]){
    const {coast,water,draw,draws}=fixture(low);
    const {mesh,height,bed,projection}=coast,{index,attributes:{position,normal}}=mesh.geometry;
    assert.ok(index.count/3<=50*14*16,'stay below the original 50 hills');
    for(let i=0;i<index.count;i+=3){
      const p=new T.Vector3();
      for(let j=0;j<3;j++){
        const k=index.getX(i+j);
        p.add(new T.Vector3().fromBufferAttribute(position,k));
        assert.ok(normal.getY(k)>0,'upward normals on both banks');
      }
      p.divideScalar(3);
      assert.ok(Math.abs(height(p.x,p.z)-p.y)<.0001);
    }
    for(const sign of [-1,1]){
      assert.ok(height(sign*46.8,-149)>level+2.5,'no gap under the viaduct');
      assert.ok(height(sign*58,-149)>level+7,'the train reverses inside the hillside');
    }
    assert.equal(water.material.uniforms.bedDepth.value,bed);
    assert.equal(bed.format,T.RedFormat);
    const {width:w,height:d,data}=bed.image;
    for(let k=0;k<data.length;k++){
      const x=((k%w+.5)/w-projection.z)/projection.x;
      const z=((Math.floor(k/w)+.5)/d-projection.w)/projection.y;
      assert.ok(Math.abs(5*data[k]/255-T.MathUtils.clamp(level-height(x,z),0,5))<.01);
    }
    draw();
    const far=draws[0].scene.getObjectByName(mesh.name);
    assert.equal(far.geometry,mesh.geometry);
    assert.equal(far.material,mesh.material);
    let released=0;bed.addEventListener('dispose',()=>released++);
    water.material.dispose();assert.equal(released,1);
  }
});

test('paint seams leave a closed hull at each mooring and the mirror shares the waterline',()=>{
  for(const low of [true,false]){
    const {hulls,water,draw,draws}=fixture(low);
    const {index,attributes:{position,normal,color}}=hulls.geometry;
    assert.equal(position.count,color.count);
    assert.ok(index.count/3<=3*22*3*12,'stay within the original box budget');
    const edges=new Map(),beam=water.material.uniforms.moorings.value.map(()=>0);
    for(let i=0;i<index.count;i+=3){
      const points=[0,1,2].map(j=>new T.Vector3().fromBufferAttribute(position,index.getX(i+j)));
      const [a,b,c]=points;
      const face=b.clone().sub(a).cross(c.clone().sub(a));
      assert.ok(face.lengthSq()>1e-10);
      for(let j=0;j<3;j++){
        assert.ok(face.dot(new T.Vector3().fromBufferAttribute(normal,index.getX(i+j)))>0);
        // Split normals where the paint changes, but weld by position.
        const p=points[j].toArray().join(),q=points[(j+1)%3].toArray().join();
        const key=p<q?p+'|'+q:q+'|'+p;
        const pair=edges.get(key)??[0,0];
        pair[p<q?0:1]++;
        edges.set(key,pair);
      }
    }
    for(const pair of edges.values())assert.deepEqual(pair,[1,1]);
    for(let i=0;i<position.count;i++){
      if(Math.abs(position.getY(i)-level)>1e-5)continue;
      water.material.uniforms.moorings.value.forEach(({x,y:z},j)=>{
        const dz=position.getZ(i)-z,dx=Math.abs(position.getX(i)-x);
        if(dx>2||Math.abs(dz)>4.621)return;
        const width=1.33*(1-(dz<0?.96:.37)*Math.pow(Math.abs(dz)/4.62,2.3));
        assert.ok(Math.abs(dx-width)<1e-5);
        beam[j]=Math.max(beam[j],dx);
      });
    }
    for(const half of beam)assert.ok(Math.abs(half-1.33)<1e-5);
    draw();
    const reflected=draws[0].scene.getObjectByName(hulls.name);
    assert.equal(reflected.geometry,hulls.geometry);
    assert.equal(reflected.material,hulls.material);
    assert.notEqual(reflected.parent,hulls.parent);
  }
});

test('the hosted harbour loads before the Last Day and stays within geometry and texture limits',()=>{
  const html=hostedAtlas(readFileSync(new URL('index.html',directory),'utf8'));
  assert.equal(html.split('src="./harbour.js').length,2);
  assert.ok(html.indexOf('src="./harbour.js')<html.indexOf('src="./last-day.js'));
  for(const low of [true,false]){
    const {water}=fixture(low);
    water.geometry.computeBoundingBox();
    const box=water.geometry.boundingBox.clone().translate(water.position);
    assert.equal(box.min.x,-156);
    assert.equal(box.max.x,156);
    assert.ok(Math.abs(box.max.z+115.76)<1e-5);
    assert.ok(Math.abs(box.min.z+227.76)<1e-5);
    assert.ok(water.geometry.index.count/3<=(low?2400:6800));
    const map=water.material.uniforms.waves.value;
    assert.equal(map.image.width,low?128:256);
    assert.equal(map.generateMipmaps,true);
    assert.equal(map.minFilter,T.LinearMipmapLinearFilter);
    assert.equal(map.wrapS,T.RepeatWrapping);
    assert.equal(map.wrapT,T.RepeatWrapping);
  }
});

test('harbour reflection respects the moving camera, clips underwater masonry and preserves the photo target',()=>{
  for(const low of [true,false]){
    const {camera,water,draws,renderer,draw,photo}=fixture(low);
    const original=camera.matrixWorld.clone();
    draw();
    const {target,scene,mirror}=draws[0];
    assert.equal(target.width,low?512:1200);
    assert.equal(target.height,low?288:675);
    assert.equal(camera.matrixWorld.equals(original),true);
    assert.equal(renderer.getRenderTarget(),photo);
    assert.equal(renderer.info.autoReset,true);
    assert.equal(scene.children.find(o=>o.isInstancedMesh).count,1);
    const eye=new T.Vector3().setFromMatrixPosition(mirror.matrixWorld);
    assert.ok(Math.abs(eye.y+camera.position.y-2*level)<1e-6);
    const project=y=>new T.Vector3(-4,y,-149).project(mirror);
    assert.ok(project(level-.2).z < -1);
    assert.ok(project(level+.2).z > -1);
    assert.ok(Math.abs(project(level).z+1)<1e-6);
    assert.ok(Math.abs(project(level).x)<1e-6);
    draw();assert.equal(draws.length,1);
    const previous=water.material.uniforms.mirrorVP.value.clone();
    camera.position.x+=.13;camera.updateMatrixWorld(true);
    draw();assert.equal(draws.length,2);
    assert.ok(!previous.equals(water.material.uniforms.mirrorVP.value));
    camera.fov=53;camera.updateProjectionMatrix();
    draw();assert.equal(draws.length,3);
    camera.position.z=35;camera.updateMatrixWorld(true);
    draw();assert.equal(draws.length,3);
    assert.equal(water.material.uniforms.visibleBank.value,0);
    let releases=0;
    for(const obj of [target,water.material.uniforms.waves.value,scene.children.find(o=>o.isInstancedMesh)])
      obj.addEventListener('dispose',()=>releases++);
    water.material.dispose();
    assert.equal(releases,3);
  }
});

test('offscreen failures do not leak the mirror framebuffer or counters into the next render',()=>{
  const {draw,renderer,photo}=fixture();
  renderer.render=()=>{throw Error('interrupted')};
  assert.throws(draw,/interrupted/);
  assert.equal(renderer.getRenderTarget(),photo);
  assert.equal(renderer.info.autoReset,true);
});
