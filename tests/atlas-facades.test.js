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
  let coarser;
  for(const [detail,size] of [[.48,512],[.72,1024],[1,2048]]){
    const tile=mineral(T,detail);
    assert.equal(tile.image.width,size);
    assert.equal(tile.image.height,size);
    assert.equal(tile.image.data.byteLength,size*size*4);
    assert.equal(tile.colorSpace,T.NoColorSpace);
    assert.equal(tile.wrapS,T.RepeatWrapping);
    assert.equal(tile.wrapT,T.RepeatWrapping);
    assert.ok(tile.generateMipmaps&&tile.anisotropy>=4);
    assert.equal(tile.minFilter,T.LinearMipmapLinearFilter);
    const {data}=tile.image;
    if(coarser){
      // Average each new 2x2 footprint to compare the same area of wall.
      // Fresh white noise on every tier made the entire plaster crawl.
      const n=size/2;
      let pigment=0,weather=0;
      for(let y=0;y<n;y++)for(let x=0;x<n;x++){
        const a=4*(x+n*y),b=8*(x+size*y);
        const mean=c=>(data[b+c]+data[b+c+4]+data[b+c+size*4]+data[b+c+size*4+4])*.25;
        pigment+=Math.abs(mean(2)-coarser[a+2]);
        weather+=Math.abs(mean(3)-coarser[a+3]);
      }
      assert.ok(pigment/(n*n)<6&&weather/(n*n)<1);
    }else assert.deepEqual(data,mineral(T,detail).image.data);
    coarser=data;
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
  const maps=new Set(),kinds=new Set(),panes=new Set(),sizes=new Set();
  build('city').traverse(mesh=>{
    const m=mesh.material;
    if(m?.name==='Last Day recessed glazing'){
      assert.ok(mesh.isInstancedMesh&&mesh.instanceColor);
      const shader={...T.ShaderLib.basic,uniforms:{}};
      m.onBeforeCompile(shader);
      assert.ok(shader.uniforms.skyNoise.value.isTexture);
      assert.match(shader.vertexShader,/length\(instanceMatrix\[0\]\.xyz\)/);
      assert.match(shader.fragmentShader,/travel=slope\/paneSize/);
      assert.match(shader.fragmentShader,/distanceIn=min\(depth,side\)/);
      assert.match(shader.fragmentShader,/fwidth\(uvRoom\)/);
      panes.add(mesh.geometry.type);
      const matrix=new T.Matrix4(),v=new T.Vector3();
      for(let i=0;i<mesh.count;i++){
        mesh.getMatrixAt(i,matrix);
        const w=v.setFromMatrixColumn(matrix,0).length(),h=v.setFromMatrixColumn(matrix,1).length();
        assert.ok(w>.8&&h>1.4);
        sizes.add(w.toFixed(2)+'x'+h.toFixed(2));
      }
    }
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
  assert.deepEqual([...panes].sort(),['PlaneGeometry','ShapeGeometry']);
  assert.ok(sizes.size>=3);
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
