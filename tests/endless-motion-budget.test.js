import {test} from 'node:test';
import assert from 'node:assert/strict';
import {motionBudget,motionRatio} from '../site/between/endless/motion-budget.js';
test('ENDLESS movement includes translation and camera-only turn; restores after settle',()=>{
  const m=motionBudget();
  m.reset([0,1,0,0]);
  assert.equal(m.update([0,1,0,0],1),false);
  assert.equal(m.update([0,1,.05,0],15),true);
  assert.equal(m.moving,true);
  assert.equal(m.update([0,1,.05,0],360),false);
  assert.equal(m.update([0,1,.05,0],365),true);
  assert.equal(m.moving,false);
  assert.equal(m.update([0,.95,.05,0],400),true);
  m.reset([0,.95,.05,0]);assert.equal(m.moving,false);
});
test('ENDLESS motion pixel budget preserves static resolution and explicit UHD',()=>{
  assert.equal(motionRatio(1.8,393,844,true,false,false),1.8);
  assert.equal(motionRatio(1.8,393,844,true,true,true),1.8);
  assert.ok(Math.abs(motionRatio(1.8,393,844,true,false,true)-1.44)<1e-12);
  assert.equal(motionRatio(.86,640,450,false,false,true),.86);
  assert.ok(motionRatio(.86,844,1150,false,false,true)<.86);
});
