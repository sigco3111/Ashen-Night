import type { Catalog } from '../records.ts';
export type MissionId = number | 'skirmish' | 'breach' | 'defence' | 'epilogue';

// Night definitions: objective, duration, spawn phases and scripted events.
// phases: from time t (s) `rate` enemies per second, picked by the weights in `mix`, are saved up and come as packs of `pack`
// ([least, most]) bodies (PACKS). Pacing per night: gentle start, pushes with breathers in between, a last
// spike. The nights held against the swarm (1, 2, 4, 5, `defence`) have no breathers: the packs grow, and assaults follow on one another.
// New machine types arrive one or two at a time, first as a small scripted group so the player meets them in the open.
// events: {t, assault, mix?}: a one-sided assault (ASSAULT) of that many machines, or {t, spawn, count (one number, or by level), at?} with at:
// 'front' (the side the swarm leans on, default), 'near' (ENEMY_AI.nearSpawn ring, ambush),
// 'flank' (a pincer from behind the player's view), 'burrow' (telegraphed: climbs out of the ground near the player),
// 'bossSpawn' (map.anchors.bossSpawn). None of them comes any more once the horde is announced.
// colossi: `abreast` of them come at `t`, and `after` s after one has fallen the next, until there have been `most` (sim/director/colossi.ts).
// bases: what the swarm's bases are there otherwise than elsewhere (BASES.sizes).
// stages: what a breakthrough has instead of phases and events: by the wall that stands (siege).
// tide: nobody comes any other way than from the horizon (config/missions/tide.ts); its map has a plateau.
// flood: what sets off on the horizon on a night of the tide (config/missions/tide.ts): [{t, and what sendTide takes}], one after the other (sim/director/rampart.ts).
// horde: {count, mix, lead (s before dawn that it is announced; HORDE.lead without)}, or none: what covers a whole side before dawn (HORDE): so long before the end of a night with a `duration`, or once
// the objective of one without is met.
// sides: optional side objectives {t, kind (SIDES)} offered during the night.
// pushOn: the machines of the player's side that nobody called march on by themselves (sim/squad/push.ts).
// worth: × the parts every machine of a crowd pays, where so many come that a night would pay too much (1 without it).
// special: × the share of the points that goes to others than mites (CROWDS): less on a night of masses, more where the thick ones come.
// noAllies: strikes that bring machines cannot be taken along (core/campaign/progress.ts isAllowed), and what their levels cost comes back (refundClosed). slots: how many strikes can be taken along, where it is not LOADOUT_SLOTS (slotsOn).
// ebb: with every nest that falls fewer come, down to this share of `rate` with the last.
// presses: share of the tide that still comes at dawn, the nearest; the others turn back (sim/director/dawn.ts). Nobody on the field withers then either.
// sweeps: nobody new sets out by day either, but nobody turns back: who is out there, over the horizon too, goes on coming until the fleet has swept them all away, and only then is the night won (sim/director/dawn.ts).
// wrecks: of the giants named at most so many lie there (`most`); of more the oldest fall to ash within `goes` s, each once it has lain there for `least` s, and any after `longest` s (sim/wrecks.ts). Elsewhere: ENEMIES[type].lies.
// warns: × the time a giant's beam takes to gather before it fires.
// fleet: the fleet can come (sim/fleet.ts), so its models are made while the battle loads (core/flight/fleet.ts fleetComes).
// relief: a siege with squads in reserve (RESERVES), and what is in one: {force: {type: n}, pods, mode}; a breakthrough has its own (BREACH.squads).
// fresh: a squad that comes down behind the next line each time a line of doors is lost (director/defence.ts), written as in `relief`.
// landing: what comes down with the player (LANDING).
// lift: when the carrier comes that takes the player home once the night is won (sim/director/lift.ts): 'now', as the day breaks, whoever is left; 'clear', only once
// nobody is left. Without it the night ends with the last of them. liftAfter: s from there until it sets out, for a look around.
// trucks: how many carriers are in the convoy (CONVOY).
// recipe: what the map is built from, where it is not the night's own (NIGHT_RECIPES).
import { BREACH, BREACH_RECIPE } from './breach.ts';
import { CONVOY } from './convoy.ts';
import { DAM_RECIPE, DEFENCE, DEFENCE_RECIPE } from './defence.ts';
import { LANDING } from './nests.ts';
import { NIGHT_RECIPES } from '../world/worldgen.ts';
import { T, worded } from '../../text/index.ts';

