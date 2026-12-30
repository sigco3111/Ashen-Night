import type { Catalog } from './records.ts';
// Core game constants: player, fairness rules, difficulty, free-play perks.
import { T, worded } from '../text/index.ts';
import { STORED } from './trial.ts';

export const GAME = {
  version: '1.1.0',
  // where the campaign is stored, and with a suffix all that belongs to it (RECORDS in ui.ts). The number goes up when a stored campaign no longer fits: knots renamed, nights that
  // mean something else, other fields, strikes or upgrades taken out. Nobody converts what lies under the old key: it is not seen, and a new game begins
  saveKey: `${STORED}-save-v3`,
  fixedDt: 1 / 60, // simulation step (s)
  maxStepsPerFrame: 5,
  maxFrame: 0.1, // s of real time one frame may stand for
  endDelay: 2.2, // s the scene stands still after the last moment of a mission
  aftermath: { dam: 8, refuge: 6, convoy: 6 }, // s the battle goes on instead once this has fallen (sim/outcome.ts): long enough to see it and to hear out the radio
};

/**
 * enemyHp, enemyDmg, count (of every crowd): ×. A level is harder by its enemies, never by longer waits for the player. mites: the share of the points of every crowd that they get (CROWDS, sim/kinds.ts): the smaller, the more of all others come. reinforce: mechs in reserve at the start of a night, on every
 * night alike: each new one takes one of them, called or sent after a pilot who has fallen (sim/mechcall.ts), and who falls on foot without any has lost. mouths: places at once at which the horde climbs out.
 */
const difficultyData = worded({
  story: { enemyHp: 0.8, enemyDmg: 0.8, count: 0.8, mites: 0.8, reinforce: 10, mouths: 1 },
  normal: { enemyHp: 1, enemyDmg: 1, count: 1, mites: 0.7, reinforce: 7, mouths: 2 },
  hard: { enemyHp: 1.2, enemyDmg: 1.2, count: 1, mites: 0.6, reinforce: 5, mouths: 2 },
}, () => T.difficulty);
export const DIFFICULTY = difficultyData as Catalog<typeof difficultyData>;

/** Fair-death rules: no single hit takes more than a share of max HP. */
export const FAIRNESS = {
  maxHitFracMech: 0.28,
  maxHitFracPilot: 0.4,
  contactIFrames: 0.3, // seconds of immunity after taking contact damage
  hitIFrames: 0.12, // and after any other hit
  ejectIFrames: 2.2,
  dropIFrames: 1.5,
  minTelegraph: 0.7, // no enemy area attack lands sooner than this after it is shown
  friendlyFireFrac: 0.2, // what comes down on the player's side without their call (cover fire, pods, chain blasts) deals them at most this share of max HP per hit (friendlyFrac on a strike: its own); what they called or fired hurts in full (OWN_FIRE)
};

/** How hurt the player is, by the share of health left, mech and pilot alike (core/battle/health.ts): the edge of the view, the bar and the alarm follow. */
export const HEALTH_STAGES = {
  below: [0.55, 0.35, 0.18], // damaged, low, critical
  spare: 0.03, // a stage ends only this far above its limit, so it does not flicker there
};

