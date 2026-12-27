import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

const window={};
runInNewContext(readFileSync(new URL('../site/studio/worlds/dream-atlas/valley.js',import.meta.url),'utf8'),{window});

test('water reflects pitch, caches still views and restores renderer state',()=>{
  const scene={userData:{}};
  let dispose,disposed=false,count=0;
  const material={uniforms:{},fragmentShader:'',addEventListener(name,handler){
    assert.equal(name,'dispose');dispose=handler;
  }};
  const water={material,visible:true};
  class Target{
    texture={};
    dispose(){disposed=true}
  }
  const original={};
  let current=original;
  const renderer={
    domElement:{width:800,height:400},shadowMap:{autoUpdate:true},
    getRenderTarget:()=>current,setRenderTarget:t=>{current=t},
    render(s,c){
      assert.equal(s,scene);assert.equal(water.visible,false);
      assert.equal(renderer.shadowMap.autoUpdate,false);
      assert.ok(current instanceof Target);
      assert.deepEqual(c.xyz,[-4,-2.48,11]);
      assert.deepEqual(c.angles,[.12,camera.rotation.y,0,'YXZ']);
      count++;
    },
  };
  const camera={position:{x:-4,y:1.6,z:11},rotation:{x:-.12,y:-.85},fov:65,aspect:2,
    clone(){
      const copy={projectionMatrix:{copy(){}},projectionMatrixInverse:{copy(){}},layers:{disable(){}}};
      copy.position={set:(...args)=>{copy.xyz=args}};
      copy.rotation={set:(...args)=>{copy.angles=args}};
      return copy;
    }
  };
  window.atlasValley.lake(scene,water,-.44,Target,.72);
  const draw=()=>scene.userData.drawLake(renderer,camera);
  draw();draw();assert.equal(count,1);
  camera.rotation.y=-1;draw();assert.equal(count,2);
  assert.equal(material.uniforms.inverseSize.value.x,1/800);
  camera.position.y=-1;draw();assert.equal(material.uniforms.bankVisible.value,0);
  camera.position.y=1.6;camera.fov=55;
  renderer.render=()=>{throw Error('test draw failure')};
  assert.throws(draw,/test draw failure/);
  assert.equal(current,original);assert.equal(water.visible,true);
  assert.equal(renderer.shadowMap.autoUpdate,true);
  dispose();assert.equal(disposed,true);
});

test('the overlook rises smoothly without displacing the lake, gates or station road',()=>{
  const rise=window.atlasValley.rise;
  assert.ok(rise(23,32)>4);
  for(const [x,z] of [[0,42],[-14,-110],[23,16],[23,-17],[62,4],[0,31]]){
    assert.equal(rise(x,z),0);
  }
  for(let z=14;z<53;z+=.25){
    assert.ok(Math.abs(rise(23,z+.25)-rise(23,z))<.11);
  }
});

test('lake surface uses two filtered wind directions and a shallow transparent shore',()=>{
 const source=readFileSync(new URL('../site/studio/worlds/dream-atlas/valley.js',import.meta.url),'utf8');
 for(const part of ['fwidth(windward)','fwidth(diagonal)','float waveA=','float waveB=','float waterAlpha=mix(.17+.39*fresnel','fwidth(finePhase)','float air=smoothstep'])
   assert.ok(source.includes(part),part);
});