/** What nights 4 and 6 have in common with the long battles on the same maps, `defence` and `breach`, which no menu leads to: only tests and tools play them (their maps and rules: DEFENCE, BREACH). */
const LINES = { arena: DEFENCE.arena, recipe: DEFENCE_RECIPE, objective: 'lines', lean: DEFENCE.lean };
/** What a breakthrough has to stand once the last base has fallen: about 12000 heads on normal, thick ones among them, colossi with it (BREACH.colossi.last), and longer to get here. */
const LAST_ASSAULT = { count: 9400, lead: 130, mix: { mite: 40, beetle: 1, leaper: 2, bomber: 2, charger: 0.6 } };
const BREAKTHROUGH = { arena: BREACH.arena, recipe: BREACH_RECIPE, duration: 0, objective: 'breach', pushOn: true, special: 1.25, bases: BREACH.sizes, phases: [], events: [] };

/** The large ones of the first night: thick shells, for the great guns and for the first rockets. */
const LARGE = { beetle: 1, charger: 1.25 };
/** A sky full of those that fly. */
const WINGS = { flyer: 1 };
/** What an assault in the canyon brings once it has got going. */
const CANYON_PUSH = { mite: 24, leaper: 1, beetle: 0.3, charger: 0.1 };
/** Who comes to the wall of the first night once it has been worn thin. */
const BEHIND = { mite: 60, leaper: 0.5, flyer: 0.6, beetle: 1.2, charger: 0.75, bomber: 0.6 };

/**
 * What a breakthrough sends, one stage per wall that stands and one more for the base behind them: `rate` machines a second as packs of
 * `size`, an `assault` of `count` every `every` s, and `big` machines, the next group of the list every `every` s. Colossi come by a clock of their own (BREACH.colossi). surge: once `high` of them are on the field nothing more sets off until `low` are left, or for `rest` s; without it they never stop
 * (sim/director/press.ts). The raids of the bases come on top (BREACH.sizes).
 */
type SiegeStage = {
  rate: number;
  size: [number, number];
  mix: Record<string, number>;
  assault: { every: number; count: number; mix: Record<string, number> };
  big: { every: number; groups: [string, number][] };
  surge?: { high: number; low: number; rest: number };
};

const SIEGE: SiegeStage[] = [
  {
    rate: 48, size: [170, 240], mix: { mite: 0.945, beetle: 0.024, spitter: 0.01, flyer: 0.014, charger: 0.0055 },
    assault: { every: 34, count: 860, mix: { mite: 40, leaper: 1, beetle: 0.6 } },
    big: { every: 32, groups: [['charger', 6], ['brood', 1], ['reaver', 5]] }, surge: { high: 1200, low: 580, rest: 16 },
  },
  {
    rate: 67, size: [200, 290], mix: { mite: 0.93, beetle: 0.014, spitter: 0.01, bomber: 0.018, leaper: 0.018, flyer: 0.01, charger: 0.0125 },
    assault: { every: 30, count: 1250, mix: { mite: 40, leaper: 1, bomber: 1, beetle: 0.5, charger: 0.05 } },
    big: { every: 37, groups: [['charger', 12], ['reaver', 9], ['brood', 2]] }, surge: { high: 1550, low: 740, rest: 18 },
  },
  {
    rate: 86, size: [230, 340], mix: { mite: 0.92, beetle: 0.01, spitter: 0.012, bomber: 0.026, leaper: 0.034, flyer: 0.012, charger: 0.0095 },
    assault: { every: 28, count: 1630, mix: { mite: 40, leaper: 2, bomber: 1.5, beetle: 0.5, charger: 0.2 } },
    big: { every: 32, groups: [['reaver', 16], ['charger', 20], ['brood', 4]] }, surge: { high: 1800, low: 900, rest: 20 },
  },
  { // without a pause, from every side, as many as the field takes
    rate: 130, size: [260, 380], mix: { mite: 0.94, beetle: 0.004, spitter: 0.008, bomber: 0.026, leaper: 0.045, flyer: 0.012, charger: 0.0055 },
    assault: { every: 24, count: 1820, mix: { mite: 60, leaper: 3, bomber: 2, beetle: 0.5, charger: 0.13 } },
    big: { every: 24, groups: [['reaver', 25], ['charger', 35], ['brood', 8]] }, // and two massifs (GIANT.when) on top of them
  },
];

