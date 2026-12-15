import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync, existsSync } from 'node:fs';
import { publicDreams, edges, locationFrom, outgoing, passage, rooms, spaces, validPose } from '../site/between/network.js';

const apps = JSON.parse(readFileSync(new URL('../portal/apps.json', import.meta.url))).apps;

test('open spaces and destinations are registered, reachable and have a return strategy', () => {
  const reachable = new Set(['threshold']);
  const queue = ['threshold'];
  while (queue.length) {
    for (const edge of outgoing(queue.shift())) {
      assert.ok(spaces[edge.to]);
      assert.ok(spaces[edge.returnTo]?.floor);
      assert.ok(edge.transition);
      if (reachable.has(edge.to)) continue;
      reachable.add(edge.to);
      queue.push(edge.to);
    }
  }
  assert.equal(reachable.size, Object.values(spaces).filter(s=>!s.anomaly).length);
  for (const edge of edges.filter(edge => edge.mode === 'walk')) {
    const reverse = outgoing(edge.to, true).find(other => other.to === edge.from);
    assert.deepEqual(reverse?.gate, edge.gate);
  }
  for (const space of Object.values(spaces)) {
    if (space.app) assert.ok(apps.some(app => app.id === space.app));
    if (space.href) assert.ok(existsSync(new URL(space.href, new URL('../site/', import.meta.url))));
  }
});

test('crossing from either direction uses the door centre and respects the wall', () => {
  for (const { from, to, gate } of edges.filter(edge => edge.mode === 'walk')) {
    const [x, z] = spaces[from].arrival;
    const { axis, position, span: [min, max] } = gate;
    const center = (min + max) / 2;
    const side = Math.sign((axis === 'x' ? x : z) - position);
    const a = position + 0.1 * side;
    const b = position - 0.1 * side;
    const path = axis === 'x' ? [a, center, b, center] : [center, a, center, b];
    const jamb = axis === 'x' ? [a, max - 0.01, b, max - 0.01] : [max - 0.01, a, max - 0.01, b];
    assert.equal(passage(from, ...path,.24,true), to);
    assert.equal(passage(from, ...jamb), null);
  }
});

test('only open rooms can restore positions, and malformed state falls back', () => {
  for (const [room, space] of rooms) {
    assert.equal(locationFrom(`#space=${room}`), room);
    assert.ok(validPose(room, space.arrival));
  }
  for (const hash of ['#space=constructor', '#space=train', '#space=campus', '#worlds', '']) {
    assert.equal(locationFrom(hash), null);
  }
  for (const pose of [null, [], [300, 2, 0], [0, 0, Infinity], ['0', 1, 2]]) {
    assert.ok(!validPose('threshold', pose));
  }
});

test('public Atlas shortcuts retain the original train, platform and return contracts', () => {
  for (const world of publicDreams) {
    assert.ok(spaces[world.id].href.endsWith('/' + world.launch));
    if (world.id === 'train') continue;
    assert.ok(outgoing('train').some(edge => edge.to === world.id));
    assert.ok(outgoing(world.id).some(edge => edge.to === 'train' && edge.returnTo === 'station'));
  }
  assert.equal(Object.hasOwn(spaces, 'school'), false);
});

test('joystick ignores drift, eases into diagonals and clamps speed outside the pad', async () => {
  const { stickVector } = await import('../site/between/joystick.js');
  assert.deepEqual(stickVector(4, 4, 34), { right: 0, forward: 0, label: '' });
  const straight = stickVector(5, -32, 34);
  assert.ok(Math.abs(straight.right) < 1e-8 && straight.forward > .9);
  assert.equal(straight.label, '前进');
  const slow = stickVector(0, 12, 34);
  assert.ok(slow.forward < 0 && slow.forward > -.3);
  for (const side of [-1, 1]) {
    for (const up of [-1, 1]) {
      const { right, forward } = stickVector(95 * side, -95 * up, 34);
      assert.ok(Math.abs(Math.hypot(right, forward) - 1) < 1e-8);
      assert.ok(Math.abs(right * side - forward * up) < 1e-8);
      assert.equal(Math.sign(right), side);
    }
  }
});

test('the two WBS worlds retain their own runner and bidirectional rail connections', () => {
  for (const id of ['last-summer', 'two-seventeen']) {
    assert.equal(spaces[id].app, id);
    assert.ok(outgoing('worlds').some(edge => edge.to === id));
    assert.ok(outgoing('train').some(edge => edge.to === id));
    assert.ok(outgoing(id).some(edge => edge.to === 'train'));
  }
});

test('west street is walkable along its full centre line, with no shortcut through the station wall', () => {
  let room = 'station';
  for (let step = 0; step < 380; step++) {
    const x = -step / 10;
    room = passage(room, x, -15.5, x - .1, -15.5);
    assert.ok(room);
  }
  assert.equal(room, 'west');
  assert.equal(passage('station', -4.9, -19, -5.1, -19), null);
  assert.equal(passage('west', -39, -15.5, -40, -15.5), null);
  assert.equal(locationFrom('#space=west'), 'west');
});

test('the atrium spiral retains its rise, landing, and impassable core', async () => {
  const { surfaceAt } = await import('../site/between/architecture.js');
  assert.equal(surfaceAt(-4.9, 2), null);
  let last = 0;
  for (let i = 0; i < 120; i++) {
    const angle = i * .05;
    const y = surfaceAt(-4.9 + 2 * Math.cos(angle), 2 + 2 * Math.sin(angle));
    assert.ok(y >= last && y - last <= .161);
    last = y;
  }
  assert.equal(last, 3.52);
});

test('Central Station hands off to Valley Platform before Lightbound', () => {
  assert.deepEqual(outgoing('station').filter(edge => ['train', 'valley'].includes(edge.to)).map(edge => edge.to), ['valley']);
  assert.match(spaces.valley.href, /gallery\.html$/);
  assert.ok(outgoing('valley').some(edge => edge.to === 'train'));
  assert.ok(outgoing('valley').some(edge => edge.to === 'station'));
});
