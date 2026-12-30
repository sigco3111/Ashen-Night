import type { EnemyDef, EnemyType, Owner, Enemy, World } from './types.ts';
// The swarm '잿떼'. Each machine senses its target, its behaviour picks a heading and its telegraphed
// attacks, a shared integrator moves the body, and separation, obstacles and contact damage run in one pass afterwards.
import { DESTRUCTION, ENEMIES, ENEMY_AI as AI } from '../config/index.ts';
import { dist2 } from '../core/math.ts';
import { explode } from './combat.ts';
import { isBig, restState, setState, spawnEnemy, updateRising } from './enemies/body.ts';
import { bomber, chase, flyer, leaper, mine } from './enemies/fodder.ts';
import { countArtillery, mortar, reaver, spitter, thorn } from './enemies/gunners.ts';
import { boss, charger, giant, spawner } from './enemies/heavies.ts';
import { face, integrate, settle } from './enemies/movement.ts';
import { march, pickTarget, seen, sense, steer } from './enemies/senses.ts';
import { updateStances } from './enemies/stance.ts';
import { keepOn, listen, paceOf, updateTrance } from './enemies/trance.ts';
import { cancelHazards } from './hazards.ts';

export { breakOut, fieldRoom, handful, roomLeft, setState, spawnEnemy, wake, worthNow } from './enemies/body.ts';
export { updateEnemyShots } from './enemies/attacks.ts';
export { restOf } from './enemies/beams.ts';
export { updateHazards } from './enemies/landings.ts';
export { entrance, isWaking, reachOf, stillness } from './enemies/trance.ts';
export { inGround, languageOf, newStance, risen, stampOf, stepStance, sunkOf, updateStances } from './enemies/stance.ts';
export { createVolleys, updateVolleys } from './enemies/volleys.ts';

/** It only stands there and burns. */
const stand = () => false;

// A behaviour returns true when it moved the body itself.
const BEHAVIOUR = {
  mite: chase, beetle: chase, cluster: chase, leaper, spitter, bomber, charger, flyer, reaver, mortar, thorn, mine, furnace: stand, greatfurnace: stand, gland: stand, heap: stand,
  brood: spawner, nest: spawner, greatnest: spawner, mothernest: spawner, colossus: boss, massif: giant,
} as Record<string, (world: World, enemy: Enemy, def: EnemyDef, dt: number) => boolean | void>;

const POPS: Enemy[] = [], SPLIT: Enemy[] = [];

/** Remove an attack's telegraph and return to rest (a stun interrupts a windup, so nothing lands untelegraphed). */
function cancelAttack(world: World, enemy: Enemy, def: EnemyDef) {
  if (enemy.state === restState(def)) return;
  cancelHazards(world, enemy);
  setState(enemy, restState(def));
  enemy.cd = Math.max(enemy.cd, AI.cancelDelay);
}

/** True while stunned (the body only drifts with knockback). A leap in the air still lands. */
function stunned(world: World, enemy: Enemy, def: EnemyDef, dt: number) {
  if (enemy.stun <= 0 || enemy.state === 'leap') return false;
  if (!enemy.stunned) { enemy.stunned = true; cancelAttack(world, enemy, def); }
  enemy.stun -= dt;
  if (enemy.stun <= 0) enemy.stunned = false;
  return true;
}

/** A burrower climbing out of the ground: it stays put (and harmless) until it is out. */
function emerging(enemy: Enemy, def: EnemyDef, dt: number) {
  steer.speed = 0;
  enemy.emerge -= dt;
  if (enemy.emerge <= 0) setState(enemy, restState(def));
}

/** After dawn the giant goes home and the dug-in machines go dark; before it, a base's guard waits for its base to wake. */
const dark = (world: World, enemy: Enemy, def: EnemyDef) => enemy.post || (world.dawn && def.static);

