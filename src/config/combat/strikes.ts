import * as pigment from '../../theme/effects.ts';
import type { Catalog, Tuning } from '../records.ts';
// Called-in support (strike codes) and the rules shared by every strike.
// Codes use U/D/L/R; no code is a prefix of another.
// Two families share the list. What helps steadily hits softer at once but stays for a good part of its own cooldown or is back in no time:
// strafe, napalm, the turrets, the EMP, all of support. What bursts (cluster, barrage, airstrike, railgun, sunlance) pours
// everything out within seconds and is a long time coming back. In the time that a burst takes to return, a steady one should have done as much.
// Each strike has one job (JOBS) and something it is plainly bad at, so that every slot of a loadout is a different answer:
// desc: what it does (cards draw the rest as pips).
// color: from STRIKE_COLORS below.
// Salvo kinds (barrage, carpet, strafe, airstrike, fire; planned in sim/salvo.ts) drop `count` impacts, one every `interval` s. Two sorts:
// - All that falls from the ship covers the circle `spread` around the beacon.
// - What aircraft fly in to deliver (`jet`) runs from the beacon ahead along the throw, `length` far. jet: { lead: from how far before the beacon
//   they fly straight, past: how far beyond the lane they still do, craft: which plane (FX.strike.jet.craft) }. Their `delay` is most of the way in from the ship. formation: { waves, gap, lag, follow }: the planes that
//   come, in waves one after another over the same lane, a new one every `follow` s, once the one before has dropped all; of each wave where its planes fly, in gaps of `gap` units to the right of the middle, from there
//   outward. Each drops `count` in a row of its own; every rank out from the middle comes `lag` s later (all ranks within one `interval`). width: how far a plane scatters to the sides.
// stray: how far an impact strays from its place along the lane (steps); in a circle without it they fall anywhere, with it from the middle outward.
// fire: every canister bursts and leaves the ground within its `splash` burning, one sea of fire of `radius` in the end; where they overlap it burns no hotter.
// passes: { n, gap }: how often they go over it, and the seconds between two passes.
// split: { n, gap, fall, height, clear }: the rounds come packed, about `n` to a carrier, which opens over the middle of where they land, `height` units above the
//   ground and at least `clear` above a roof or a giant there, `fall` s before the first of them lands; the others follow every `gap` s. Each pass is one blow: its
//   rounds cover the whole area by themselves, within count × interval s.
// splash (rail: radius): how far a round hurts, as far as its fire is seen to reach. size: how large it is to the eye and the ear, where that differs (its style in FX.explosion.sources scales the picture from there).
// ap, apBlast: penetration of the round where it lands on a body, and of its blast for whoever stands around (config/combat/armor.ts). A fire burns with the latter.
// blast: damage of the blast around a round, where that is not what the body it lands on takes (`damage`).
// fall: { full, edge }: how a round thins out toward its rim (core/battle/falloff.ts), for everybody alike: whole within the share `full` of its splash, `edge` of it left at the rim.
import { T, worded } from '../../text/index.ts';
import { HORIZON } from './weapons.ts';

const FALL = { full: 0.6, edge: 0.38 };
/** How the bombers come at each level (`waves` of a formation): the lane is never wider than of three abreast, what follows drops on the same place, in the gaps of those before it. */
const BOMBERS = [[[-0.5, 0.5]], [[0, -1, 1]], [[0, -1, 1], [0]], [[0, -1, 1], [-0.5, 0.5]]];
/** One of the ship's shells: the barrage is made of them, and a shot of the rail gun throws up as much around it (`blast`, `apBlast`, `reach`). damage: 600 of the hit and the 400 of the blast, for the body it lands on. */
const SHELL = { damage: 1000, blast: 400, apBlast: 5, reach: 180 };

/** What a strike is for, in the order of the headings. Without a colour: on a card that is always the strike's own (STRIKE_COLORS). */
const jobsData = worded({ sweep: {}, hold: {}, hunt: {}, support: {} }, () => T.jobs);
export const JOBS = jobsData as Catalog<typeof jobsData>;

