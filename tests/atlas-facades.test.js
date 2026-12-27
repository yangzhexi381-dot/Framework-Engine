import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';
import * as T from '../site/between/vendor/three.module.min.js';
import { hostedWorld } from '../scripts/hosted-atlas.mjs';
import { cinemaPage } from '../scripts/hosted-cinema.mjs';

const read=name=>readFileSync(new URL('../site/studio/worlds/dream-atlas/'+name,import.meta.url),'utf8');
const window={};
const paint=new Proxy({},{get:()=>()=>paint});
const context={
  window,Math,performance,AbortController,URLSearchParams,location:{search:''},
  matchMedia:()=>({matches:false}),
  document:{createElement:()=>({getContext:()=>paint}),getElementById:()=>({checked:false})},
};
for(const file of ['atlas-surfaces','atlas-facades','harbour','last-day','night-city','night-resolution']){
  runInNewContext(read(file+'.js'),context);
}

test('mineral detail uses a single linear, filtered map, bounded by quality',()=>{
  const {mineral}=window.atlasFacades;
  for(const [detail,size] of [[.48,256],[.72,512],[1,1024]]){
    const tile=mineral(T,detail);
    assert.equal(tile.image.width,size);
    assert.equal(tile.image.height,size);
    assert.equal(tile.image.data.byteLength,size*size*4);
    assert.equal(tile.colorSpace,T.NoColorSpace);
    assert.equal(tile.wrapS,T.RepeatWrapping);
    assert.equal(tile.wrapT,T.RepeatWrapping);
    assert.ok(tile.generateMipmaps&&tile.anisotropy>=4);
    assert.equal(tile.minFilter,T.LinearMipmapLinearFilter);
    if(detail!==.48)continue;
    const {data}=tile.image;
    assert.deepEqual(data,mineral(T,detail).image.data);
    // Check both signs of both tangent slopes, pigment and weathering.
    for(let c=0;c<4;c++){
      let min=255,max=0,sum=0;
      for(let i=c;i<data.length;i+=4){
        min=Math.min(min,data[i]);max=Math.max(max,data[i]);sum+=data[i];
      }
      assert.ok(min<64&&max>192);
      if(c<2)assert.ok(Math.abs(sum/(size*size)-127.5)<.5);
    }
  }
});

test('hosted Atlas binds the exterior layers to the actual day and night batches',()=>{
  const html=cinemaPage('dream-atlas',hostedWorld('dream-atlas',read('index.html')));
  const start=html.indexOf('<script>/* Three.js MIT License'),end=html.indexOf('try{Ft=new Dl',start);
  assert.equal(html.split('src="./atlas-facades.js').length,2);
  assert.ok(start>html.indexOf('src="./atlas-facades.js')&&end>start);
  // Stop before WebGL startup, but exercise the real hosted factories,
  // rotating instanced boxes and gables, and the night facade shader hook.
  const build=runInNewContext(html.slice(start+'<script>'.length,end)+`
    return id=>{
      const scene=new Cu.Scene();
      Si[id].build(Cu,scene,Uu.low);
      return scene;
    };
  })();`,context);
  const maps=new Set(),kinds=new Set();
  build('city').traverse(mesh=>{
    const m=mesh.material;
    if(!m?.name.startsWith('Atlas facade / '))return;
    assert.ok(mesh.isInstancedMesh&&m.isMeshStandardMaterial);
    const shader={...T.ShaderLib.standard,uniforms:{}};
    m.onBeforeCompile(shader);
    assert.match(shader.vertexShader,/modelMatrix\*instanceMatrix/);
    assert.match(shader.fragmentShader,/texture2D\(map,dayST/);
    assert.match(shader.fragmentShader,/dayU\*finishSlope.x/);
    kinds.add(m.name.slice('Atlas facade / '.length)+' '+mesh.geometry.type);
    maps.add(m.map);
  });
  assert.deepEqual([...kinds].sort(),['roof BoxGeometry','stone BoxGeometry','wall BoxGeometry','wall ShapeGeometry']);
  assert.equal(maps.size,1);
  maps.clear();
  build('night').traverse(mesh=>{
    const m=mesh.material;
    if(!m?.facadeMineral||!m.isMeshStandardMaterial)return;
    const shader={...T.ShaderLib.standard,uniforms:{}};
    m.onBeforeCompile(shader);
    assert.equal(shader.uniforms.cityMineral.value,m.facadeMineral);
    maps.add(m.facadeMineral);
    assert.match(shader.fragmentShader,/atlasCourse\(cell,fwidth\(cell\)/);
    assert.match(shader.fragmentShader,/roughnessFactor\+cityRelief.z/);
  });
  assert.equal(maps.size,1);
});
