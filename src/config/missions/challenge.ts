import type { Tuning } from '../records.ts';
// A week's challenge (core/campaign/challenge.ts): one battlefield, one machine and one set of rules for everyone who plays it in
// that week. Places, difficulties, guns and loadouts are picked from these lists by the week's number, so the same week is the
// same fight for everybody, and no shop stands between the player and it: what the mech has is written here.

export const CHALLENGE = {
  epoch: '2025-12-29T00:00:00+09:00', // a Monday: the week of the challenge changes every Monday at 00:00
  week: 604800000, // ms in a week
  // the battlefields, in the order the weeks take them: {biome, settlement, size, weather, time} as the free-play setup has them
  places: [
    { biome: 'township', settlement: 'town', size: 'medium', weather: 'rain', time: 'night' },
    { biome: 'badlands', settlement: 'mining', size: 'medium', weather: 'clear', time: 'dusk' },
    { biome: 'metro', settlement: 'city', size: 'medium', weather: 'fog', time: 'predawn' },
    { biome: 'industrial', settlement: 'industrial', size: 'medium', weather: 'storm', time: 'night' },
    { biome: 'farmland', settlement: 'farmstead', size: 'medium', weather: 'snow', time: 'night' },
    { biome: 'ashplain', settlement: 'outpost', size: 'medium', weather: 'ash', time: 'dusk' },
    { biome: 'frost', settlement: 'village', size: 'medium', weather: 'snow', time: 'predawn' },
    { biome: 'hive', settlement: 'ruins', size: 'medium', weather: 'ash', time: 'night' },
  ],
  difficulties: ['normal', 'normal', 'hard', 'story'],
  weapons: ['gatling', 'autocannon', 'piercing', 'scatter'],
  loadouts: [
    ['strafe', 'barrage', 'sentry', 'resupply'],
    ['cluster', 'napalm', 'squad', 'emp'],
    ['airstrike', 'railgun', 'wing', 'resupply'],
    ['strafe', 'emp', 'sentry', 'squad'],
    ['barrage', 'napalm', 'airstrike', 'resupply'],
  ],
  // What everyone goes out with that week: levels of the mech's upgrades, of the strikes, and its abilities.
  mech: {
    upgrades: { armor: 1, cannon: 2, rockets: 1 } as Record<string, number>,
    strikeLevels: { strafe: 1, barrage: 1 } as Record<string, number>,
    abilities: ['dash'] as string[],
  },
  swarm: [1, 1.15, 1.3, 0.9], // machines that come and that stand at once, × the usual
  // What a run is worth: S, A or B from these scores; anything less is a C.
  grades: [{ id: 'S', at: 10000 }, { id: 'A', at: 6000 }, { id: 'B', at: 3000 }],
} satisfies Tuning;