/**
 * The colour of each strike: of its beacon, its mark on the ground, what falls, flies and shines for it, and its place in the HUD. The hue says
 * what it does, the shade which one it is; a new strike takes a shade within its group. Fire, smoke and blasts look like themselves whatever
 * called them (FX.explosion.tint). Saturated and not too light, because the film-like tone mapping pales whatever glows.
 * The orange-red of the swarm's lights stays theirs. Napalm alone is red: deeper than their danger marks, and drawn as a dashed line with
 * posts where those are filled and striped.
 */
export const STRIKE_COLORS: Record<string, string> = {
  // shells, bombs and rounds: yellow to orange, and red for the sea of fire
  strafe: pigment.yellow881, cluster: pigment.lime819, airstrike: pigment.gold806, barrage: pigment.amber758, napalm: pigment.red565, armada: pigment.amber846,
  // beams and precision shots: white to pale violet
  railgun: pigment.lilac826, sunlance: pigment.sand921,
  // what slows and weakens: violet-blue, and the ground itself in its own brown
  emp: pigment.blue494, quake: pigment.umber468,
  // what lands on our side: the sky blue of the allies, supplies leaning to green
  sentry: pigment.mint840, squad: pigment.blue722, wing: pigment.cyan804, mechdrop: pigment.sea874, resupply: pigment.green839,
};

/**
 * The guns of the turrets that the player calls: as far as one sees, as long as their rounds last (a minute of steady fire) or their thin hull stands; whoever wants them to hold stands beside them.
 * plain: at the middle of a body, not at its weak spot; source: the look and the sound of its blast.
 */
const turretsData = worded({
  gun: { gun: 'gun', color: STRIKE_COLORS.sentry, ammo: 2160, hp: 1500, rate: 36, damage: 18, pierce: 0, ap: 3, range: HORIZON, speed: 4000, spread: 0.02 },
  rocket: {
    gun: 'rocket', color: STRIKE_COLORS.sentry, ammo: 84, hp: 1500, rate: 1.4, damage: 200, splash: 80, ap: 5,
    prefers: 3, plain: true, source: 'turretRocket', rocketSpeed: 2400, range: HORIZON
  },
}, () => T.calledTurrets);
export const TURRETS = turretsData as Catalog<typeof turretsData>;
/** Which one each level of the strike adds, the bare one first. */
const TURRET_ROW = ['gun', 'rocket', 'gun', 'rocket'];

