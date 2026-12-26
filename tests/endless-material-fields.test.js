import test from 'node:test';
import assert from 'node:assert/strict';
import {surfaceSample,surfaceTypes,relief} from '../site/between/endless/surface-fields.js';
test('all material fields are bounded, deterministic, and periodic',()=>{
  for(const material of surfaceTypes){
    const samples=[];
    for(let y=0;y<21;y++)for(let x=0;x<21;x++){
      const u=(x+.25)/21,v=(y+.25)/21;
      const s=surfaceSample(material,u,v),again=surfaceSample(material,u+1,v-1);
      for(const key of ['base','height','roughness']){
        assert.ok(s[key]>=0&&s[key]<=1,material+': '+key);
        assert.ok(Math.abs(s[key]-again[key])<1e-8,material+' periodic '+key);
      }
      samples.push(s);
    }
    for(const key of ['base','height','roughness'])assert.ok(new Set(samples.map(s=>s[key])).size>10);
    assert.ok(relief[material]>0&&relief[material]<.06);
  }
});
test('mortar lies below the face and scatters more light; glazed tile is smoother than stone',()=>{
  for(const k of ['stone','brick','tile']){
    const seam=surfaceSample(k,0,.015), face=surfaceSample(k,.075,.015);
    assert.ok(seam.height<face.height,k);
    assert.ok(seam.roughness>face.roughness,k);
  }
  assert.ok(surfaceSample('tile',.075,.015).roughness<surfaceSample('stone',.075,.015).roughness);
});

test('theatre drapery retains folds and absorptive colour, not seat stripes',()=>{
  const lo=surfaceSample('curtain',.02,.3), hi=surfaceSample('curtain',.08,.3);
  assert.ok(Math.abs(lo.height-hi.height)>.2);
  assert.ok(lo.base<.6&&hi.base<.6);
});
