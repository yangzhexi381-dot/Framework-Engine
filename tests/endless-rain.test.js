import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from '../site/between/vendor/three.module.min.js';
import { studio } from '../site/between/endless/art.js?v=materials3';
import { alley, reflector } from '../site/between/endless/rain.js?v=materials3';

test('both road modes keep the same trees and lamp groups in overlapping world slots', t => {
  // Exercise the actual Three geometry and material factory without rasterizing.
  const ctx = {
    scale() {}, fillRect() {}, putImageData() {},
    createRadialGradient: () => ({ addColorStop() {} }),
  };
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) };
  globalThis.ImageData = class {};
  t.after(() => { delete globalThis.document; delete globalThis.ImageData; });

  for (const connected of [false, true]) {
    const scene = new T.Scene();
    scene.fog = new T.Fog(0, 8, 86);
    const kit = studio(scene, false, { sky: new T.Texture() });
    kit.connected = connected;
    const draw = alley(kit, true);
    const groups = scene.children.filter(o => o.isGroup);
    assert.equal(groups.length, 20);
    const stone = groups.map(g => g.children.find(o => o.material?.roughnessMap).material);
    assert.equal(new Set(stone.map(m => m.map)).size, 1);
    assert.equal(new Set(stone.map(m => m.roughnessMap)).size, 1);
    const camera = new T.PerspectiveCamera();
    function positions(z) {
      camera.position.z = z;
      draw(camera);
      const slots = new Map(groups.map(g => [g.position.z, g]));
      assert.equal(slots.size, 20);
      return slots;
    }
    const before = positions(-137.99);
    const after = positions(-138.01);
    assert.equal(after.get(-243), before.get(-43));
    for (let z = -53; z >= -233; z -= 10) assert.equal(after.get(z), before.get(z));
    const far = positions(-2138.01);
    for (const [z, group] of after) assert.equal(far.get(z - 2000), group);
    const back = positions(-137.99);
    for (const [z, group] of before) assert.equal(back.get(z), group);

    let releases = 0;
    stone[0].roughnessMap.addEventListener('dispose', () => releases++);
    for (const material of stone) material.dispose();
    assert.equal(releases, 1);
  }
});

test('rain reflection keeps a single mirrored draw and follows portrait and landscape framing', () => {
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(68, .5);
  camera.position.set(0, 1.57, -21);
  camera.rotation.set(-.18, .42, 0, 'YXZ');
  const sizes = [];
  let target;
  const renderer = {
    setRenderTarget(value) { target = value; },
    render(world, mirror) {
      assert.equal(world, scene);
      assert.equal(scene.children[0].visible, false);
      assert.equal(mirror.position.y, -1.57);
      assert.ok(Math.abs(mirror.rotation.x - .18) < 1e-6);
      sizes.push([target.width, target.height]);
    },
  };
  const water = reflector({ scene, texture: () => new T.Texture(), high: false }, renderer, camera);
  water.update(.25);
  camera.aspect = 2;
  camera.updateProjectionMatrix();
  water.update(.5);
  const floor = scene.children[0];
  assert.equal(floor.visible, true);
  assert.equal(target, null);
  assert.equal(floor.material.uniforms.time.value, .5);
  assert.deepEqual(sizes, [[160, 320], [320, 160]]);
  water.dispose();
});
