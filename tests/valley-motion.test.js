import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

const window = {};
const source = readFileSync(new URL('../site/studio/worlds/dream-atlas/valley.js', import.meta.url), 'utf8');
runInNewContext(source, { window, performance: { now: () => 0 } });

for (const density of [.48, .72, 1]) {
  test('Lake stays reflected from the first moving frame at density ' + density, () => {
    const uniforms = {}, scene = { userData: {} };
    const water = { visible: true, material: { uniforms, fragmentShader: '', addEventListener() {} } };
    class Target { texture = {} }
    const camera = {
      position: { x: 23, y: 5, z: 32 }, rotation: { x: 0, y: 0, z: 0 },
      fov: 65, aspect: .5, far: 395, zoom: 1,
      clone() {
        return {
          position: { set(x,y,z) { Object.assign(this,{x,y,z}); } },
          rotation: { set(x,y,z) { Object.assign(this,{x,y,z}); } },
          layers: { disable() {} }, projectionMatrix: { copy() {} }, projectionMatrixInverse: { copy() {} }
        };
      }
    };
    let passes = 0, active = null;
    const renderer = {
      domElement: { width: 390, height: 844 }, shadowMap: { autoUpdate: true },
      getRenderTarget: () => active, setRenderTarget(t) { active = t; },
      render(world, mirror) {
        passes++;
        assert.equal(world, scene);
        assert.equal(water.visible, false);
        assert.equal(mirror.position.x, camera.position.x);
        assert.equal(mirror.position.y, -.88 - camera.position.y);
        assert.equal(mirror.rotation.y, camera.rotation.y);
        assert.equal(mirror.rotation.x, -camera.rotation.x);
      }
    };
    window.atlasValley.lake(scene, water, -.44, Target, density);
    function draw() {
      scene.userData.drawLake(renderer, camera);
      assert.equal(uniforms.bankVisible.value, 1);
      assert.equal(water.visible, true);
      assert.equal(active, null);
      assert.equal(renderer.shadowMap.autoUpdate, true);
    }
    draw();
    for (let i=1; i<=60; i++) {
      camera.position.z -= .12;
      camera.rotation.y = .28*Math.sin(i/12);
      camera.rotation.x = -.2*i/60;
      draw();
    }
    assert.equal(passes, 61);
    draw();
    assert.equal(passes, 61);
    camera.rotation.y += .05;
    draw();
    assert.equal(passes, 62);
  });
}
