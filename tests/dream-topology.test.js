import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { findDream, railStops, roadBranches, worlds } from '../site/studio/worlds/dream-atlas/catalog.js';

test('all registered Dream Atlas worlds have launch metadata and local covers', () => {
  assert.equal(new Set(worlds.map(world => world.id)).size, worlds.length);
  for (const world of worlds) {
    for (const field of ['title', 'name', 'description', 'category', 'entrance', 'version', 'status', 'source']) {
      assert.ok(world[field], world.id + ' ' + field);
    }
    assert.equal(world.launch, 'index.html?world=' + world.id);
    assert.ok(existsSync(new URL('../site/studio/worlds/dream-atlas/' + world.cover, import.meta.url)));
    assert.ok(world.dependencies.includes('WebGL 2'));
  }
});

test('every open dream is reachable and reboards via the shared rail stop table', () => {
  const train = findDream('train');
  assert.equal(new Set(railStops).size, railStops.length);
  assert.deepEqual(new Set(train.stations), new Set(railStops));
  for (const world of worlds.filter(world => world.id !== train.id)) {
    assert.ok(railStops.includes(world.id), world.id);
    assert.deepEqual(world.stations, [world.id]);
  }
  for (const branch of roadBranches) {
    assert.equal(new Set(branch.between).size, 2);
    assert.ok(branch.between.every(id => railStops.includes(id)));
  }
});