const strikesData = worded({
  // ---- sweep: many small machines at once; the wider, the longer the wait
  strafe: {
    job: 'sweep', color: STRIKE_COLORS.strafe, code: ['R', 'R', 'D'],
    cooldown: 30, delay: 3, kind: 'strafe' as const, count: 24, passes: { n: 3, gap: 0.55 }, length: 1100, width: 280, interval: 0.0217, stray: 0.8, // as fast as the bombers
    // a run clears what has a light shell on any difficulty; off a thick one (level 4) it bounces, unless a round lands right on it
    damage: 110, ap: 4, apBlast: 3, splash: 100, fall: FALL, friendlyFrac: 0.05, jet: { lead: 1700, past: 850, craft: 'fighter' as const }, unlocked: true,
  },
  cluster: {
    job: 'sweep', color: STRIKE_COLORS.cluster, code: ['D', 'R', 'R', 'U'],
    cooldown: 60, delay: 1.8, kind: 'carpet' as const, count: 26, passes: { n: 4, gap: 1.05 }, spread: 470, interval: 0.012, stray: 0.5,
    split: { n: 2, gap: 0.01, fall: 0.24, height: 520, clear: 200 },
    damage: 100, ap: 3, apBlast: 2, splash: 125, fall: FALL, friendlyFrac: 0.03, unlocked: false, cost: 45,
  },
  barrage: {
    job: 'sweep', color: STRIKE_COLORS.barrage, code: ['D', 'U', 'R', 'D'],
    cooldown: 110, delay: 2.5, kind: 'barrage' as const, count: 120, spread: 600, interval: 0.125,
    damage: SHELL.damage, ap: 6, blast: SHELL.blast, apBlast: SHELL.apBlast, splash: SHELL.reach, size: 125, fall: FALL, friendlyFrac: 0.06, unlocked: true,
  },
  // ---- hold: a place that stays shut for a long time
  napalm: {
    job: 'hold', color: STRIKE_COLORS.napalm, code: ['D', 'L', 'U', 'D'],
    cooldown: 95, delay: 1.5, kind: 'fire' as const, count: 28, spread: 355, interval: 0.08, stray: 0.5,
    damage: 180, ap: 5, apBlast: 4, splash: 125, size: 105, fall: FALL, friendlyFrac: 0.03, radius: 480, life: 25, dps: 40, wreck: 0.43, // burns trees, hay and fences down
    unlocked: false, cost: 65,
  },
  // guns: which of TURRETS come down, a pod each, podGap s apart (where: sim/strikes/pods.ts); ap: of the best of them, for the card
  sentry: {
    job: 'hold', color: STRIKE_COLORS.sentry, code: ['D', 'U', 'R', 'R'],
    cooldown: 70, delay: 2.0, kind: 'sentry' as const, guns: ['gun'], ap: TURRETS.gun.ap, podGap: 0.35, dropDamage: 250, dropRadius: 90, unlocked: true,
  },
  // it slows whoever is in it to `slow` × the speed and takes a level off their armour (STRIKE_RULES.bare); guns that are rooted fall silent, what flies comes down
  emp: {
    job: 'hold', color: STRIKE_COLORS.emp, code: ['U', 'R', 'L', 'D'],
    cooldown: 60, delay: 0.6, kind: 'emp' as const, radius: 540, life: 25, slow: 0.4, damage: 60, ap: 6, // damage: to what flies
    unlocked: false, cost: 40,
  },
  // It breaks nothing and kills nobody: it throws what stands in its circle down and keeps it there, for the guns and the
  // allies to finish, or for the player to walk away from. Nothing of the player's side is hurt by it.
  quake: {
    job: 'hold', color: STRIKE_COLORS.quake, code: ['D', 'D', 'L', 'U'],
    cooldown: 85, delay: 1.5, kind: 'quake' as const, radius: 620, stun: 3.2, knock: 620,
    unlocked: false, cost: 50,
  },
  // ---- hunt: few targets, thick armour
  airstrike: {
    job: 'hunt', color: STRIKE_COLORS.airstrike, code: ['U', 'R', 'D', 'D'],
    cooldown: 90, delay: 3.2, kind: 'airstrike' as const, count: 7, formation: { waves: BOMBERS[0], gap: 150, lag: 0.02, follow: 0.7 }, length: 600, interval: 0.0455, stray: 0.2, // as fast as the wing of the ark (ARMADA.wing.speed)
    damage: 500, ap: 7, apBlast: 6, splash: 280, size: 190, fall: FALL, friendlyFrac: 0.08, jet: { lead: 3600, past: 1100, craft: 'bomber' as const }, unlocked: false, cost: 60,
  },
  railgun: {
    job: 'hunt', color: STRIKE_COLORS.railgun, code: ['R', 'U', 'D', 'D', 'R'],
    cooldown: 60, delay: 1.4, kind: 'rail' as const, shots: 3, gap: 0.5, seek: 450, damage: 3000, ap: 8, blast: SHELL.blast, apBlast: SHELL.apBlast, radius: SHELL.reach, size: 70, fall: FALL, // damage: of each shot, to what it lands on
    unlocked: false, cost: 70,
  },
  // seek: how far from where it stands it looks for the biggest machine, of the kinds with `least` hp or more; follow: how fast it moves;
  // shares of its dps: wreck on buildings, wear on a shield
  sunlance: {
    job: 'hunt', color: STRIKE_COLORS.sunlance, code: ['D', 'D', 'U', 'L', 'R'],
    cooldown: 120, delay: 2.6, kind: 'lance' as const, life: 14, radius: 90, seek: 600, least: 1000, follow: 220,
    dps: 2000, ap: 7, wreck: 0.3, wear: 0.5,
    unlocked: false, story: true,
  },
  // ---- support
  resupply: {
    job: 'support', color: STRIKE_COLORS.resupply, code: ['D', 'D', 'U', 'R'],
    cooldown: 90, delay: 1.8, kind: 'resupply' as const, radius: 280, life: 50,
    dome: { h: 0.6, hp: 40000 }, // over its circle (sim/domes.ts): h: its height as a share of the radius; hp: what it takes before it breaks
    dropDamage: 250, dropRadius: 90, unlocked: true,
  },
  squad: {
    job: 'support', color: STRIKE_COLORS.squad, code: ['U', 'L', 'D', 'R'],
    cooldown: 90, delay: 2.2, kind: 'squad' as const, force: { trooper: 16, launcher: 4, walker: 2 },
    // pods land podGap s apart, podSpread around the beacon;
    // machines step out onto a ring
    pods: 4, podGap: 0.3, podSpread: 130, ring: 40, friendlyFrac: 0.1,
    dropDamage: 250, dropRadius: 90, unlocked: true,
  },
  wing: {
    job: 'support', color: STRIKE_COLORS.wing, code: ['U', 'R', 'U', 'L'],
    cooldown: 80, delay: 0.6, kind: 'wing' as const, craft: 6, life: 20, range: 560, rate: 14, damage: 14, ap: 2, pierce: 1, unlocked: false, cost: 45,
  },
  mechdrop: {
    job: 'support', color: STRIKE_COLORS.mechdrop, code: ['U', 'D', 'R', 'L', 'U'],
    cooldown: 0, delay: 2.6, kind: 'mechdrop' as const, dropDamage: 600, dropRadius: 110, unlocked: true, special: true,
  },
  // The signal for the whole fleet, once, as soon as it is there (ARMADA)
  armada: {
    job: 'sweep', color: STRIKE_COLORS.armada, code: ['U', 'U', 'D', 'D', 'R'],
    cooldown: 0, delay: 1.5, kind: 'armada' as const, unlocked: false, special: true,
  },
}, () => T.strikes);
type NamedStrikes = Pick<Catalog<typeof strikesData>, keyof typeof strikesData>;
export const STRIKES: NamedStrikes & Record<string, NamedStrikes[keyof NamedStrikes]> = strikesData;
export type StrikeByKind = {
  [Id in keyof typeof strikesData as typeof strikesData[Id]['kind']]: typeof STRIKES[Id]
};

