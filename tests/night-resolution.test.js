import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import test from 'node:test';
import {hostedWorld} from '../scripts/hosted-atlas.mjs';

const location=new URL('../site/studio/worlds/dream-atlas/',import.meta.url);
const window={};
vm.runInNewContext(readFileSync(new URL('night-resolution.js',location),'utf8'),{window});
const {ratio,create}=window.atlasNightResolution;

test('Transparent Night raises phone resolution within tier budgets',()=>{
  for(const [w,h] of [[390,844],[844,390]]){
    assert.equal(ratio(w,h,3,'low',.85),2);
    assert.equal(ratio(w,h,3,'low',.85,true),2);
    assert.equal(ratio(w,h,1,'low',.85),1);
  }
  assert.ok(ratio(1024,1366,3,'medium',1.15)**2*1024*1366<=2600001);
  assert.equal(ratio(3840,2160,1,'high',1),1);
});

test('night follows the shared frame budget without resizing on movement or look input',()=>{
  const scene=create();
  for(const [w,h] of [[390,844],[844,390],[1024,1366],[1920,1080]]){
    for(const quality of ['low','medium','high']){
      const scale=scene.pixelRatio(w,h,3,quality,.85);
      assert.equal(scale,ratio(w,h,3,quality,.85,true));
      assert.ok(scale>=.85);
    }
  }
  assert.equal(scene.resolutionMotion,undefined);
});

test('the production Atlas scopes the new drawing-buffer control to the current night scene',()=>{
  const html=hostedWorld('dream-atlas',readFileSync(new URL('index.html',location),'utf8'));
  assert.ok(html.includes('./night-resolution.js?v=lamplight3'));
  assert.ok(html.includes('nightCity&&window.atlasNightResolution?.create()'));
  assert.ok(!html.includes('resolutionMotion'));
  assert.ok(html.includes('$e?.pixelRatio?.(r,e,devicePixelRatio||1,ds,'));
});

test('night UHD holds the buffer through motion and can return to adaptive rendering',()=>{
  vm.runInNewContext(readFileSync(new URL('last-day.js',location),'utf8'),{window});
  const toggle={checked:true},scene=create(toggle);
  const buffer=(w,h)=>{
    const scale=scene.pixelRatio(w,h,1,'low',.85);
    return [Math.floor(w*scale),Math.floor(h*scale)];
  };
  assert.deepEqual(buffer(1280,720),[3840,2160]);
  assert.equal(scene.resolutionMotion,undefined);
  assert.deepEqual(buffer(720,1280),[2160,3840]);
  assert.deepEqual(buffer(390,844),[1774,3840]);
  toggle.checked=false;
  assert.deepEqual(buffer(1280,720),[1280,720]);
  const html=hostedWorld('dream-atlas',readFileSync(new URL('index.html',location),'utf8'));
  assert.ok(html.includes('we("night-setting").hidden=xt!=="night"'));
  assert.ok(html.includes('"night-uhd","fe.night.uhd"'));
});
