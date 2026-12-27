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
  assert.deepEqual(resize(2560, 1440), [T.HalfFloatType, 0]);
  assert.deepEqual(resize(3840, 2160), [T.UnsignedByteType, 0]);
  assert.deepEqual(resize(3840, 2160, 'high', true), [T.HalfFloatType, 0]);
  assert.deepEqual(setup({ memory: 4 }).resize(1280, 720), [T.UnsignedByteType, 0]);
  for (const unsupported of [1, 3]) {
    assert.deepEqual(setup({ unsupported }).resize(1280, 720), [T.HalfFloatType, 0]);
  }
  assert.deepEqual(setup({ floating: false }).resize(1280, 720), [T.UnsignedByteType, 4]);
  assert.deepEqual(setup({ floating: false, unsupported: 2 }).resize(1280, 720), [T.UnsignedByteType, 0]);
});

test('downscaling a slow frame cannot promote it to 4x MSAA or HDR',()=>{
  let now=0;
  const window={};window.parent=window;
  const env={window,navigator:{deviceMemory:8},location:{search:''},URLSearchParams,
    performance:{now:()=>now},devicePixelRatio:1};
  runInNewContext(readFileSync(new URL('../site/cinema.js',import.meta.url),'utf8'),env);
  runInNewContext(script,env);
  for(const [w,h,type] of [[2160,1200,T.HalfFloatType],[3360,1920,T.UnsignedByteType]]){
    const renderer={capabilities:{maxTextureSize:8192},getContext:()=>({
      MAX_VIEWPORT_DIMS:1,getParameter:k=>k===1?[8192,8192]:8192,
      getExtension:key=>key==='EXT_color_buffer_float',getInternalformatParameter:()=>[4]
    })};
    const target=new T.WebGLRenderTarget(1,1),scene=new T.Scene();
    const resize=()=>{
      const ratio=window.feCinema.ratio(renderer,w,h,1);
      const size={x:Math.floor(w*ratio),y:Math.floor(h*ratio)};
      window.feAtlasOptics.resize(T,renderer,target,size,'high',false);
      assert.equal(target.samples,0);
      assert.equal(target.texture.type,type);
    };
    resize();
    for(let i=0;i<=36;i++){
      now+=42;
      window.feCinema.finish(T,renderer,scene,'fields',resize);
    }
    assert.equal(target.width,Math.floor(w*.85));
    target.dispose();
  }
});
