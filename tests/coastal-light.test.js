import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { Script } from 'node:vm';
import { hostedWorld } from '../scripts/hosted-atlas.mjs';
import { cinemaPage } from '../scripts/hosted-cinema.mjs';

const read = (id, name) => readFileSync(new URL(`../site/studio/worlds/${id}/${name}.html`, import.meta.url), 'utf8');

// Test the shipped fragment, after the art, passage and cinema hooks have all run.
function fragment(id, anchor, signature) {
  const source = read(id, 'index');
  const html = cinemaPage(id, hostedWorld(id, source));
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  const runtime = scripts.find(([, body]) => body.includes(anchor))?.[1];
  assert.ok(runtime, id);
  new Script(runtime);
  const extract = text => {
    const start = text.indexOf(anchor);
    const end = text.indexOf('#include <tonemapping_fragment>', start);
    assert.ok(start >= 0 && end > start);
    return text.slice(start, end);
  };
  const original = extract(source);
  const result = extract(runtime);
  const reads = shader => shader.match(/texture2D\(\w+/g);
  assert.deepEqual(reads(result), reads(original), 'preserve the sampler budget');
  assert.doesNotMatch(original, signature);
  assert.doesNotMatch(cinemaPage(id, read(id, 'legacy')), signature);
  assert.match(result, signature);
  return result;
}

test('Last Summer resolves waves before shading and keeps the single planar reflection', () => {
  const ocean = fragment('last-summer', 'uniform vec3 seaColor,shoalColor,mistColor;', /rippleCoverage/);
  const footprint = ocean.indexOf('fwidth(fineA)');
  assert.ok(footprint > 0 && footprint < ocean.indexOf('vec3 normal=normalize'));
  assert.match(ocean, /transmitted=coast\*day\*\(1\.-rain\)/);
  assert.match(ocean, /if\(reflectionStrength>\.001/);
  assert.equal(ocean.match(/texture2D\(reflectionMap/g).length, 1);
  assert.doesNotMatch(ocean, /pow\(\(shoreDistance/);
});

test('02:17 computes the footprint ahead of divergent roads and guards all reflection taps', () => {
  const ground = fragment('two-seventeen', 'uniform sampler2D tDiffuse;uniform float wet,', /float feBand\(/);
  const footprint = ground.indexOf('fwidth(p)');
  assert.ok(footprint > 0 && footprint < ground.indexOf('if(road)'));
  const mirror = ground.match(/if\(reflection>\.5[\s\S]+?\}/)?.[0];
  assert.ok(mirror);
  assert.equal(mirror.match(/texture2D\(tDiffuse/g).length, 3);
  assert.match(mirror, /r\*=fade/);
});