type SpawnPhase = { t: number; rate: number; mix: Record<string, number> };
const PHASES: Record<2 | 3 | 4 | 'defence', SpawnPhase[]> = {
  2: [
    { t: 0, rate: 34, mix: { mite: 0.98, flyer: 0.02 } },
    { t: 25, rate: 67, mix: { mite: 0.968, beetle: 0.008, flyer: 0.02, spitter: 0.004 } },
    { t: 55, rate: 90, mix: { mite: 0.956, beetle: 0.008, flyer: 0.02, spitter: 0.004, bomber: 0.012 } },
    { t: 100, rate: 105, mix: { mite: 0.95, beetle: 0.008, flyer: 0.02, spitter: 0.004, bomber: 0.014, leaper: 0.01, charger: 0.001 } },
    { t: 150, rate: 121, mix: { mite: 0.945, beetle: 0.008, flyer: 0.02, spitter: 0.004, bomber: 0.026, leaper: 0.026, charger: 0.005 } },
  ],
  3: [
    { t: 0, rate: 12, mix: { mite: 0.94, beetle: 0.04, spitter: 0.015 } },
    { t: 30, rate: 18, mix: { mite: 0.84, beetle: 0.04, spitter: 0.015, leaper: 0.025, flyer: 0.05 } },
    { t: 75, rate: 11, mix: { mite: 0.92, flyer: 0.08 } }, // breather
    { t: 90, rate: 21, mix: { mite: 0.82, beetle: 0.04, spitter: 0.015, leaper: 0.025, bomber: 0.03, flyer: 0.03, charger: 0.01 } },
    { t: 150, rate: 24, mix: { mite: 0.8, beetle: 0.04, spitter: 0.015, leaper: 0.025, bomber: 0.03, flyer: 0.03, charger: 0.02 } },
    { t: 220, rate: 25, mix: { mite: 0.79, beetle: 0.04, spitter: 0.015, leaper: 0.03, bomber: 0.03, flyer: 0.03, charger: 0.025 } },
  ],
  4: [ // the heavy ones from the start, more and more towards the end
    { t: 0, rate: 24, mix: { mite: 100, beetle: 0.8, spitter: 0.5, charger: 0.3 } },
    { t: 45, rate: 28, mix: { mite: 100, beetle: 0.8, spitter: 0.5, bomber: 1, charger: 0.8 } },
    { t: 110, rate: 30, mix: { mite: 100, beetle: 0.8, spitter: 0.5, bomber: 1, leaper: 0.8, charger: 1.4 } },
    { t: 180, rate: 32, mix: { mite: 100, beetle: 0.8, spitter: 0.5, bomber: 1, leaper: 0.8, charger: 2 } },
    { t: 235, rate: 36, mix: { mite: 100, beetle: 0.8, spitter: 0.5, bomber: 0.8, leaper: 0.8, charger: 3.6 } }, // beside the giant (its `escort`)
  ],
  defence: [
    { t: 0, rate: 35, mix: { mite: 0.985, beetle: 0.015 } },
    { t: 45, rate: 50, mix: { mite: 0.975, beetle: 0.015, spitter: 0.005 } },
    { t: 110, rate: 58, mix: { mite: 0.955, beetle: 0.017, spitter: 0.005, bomber: 0.017 } },
    { t: 200, rate: 64, mix: { mite: 0.95, beetle: 0.017, spitter: 0.005, bomber: 0.014, leaper: 0.01 } },
    { t: 300, rate: 70, mix: { mite: 0.945, beetle: 0.017, spitter: 0.005, bomber: 0.014, leaper: 0.01, charger: 0.0035 } },
    { t: 420, rate: 76, mix: { mite: 0.94, beetle: 0.017, spitter: 0.005, bomber: 0.014, leaper: 0.012, charger: 0.005 } },
  ],
};

