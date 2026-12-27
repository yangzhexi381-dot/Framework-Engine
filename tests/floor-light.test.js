import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../site/between/vendor/three.module.min.js';
import { floorObstacles, floorField, lightFloor } from '../site/between/floor-light.js';

test('floor contact includes only visible, permanent solids in world space', () => {
  const room = new T.Group();
  room.visible = false;
  room.position.set(5, 0, -3);
  const seat = new T.Mesh(new T.BoxGeometry(.5, 1, 2), new T.MeshStandardMaterial());
  seat.position.y = .5;
  seat.rotation.y = Math.PI / 2;
  const hidden = new T.Group(), lamp = seat.clone(), door = seat.clone();
  hidden.add(seat.clone());
  hidden.visible = false;
  lamp.position.y = 3;
  room.add(hidden, lamp, door, seat);
  const bounds = floorObstacles(room, door);
  assert.equal(bounds.length, 1);
  assert.deepEqual(bounds[0].min.toArray(), [4, 0, -3.25]);
  assert.deepEqual(bounds[0].max.toArray(), [6, 1, -2.75]);
});

test('open gates stay clear, overlapping legs do not darken twice and only overhead panels reflect', () => {
  const foot = new T.Box3(new T.Vector3(-2, 0, -.5), new T.Vector3(-1, 2, .5));
  const build = solids => floorField([-3, 3, -2, 2], solids,
    [[-1, 1, .2, .2, false], [1, 1, .2, .2]], [0, 0, 4, 3, [[0, 0, .1, 3]]]);
  const map = build([foot]);
  const { width, height, data } = map.image;
  assert.deepEqual(data, build([foot, foot]).image.data);
  assert.equal(map.colorSpace, T.NoColorSpace);
  assert.ok(map.generateMipmaps);
  function sample(x, z, channel) {
    return data[4 * (Math.floor((z + 2) / 4 * height) * width + Math.floor((x + 3) / 6 * width)) + channel];
  }
  assert.ok(sample(-1.5, 0, 0) < sample(-.9, 0, 0));
  assert.equal(sample(0, 0, 0), 255);
  assert.ok(sample(-1, 1, 1) > 200);
  assert.equal(sample(-1, 1, 3), 0);
  assert.equal(sample(1, 1, 3), 255);
  assert.equal(sample(0, 0, 2), 0);
  assert.equal(sample(.6, 0, 2), 255);
  assert.equal(sample(2.7, 0, 2), 0);
});

test('interior and wet street shaders retain live sky and lamp colours', () => {
  const bounds = [-4, 4, -4, 0], field = floorField(bounds, [], []);
  const sky = new T.Color(), lamp = new T.Color();
  for (const material of [new T.MeshStandardMaterial(), new T.MeshPhongMaterial()]) {
    const key = material.isMeshPhongMaterial ? 'phong' : 'standard';
    const shader = { uniforms: {}, fragmentShader: T.ShaderLib[key].fragmentShader };
    lightFloor({ material }, bounds, field, sky, lamp, 3.8, 7);
    material.onBeforeCompile(shader);
    assert.match(shader.fragmentShader, /reflectedLight.indirectSpecular \+= \(floorLamp/);
    assert.equal(shader.uniforms.floorLamp.value, lamp);
    assert.equal(shader.uniforms.floorSky.value, sky);
    assert.equal(shader.uniforms.floorField.value, field);
    assert.deepEqual(shader.uniforms.floorExtent.value.toArray(), [-4, -4, 1 / 8, 1 / 4]);
  }
});
