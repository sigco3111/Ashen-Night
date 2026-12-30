import * as pigment from '../../theme/effects.ts';
import type { Catalog, Tuning } from '../records.ts';
// The swarm '잿떼': feral self-replicating mining machines. Enemy types and swarm AI tuning.
// Shared keys: name, radius, height (3D size), hp, speed, damage (contact), mass, salvage (parts, added up over the night), color (emissive accent),
// body (hull colour), flying?, static? (what cannot walk sees as far as it reaches), flat? (nothing is pushed aside by it),
// sight? (ENEMY_AI.sight for this type), boss?, strides? (tall enough to step over cover: ignores obstacles and the flow field),
// turnRate? (rad/s; the body moves along its facing, so it can be flanked),
// facesTarget? (turret-like: the facing tracks the target at turnRate while the body moves freely),
// armor: level of its shell (config/combat/armor.ts), which every blast and field meets, and every shot that finds no softer part:
// plate? {arc, band: [lo, hi] (fraction of body height)}: the shell covers only this band within ±arc of the front, the rest is
// of level `soft`; unaimed shots have no height and meet the shell from anywhere in the arc,
// most? the largest share of the player's full armour that one attack of it takes, all of its hits together (sim/hazards.ts).
// weak? {band, side 'front'|'back'|'any', armor}: an aimed shot landing in the band, from that side (within
// ENEMY_AI.weakArc), meets this level instead and does ARMOR.weak times its damage; the model glows there. lit, in place of a band: whatever glows on the model is its weak spot, and nothing else.
// hull? [crown, rim]: only of large machines: how high it stands over its middle and over its edge (shares of `height`). What falls on one
// bursts up there and not on the ground under it (sim/hull.ts); past the small ones a shell goes on to the ground.
// An aimed shot meets such a machine, unless it has a plate, in the shape it is drawn with (sim/combat/shapes.ts).
// Every area attack is telegraphed for at least FAIRNESS.minTelegraph (addHazard enforces it).
//
// Scale (1 sim unit = 10 cm). The player mech is 5.2 m wide and ~6 m tall (radius 26, eye 44); a person is 1.8 m.
// Sizes are chosen for how they read from the cockpit: fodder reaches the mech's thigh, the bruisers its
// shoulder, the charger looks it in the eye and the colossus towers over the town. Radius = half the footprint.
//   type      what it is               real size (footprint × height)   radius  height
//   bomber    walking bomb             2.4 m × 1.6 m                       12      16
//   mite      fodder, by the hundred   2.6 m × 1.9 m                       13      19
//   leaper    pouncer                  3.0 m × 2.4 m                       15      24
//   flyer     diver, 3.2 m wings       3.2 m × 1.0 m (flies 5–11 m up)    16      10
//   spitter   spits from afar          3.8 m × 3.8 m                       19      38
//   beetle    armoured bruiser         4.8 m × 3.2 m                       24      32
//   charger   ram                      6.8 m × 5.4 m                       34      54
//   reaver    sniper on stilts         5.2 m × 14 m                        26     140
//   mortar    dug-in artillery         8.4 m × 6 m                         42      60
//   brood     walking hive             11 m × 8 m                          55      80
//   nest      hive mound               18 m × 11 m                         90     110
//   colossus  boss                     29 m × 37 m                        145     370
//   massif    walking mountain         66 m × 135 m                       330    1350
// Fodder stays under 2.6 m so hordes still pour through 15 m streets six abreast. Only the mortar, brood, nest and
// colossus reach ENEMY_AI.bigRadius (tested directly, outside the spatial grid), and few of them are ever alive.
import { T, worded } from '../../text/index.ts';

const DEG = Math.PI / 180;