function think(world: World, enemy: Enemy, def: EnemyDef, dt: number) {
  const listens = listen(world, enemy, def, dt);
  enemy.flash = Math.max(0, enemy.flash - dt);
  enemy.atkCd -= dt * enemy.slow; // what slows a machine down also has it strike and shoot less often
  enemy.cd -= dt * enemy.slow;
  enemy.st -= dt;
  enemy.wob += dt;
  enemy.retarget -= dt;
  enemy.bare = Math.max(0, enemy.bare - dt);
  if (enemy.retarget <= 0) pickTarget(world, enemy, def);
  sense(world, enemy);
  steer.x = enemy.abroad ? Math.cos(enemy.facing) : seen.ux; // beyond the border straight on along its way, also after a stun: turned elsewhere it would never come in
  steer.y = enemy.abroad ? Math.sin(enemy.facing) : seen.uy;
  steer.speed = 1;
  let moved: boolean | void = false;
  if (enemy.emerge > 0) emerging(enemy, def, dt);
  else if (stunned(world, enemy, def, dt) || dark(world, enemy, def)) steer.speed = 0;
  else if (listens) keepOn(enemy);
  else if (!march(world, enemy, def)) moved = BEHAVIOUR[enemy.type](world, enemy, def, dt);
  enemy.slow = Math.min(1, enemy.slow + AI.slowRecover * dt);
  if (moved) return;
  steer.speed *= paceOf(enemy);
  if (!def.static) integrate(world, enemy, def, dt);
  if (!listens) face(enemy, def, dt);
}

/** Drop the dead; machines with a death blast pop afterwards (chains ripple one step per link). */
function sweepDead(world: World) {
  const list = world.enemies;
  let written = 0, pops = 0;
  for (let index = 0; index < list.length; index++) {
    const enemy = list[index];
    if (!enemy.dead) list[written++] = enemy;
    else if (!enemy.spent && ENEMIES[enemy.type].deathBlast) POPS[pops++] = enemy;
    else if (!enemy.spent && ENEMIES[enemy.type].splits) SPLIT.push(enemy);
  }
  list.length = written;
  for (let index = 0; index < pops; index++) {
    const enemy = POPS[index], blast = ENEMIES[enemy.type].deathBlast!;
    explode(world, enemy.x, enemy.y, blast.r, blast.damage, { ap: ENEMIES[enemy.type].ap, knock: blast.knock, source: enemy.type, friendly: false, owner: DESTRUCTION.envOwner as Owner });
  }
  POPS.length = 0;
  spill(world);
}

/**
 * What climbs out of a machine that bursts: its `splits`, spread around where it fell, each a little apart so they do not
 * start inside one another.
 */
function spill(world: World) {
  for (const enemy of SPLIT) {
    const split = ENEMIES[enemy.type].splits!;
    for (let index = 0; index < split.count; index++) {
      const angle = (index / split.count) * Math.PI * 2 + enemy.facing, reach = ENEMIES[enemy.type].radius * 0.9;
      spawnEnemy(world, split.type as EnemyType, enemy.x + Math.cos(angle) * reach, enemy.y + Math.sin(angle) * reach);
    }
  }
  SPLIT.length = 0;
}

/** Advance every machine one step. */
export function updateEnemies(world: World, dt: number) {
  updateTrance(world, dt);
  countArtillery(world);
  const list = world.enemies, { player } = world, far2 = AI.far ** 2, turn = (world.turn ^= 1);
  for (let index = 0; index < list.length; index++) {
    const enemy = list[index], def = ENEMIES[enemy.type];
    if (enemy.dead) continue;
    if (enemy.state !== 'move' || isBig(def) || dist2(enemy.x, enemy.y, player.x, player.y) < far2) think(world, enemy, def, dt);
    else if ((enemy.id & 1) === turn) think(world, enemy, def, dt * 2); // the small ones far off on their way: by halves, a step each
  }
  settle(world, dt);
  sweepDead(world);
  updateRising(world, dt);
  updateStances(world, dt);
}
