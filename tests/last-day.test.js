import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {runInNewContext} from 'node:vm';
import {hostedAtlas} from '../scripts/hosted-atlas.mjs';
const source=readFileSync(new URL('../site/studio/worlds/dream-atlas/index.html',import.meta.url),'utf8');
const window={};
runInNewContext(readFileSync(new URL('../site/studio/worlds/dream-atlas/last-day.js',import.meta.url),'utf8'),{window});
const {height,blocked,seats,fixtures,interaction}=window.lastDay;
test('002 descends continuously to a level, walkable pier',()=>{
  for(let z=35;z>=-131;z-=.25){
    const drop=height(0,z)-height(0,z-.25);
    assert.ok(drop>=0&&drop<.015);
    assert.ok(z<=-108?drop===0:drop>0);
    const x=z>=-110?0:Math.max(-3,(z+110)*.6);
    assert.ok(!blocked(x,z));
    assert.ok(!fixtures.some(b=>x>b.minX-.4&&x<b.maxX+.4&&z>b.minZ-.4&&z<b.maxZ+.4));
  }
  assert.ok(blocked(2,-120)&&blocked(-8,-128)&&blocked(-3,-132));
});
test('both resting places remember the approach and exclude cyclists',()=>{
  for(const {x,z} of seats){
    const p={x:x+.8,z:z+.8,yaw:1,pitch:.1};
    assert.equal(interaction({...p,mode:'bike'}),null);
    const pose={...p};
    interaction(p).action();
    assert.deepEqual({...p.seated},pose);
    assert.equal(p.y,height(x,z));
    assert.equal(interaction(p),null);
  }
});
test('hosted film installs the coast once and keeps the depth fallback',()=>{
  const html=hostedAtlas(source);
  assert.equal(html.split('src="./last-day.js').length,2);
  assert.ok(html.includes('day?-132:-116')&&html.includes('coast?.interaction'));
});
test('002 scales dense displays by quality and limits additional pixels on large screens',()=>{
  const {pixelRatio}=window.lastDay;
  for(const [quality,base,target] of [['low',.85,1.25],['medium',1.15,1.75],['high',1.65,2.25]]){
    assert.equal(pixelRatio(393,736,3,quality,base,true),target);
    assert.equal(pixelRatio(736,393,3,quality,base,true),target);
    assert.equal(pixelRatio(3840,2160,3,quality,base),base);
    assert.equal(pixelRatio(960,540,1,quality,Math.min(base,1)),1);
  }
  assert.equal(pixelRatio(390,844,2,'low',.85),2);
  assert.equal(pixelRatio(844,390,2,'low',.85),2);
  assert.ok(pixelRatio(1200,900,2,'medium',1.15)**2*1200*900<=2400001);
  assert.ok(pixelRatio(1200,900,2,'medium',1.15,true)**2*1200*900<=2200001);
  const html=hostedAtlas(source);
  assert.ok(html.includes('$e?.pixelRatio?.(r,e,devicePixelRatio||1,ds,'));
  assert.ok(html.includes('cityEdges.value=xt==="city"&&!!$e.pixelRatio'));
});
test('002 fits UHD in both orientations without changing shared adaptive tiers',()=>{
  const {uhdRatio}=window.lastDay;
  for(const [w,h] of [[960,540],[1920,1080],[3840,2160],[7680,4320]]){
    assert.equal(w*uhdRatio(w,h),3840);
    assert.equal(h*uhdRatio(h,w),2160);
  }
  assert.equal(uhdRatio(390,844),3840/844);
  assert.equal(uhdRatio(1024,768),2160/768);
  const html=hostedAtlas(source);
  assert.ok(html.includes('id="last-day-uhd" checked'));
  assert.ok(html.includes('we("last-day-setting").hidden=xt!=="city"'));
  assert.ok(html.includes('toggle.onchange='));
});