export const PLAYER = {
  click: 0.15, // s a click on a trigger still counts once it is over, for a weapon that is not ready yet
  recover: { after: 3, rate: 0.05 }, // mech and pilot alike: share of all their health that comes back each second, `after` s without damage. In a supply station its own takes the place of it (STRIKE_RULES.station)
  mech: {
    radius: 26,
    speed: 235,
    accel: 1600,
    hp: 800,
    // units/s off the ground; gravity on the way up and down (units/s²); air: share of the ground's grip in the air; crush: tier of
    // obstacle a landing breaks (config/world/maps.ts), and what snaps under it, too thin to stand on. Rises 41, a second in the air: over everything up to 45, not onto a shop
    jump: { speed: 160, gravity: 300, fall: 420, air: 0.6, crush: 1, snaps: ['tree', 'spire'] },
    pushed: 0.35, // share of a blow's knock it is moved by
    // a dash through light machines (mass <= shove.maxMass) bowls them over; a heavier body stops the dash dead
    dash: { speed: 760, time: 0.22, cooldown: 2.4, iFrames: 0.3,
      shove: { maxMass: 3.2, reach: 10, damage: 45, ap: 4, knock: 520, stun: 0.55, maxHits: 24, blockKnock: 160 } },
    // height: of the shoulder tubes, just over the eye, so that they clear what the crosshair clears
    // ap for the machine it meets, apBlast for those beside it (config/combat/armor.ts): a giant takes nothing of one that goes off next to it
    // range: as far as the crosshair reaches for them, most of a map; close: what it meets nearer than that is at the player's eyes, no goal to fly for; scatter: width of the square they land in
    // arm: so far a rocket flies before its charge is live. What it meets until then takes its direct damage and nothing around it does: a machine up to the mass `through` that this kills does not stop it
    rockets: {
      count: 8, damage: 220, ap: 5, apBlast: 4, splash: 125, height: 48, range: 4000, close: 40, scatter: 170,
      speed: 1300, cooldown: 7, interval: 0.07, knock: 160, radius: 6, arm: 100, through: 3.2
    },
  },
  pilot: {
    radius: 12,
    speed: 290,
    accel: 2200,
    hp: 170,
    // thrusters: `leaps` of them until the feet are on something again, each `speed` up, 61 high, and `ahead` the way that is held or, in the air, looked at; drag: how fast that dies down (1/s)
    jump: { speed: 300, gravity: 740, fall: 740, crush: 0, snaps: [], leaps: 5, ahead: 430, drag: 1.5 },
    pushed: 1,
    dash: { speed: 820, time: 0.2, cooldown: 1.6, iFrames: 0.35 },
    gun: { rate: 18, damage: 9, ap: 1, speed: 1000, spread: 0.09, range: 560, radius: 3, knock: 7 },
  },
  // on a map with slopes too steep to walk (map.steep): up to `walk` (height per way) one gets up on foot, from there on one slides back at `slide` units/s; probe: units around the feet over which that is measured;
  // pushed: what a push or a dash gets one up at most; edge: units of height in one step that are no slope any more; door: a flood door so `near` has to be flown over, by `rail` over its bridge
  slope: { walk: 1.1, pushed: 1.5, slide: 150, probe: 12, edge: 5 },
  // what both share. step: how far above the feet a top still counts as footing; drop: a mech that is set down lands on nothing higher; climb: units/s
  // up or down such a step; slide: units/s with which one goes off a roof that would not bear it (`vital`); buffer: s a press counts before the feet are down; tread: share of the radius that breaks what is
  // under it; low: a dash shoves and crushes only with the feet below this
  jump: { step: 4, drop: 64, climb: 120, slide: 150, buffer: 0.12, tread: 0.95, low: 16 },
  keepout: { lip: 8, tries: 14 }, // the hall and roofs of the station and the trains, which would not bear a mech (sim/player/keepout.ts): so far below the top it still counts as on it; from `tries` up one is told why
  // when the pilot falls, a fresh mech is dropped from orbit while there are any in reserve (DIFFICULTY.reinforce)
  reinforce: { delay: 3, damage: 500, ap: 7, radius: 150, knock: 700 },
  // the charge that throws the pilot clear shoves the swarm away for a moment; up: units/s it shoots them up with
  eject: { radius: 220, damage: 48, ap: 4, knock: 420, up: 700 },
  stride: { mech: 78, pilot: 46 }, // walk distance per footstep event
  // first-person sight: the camera eye (renderer) and the gun muzzles sit this high above the ground; shots fly from the
  // muzzles to whatever the crosshair ray from the eye meets first (enemy, cover or ground), so they land where you look
  eye: { mech: 44, pilot: 17 },
  muzzle: { mech: 34, pilot: 14, side: 12, ahead: 32 }, // height, sideways offset of the twin guns, distance ahead of the hull
  aim: { step: 20, refine: 6, lean: 6, flyerLean: 14 }, // ray march step / refinement; vertical hit slack (flyers get more)
  // a thrown beacon: how far, how fast over the ground and never quicker than minFlight s; its arc peaks at `rise` of the distance, within `apex`
  beacon: { range: 900, speed: 950, minFlight: 0.45, rise: 0.2, apex: [36, 170] as [number, number] },
};

/**
 * How a blast deals out its damage (sim/combat/explosions.ts explode): by how far off one is (`fall`, core/battle/falloff.ts). `body`:
 * share of a machine's radius that has to be inside.
 */
export const EXPLOSION = {
  knock: 260, // of a blast that names none
  fall: { full: 0.4, edge: 0.5 }, // of a blast that has none of its own; a strike has (STRIKES)
  body: 0.5, // it reaches a body this share of its radius deep
  touch: 12, // and any body, however large, that it goes off right beside
  reach: 90, // extra query radius so large enemies on the rim are found
  player: { knock: 300 }, // friendly fire
  ally: { knock: 200, reach: 10 },
  structureFrac: 0.5, // share that a building takes of a blast that nobody of the player's side is behind
  bigFrom: 100, // radius from which the effects treat it as a big one
  scorch: { from: 30, size: 0.5, near: 0.5 }, // blasts wider than `from` leave a mark, `size` × their radius, unless they burst higher up than `near` × it
};

/**
 * Free-play perks (world.perks), one picked from PICKS.count offers at each breather (sim/perks.ts applyPerk).
 * Levels stack multiplicatively; `max` caps how often a perk can be offered.
 */
export const PERKS = worded({
  cannon: { max: 3, per: 0.1 },
  feeder: { max: 3, per: 0.12 },
  rockets: { max: 3, per: 2 },
  uplink: { max: 3, per: 0.07 },
  plating: { max: 3, per: 0.15 },
  squad: { max: 3, ally: 'trooper', join: 6, per: 5, ring: 60 },
  servo: { max: 2, speed: 0.08, dash: 0.2 },
  scope: { max: 2, per: 0.35 },
  reserve: { max: 2, per: 1 },
}, () => T.perks);
export const PICKS = { count: 3 };

export const LOADOUT_SLOTS = 4; // chosen strikes, where a night has no number of its own (MISSIONS[id].slots); the mech drop, which is always available, takes none

export const STRUCTURES = worded({
  generator: { radius: 70, hp: 12000 },
  turbine: { radius: 58, hp: 9000 }, // with the control building, what keeps the power complex running (WORKS.core)
  transformer: { radius: 54, hp: 9000 },
  clinic: { radius: 64, hp: 12000 }, train: {},
  relay: { radius: 40 }, // the size the guide tower of the dam is modelled at
  truck: { radius: 26, hp: 2600 }, // a carrier of the convoy; how it drives: CONVOY
  refuge: { radius: 80, hp: 22000 }, // of Reedwater, on the first night (RAMPART.refuge)
}, () => T.structures);

/** Work between two yields of the simulation's step generators (core/tasks.ts), about a millisecond each. */
export const SLICE = { rows: 4, nodes: 400, segments: 16, obstacles: 64, navCells: 1024 };
