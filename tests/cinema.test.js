import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {cinemaPage} from '../scripts/hosted-cinema.mjs';
import {hostedWorld, hostedWorlds} from '../scripts/hosted-atlas.mjs';
import {worlds,studioStops} from '../site/studio/worlds/dream-atlas/catalog.js';

const read=p=>readFileSync(new URL('../site/'+p,import.meta.url),'utf8');
function boot(search='',tab=new Map()){
  const storage={getItem:k=>tab.get(k)??null,setItem:(k,v)=>tab.set(k,v),removeItem:k=>tab.delete(k)};
  const window={};
  window.parent=window;
  runInNewContext(read('cinema.js'),{window,location:{search},URLSearchParams,sessionStorage:storage});
  return window.feCinema;
}
test('UHD preserves framing in landscape, portrait and wide viewports; explicit links follow same-tab passages',()=>{
  const tab=new Map(),api=boot('?quality=4k',tab);
  assert.ok(boot('',tab).enabled);
  for(const [w,h,x,y] of [[1280,720,3840,2160],[390,844,1774,3840],[1024,768,2880,2160],[2560,1080,3840,1620]]){
    const f=api.fit(w,h);
    assert.deepEqual([Math.floor(w*f),Math.floor(h*f)],[x,y]);
    assert.ok(Math.max(w,h)*api.fit(w,h,2048)<=2048);
  }
  api.set(false);assert.equal(boot('',tab).enabled,false);
});
test('adaptive quality ignores stalls and needs sustained headroom before restoring detail',()=>{
  const {adapt}=boot(),c={scale:1,slow:0,fast:0,previous:0};
  let t=0;
  const frames=(n,dt)=>{while(n--)adapt(c,t+=dt)};
  frames(35,42);frames(1,750);frames(35,42);assert.equal(c.scale,1);
  frames(1,42);assert.equal(c.scale,.85);
  frames(149,16);assert.equal(c.scale,.85);
  frames(151,16);assert.equal(c.scale,1);
});
test('every registered Atlas and Studio renderer has a resolution and material hook',()=>{
  assert.deepEqual(worlds.map(w=>w.id).sort(),['city','departure','fields','night','school','stairs','train']);
  assert.deepEqual([...hostedWorlds].sort(),['dream-atlas',...studioStops.map(w=>w.id)].sort());
  for(const id of hostedWorlds){
    const path='studio/worlds/'+id+'/';
    const html=cinemaPage(id,hostedWorld(id,read(path+'index.html')));
    assert.match(html,/setPixelRatio\(feCinema\.ratio/);
    assert.match(html,/feCinema\.finish\(/);
    if(id==='dream-atlas')assert.match(html,/feCinema\.target\(Cu,Ft\)/);
    else assert.match(cinemaPage(id,read(path+'legacy.html')), /feCinema\.finish\(/);
  }
  for(const file of ['between/scene.js','between/endless/engine.js','studio/worlds/dream-atlas/gateway.js','studio/worlds/passage-scene.js']){
    assert.match(read(file),/feCinema\.ratio\(/,file);
    assert.match(read(file),/feCinema\.finish\(/,file);
  }
});

test('surface data is shared, responds to local skylight and respects authored materials',async()=>{
  const T=await import('../site/between/vendor/three.module.min.js');
  const api=boot('?quality=4k');
  const renderer={
    capabilities:{maxTextureSize:1024,getMaxAnisotropy:()=>4},
    getContext:()=>({MAX_VIEWPORT_DIMS:1,MAX_RENDERBUFFER_SIZE:2,
      getParameter:k=>k===1?[2048,2048]:1024,getExtension:()=>null})
  };
  const scene=new T.Scene(),sky=new T.HemisphereLight(0xffdeab,0x523334);
  const metal=new T.MeshStandardMaterial({metalness:.7}),stone=new T.MeshLambertMaterial();
  const custom=new T.MeshStandardMaterial(),original=custom.onBeforeCompile=()=>{};
  scene.add(sky,new T.Mesh(new T.BoxGeometry(),[stone,metal,custom]));
  api.finish(T,renderer,scene,'valley');
  const run=m=>{
    const shader={uniforms:{},vertexShader:'#include <project_vertex>',
      fragmentShader:'#include <color_fragment>\n#include <normal_fragment_maps>\n#include <opaque_fragment>'};
    m.onBeforeCompile(shader);
    return shader;
  };
  const a=run(metal),b=run(stone),texture=a.uniforms.feGrain.value;
  assert.equal(custom.onBeforeCompile,original);
  assert.equal(texture,b.uniforms.feGrain.value);
  assert.equal(texture.image.width,512);
  assert.equal(texture.wrapS,T.RepeatWrapping);
  assert.equal(a.uniforms.feSky.value,sky.color);
  assert.match(a.fragmentShader,/feBounce/);
  assert.doesNotMatch(b.fragmentShader,/feBounce/);
  assert.ok(texture.image.data.some((v,i)=>i%4===3&&v<220));
  const count=metal.version;
  api.finish(T,renderer,scene,'valley');
  assert.equal(metal.version,count);
});

test('moving finishes use local axes, protect normal detail and leave glass clear',async()=>{
  const T=await import('../site/between/vendor/three.module.min.js');
  const api=boot('?quality=4k');
  const renderer={
    capabilities:{maxTextureSize:1024,getMaxAnisotropy:()=>8},
    getContext:()=>({MAX_VIEWPORT_DIMS:1,MAX_RENDERBUFFER_SIZE:2,
      getParameter:k=>k===1?[2048,2048]:1024,getExtension:()=>null})
  };
  const scene=new T.Scene(),normalMap=new T.Texture(),target=new T.WebGLRenderTarget(16,16);
  const metal=new T.MeshStandardMaterial({normalMap,metalness:.9,roughnessMap:target.texture});
  const glass=new T.MeshStandardMaterial({transparent:true,opacity:.25,roughness:.1});
  const probe=new T.MeshStandardMaterial({envMap:new T.CubeTexture(),metalness:.9});
  for(const mat of [metal,glass,probe])scene.add(new T.InstancedMesh(new T.BoxGeometry(),mat,2));
  api.finish(T,renderer,scene,'train');
  function compile(mat){
    const shader={...T.ShaderLib.standard,uniforms:{}};
    mat.onBeforeCompile(shader);
    return shader;
  }
  const surface=compile(metal),pane=compile(glass);
  assert.equal(normalMap.anisotropy,8);
  assert.equal(target.texture.anisotropy,1);
  assert.match(surface.vertexShader,/fePos=position\*feScale/);
  assert.match(surface.vertexShader,/feBasis\*mat3\(instanceMatrix\)/);
  assert.match(surface.fragmentShader,/feGrad/);
  assert.match(surface.fragmentShader,/feVariance/);
  assert.match(surface.fragmentShader,/normal-nonPerturbedNormal/);
  assert.doesNotMatch(pane.fragmentShader,/feVariance/);
  assert.equal(surface.uniforms.feRelief.value,.12);
  assert.doesNotMatch(pane.fragmentShader,/feGrain/);
  assert.match(pane.fragmentShader,/feBounce/);
  assert.notEqual(glass.customProgramCacheKey(),metal.customProgramCacheKey());
  assert.doesNotMatch(compile(probe).fragmentShader,/feBounce/);
  target.dispose();
});