const enemiesData = worded({
  mite: {
    radius: 13, height: 19, hp: 12, armor: 0, speed: 155, damage: 8, mass: 0.5, salvage: 0.02,
    color: pigment.orange749, body: pigment.clay325,
    weave: { amp: 0.45, freq: 3.2 }, // sideways skitter so a swarm reads as a swarm
    weak: { band: [0.5, 1], side: 'front', armor: 0 }, // the glowing sensor head
  },
  leaper: {
    radius: 15, height: 24, hp: 70, armor: 1, speed: 135, damage: 10, mass: 1.2, salvage: 0.12,
    color: pigment.flame695, body: pigment.clay320,
    stalkRange: 320, orbit: 3, cooldown: [2.5, 4.2], // circles at range (sideways weight) before pouncing
    windup: 0.5, air: 0.6, apex: 110, maxLeap: 380, lead: 0.35, // landing circle shows for windup + air
    splash: 78, leapDamage: 45, knock: 300, recover: 1.1, recoverSpeed: 0.15, // s it needs after landing, share of its speed meanwhile
    weak: { band: [0.45, 0.9], side: 'front', armor: 0 },
  },
  beetle: {
    radius: 24, height: 32, hp: 180, armor: 4, speed: 80, damage: 18, mass: 3, salvage: 0.18,
    color: pigment.amber818, body: pigment.clay388,
    turnRate: 1.5, plate: { arc: 105 * DEG, band: [0.25, 1.5] }, soft: 2, // the carapace turns gunfire from everywhere but behind: rockets, its feet or its back
    weak: { band: [0.3, 0.9], side: 'back', armor: 0 }, // soft abdomen behind the shell
  },
  spitter: {
    radius: 19, height: 38, hp: 60, armor: 1, speed: 92, damage: 0, mass: 1.4, salvage: 0.15,
    color: pigment.red715, body: pigment.mauve337, facesTarget: true, turnRate: 4,
    range: 480, keep: 340, reload: 3.6, vary: [0.8, 1.2], holdSpeed: 0.2, // vary: × reload, by chance; holdSpeed: share of its speed between keep and range
    flight: 1.15, lead: 0.5, splash: 78, shotDamage: 55, fireAnim: 0.35,
    weak: { band: [0.55, 0.95], side: 'any', armor: 0 }, // the bloated acid sac on its back
    // lobs over buildings: some spitters hide behind cover that stands between them and their target
    // (vary: × every, by chance; within: such a spot lies inside this share of its range; giveUp: past this many ranges it comes out)
    cover: { chance: 0.6, every: 2.5, vary: [0.8, 1.2], search: 260, gap: 6, minHeight: 30, arrive: 14, within: 0.92, giveUp: 1.4 },
  },
  bomber: {
    radius: 12, height: 16, hp: 30, armor: 0, speed: 175, damage: 0, mass: 0.8, salvage: 0.06,
    color: pigment.gold909, body: pigment.stone313,
    fuseRange: 66, fuse: 1.0, // stops and glows; the blast circle shows for the whole fuse
    ap: 3, // of both blasts, to its own kind
    blast: { r: 105, damage: 90, enemyDamage: 140, knock: 420 },
    deathBlast: { r: 62, damage: 60, knock: 300 }, // shot before the fuse: pops, hurting only the swarm
    weak: { band: [0.3, 1], side: 'any', armor: 0 },
  },
  charger: {
    radius: 34, height: 54, hull: [0.98, 0.6], hp: 380, armor: 4, speed: 86, damage: 24, mass: 5, salvage: 0.5,
    color: pigment.gold880, body: pigment.stone366,
    turnRate: 2.4, triggerRange: 400, cooldown: [2, 4], windup: 0.95, dashSpeed: 640, dashTime: 0.62,
    dashDamage: 75, knock: 560, recover: 1.4, wallStun: 2.6, recoverSpeed: 0.2, // ramming a building leaves it dazed; share of its speed in either
    // a dash smashes through what its crush tier allows (OBSTACLE_RULES.crushTier); anything sturdier stops it dead
    crush: { while: 'dash' },
    plate: { arc: 80 * DEG, band: [-1, 2] }, soft: 3, // armoured all over, thickest ahead and down to the ground: a machine gun gets in at the heat sink only
    weak: { band: [0.25, 0.8], side: 'back', armor: 0 }, // glowing heat sink: dodge the charge, then shoot its back
  },
  cluster: {
    radius: 30, height: 46, hull: [0.86, 0.5], hp: 460, armor: 2, speed: 74, damage: 20, mass: 4, salvage: 0.55,
    color: pigment.lime840, body: pigment.moss412,
    splits: { type: 'leaper', count: 3 }, // what climbs out of the sacs when it bursts
    weak: { band: [0.35, 0.95], side: 'back', armor: 0 }, // the egg sacs on its back: they glow through the skin
  },
  flyer: {
    radius: 16, height: 10, hp: 16, armor: 0, speed: 210, damage: 10, mass: 0.3, salvage: 0.05,
    color: pigment.orange786, body: pigment.gray294, flying: true,
    altitude: [50, 110], bob: 1.6, swoop: { amp: 0.9, freq: 2.4 },
    diveRange: 230, cooldown: [1.5, 3], dive: 0.6, diveSpeed: 1.5, diveZ: 16, climb: 0.8, zRate: 5,
  },
  reaver: {
    radius: 26, height: 140, hull: [0.98, 0.8], hp: 560, armor: 2, speed: 72, damage: 0, mass: 6, salvage: 1.5,
    color: pigment.red660, body: pigment.mauve334,
    // strafeSpeed: share of its speed between the two ranges
    facesTarget: true, turnRate: 3, rangeMin: 380, rangeMax: 620, strafe: 1.5, strafeSpeed: 0.5, cooldown: [2.2, 3.4],
    aim: 0.6, // visible charge before every burst
    // bolts leave its head (muzzle × height) and descend onto the target over the flight
    burst: { count: 3, gap: 0.18, speed: 440, damage: 28, radius: 8, spread: 0.05, life: 2.2, muzzle: 0.85, knock: 120 },
    weak: { band: [0.78, 1], side: 'any', armor: 1 }, // the sensor head on its stilts: look up
  },
  mortar: {
    radius: 42, height: 60, hull: [0.78, 0.4], hp: 1000, armor: 4, speed: 0, damage: 0, mass: 999, salvage: 3,
    color: pigment.orange725, body: pigment.clay356, static: true,
    facesTarget: true, turnRate: 1.2, sight: 1500, range: [450, 1500], reload: 6.5, vary: [0.85, 1.15], shells: 3, scatter: 85, flight: 1.8, stagger: 0.25,
    lead: 260, leads: [0.35, 0.9, 1.15], // one shell short, one on the way they walk and one past it: × the flight of each, at no more than `lead` units a second
    splash: 88, shotDamage: 70, fireAnim: 0.5,
    weak: { band: [0.55, 1], side: 'back', armor: 1 }, // shell magazine behind the barrel: flank it
  },
  brood: {
    radius: 55, height: 80, hull: [0.93, 0.6], hp: 1350, armor: 2, speed: 38, damage: 25, mass: 12, salvage: 4,
    color: pigment.orange779, body: pigment.clay383, spawnEvery: 5, spawnCount: 4, spawnType: 'mite',
    weak: { band: [0.6, 0.95], side: 'any', armor: 1 }, // egg sacs along its back
  },
  nest: {
    radius: 90, height: 110, hull: [0.92, 0.1], hp: 5000, armor: 4, speed: 0, damage: 0, mass: 999, salvage: 10,
    color: pigment.orange803, body: pigment.clay329, static: true, spawnEvery: 27, spawnCount: 28, sendsPacks: true, // its brood sets off together
    spawnMix: { mite: 26, beetle: 1, spitter: 1, leaper: 1 },
    weak: { band: [0.5, 1], side: 'any', armor: 1 }, // the vents and the furnace in its crater
  },
  // the higher grades of the canyon's nests (NESTS). scutes: how many plates stand around it, hp and level of each (sim/combat/scutes.ts); under them it is as soft as a nest
  greatnest: {
    radius: 130, height: 190, hull: [0.92, 0.1], hp: 9000, armor: 4, speed: 0, damage: 0, mass: 999, salvage: 18,
    color: pigment.orange778, body: pigment.clay327, static: true, spawnEvery: 27, spawnCount: 30, sendsPacks: true,
    spawnMix: { mite: 24, beetle: 1, spitter: 1, leaper: 2 },
    scutes: { n: 8, hp: 2600, armor: 2 },
    weak: { band: [0.12, 0.9], side: 'any', armor: 1 }, // the flesh the scutes covered
  },
  mothernest: {
    radius: 250, height: 440, hull: [0.94, 0.1], hp: 26000, armor: 4, speed: 0, damage: 0, mass: 999, salvage: 45,
    color: pigment.flame726, body: pigment.rose314, static: true, spawnEvery: 22, spawnCount: 36, sendsPacks: true,
    spawnMix: { mite: 22, beetle: 1, spitter: 1, leaper: 2, bomber: 1 },
    scutes: { n: 12, hp: 4800, armor: 2 },
    weak: { band: [0.08, 0.85], side: 'any', armor: 1 },
  },
  gland: { // it feeds the shield over the mother of the nests: a sac on roots, soft all round
    radius: 36, height: 120, hull: [0.9, 0.1], hp: 3800, armor: 2, speed: 0, damage: 0, mass: 999, salvage: 3,
    color: pigment.amber816, body: pigment.rose343, static: true,
    weak: { band: [0.35, 1], side: 'any', armor: 1 },
  },
  // what shuts the convoy's road (CONVOY.blocks): wrecks, poles and slabs, held together by what has grown through them. It does nothing but lie there, and every gun gets through it
  heap: {
    radius: 88, height: 104, hull: [0.94, 0.14], hp: 13000, armor: 2, speed: 0, damage: 0, mass: 999, salvage: 4,
    color: pigment.flame616, body: pigment.clay369, static: true,
  },
  // what the swarm grows around its nests (GARRISON): guns that keep the approach under fire, and embers buried in it
  thorn: {
    radius: 26, height: 78, hull: [0.9, 0.1], hp: 420, armor: 4, speed: 0, damage: 0, mass: 999, salvage: 1.5,
    color: pigment.pink687, body: pigment.mauve327, static: true,
    facesTarget: true, turnRate: 1.7, sight: 860, rangeMax: 860, cooldown: [1.5, 2.4],
    aim: 0.8, // the bulb swells and lights up before every burst
    // lead: it aims at where they walk to, at no more than this many units a second, so a dash or a turn gets out of its way
    burst: { count: 7, gap: 0.13, speed: 900, lead: 260, damage: 14, radius: 7, spread: 0.026, life: 1.3, muzzle: 0.86, knock: 60 },
    weak: { band: [0.64, 1], side: 'any', armor: 1 }, // the bulb on its stalk
  },
  // it burns for a screen that shuts something off (the core of a large base, a gate of the swarm's walls); with the last one the screen goes
  furnace: {
    radius: 36, height: 150, hull: [1, 0.7], hp: 3000, armor: 4, speed: 0, damage: 0, mass: 999, salvage: 2,
    color: pigment.orange755, body: pigment.clay318, static: true,
    weak: { band: [0.22, 0.66], side: 'any', armor: 1 }, // the glowing mouths all around its belly, under the chimney
  },
  // plated, and larger: what the shield over the last base of a breakthrough lives off
  greatfurnace: {
    radius: 46, height: 192, hull: [1, 0.8], hp: 40000, armor: 4, speed: 0, damage: 0, mass: 999, salvage: 6,
    color: pigment.orange755, body: pigment.clay318, static: true,
    weak: { band: [0.22, 0.66], side: 'any', armor: 2 }, // the same mouths, between the plates
  },
  mine: {
    radius: 12, height: 8, hp: 14, armor: 0, speed: 0, damage: 0, mass: 999, salvage: 0.1,
    color: pigment.pink687, body: pigment.mauve291, static: true, flat: true, sight: 120,
    fuseRange: 40, clears: 12, fuse: 0.8, // feet this near set it off, unless they pass higher than `clears`; the blast circle shows for the whole fuse
    ap: 3,
    blast: { r: 120, damage: 60, enemyDamage: 160, knock: 460 },
    deathBlast: { r: 100, damage: 60, knock: 300 }, // shot or bombed: goes off among the swarm, and sets off the next one
  },
  colossus: {
    radius: 145, height: 370, hull: [0.82, 0.57], hp: 20000, most: 0.33, armor: 5, speed: 46, damage: 35, mass: 999, salvage: 40,
    color: pigment.amber878, body: pigment.stone416, boss: true, strides: true, turnRate: 0.9, sight: 2000,
    hold: 270, siege: { ahead: 200, near: 40, aim: 0.25 },
    slam: {
      range: 310, radius: 315, windup: 1.5, rears: 0.32, damage: 120, cooldown: 6, batter: 400
    }, // rears: rad it tips back meanwhile (sim/enemies/stance.ts); batter: hull a gate in it loses, whatever its guard says; a beam takes it over the whole of its time
    beam: {
      minRange: 300, range: 1100, width: 72, windup: 1.3, time: 1.4, dps: 140, cooldown: 9, batter: 500,
      maul: 1700, mouth: 0.36
    }, // maul: hull that a great gun it lies on or the wall it was aimed at loses to a whole beam
    // back-mounted spore launchers: a staggered rain of circles around the target
    barrage: { range: 1200, cooldown: 12, cast: 0.8, count: 7, scatter: 300, delay: 1.1, stagger: 0.2, splash: 84, damage: 60 },
    summon: { cooldown: 10, cast: 0.9, count: 6, mix: { mite: 3, bomber: 1 } },
    lies: { reach: 285, stands: 30, goes: 8 }, // reach: how far from its middle its legs lie; s its wreck lies where it fell, and s in which it then falls to ash; `stands` alone: for good
    enrage: { below: 0.5, cooldownMult: 0.7 }, // below half armour it attacks more often
    // it wades through the town: crushable things flatten under its feet, sturdier ones are ground down at `grind` hp/s
    crush: { grind: 900 },
    weak: { lit: true, side: 'any', armor: 2 }, // the orb in the crown on its back, its eyes, and the fire in its mouth while that is open (models/swarm/heavies.ts)
  },
  // 산괴: more than three times the height of the colossus, which walks at its side on the last night. A mine that got up and walked: seen on the horizon long before it is here, and what the
  // player carries has all that hull to get through. When it comes, its strikes and how it falls apart: config/combat/giant.ts
  massif: {
    radius: 330, height: 1350, hull: [0.94, 0.69], hp: 170000, most: 0.4, armor: 5, speed: 48, damage: 0, mass: 9999, salvage: 60,
    color: pigment.orange777, body: pigment.stone394, boss: true, strides: true, turnRate: 0.35, sight: 10000, lobFrom: 0.8, // its launchers sit at this share of its height
    hold: 540, siege: { along: -150, ahead: 340, near: 60, aim: 0.15 },
    /** Its beam runs once along the whole gate it stands before and the bridge on it, or across where its target stands (`across` long), from the end that lies farther from the player. step: how far behind the front of the gate its middle runs: whoever steps down behind the bridge is out of it. */
    sweep: { range: 2600, across: 900, over: 110, step: 14, width: 120, windup: 2.4, time: 3.4, dps: 260, cooldown: 24, batter: 3600, maul: 3000 },
    /** It rears up and comes down with both forefeet: a ring runs out from there over ground and water at `speed`, `width` broad, up to `reach`; who is `clear` off the ground lets it pass below. */
    quake: { range: 1500, radius: 360, at: [330, 0], windup: 2.3, damage: 230, cooldown: 19, batter: 3600, ring: { speed: 520, width: 46, reach: 1700, damage: 120, clear: 14, knock: 420 } },
    slam: {
      range: 620, radius: 480, at: [308, 338], windup: 1.9, rears: 0.05, damage: 260, cooldown: 7.5, batter: 3100
    }, // at: where the reared foot comes down, ahead and to its left; radius: as far as whoever stands right before it
    beam: {
      minRange: 620, range: 3600, above: 4700, width: 130, windup: 2, time: 4.5, dps: 150, cooldown: 15,
      batter: 3000, maul: 3400, follow: 225, mouth: 0.517
    }, // follow: units/s at which it comes after whom it was aimed at: a little slower than a mech walks. mouth: height it comes out at, share of the body's. above: its range while it comes down a mountain
    summon: { cooldown: 18, cast: 1.4, count: 26, mix: { mite: 12, bomber: 1, leaper: 1 } }, // a flank opens and a pack pours out
    lies: { reach: 620, stands: Infinity },
    enrage: { below: 0.35, cooldownMult: 0.75 },
    crush: { grind: 4000 },
    weak: {
      band: [0.4, 0.64], shut: [0.43, 0.575], side: 'any', armor: 2
    }, // the furnaces glowing through its belly: even a gatling gets in there, a rocket all the more. shut: as much of that as is left while its mouth is closed, which it is unless a beam of its own is on the way or burns (enemies/stance.ts)
  },
} satisfies Tuning, () => T.enemies);
export interface WeakPoint { armor: number; side: string; band?: [number, number]; shut?: [number, number]; lit?: boolean }
export const ENEMIES = enemiesData as Catalog<typeof enemiesData, { weak?: WeakPoint }>;

