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
