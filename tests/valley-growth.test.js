import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const window={};runInNewContext(readFileSync(new URL('../site/studio/worlds/dream-atlas/valley.js',import.meta.url),'utf8'),{window});
const {branchGrowth}=window.atlasValley({});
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
