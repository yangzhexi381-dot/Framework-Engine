import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {runInNewContext} from 'node:vm';
import {hostedAtlas} from '../scripts/hosted-atlas.mjs';
const source=readFileSync(new URL('../site/studio/worlds/dream-atlas/index.html',import.meta.url),'utf8');
const window={};
runInNewContext(readFileSync(new URL('../site/studio/worlds/dream-atlas/night-city.js',import.meta.url),'utf8'),{window});
test('night street trees are stable and detail is bounded',()=>{
  const plan=window.atlasNightCity.treePlan(5.49,-22,.72);
  assert.deepEqual(plan,window.atlasNightCity.treePlan(5.49,-22,.72));
  assert.notDeepEqual(plan,window.atlasNightCity.treePlan(-5.49,-22,.72));
  assert.ok(plan.branches.length>5&&plan.leaves.length>200&&plan.leaves.length<500);
  assert.ok(plan.leaves.every(leaf=>leaf.p.every(Number.isFinite)&&leaf.p[1]>2));
  assert.ok(window.atlasNightCity.treePlan(5.49,-22,.48).leaves.length<plan.leaves.length);
});
test('hosted night art hooks preserve original dream runtime and spawn',()=>{
  const html=hostedAtlas(source);
  assert.ok(html.includes('src="./night-city.js?v=street1"'));
  assert.ok(html.includes('nightCity?.facade(i,'));
  assert.ok(html.includes('nightCity?.street(i);c();nightCity?.finish()'));
  assert.ok(html.includes('for(let Oe=0;Oe<49;Oe++)l()'));
  assert.ok(html.includes('spawn:{x:.1,z:12.6,yaw:0}'));
  assert.ok(html.includes('allowPortal:()=>y<3'));
  assert.ok(html.includes('canSave:()=>y<3'));
});
