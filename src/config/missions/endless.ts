import type { Tuning } from '../records.ts';
// Free play: the pacing of waves without end, what joins when, and the way out.

/**
 * Endless skirmish pacing (sim/director/endless.ts). A wave is a push followed by a breather; each wave spawns faster.
 * New machine types join at `unlock` seconds, first as a small intro group so the player meets them in the open.
 * Every `big.every` s a walking hive or a colossus comes (alternating); assaults pour in from one side during every
 * push. The stream comes as packs of `pack` bodies, bigger each wave. Every horde.every-th push is a horde (HORDE) and nothing else.
 */
export const ENDLESS = {
  calm: 8, // s of quiet before the first wave
  push: { base: 42, perWave: 3, max: 70 },
  breather: 16,
  breatherRate: 0.05, // share of the push rate that goes on during a breather
  pack: { base: 80, perWave: 9, max: 180, vary: 0.2 },
  rate: { base: 7, perWave: 1.4, max: 26 },
  unlock: { mite: 0, beetle: 30, flyer: 75, spitter: 110, bomber: 150, leaper: 200, charger: 250, cluster: 330, reaver: 380 },
  weights: { mite: 30, beetle: 2, flyer: 1.6, spitter: 1.4, bomber: 1.4, leaper: 1.4, charger: 0.8, cluster: 0.7, reaver: 0.5 },
  intro: { beetle: 3, flyer: 8, spitter: 3, bomber: 8, leaper: 4, charger: 2, cluster: 3, reaver: 1 },
  mortars: { first: 300, every: 160, count: 2, maxAlive: 4 },
  big: { first: 180, every: 150, order: ['brood', 'colossus'], broodPer: 0.5 }, // brood count grows by broodPer each round
  // assaults: at these parts of a push (the second from wave `twoFrom`), `size` bodies and `perWave` more each wave up to `max`
  assault: { at: [0.12, 0.66], twoFrom: 3, size: 260, perWave: 60, max: 900, mix: { mite: 24, bomber: 1, leaper: 1 } },
  horde: { every: 4, size: 4000, step: 1000, max: 8000, mix: { mite: 20, beetle: 1, flyer: 1, leaper: 1 } }, // `step` more each time
  reinforceEvery: 240, // s survived per mech more in reserve
  surge: { from: 0.7, mult: 1.45 }, // the last 30 % of every push pours in faster ('surge' event)
  incoming: 4, // s before a push ends the breather: 'waveIncoming' (drums, radio)
  picksFrom: 1, // every breather after this wave offers a perk pick (world.picks)
  // flanking pincers from behind and burrowers climbing out near the player, growing with the waves
  flank: { first: 100, every: [80, 120], size: 12, perWave: 1.8, max: 36, mix: { mite: 8, leaper: 1 } },
  burrow: { first: 170, every: [90, 140], size: 4, perWave: 0.5, max: 10, mix: { mite: 3, leaper: 1 } },
  sides: { first: 45, every: 80, maxActive: 2, kinds: ['survivors', 'beacon', 'cache'] },
  // extraction (input.extract): from wave minWave the player may call the dropship; it lands at a clear spot `dist`
  // away after `inbound` s (the swarm presses harder: rateMult, an assault of `breach`), waits `window` s, and boards
  // the player after `board` s inside r. Missing it is no death: the ship leaves and can be called again after `retry`.
  // Score × (scoreMult + perWave per wave past minWave, at most maxMult).
  extract: {
    minWave: 4, inbound: 45, window: 40, board: 3, r: 120, dist: [450, 950], clear: 70, rateMult: 1.5, breach: 140,
    landDamage: 400, landKnock: 600, retry: 40, scoreMult: 1.5, perWave: 0.1, maxMult: 3, linger: 4,
  },
} satisfies Tuning;
