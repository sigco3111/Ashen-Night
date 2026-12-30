// What climbs out of a machine that bursts: the `splits` of its type, once, where it fell.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ENEMIES } from '../src/config/index.ts';
import { createWorld, stepWorld, emptyInput } from '../src/sim/world.ts';
import { spawnEnemy } from '../src/sim/enemies.ts';

const DT = 1 / 60;
const count = (world, type) => world.enemies.filter((enemy) => enemy.type === type && !enemy.dead).length;

test('a machine that bursts leaves its splits behind, once, around where it fell', () => {
  const world = createWorld('skirmish', { seed: 3 });
  const split = ENEMIES.cluster.splits;
  assert.ok(split && split.count > 0, 'the cluster bursts into something');
  const x = world.player.x + 420, y = world.player.y + 60, before = count(world, split.type);
  const cluster = spawnEnemy(world, 'cluster', x, y);
  cluster.dead = true; // shot dead
  stepWorld(world, emptyInput(), DT);
  assert.equal(count(world, split.type) - before, split.count, 'they came out');
  const born = world.enemies.filter((enemy) => enemy.type === split.type && Math.hypot(enemy.x - x, enemy.y - y) < ENEMIES.cluster.radius * 2);
  assert.equal(born.length, split.count, 'all of them where it fell');
  stepWorld(world, emptyInput(), DT * 4);
  assert.equal(count(world, split.type) - before, split.count, 'and only once');
});

test('every machine that splits names a type that exists', () => {
  for (const [type, def] of Object.entries(ENEMIES)) {
    if (!def.splits) continue;
    assert.ok(ENEMIES[def.splits.type], `${type} splits into ${def.splits.type}`);
    assert.ok(def.splits.count >= 1, `${type} leaves at least one`);
  }
});
