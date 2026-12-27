import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const window={};runInNewContext(readFileSync(new URL('../site/studio/worlds/dream-atlas/valley.js',import.meta.url),'utf8'),{window});
const {branchGrowth,meadowHabitat,flowerSpike}=window.atlasValley({});
const distance=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
test('近景树木的两段主枝遵循长度、连接点与向上生长约束',()=>{
 for(let i=0;i<100;i++){
  const azimuth=i*2.4,tilt=.12+i%20*.057,length=1+i%7*.4;
  const b=branchGrowth(4,2,-7,azimuth,tilt,length,.17*Math.sin(i));
  assert.ok(Math.abs(distance(b.origin,b.middle)-length*.62)<1e-9);
  assert.ok(Math.abs(distance(b.middle,b.tip)-length*.38)<1e-9);
  assert.ok(b.origin[1]<b.middle[1]&&b.middle[1]<b.tip[1]);
  const fork=branchGrowth(...b.middle,azimuth+1.07,1.06,length*.45,-.12);
  assert.equal(distance(fork.origin,b.middle),0);
  assert.ok(distance(fork.tip,b.tip)> .1);
 }
});

import * as T from '../site/between/vendor/three.module.min.js';
test('meadow habitat follows water, slope and smooth deterministic colony patches',()=>{
 const near=meadowHabitat(6,14,1.03,.06),far=meadowHabitat(6,14,1.3,.06),steep=meadowHabitat(6,14,1.03,.6);
 assert.ok(near.wet>far.wet&&near.height>far.height&&steep.soil<near.soil&&steep.height<near.height);
 assert.ok(Math.abs(meadowHabitat(6.01,14,1.03,.06).colony-near.colony)<.01);
 assert.deepEqual(meadowHabitat(6,14,1.03,.06),near);
});
test('each close flower spike has actual non-coplanar folded geometry and different leaf and petal colors',()=>{
 const g=flowerSpike(T,'#a69ae8'),p=g.attributes.position,c=g.attributes.color;
 assert.equal(p.count,102);assert.equal(c.count,p.count);
 assert.equal(g.attributes.uv.count,p.count);assert.equal(g.attributes.normal.count,p.count);
 assert.ok([...p.array].every(Number.isFinite));
 g.computeBoundingBox();assert.ok(g.boundingBox.max.z-g.boundingBox.min.z>.1);
 assert.ok(g.boundingBox.max.x-g.boundingBox.min.x>.1);
 assert.ok(c.array[1]>c.array[2]); // stem green, petals lavender
 assert.ok(c.array[c.array.length-1]>c.array[c.array.length-2]);
});
