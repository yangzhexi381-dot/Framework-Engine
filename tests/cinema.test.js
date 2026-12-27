import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext, Script} from 'node:vm';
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
    assert.match(html,/==="low",feLanding[,)]/);
    assert.match(html,/feCinema\.finish\(/);
    if(id==='dream-atlas')assert.match(html,/feCinema\.target\(Cu,Ft\)/);
    else{
      const legacy=cinemaPage(id,read(path+'legacy.html'));
      assert.doesNotMatch(legacy,/feLanding/);
      assert.match(legacy,/feCinema\.finish\(/);
      for(const page of [html,legacy]){
        const script=[...page.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)]
          .find(([,body])=>body.includes('feCinema.finish('));
        new Script(script[1]);
      }
      if(id==='last-summer'){
        assert.doesNotMatch(html,/y=Math\.max\(\.7,y-\.09\)/);
        assert.match(legacy,/y=Math\.max\(\.7,y-\.09\)/);
        assert.match(legacy,/feCinema\.finish\(Zu,s,t,"summer"\)/);
      }
    }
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
  assert.equal(surface.uniforms.feRelief.value,.12);
  assert.doesNotMatch(pane.fragmentShader,/feGrain/);
  assert.match(pane.fragmentShader,/feBounce/);
  assert.notEqual(glass.customProgramCacheKey(),metal.customProgramCacheKey());
  assert.doesNotMatch(compile(probe).fragmentShader,/feBounce/);
  target.dispose();
});

test('every walking route uses sustained frame pressure, never a key or pointer downscale',()=>{
  for(const id of hostedWorlds){
    const hosted=cinemaPage(id,hostedWorld(id,read('studio/worlds/'+id+'/index.html')));
    assert.doesNotMatch(hosted,/feMotion\.|resolutionMotion/);
    assert.match(hosted,/feCinema\.finish\([^)]*,(Ug|Lt|F)\)/);
  }
  for(const file of ['dream-atlas/gateway.js','passage-scene.js']){
    const src=read('studio/worlds/'+file);
    assert.doesNotMatch(src,/setPixelRatio\(moving|size\(walking|moving===true/);
    assert.match(src,/feCinema\.finish\([^)]*,(resize|size)\)/);
  }
  const api=boot(), renderer={
    capabilities:{maxTextureSize:8192},
    getContext:()=>({MAX_VIEWPORT_DIMS:1,MAX_RENDERBUFFER_SIZE:2,
      getParameter:k=>k===1?[8192,8192]:8192,getExtension:()=>null})
  };
  const start=api.ratio(renderer,390,844,2,true);
  assert.equal(start,2);
  assert.equal(api.ratio(renderer,1280,720,3),3);
});

test('touch arrivals cap the final high-DPR buffer and explicit UHD keeps the user choice',()=>{
  const window={};window.parent=window;
  const env={window,location:new URL('https://example.test'),URL,URLSearchParams,
    document:{currentScript:{src:'https://example.test/passage-runtime.js'}},
    navigator:{maxTouchPoints:1,deviceMemory:4},devicePixelRatio:3};
  runInNewContext(read('studio/worlds/passage-runtime.js'),env);
  runInNewContext(read('cinema.js'),env);
  const api=window.feCinema;
  const renderer={capabilities:{maxTextureSize:8192},getContext:()=>({
    MAX_VIEWPORT_DIMS:1,getParameter:k=>k===1?[8192,8192]:8192,getExtension:()=>null
  })};
  const ratio=landing=>api.ratio(renderer,390,844,2.25,false,landing);
  assert.ok(ratio()>2.25);
  for(const [id,{pair}] of Object.entries(window.fePassage.endpoints)){
    const landing=window.fePassage.landing(id,'?passage-arrival='+pair);
    assert.equal(ratio(landing),1,id);
    for(let i=1;i<=150;i++)landing.frame(i*16,()=>{});
    assert.equal(ratio(landing),2,id);
    api.set(true);
    assert.equal(ratio(landing),api.fit(390,844));
    api.set(false);
  }
});

test('city and night UHD defaults respect touch, memory and saved preferences',()=>{
  const html=cinemaPage('dream-atlas',hostedWorld('dream-atlas',read('studio/worlds/dream-atlas/index.html')));
  const setup=html.match(/we\("view"\)\.append\(Ft\.domElement\),([\s\S]*?\}\)\(\))/)[1];
  function initial(touch,memory,saved=null,enabled=false){
    const controls={};
    runInNewContext(setup,{Sr:touch,navigator:{deviceMemory:memory},
      Ft:{getContext:()=>({getExtension:()=>null})},we:id=>controls[id]={},
      localStorage:{getItem:()=>saved},feCinema:{enabled}});
    return [controls['last-day-uhd'].checked,controls['night-uhd'].checked];
  }
  assert.deepEqual(initial(false,8),[true,true]);
  assert.deepEqual(initial(false,4),[false,false]);
  assert.deepEqual(initial(true,8),[false,false]);
  assert.deepEqual(initial(true,4,'on'),[true,true]);
  assert.deepEqual(initial(false,8,'off'),[false,false]);
  assert.deepEqual(initial(true,4,'off',true),[true,true]);
});

test('the active city or night UHD setting survives arrival while Auto retains its thermal limit',()=>{
  const html=cinemaPage('dream-atlas',hostedWorld('dream-atlas',read('studio/worlds/dream-atlas/index.html')));
  const size=new Script(html.match(/Ft\.setPixelRatio\((feCinema\.ratio\(.+?\))\),Ft\.setSize/)[1]);
  const window={};window.parent=window;
  let now=0;
  const env={window,location:new URL('https://example.test'),URL,URLSearchParams,
    document:{currentScript:{src:'https://example.test/passage-runtime.js'}},
    navigator:{maxTouchPoints:1,deviceMemory:4},devicePixelRatio:2,performance:{now:()=>now}};
  runInNewContext(read('studio/worlds/passage-runtime.js'),env);
  runInNewContext(read('cinema.js'),env);
  const {feCinema,fePassage}=window;
  const Ft={capabilities:{maxTextureSize:8192},getContext:()=>({
    MAX_VIEWPORT_DIMS:1,getParameter:k=>k===1?[8192,8192]:8192,getExtension:()=>null
  })};
  const scene={traverse(){}},T={Color:class {}};
  for(const [id,setting] of [['city','last-day-uhd'],['night','night-uhd']]){
    const feLanding=fePassage.landing(id,'?passage-arrival='+fePassage.endpoints[id].pair);
    const sample=(checked,xt=id)=>size.runInNewContext({...env,Ft,feLanding,feCinema,
      ds:'low',xt,r:390,e:760,Ca:{ratio:1},$e:{pixelRatio:()=>2},we:key=>({checked:key===checked})});
    assert.equal(sample(),1);
    assert.equal(sample(setting,'fields'),1);
    assert.equal(sample(setting,id==='city'?'night':'city'),1);
    assert.equal(sample(setting),feCinema.fit(390,760));
    for(let i=0;i<90;i++){
      now+=42;
      feCinema.finish(T,Ft,scene,id,()=>assert.fail('scene UHD must not trigger thermal resizes'));
    }
    assert.equal(sample(),1);
  }
  const native=()=>feCinema.ratio(Ft,3840,2160,1);
  assert.equal(native(),1);
  for(let i=0;i<=36;i++){
    now+=42;
    feCinema.finish(T,Ft,scene,'city',native);
  }
  assert.equal(native(),.85,'reaching the hardware limit in Auto does not lock UHD');
});