/** What a level of an upgrade costs (parts). */
export const STRIKE_LEVELS = { costs: [20, 30, 50] };

type Strike = NamedStrikes[keyof NamedStrikes];
type Growth = { trait: string; step?: string | string[]; at(level: number): Strike };

// Bind a rule to its actual definition so each upgrade can only read fields its strike has.
function upgrade<Definition extends Strike>(
  definition: Definition,
  trait: string,
  step: string | string[] | undefined,
  change: (strike: Definition, level: number) => Partial<Definition>,
): Growth {
  return {
    trait, step,
    at: (level) => ({ ...definition, ...change(definition, level) }),
  };
}

function scale<Definition extends Strike>(
  definition: Definition,
  trait: string,
  perLevel: number,
  change: (strike: Definition, factor: number) => Partial<Definition>,
) {
  const step = (perLevel > 0 ? '+' : '') + Math.round(perLevel * 100) + '%';
  return upgrade(definition, trait, step, (strike, level) => change(strike, 1 + perLevel * level));
}

/** Each upgrade improves one trait without changing the strike's role or penetration. */
export const STRIKE_GROWTH: Record<string, Growth> = {
  strafe: scale(STRIKES.strafe, 'wait', -0.15, ({ cooldown }, factor) => ({ cooldown: Math.round(cooldown * factor) })),
  cluster: scale(STRIKES.cluster, 'area', 0.2, ({ spread, count, interval }, factor) => ({
    spread: spread * Math.sqrt(factor), count: Math.round(count * factor), interval: interval / factor,
  })),
  barrage: upgrade(STRIKES.barrage, 'pour', '+3', ({ count, interval }, level) => ({ count: count + (3 / interval) * level })),
  napalm: scale(STRIKES.napalm, 'life', 0.2, ({ life }, factor) => ({ life: life * factor })),
  sentry: upgrade(STRIKES.sentry, 'turrets', TURRET_ROW.slice(1), (_, level) => ({
    guns: TURRET_ROW.slice(0, level + 1), ap: TURRETS.rocket.ap,
  })),
  airstrike: upgrade(STRIKES.airstrike, 'bombers', undefined, ({ formation }, level) => ({
    formation: { ...formation, waves: BOMBERS[level] },
  })),
  railgun: scale(STRIKES.railgun, 'power', 0.25, ({ damage }, factor) => ({ damage: damage * factor })),
  sunlance: scale(STRIKES.sunlance, 'life', 0.2, ({ life }, factor) => ({ life: life * factor })),
  emp: scale(STRIKES.emp, 'radius', 0.15, ({ radius }, factor) => ({ radius: radius * factor })),
  resupply: upgrade(STRIKES.resupply, 'stay', ['+15%', '+20%', '+4'], ({ radius, life, dome }, level) => ({
    radius: radius * (1 + 0.15 * level),
    life: life + 4 * level,
    dome: { ...dome, hp: dome.hp * (1 + 0.2 * level) },
  })),
  squad: upgrade(STRIKES.squad, 'squad', ['+2', '+2', '+1'], ({ force: { trooper, launcher, walker } }, level) => ({
    force: { trooper: trooper + 2 * level, launcher: launcher + 2 * level, walker: walker + level },
  })),
  wing: upgrade(STRIKES.wing, 'craft', ['+3', '+4'], ({ craft, life }, level) => ({
    craft: craft + 3 * level, life: life + 4 * level,
  })),
};

