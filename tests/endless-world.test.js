import test from 'node:test';
import assert from 'node:assert/strict';
import { sections, passages, guide, canWalk, at } from '../site/between/endless/world-layout.js';
test('six distinct places have five walk-through seams, not chapter gates',()=>{
  assert.deepEqual(sections.map(x=>x.id),['theatre','backstage','alley','debate','bar','roads']);
  assert.equal(at(-11.9).id,'theatre');
  assert.equal(at(-12.1).id,'backstage');
  for(const p of passages) {
    for(let i=0;i<=24;i++) {
      const z=p.high+(p.low-p.high)*i/24;
      const x=guide(p,z);
      assert.equal(canWalk(x,z),true,'corridor center is walkable at '+z);
      assert.equal(canWalk(x+40,z),false,'not traversable outside wall at '+z);
    }
    assert.notEqual(at(p.high+.01).id,at(p.low-.01).id);
  }
  assert.equal(canWalk(3.7,-600),true,'road can continue');
  assert.equal(canWalk(0,-600),false,'median is not a path');
});

import { interior } from '../site/between/endless/inside.js';
test('the complete connected walk clears the real furniture footprints',()=>{
  const noop=()=>{};
  const stub={box:noop,cyl:noop,put:noop,light:noop,shadow:noop,r:()=>.5,scene:{userData:{},add:noop},connected:true};
  const collision={theatre:[],debate:[],bar:[]};
  for(const id of Object.keys(collision))interior(stub,id,collision[id]);
  collision.backstage=collision.theatre;
  const spine=[[0,-1],[0,-14.8],[-3.5,-14.8],[-3.5,-19]];
  for(const [i,p] of passages.entries()){
    if(i>0) spine.push([p.start,p.high]);
    spine.push([p.end,p.low]);
    if(i===0) spine.push([0,-27],[0,-52.9],[-.73,-53.55]);
    if(i===1) spine.push([0,-59.25],[5.48,-59.25],[5.48,-75.65]);
    if(i===2) spine.push([-.62,-100.7]);
  }
  const last=passages.at(-1);
  spine.push([last.end,-108.96],[-.65,-110],[-1.6,-113],[-3.7,-121],[-3.7,-149]);
  for(let i=1;i<spine.length;i++){
    const [x,z]=spine[i-1],[ax,az]=spine[i];
    const n=Math.ceil(Math.hypot(ax-x,az-z)/.04);
    for(let j=0;j<=n;j++){
      const xx=x+(ax-x)*j/n,zz=z+(az-z)*j/n;
      assert.ok(canWalk(xx,zz,collision),`blocked at ${xx.toFixed(2)}, ${zz.toFixed(2)}`);
    }
  }
});