export const ENEMY_AI = {
  separation: 0.72, // share of an overlap that goes in one step
  gridCell: 64,
  crowdCell: 40, // cells the crowd is pushed apart in: machines up to half as wide in radius go by cell, larger ones one by one
  bigRadius: 40, // enemies at least this large skip the grid and are tested directly (keep at most a handful alive)
  maxAlive: 2000, // machines on the field at once; who sets off beyond that waits in a queue (sim/crowd.ts)
  queued: 40, // that many of them come out in one step at most
  maxSpitInAir: 4, // fairness: cap simultaneous spitter globs
  maxShellsInAir: 9, // fairness: cap simultaneous mortar shells
  firstAttack: [1, 3], // s before a machine that has just appeared may attack
  bossFirst: { sweep: 7, quake: 13, slam: 3, beam: 6, barrage: 9, summon: 8 }, // the same for each attack of a boss
  bossGap: { sweep: 8, quake: 6, beam: 3, barrage: 6 }, // s between two of these from different bosses: several at once leave a way out
  reachSpeed: 0.2, // share of its speed a runner keeps while it touches its target
  minSpawnDist: 620, // a lone machine turns up at least this far from the player, and at most `spawnBand` farther
  spawnBand: 260,
  underFoot: 520, // a crowd's machines never climb out closer to the player than this, wherever its middle is
  nearSpawn: [420, 560], // ring for mission events with at: 'near' (ambushes)
  knockDecay: 7,
  slowRecover: 2,
  far: 1300, // the small ones farther from the player than this think only every other step, for two
  steerRate: 6, // velocity smoothing toward the wanted heading
  bounds: 200, // how far outside the arena enemies may wander (the grid is offset by this)
  retarget: [1.5, 3], // s between target choices
  // the one rule of who goes for whom: the player, once this near, unless somebody else of the player's side is within `near` of the machine and closer than the player; beyond it whatever of
  // the player's side is nearest (sim/quarry.ts). A type with a `sight` of its own, the giants and what is rooted, goes for the player within that and never minds who is nearer
  sight: 2800,
  near: 500,
  swap: 0.5, // × the distance of whom it goes for: only somebody that much nearer makes it change its mind
  sightKeep: 1.15, // × sight: past that it loses the player again
  grudge: { near: 220, time: 8 }, // whoever the player shoots at, and those within `near` of it, go for the player for `time` s, whoever else is around (sim/grudge.ts)
  /**
   * Whoever has bitten or shot at something of the player's side stays with it (sim/grip.ts), until it is gone, `idle` s have passed without another bite or shot, or the player comes within
   * `pull` of it (`pulls`: farther for those who strike from farther off); where a wall that `seals` lies between, they may stand as near as they like. The same goes for the player: a machine that has struck them, or that they have pulled off something
   * else, lets go of them only beyond `letGo`. behind: those within so much of one that bites at a wall push there with it, `rank` at most by each bite. look: s between two looks at that.
   */
  grip: { pull: 200, pulls: { spitter: 300, reaver: 300, charger: 300 }, letGo: 600, idle: 8, behind: 70, look: [0.4, 0.8] },
  inTheWay: { gap: 8, reach: 45 }, // whoever of the player's side it all but touches (`gap` between them; reach: how far around them one looks) it takes on first
  armed: 420, // whoever has nobody that can fight back this near goes for people and trains as well (sim/quarry.ts)
  straight: 120, // this near to a target other than the player it leaves the flow field and goes straight at it
  allyRadius: 6, // fallback when a target has no radius
  playerHitScale: 0.7, // area attacks and bolts use a slightly smaller player circle: near misses stay misses
  siteFrac: 0.6, // area damage share dealt to structures and trucks
  contactReach: 4,
  contactRate: 1, // s between contact hits on allies and structures
  contactKnock: 120,
  contactZ: 26, // fliers only touch when dived below this (over the player's feet)
  scales: 800, // a machine this near to a player who is up on a slope comes after them, over rock that it keeps out of otherwise
  climbReach: 44, // machines at an obstacle the player stands on get this much further up to it
  /**
   * Whom the beam, the sweep, the barrage and the volleys of a giant are for, drawn anew each time among what is in reach and within `arc` rad of its front (enemies/marks.ts).
   * player: how often it is the player where somebody else is there too; share: how often each of the others; walls: what counts as one (styles); looks: how many of each kind it looks at; afar: × `batter` against a gate that it does not stand before.
   * The player is only a mark while they are `near` or have just hurt it (`stands`), and only for one giant at a time: until `rest` s after such an attack is over none begins another.
   * One that burns a wall down (RAMPART.cutters) has these weapons for the others `between` two shots, while there are more than `spare` s to the next.
   */
  marks: {
    player: 0.3, share: { gun: 0.35, site: 0.35, ally: 0.15, wall: 0.15 }, rest: 2, afar: 0.5, arc: 1.2,
    looks: 4, walls: ['rampart', 'gatehouse', 'bulwark', 'patch'], between: ['beam', 'barrage'], spare: 2
  },
  /**
   * What a giant's beam, sweep and stamp do not get through (sim/terrain/cover.ts): the ground, the `walls` of a fortress (styles), and whatever stops rounds, is `height` high and `half` its width to either side.
   * step: units between two looks at the ground; wall: so near to the middle of a wall that a beam is for nothing covers it, its own brow least of all; look: s between two looks along a beam that is told but does not burn yet; blow: how high over the ground a stamp strikes out from; again: s until a giant that found
   * nobody to strike at looks round again; lob: what flies in an arc comes down as if along a line that rises `steep` per unit over the last `back` units.
   */
  cover: { walls: ['rampart', 'gatehouse', 'bulwark', 'gatetower'], height: 45, half: 17, step: 30, wall: 120, look: 0.25, blow: 40, again: 0.5, lob: { back: 420, steep: 1.3 } },
  /**
   * How the giants go about it (enemies/stands.ts): they go for the player who is `near`, or within `far` and has hurt them in the last `grudge` s, and stay with whom they have chosen for `minds` s. Before a gate those who are not
   * at it stand `apart` from each other. One keeps `gap` between its body and that of another that is before it (inWay: cosine of how far off its way still counts). turning: share of its speed at which it walks while
   * it turns. Whoever has made less than `least` of its way in `patience` s `rests` for so long: it stands and strikes. leans: s for which it leaves alone what has stopped it.
   */
  stands: { near: 650, far: 1500, grudge: 6, minds: 5, apart: 380, gap: 60, inWay: 0.55, turning: 0.15, patience: 2, least: 0.3, rests: 5, leans: 2 },
  areaKnock: 260,
  // A giant's beam (enemies/beams.ts): its line begins where one from the mouth at whom it is for is no higher than beamBurns above the ground. beamTick: s between two harms to what it lies on; beamPass: whoever its foot
  // goes over loses so many s of its dps at once; beamRun: share of its time after which the foot has come to what has a hull, and rests there; beamTrail: radii between two scorches of the trail that it leaves.
  beamTick: 0.2, beamBurns: 60, beamPass: 1, beamRun: 0.3, beamTrail: 0.6,
  cancelDelay: 1, // s before an enemy whose attack was cancelled by a stun may try again
  pulseAnim: 0.5, // spawn / summon animation state length
  decalScale: 0.5,
  boltImpact: 12,
  spawnRingGap: 14,
  pour: { arc: 0.7, deep: 210 }, // what comes out of a flank all at once (GIANT.slabs): rad to either side of square to its body, units deep
  // height (z) a descending bolt aims at: the mech's chest, the pilot, a fraction of an ally's height, a structure
  aimZ: { mech: 40, pilot: 10, allyFrac: 0.6, site: 25 },
  crushReach: 6, // a crusher's feet reach this far past its body
  hatch: 0.5, // s what a seed pod held takes to climb out
  // landed area attacks also hit the map: obstacle damage per point of attack damage, by attack source
  wreck: { slam: 8, quake: 8, barrage: 2, shell: 1.5, leap: 0.5, spore: 1, trail: 2, resin: 1, husk: 1 },
  weakArc: 75 * DEG, // a 'front'/'back' weak point counts within this angle of the body's facing (or its back)
  // packs march in step at `speed` until they are `close` to their target, then every machine runs its own race
  march: { speed: 135, close: 620 },
  // flanking packs come from behind the player's view in two halves (±behind rad off straight back, `dist` away) and
  // arc around: heading turned by angle × how far beyond `close` they still are
  // (a pack of `split` or more comes in halves, a smaller one from one side)
  flank: { split: 6, angle: 1.05, close: 220, far: 700, behind: 0.8, dist: [620, 820], spread: 70 },
  // burrowers: dust and a red ring at a spot `dist` from the player for `warn` s, then the pack climbs out around it
  // (ring `spread`) and needs `emerge` s to get going (no contact damage meanwhile)
  burrow: { warn: 1.4, emerge: 0.6, dist: [280, 420], spread: 46, radius: 70 },
} satisfies Tuning;