const missionsData = worded({
  1: {
    arena: [5400, 7200], duration: 282, objective: 'rampart', tide: true, lift: 'clear', worth: 0.3, presses: 0.5, warns: 1.7, relief: { force: { trooper: 6, launcher: 2 }, pods: 2, mode: 'hold' as const },
    tutorial: true, pack: [110, 150],
    phases: [], events: [],
    // From the horizon it is some 40 s to the foot of the slope and as long again up to the wall. The large ones are for the great guns, for strikes, for rockets and for whoever gets behind them.
    flood: [
      { t: 14, n: 60, over: 24, from: -0.4, to: 0.4, r: 4600, mix: { mite: 1 } },
      { t: 14, n: 12500, over: 40, from: -0.6, to: 0.6, mix: { mite: 60, leaper: 0.3 } }, // more than ever came
      { t: 42, n: 10500, over: 50, from: -0.8, to: 0.8, mix: BEHIND }, // these are at the wall when it breaks
      { t: 42, n: 180, over: 20, from: -0.5, to: 0.5, r: 8200, mix: LARGE },
      { t: 60, n: 700, over: 110, from: -0.7, to: 0.7, mix: LARGE },
      { t: 88, n: 900, over: 20, from: -0.8, to: 0.8, mix: WINGS },
      { t: 98, n: 3600, over: 8, from: -0.9, to: 0.9, mix: BEHIND }, // over the rubble and into the yard, push after push, more than any gun can hold
      { t: 118, n: 1100, over: 20, from: -0.9, to: 0.9, mix: WINGS },
      { t: 124, n: 4000, over: 8, from: -0.9, to: 0.9, mix: BEHIND },
      { t: 152, n: 3600, over: 8, from: -0.9, to: 0.9, mix: BEHIND },
      { t: 156, n: 1400, over: 24, from: -0.9, to: 0.9, mix: WINGS },
      { t: 184, n: 4000, over: 8, from: -0.9, to: 0.9, mix: BEHIND },
      { t: 194, n: 1600, over: 24, from: -0.9, to: 0.9, mix: WINGS },
    ],
    reward: 60,
  },
  2: {
    arena: [4400, 4400], duration: 255, objective: 'defend', lift: 'now', worth: 0.47, special: 0.8,
    defendTarget: 'clinic', // unless the story says another (mods.defendTarget): one of the map's anchors.structures
    pack: [180, 260],
    // heap after heap to sweep away with whatever is at hand; more chargers and others that ask for an aim the later it gets
    phases: PHASES[2],
    events: [
      { t: 9, spawn: 'beetle', count: 4 },
      { t: 34, spawn: 'spitter', count: 3 },
      { t: 42, assault: 1000 },
      { t: 80, assault: 1450, mix: { mite: 40, bomber: 1 } },
      { t: 52, spawn: 'bomber', count: 12 },
      { t: 92, spawn: 'brood', count: 1 },
      { t: 102, spawn: 'charger', count: 2 },
      { t: 118, assault: 1850, mix: { mite: 36, bomber: 1, leaper: 1 } },
      { t: 150, assault: 2200, mix: { mite: 36, bomber: 1, leaper: 1, charger: 0.05 } },
      { t: 118, spawn: 'mite', count: 60, at: 'flank' },
      { t: 160, spawn: 'flyer', count: 24 },
      { t: 178, spawn: 'charger', count: 6 },
    ],
    sides: [{ t: 60, kind: 'survivors' }],
    horde: { count: 6000, at: { clinic: 4000 }, mix: { mite: 40, beetle: 0.3, flyer: 0.4, bomber: 3, leaper: 3, charger: 0.5 } }, // at: another count where that is what one defends
    reward: 90,
  },
  3: {
    arena: [5000, 5000], duration: 0, objective: 'nests', lift: 'now', worth: 0.36, special: 1.3, landing: LANDING,
    nests: 7, ebb: 0.35, pack: [110, 160],
    phases: PHASES[3],
    events: [
      { t: 32, spawn: 'leaper', count: 4, at: 'burrow' },
      { t: 60, spawn: 'mortar', count: 1 },
      { t: 50, assault: 550 },
      { t: 92, assault: 800 },
      { t: 105, spawn: 'brood', count: 1 },
      { t: 125, spawn: 'mortar', count: 1 },
      { t: 160, spawn: 'leaper', count: 7, at: 'burrow' },
      { t: 180, spawn: 'mite', count: 30, at: 'flank' },
      { t: 145, assault: 900, mix: { mite: 24, leaper: 1 } },
      { t: 205, assault: 1100, mix: CANYON_PUSH },
      { t: 240, spawn: 'mortar', count: 1 },
      { t: 265, assault: 1150, mix: CANYON_PUSH },
      { t: 325, assault: 1200, mix: CANYON_PUSH },
      { t: 385, assault: 1200, mix: CANYON_PUSH },
      { t: 445, assault: 1200, mix: CANYON_PUSH },
      { t: 505, assault: 1200, mix: CANYON_PUSH },
      { t: 565, assault: 1200, mix: CANYON_PUSH },
      ...[
        [100, 'charger', 4], [135, 'reaver', 3], [170, 'charger', 6], [215, 'reaver', 4], [250, 'charger', 7],
        [295, 'reaver', 5], [335, 'charger', 8], [380, 'reaver', 5], [420, 'charger', 8], [465, 'reaver', 6],
        [510, 'charger', 8], [555, 'reaver', 6]
      ].map(([time, spawn, count]) => ({ t: time, spawn, count })),
    ],
    sides: [{ t: 0, kind: 'outpost' }, { t: 0, kind: 'quarryWest' }, { t: 0, kind: 'quarryEast' }],
    reward: 70,
  },
  4: {
    // the dam: nobody ever thought of putting a gun there. Two colossi walk in, one on the left and the other on the right, somewhat behind it, and another for each that falls, with crowds of small ones and more and more of the others among them. At its hour the first giant anybody has seen wakes on the mountain, fires from up there and comes down (GIANT.when); no dawn before it falls, and nobody new after that
    ...LINES, special: 0.8, recipe: DAM_RECIPE, duration: 330, lift: 'now', worth: 0.25, fresh: { ...BREACH.squads.squad, mode: 'hold' as const },
    pack: [180, 250],
    phases: PHASES[4],
    colossi: {
      t: 22, abreast: 2, flanks: { out: 2600, behind: 650, aside: 550 }, most: { story: 5, normal: 7, hard: 9 },
      after: { story: 30, normal: 30, hard: 20 }
    }, // flanks: one walks in on the left, the other on the right, so far beyond the border, so far behind it and to the side of the middle of the valley (director/colossi.ts); after: s from the fall of one to the next, by level
    events: [
      { t: 18, assault: 700 },
      { t: 55, assault: 850, mix: { mite: 100, bomber: 1.5, charger: 0.5 } },
      { t: 92, assault: 950, mix: { mite: 100, bomber: 1.5, charger: 0.8 } },
      { t: 130, assault: 950, mix: { mite: 100, bomber: 1.5, leaper: 1.5, charger: 1.1 } },
      { t: 168, assault: 1000, mix: { mite: 100, bomber: 1.5, leaper: 1.5, charger: 1.4 } },
      { t: 208, assault: 1000, mix: { mite: 100, bomber: 1.5, leaper: 1.5, charger: 1.7 } },
      ...[285, 325, 365, 405, 445, 485].map((time) => ({ t: time, spawn: 'charger', count: { story: 3, normal: 4, hard: 8 } })), // under the eyes of the giant
    ],
    reward: 50,
  },
  5: { // what comes: by the stretch of the road the column is on (CONVOY.stages)
    arena: CONVOY.arena, duration: 0, objective: 'convoy', lift: 'now', worth: 0.13, special: 1.15, trucks: 6,
    phases: [], events: [],
    reward: 180,
  },
  6: {
    ...BREAKTHROUGH, lift: 'clear', worth: 0.075,
    stages: SIEGE,
    horde: LAST_ASSAULT,
    reward: 130, // on top of what the bases themselves pay (BASES)
  },
  7: {
    // stage after stage up to the fleet (FINALE, director/finale.ts): the night is won as day breaks over its bombardment
    arena: [5400, 7200], duration: 0, objective: 'finale', tide: true, worth: 0.05, special: 1.3, noAllies: true, slots: 5, fleet: true, lift: 'clear', liftAfter: 4, sweeps: true,
    wrecks: { colossus: { most: 4, least: 8, longest: 30, goes: 5 }, massif: { most: 2, least: 8, longest: 30, goes: 8 } },
    phases: [], events: [], reward: 0,
  },
  // the morning after the seven nights: the fortress of the first night again at first light, the sacs of the last brood
  // among what comes, and the quake the fleet left in the player's hands. It ends when the player is taken off, or falls.
  epilogue: {
    arena: [5400, 7200], recipe: { ...NIGHT_RECIPES[1], time: 'predawn', weather: { kind: 'clear', intensity: 0.2 } },
    duration: 0, objective: 'endless', worth: 0.6, special: 1.4, lift: 'now',
    phases: [], reward: 0,
    events: [
      { t: 10, assault: 700, mix: { mite: 40, leaper: 1 } },
      { t: 40, spawn: 'cluster', count: 3 },
      { t: 80, assault: 1200, mix: { mite: 40, beetle: 1, cluster: 0.4 } },
      { t: 130, spawn: 'cluster', count: 5 },
      { t: 170, assault: 1600, mix: { mite: 36, bomber: 1, leaper: 1, cluster: 0.3 } },
    ],
  },
  // free play: a generated map from the skirmish options, waves without end (ENDLESS drives the pacing)
  skirmish: {
    arena: [4800, 4800], duration: 0, objective: 'endless', special: 2,
    phases: [], events: [], reward: 0,
  },
  // the three-line defence: every pack and assault comes down the ways to the gates that are held (DEFENCE, director/defence.ts)
  defence: {
    ...LINES, duration: 635, worth: 0.47, relief: { force: { trooper: 6, launcher: 2 }, pods: 2, mode: 'hold' as const },
    pack: [140, 200],
    phases: PHASES['defence'],
    events: [
      { t: 35, assault: 500 },
      { t: 75, assault: 700 },
      { t: 100, spawn: 'charger', count: 3 },
      { t: 115, assault: 900, mix: { mite: 40, bomber: 1 } },
      { t: 155, assault: 1000, mix: { mite: 40, bomber: 1 } },
      { t: 180, spawn: 'brood', count: 2 },
      { t: 195, assault: 1100, mix: { mite: 40, bomber: 1, leaper: 1 } },
      { t: 235, assault: 1200, mix: { mite: 40, bomber: 1, leaper: 1 } },
      { t: 260, spawn: 'reaver', count: 3 },
      { t: 275, assault: 1300, mix: { mite: 40, bomber: 1, leaper: 1 } },
      { t: 315, assault: 1300, mix: { mite: 40, bomber: 1, leaper: 1 } },
      { t: 340, spawn: 'charger', count: 6 },
      { t: 355, assault: 1400, mix: { mite: 36, bomber: 1, leaper: 1 } },
      { t: 395, assault: 1400, mix: { mite: 36, bomber: 1, leaper: 1 } },
      { t: 470, spawn: 'colossus', count: 1, at: 'bossSpawn' },
      { t: 435, assault: 1400, mix: { mite: 36, bomber: 1, leaper: 1 } },
      { t: 475, assault: 1500, mix: { mite: 36, bomber: 1, leaper: 1 } },
      { t: 500, spawn: 'brood', count: 3 },
      { t: 515, assault: 1500, mix: { mite: 40, bomber: 1, leaper: 1 } },
    ],
    horde: { count: 8000, mix: { mite: 44, beetle: 1, leaper: 1 } },
    reward: 0,
  },
  // the same turned round: the swarm holds the lines, and what stands at the end of them is its large base (BREACH, director/breach.ts)
  breach: {
    ...BREAKTHROUGH, worth: 0.04,
    stages: SIEGE,
    horde: LAST_ASSAULT,
    reward: 0,
  },
}, () => T.missions);
export const MISSIONS = missionsData as Catalog<typeof missionsData>;
export type MissionConfig = typeof MISSIONS[string];

/** The nights in the order of the story, by id: the dam (4) is the third night and the valley of the nests (3) the fourth. Asked through core/campaign/progress.ts. */
export const NIGHT_ORDER = [1, 2, 4, 3, 5, 6, 7];

/**
 * What the story's choices and results change on the nights after them (story/consequences.ts): multipliers and counts of
 * world.mods. The forces that join are STORY_ALLIES.
 */
export const STORY_EFFECTS = {
  stationLost: { trucks: 10 }, // those who missed the trains on night 2 ride in the convoy of night 5: carriers in it, instead of the night's own
  frontGate: { held: 3, spawnMult: 0.9 }, // with all three lines standing after the gates' night, fewer come round by the river
  salvagedPerTruck: 4, // stopped guard machines the people of one saved truck get running again; story.ink names the same number
  powerHeld: { walkers: 4 }, // heavy mechs that Reedwater can send along on the last night with the power complex running; its gates get TOWN_SENTRY too
  /** What can be picked for a night from the menu, beside the player's own record and what is usual (story/results.ts): how many carriers came through, and what many machines are that come back from the breakthrough. */
  again: { trucks: [0, 3, 6, 10], many: { tank: 5, walker: 15, launcher: 28, trooper: 112 } },
};