/** What the first night takes along; whatever else is unlocked waits for the next one. */
export const FIRST_LOADOUT = ['strafe', 'barrage', 'sentry', 'squad'];

/** The kinds that come down from above and kill whoever stands there; what slows, weakens or sets something down is none of them. */
export const DEADLY_KINDS = ['barrage', 'carpet', 'strafe', 'airstrike', 'fire', 'rail', 'lance', 'armada'];

/**
 * What the player calls down or fires from the shoulder hurts everything of their own that it falls on in full: themselves, allies, turrets, gates, buildings, carriers and walls
 * (sim/combat/ownfire.ts). As before, and capped by `friendlyFrac` or FAIRNESS.friendlyFireFrac, is what they did not call: the fleet by itself, cover fire on a retreat, a reward's
 * salvo, chain blasts, falling towers; and pods, which bring something and are no weapon.
 * kinds: the strikes that hurt; the fleet spares its own side. settle, most: s without another hit, or since the first one, after which it is told whom it struck (event `ownFire`). blame: s after losing a mech to
 * their own fire in which a pilot's end is put down to it too. round: how far from the player the lance keeps its edge while it goes after a machine by itself. level: a difference in height that makes nobody safer; one above that counts as distance.
 */
export const OWN_FIRE = {
  kinds: DEADLY_KINDS.filter((kind) => kind !== 'armada'),
  settle: 1.2, most: 5, blame: 20, round: 40, level: 30,
};

