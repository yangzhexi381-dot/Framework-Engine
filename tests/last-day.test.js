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
