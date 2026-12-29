import test from 'node:test';
import assert from 'node:assert/strict';
import { boundedFade } from '../site/between/endless/loading-fade.js';

test('loading fade completes without cancelling a completed animation', async () => {
  let cancelled = 0;
  await boundedFade({ animate: () => ({
    finished: Promise.resolve(), playState:'finished', cancel(){ cancelled++; }
  }) },0,1,3,5);
  assert.equal(cancelled,0);
});

test('a stalled loading animation cannot indefinitely block scene entry', async () => {
  let cancelled = 0;
  await boundedFade({ animate: () => ({
    finished: new Promise(()=>{}), playState:'pending', cancel(){ cancelled++; }
  }) },0,1,3,5);
  assert.equal(cancelled,1);
});

test('cancelled and unsupported animations do not reject scene entry', async () => {
  let cancelled = 0;
  await boundedFade({ animate: () => ({
    finished: Promise.reject(new Error('animation aborted')), playState:'idle', cancel(){ cancelled++; }
  }) },1,0,3,5);
  assert.equal(cancelled,1);
  await boundedFade({},0,1,3,5);
});