/** Tuning shared by every strike (sim/calls.ts). */
export const STRIKE_RULES = {
  // entering a code (s): time for the next arrow; the same after a wrong arrow that was taken as the first of a new try, short so that
  // a player who saw the mistake starts from nothing; how long the tray shows a mistake
  entry: { patience: 2.5, retry: 0.5, failFlash: 0.35 },
  spent: 0.25, // s for which the click that threw a beacon does not fire the gun as well; held longer it does
  edgeMargin: 20, // beacons land at least this far inside the arena
  fieldReach: 90, // extra query radius so large enemies on an area's rim are found
  salvoKnock: 320,
  railKnock: 700,
  podAp: 6, // of everything that drops from orbit
  podKnock: 300,
  bigPodKnock: 600,
  podSearch: { step: 20, reach: 700 }, // a pod steers to the nearest open ground this far around its beacon
  mechPickupRadius: 70,
  allyTick: 0.25, // s between damage ticks on the player's side in a fire or under the lance
  stunRefresh: 0.25, // s that what is rooted in an EMP stays dead after its last step in it
  bare: { levels: 1, time: 0.4 }, // inside an EMP: armour levels lost; lasts `time` s after leaving
  scorchEvery: 0.1, // s between scorch decals under the lance
  // Turrets: barrels take spinUp / spinDown s, fire once past fireAt of full speed and reach the full rate with it. They swing at
  // turnRate rad/s and shoot at what is within aimTol of the barrels; the next target is the nearest, one behind them counting
  // `swing` × farther, one with less armour than a turret `prefers` `beneath` × farther. muzzle: how far ahead and how high the rounds leave; cover lower than `over` is no cover. radius: how near a machine
  // comes to hit it. maxCalled: turrets of the player's that stand at once, the oldest makes room. rings: it looks for targets that far around first, and each time so many × farther where there is none.
  // sites: where a call sets its turrets down: up to `reach` from the beacon in a grid of `step`, `apart` from each other, on ground that rises no more than `level` around it and stands no more than `off` higher or lower than
  // the beacon's; of those the ones that see most, along the rays of `fan` (rad) toward where the swarm comes from (the nearest `heads` places), `looks` far. What counts against one: `lane` for each turret in its line of fire (`wide` to a side, `far` along it), `stray` at the edge of the reach. room, sky: free ground and free sky around one; mark: how high over the ground what it looks at is.
  // idle: s between looks of a town's gun. tilt: how far down and up a gun goes (radians).
  sentry: {
    spinUp: 0.7, spinDown: 1.8, fireAt: 0.35, turnRate: 5, aimTol: 0.14, swing: 0.9, beneath: 4, retarget: 0.35, look: 0.1, idle: 0.4, over: 18,
    rings: [700, 3], radius: 16, maxCalled: 8,
    sites: {
      reach: 260, step: 45, apart: 95, room: 28, sky: 60, level: 14, off: 60, heads: 2,
      fan: [-0.7, -0.35, 0, 0.35, 0.7], looks: [250, 600], mark: 10, lane: 1, wide: 34, far: 700, stray: 0.25
    },
    tilt: [-0.6, 1.1], climb: 90, arcStep: 45, // arcStep: units between two looks along the way of a lobbed round; climb: one that stands higher over the machines than this is out of their reach
    gun: { ahead: 36, height: 25, bulletSpeed: 1500, spread: 0.05, knock: 30, radius: 4 },
    rocket: { ahead: 11, height: 24, spread: 0.05, knock: 200, radius: 6 },
    turret: { ahead: 54, beside: 5.2, height: 30, bulletSpeed: 1900, spread: 0.035, knock: 40, radius: 4, tilt: [-0.58, 0.9], turnRate: 3 },
    light: { ahead: 25, height: 22, bulletSpeed: 1400, spread: 0.07, knock: 20, radius: 4 }, // the town's
  },
  // Flying escorts. They come `gap` s apart, take `arrive` s from the ship and `leave` s back. Around the player each keeps its slot:
  // [angle off the view, distance, height above the eyes], out of the middle of the view; the ring turns after the view at `swing` (1/s)
  // and comes nearer in `tries` steps where a tower is in its place, `clear` over it at last. spring, damp: how tightly they hold it, at
  // most `fastest`; drift: share of the player's own speed they take over, eased by `ease` (1/s). radius: room around one, giant: as tall as this a machine is flown over or round, `room`: around
  // the player's eyes. Targets: the nearest to the player, one in the air counting `airborne` × as far, one that another escort is on
  // `taken` ×; none that their guns get into nowhere. They go for
  // the weak point: of what is soft in its back only from there (flank: so far behind it, `up` over the ground and `over` its top at least; it counts `costs` × as far, and only within reach of the player); over: what stands lower than that hides nobody. One that the rounds in the air will see to is left alone
  // for `passed` s.
  wing: {
    gap: 0.35, arrive: 2.8, leave: 4.5, swing: 1.6, clear: 14, tries: 4, radius: 16, room: 55, giant: 140,
    spring: 9, damp: 5.5, fastest: 1100, drift: 0.8, ease: 5,
    // one slot for each that upgrades can bring
    slots: [
      [0.75, 125, 42], [-0.75, 125, 42], [2.7, 95, 62], [-2.7, 95, 62], [1.6, 120, 78], [-1.6, 120, 78],
      [1.1, 185, 100], [-1.1, 185, 100], [2.2, 180, 105], [-2.2, 180, 105], [1.65, 215, 130], [-1.65, 215, 130],
      [0.8, 235, 150], [-0.8, 235, 150], [3.14, 160, 120]
    ],
    airborne: 0.35, taken: 1.7, passed: 0.5, look: 0.12, retarget: 0.4, turnRate: 6, aimTol: 0.16, over: 24, flank: { back: 90, up: 70, over: 30, costs: 2 },
    gun: { ahead: 14, below: 11, bulletSpeed: 1500, spread: 0.045, knock: 25, radius: 4 },
  },
  // What every supply station does to whoever of the player's side stands in it, allies and turrets too (sim/overcharge.ts); to strikes it does nothing. repair: share of full armour a second, own: the
  // player's; boost, load, pace: × the damage of their weapons, how fast those are loaded, and how fast one fires that is never loaded;
  // afterglow: s that its hold on the weapons lasts after leaving, own: the player's
  station: { repair: { own: 0.1, other: 0.12 }, rounds: 0.08, boost: 1.5, load: 2, pace: 1.25, afterglow: { own: 8, other: 0.3 } },
  // The dome over a station from orbit (sim/domes.ts). push: units a step that whoever walks into it is thrown back; giants: × what the blows of a boss take off it; tell: s between two sparks of small bites
  dome: { push: 26, giants: 8, tell: 0.08 },
} satisfies Tuning;

/** How every energy dome recovers, the player's and the swarm's (sim/domehull.ts): after `rest` s without a hit, by the share `mend` of its full strength a second. */
export const DOME_HULL = { rest: 8, mend: 0.008 };

/**
 * How explosions and falling things wreck the map (sim/combat.ts). Obstacle hp, bullet/blast factors, fuses and topple
 * lengths per kind are terrain's OBSTACLE_TUNING (config/world/maps.ts); these are the sim-side reactions.
 */
export const DESTRUCTION = {
  hitEventGap: 0.15, // s between obstacleHit events for the same obstacle
  maxPending: 48, // chain reactions queued at once (more links just collapse)
  chainAp: 5, // fuel tanks and cars
  chainKnock: 420,
  topple: { time: 0.9, width: 30, damage: 260, ap: 6, knock: 380, obstacleDamage: 500, playerFrac: 0.6 },
  envOwner: 'env' as const, // kill credit for chain blasts and falling towers
  dashCrush: 1, // a mech dash smashes obstacles up to this OBSTACLE_TUNING crush tier (fences, crates, cars, bushes)
};
