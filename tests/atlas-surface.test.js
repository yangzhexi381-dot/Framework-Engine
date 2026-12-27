import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import * as T from '../site/between/vendor/three.module.min.js';
import { hostedWorld } from '../scripts/hosted-atlas.mjs';
import { cinemaPage } from '../scripts/hosted-cinema.mjs';

const read = name => readFileSync(new URL('../site/studio/worlds/dream-atlas/' + name, import.meta.url), 'utf8');
const window = {};
runInNewContext(read('atlas-surfaces.js'), { window, Math });
const { create, layers } = window.feAtlasSurfaces;

test('Atlas floor joints are recessed and rough, and share UVs with the wood grain', () => {
  const map = create(T, 'floor', 7, 8, 'medium');
  const { bumpMap, roughnessMap } = layers(map);
  assert.equal(map.colorSpace, T.SRGBColorSpace);
  assert.equal(bumpMap.colorSpace, T.NoColorSpace);
  assert.equal(bumpMap.format, T.RGFormat);
  assert.equal(bumpMap, roughnessMap);
  for (const texture of [map, bumpMap]) {
    assert.deepEqual(texture.repeat.toArray(), [7, 8]);
    assert.equal(texture.wrapS, T.RepeatWrapping);
    assert.equal(texture.wrapT, T.RepeatWrapping);
    assert.equal(texture.minFilter, T.LinearMipmapLinearFilter);
    assert.ok(texture.generateMipmaps);
  }
  const { width, data } = bumpMap.image;
  const mean = (row, channel) => {
    let total = 0;
    for (let x = 0; x < width; x++) total += data[2 * (row * width + x) + channel];
    return total / width;
  };
  // First 32-texel board, sampling the recessed edge and the centre line.
  assert.ok(mean(27, 0) < mean(12, 0));
  assert.ok(mean(27, 1) > mean(12, 1));
});

test('Atlas keeps the avenue texel density square and mobile tiles albedo-only', () => {
  for (const [kind, width, x, y] of [['asphalt', 8.8, 3, 9], ['concrete', 2.2, 4, 8]]) {
    const map = create(T, kind, x, y, 'low');
    assert.equal(map.image.width, 128);
    assert.equal(layers(map), undefined);
    assert.ok(Math.abs(width / map.repeat.x - 107 / map.repeat.y) < .05);
    assert.deepEqual(map.image.data, create(T, kind, x, y, 'low').image.data);
  }
});

// Stop immediately before WebGL boot. Run the actual bundled constructors,
// including their nested factories and resource sharing, with inert 2D paint.
function build(search = '') {
  const html = cinemaPage('dream-atlas', hostedWorld('dream-atlas', read('index.html')));
  const start = html.indexOf('<script>/* Three.js MIT License');
  const end = html.indexOf('try{Ft=new Dl', start);
  const surfaces = html.indexOf('./atlas-surfaces.js?v=2');
  assert.ok(surfaces > 0 && start > surfaces && end > start);
  const paint = new Proxy({}, { get: () => () => paint });
  const context = {
    window, Math, performance, AbortController, URLSearchParams,
    location: { search }, matchMedia: () => ({ matches: false }),
    document: { createElement: () => ({ getContext: () => paint }) }
  };
  return runInNewContext(html.slice(start + '<script>'.length, end) + `
    return id => {
      const scene = new Cu.Scene();
      Si[id].build(Cu, scene, Uu[ds]);
      const materials = new Set();
      scene.traverse(o => { if (o.material?.map) materials.add(o.material) });
      return [...materials];
    };
  })();`, context);
}

test('the hosted train shares its veneer and the school uses distinct desk and floor surfaces', () => {
  const sceneMaterials = build();
  const atlas = materials => [...materials].filter(m => m.map.name.startsWith('FE Archive Materials / '));
  const train = atlas(sceneMaterials('train'));
  assert.equal(train.length, 3);
  assert.ok(train.every(m => m.map === train[0].map && m.bumpMap && m.bumpMap === m.roughnessMap));
  const school = atlas(sceneMaterials('school'));
  assert.deepEqual(school.map(m => m.map.name.split(' / ')[1]).sort(), ['floor', 'plaster', 'wornOak']);
  assert.ok(school.every(m => m.bumpMap && m.roughnessMap));
  const floor = school.find(m => m.map.name.endsWith('/ floor'));
  const { width, data } = floor.aoMap.image;
  assert.equal(floor.aoMap.format, T.RedFormat);
  assert.deepEqual([...floor.aoMap.repeat.toArray()], [1, 1]);
  const visibility = (x, z) => data[Math.floor((8 - z) / 15 * width) * width + Math.floor((x + 6.25) / 12.5 * width)];
  assert.ok(visibility(.53, -3.34 + .26) < visibility(0, -3.34), 'front desk leg touches the floor');
  assert.ok(visibility(0, -3.34) < visibility(.95, 5.9), 'aisle is brighter than under the desk');
  assert.equal(atlas(build('?art=depth')('school')).some(m => m.aoMap), false);
  assert.equal(atlas(build('?materials=classic')('school')).length, 0);
});

test('Last Day plaster uses tiered world-scale PBR layers instead of one stretched wall stamp', () => {
  const { worldFacade } = window.feAtlasSurfaces;
  for (const [tier, size] of [['low',512],['medium',1024],['high',2048]]) {
    const map=create(T,'warmWall',1,1,tier);
    const {bumpMap,roughnessMap}=layers(map);
    assert.equal(map.image.width,size);
    assert.equal(bumpMap.image.width,size);
    assert.equal(bumpMap,roughnessMap);
    assert.equal(bumpMap.colorSpace,T.NoColorSpace);
    assert.equal(map.minFilter,T.LinearMipmapLinearFilter);
    const m=worldFacade(T,'#e2c6a4',map);
    assert.ok(m.isMeshStandardMaterial);
    assert.equal(m.map,map);
    assert.equal(m.bumpMap,bumpMap);
    assert.equal(m.roughnessMap,roughnessMap);
    const shader={vertexShader:'#include <uv_vertex>',fragmentShader:'#include <color_fragment>'};
    m.onBeforeCompile(shader);
    assert.ok(shader.vertexShader.includes('plasterBasis*instanceMatrix'));
    for(const name of ['vMapUv','vBumpMapUv','vRoughnessMapUv']) assert.ok(shader.vertexShader.includes(name+'=plasterST'));
    assert.ok(shader.fragmentShader.includes('plasterWear'));
    m.dispose();map.dispose();bumpMap.dispose();
  }
  const hosted=hostedWorld('dream-atlas',read('index.html'));
  assert.ok(hosted.includes('day&&B?.userData?.feLastDayPlaster?feTiles.worldFacade'));
  assert.ok(hosted.includes('if(day)te.userData.feLastDayPlaster=true'));
});
