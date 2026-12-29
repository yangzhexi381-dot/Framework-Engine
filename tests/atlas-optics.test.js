import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import * as T from '../site/between/vendor/three.module.min.js';

const script = readFileSync(new URL('../site/studio/worlds/dream-atlas/optics.js', import.meta.url), 'utf8');

function setup({ memory = 8, floating = true, unsupported } = {}) {
  const window = {};
  runInNewContext(script, { window, navigator: { deviceMemory: memory } });
  const gl = {
    RGBA16F: 1, RGBA8: 2, DEPTH_COMPONENT24: 3,
    getExtension: key => floating && key === 'EXT_color_buffer_float',
    getInternalformatParameter: (_, format) => new Int32Array(format === unsupported ? [2] : [4, 2])
  };
  const target = new T.WebGLRenderTarget(1, 1);
  const renderer = { getContext: () => gl };
  return { target, resize(x, y, quality = 'high', uhd = false) {
    window.feAtlasOptics.resize(T, renderer, target, { x, y }, quality, uhd);
    return [target.texture.type, target.samples];
  }};
}

test('Atlas reallocates a changed framebuffer once, preserving the old attachments until disposal', () => {
  const { target, resize } = setup();
  const disposed = [];
  assert.deepEqual(resize(1920, 1080), [T.HalfFloatType, 4]);
  target.addEventListener('dispose', () => disposed.push([target.texture.type, target.samples]));
  resize(1920, 1080);
  assert.deepEqual(disposed, []);
  assert.deepEqual(resize(1920, 1080, 'medium'), [T.HalfFloatType, 0]);
  assert.deepEqual(resize(1920, 1080, 'low'), [T.UnsignedByteType, 0]);
  assert.deepEqual(resize(1280, 720), [T.HalfFloatType, 4]);
  assert.deepEqual(disposed, [[T.HalfFloatType, 4], [T.HalfFloatType, 0], [T.UnsignedByteType, 0]]);
});

test('Atlas respects colour and depth sample counts and the automatic memory budget', () => {
  const { resize } = setup();
  assert.deepEqual(resize(2560, 1440), [T.HalfFloatType, 2]);
  assert.deepEqual(resize(3840, 2160), [T.UnsignedByteType, 0]);
  assert.deepEqual(resize(3840, 2160, 'high', true), [T.HalfFloatType, 0]);
  assert.deepEqual(setup({ memory: 4 }).resize(1280, 720), [T.UnsignedByteType, 0]);
  for (const unsupported of [1, 3]) {
    assert.deepEqual(setup({ unsupported }).resize(1280, 720), [T.HalfFloatType, 2]);
  }
  assert.deepEqual(setup({ floating: false }).resize(1280, 720), [T.UnsignedByteType, 4]);
  assert.deepEqual(setup({ floating: false, unsupported: 2 }).resize(1280, 720), [T.UnsignedByteType, 2]);
});

// Peak multisample attachment allocation is bounded, including unusual aspect ratios.
test('2x geometric antialiasing extends to QHD within the old sample budget', () => {
  const { resize } = setup();
  assert.deepEqual(resize(2400, 1750), [T.HalfFloatType, 2]);
  assert.deepEqual(resize(2401, 1750), [T.HalfFloatType, 0]);
  assert.deepEqual(resize(2560, 1440, 'medium'), [T.HalfFloatType, 0]);
  assert.deepEqual(resize(2560, 1440, 'high', true), [T.HalfFloatType, 2]);
});
