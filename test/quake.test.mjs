// The quake strike: nothing is hurt, but what stands in its circle is thrown down and slow to rise.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { STRIKES } from '../src/config/index.ts';
import { createWorld, stepWorld, emptyInput } from '../src/sim/world.ts';
import { spawnEnemy } from '../src/sim/enemies.ts';
import { launchStrike } from '../src/sim/calls.ts';

const DT = 1 / 60;
const settle = (world, seconds) => { for (let t = 0; t < seconds; t += DT) stepWorld(world, emptyInput(), DT); };

test('the quake throws down what stands in it and hurts none of it', () => {
  const world = createWorld('skirmish', { seed: 3, loadout: ['quake'] });
  settle(world, 3); // the mech lands first: its drop is a blow of its own
  world.allies.length = 0; // and nobody of the player's side is about to shoot what stands there
  const x = world.player.x + 300, y = world.player.y + 120;
  const near = spawnEnemy(world, 'beetle', x, y), far = spawnEnemy(world, 'beetle', x + STRIKES.quake.radius * 3, y);
  const hp = near.hp;
  launchStrike(world, 'quake', x, y);
  settle(world, STRIKES.quake.delay + 1);
  assert.equal(near.hp, hp, 'it takes nothing');
  assert.ok(near.stun > 0, 'but it does not stand up');
  assert.equal(far.stun, 0, 'and what is outside the circle is left alone');
});
