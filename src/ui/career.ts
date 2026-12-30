// The player's record over every battle, and the badges it earns (config/presentation/ui.ts RECORDS.careerKey). It lies beside the
// saves and outlives them: a new story does not wipe it, and neither does finishing one.
import { BIOMES, GAME } from '../config/index.ts';
import { RECORDS } from '../config/presentation/ui.ts';
import { gradeRank } from '../core/campaign/challenge.ts';
import { load, store } from '../core/storage.ts';
import { bestFor } from './skirmish.ts';
import type { MissionResult } from '../sim/director.ts';

export interface Career {
  battles: number; wins: number; kills: number; seconds: number; strikes: number;
  bestKills: number; bestStrikeKills: number; bestWave: number; extractions: number; flawless: number;
  storyFinished: boolean; bestGrade: string; badges: BadgeId[];
}

/** The badges, in the order the record shows them. */
export const BADGES = [
  'firstWin', 'storyEnd', 'kills100', 'kills1000', 'career10k', 'strike500',
  'flawless', 'wave10', 'extracted', 'challengeS', 'fivePlaces',
] as const;
export type BadgeId = typeof BADGES[number];

const KEY = GAME.saveKey + RECORDS.careerKey;

export const emptyCareer = (): Career => ({
  battles: 0, wins: 0, kills: 0, seconds: 0, strikes: 0,
  bestKills: 0, bestStrikeKills: 0, bestWave: 0, extractions: 0, flawless: 0,
  storyFinished: false, bestGrade: 'C', badges: [],
});

/** Everything fought so far. */
export function readCareer(): Career {
  const kept = load<Partial<Career>>(KEY) ?? {};
  return { ...emptyCareer(), ...kept, badges: [...(kept.badges ?? [])] };
}

/** What a record has earned that it does not show yet. */
function earned(career: Career): BadgeId[] {
  const rules: Record<BadgeId, () => boolean> = {
    firstWin: () => career.wins >= 1,
    storyEnd: () => career.storyFinished,
    kills100: () => career.bestKills >= 100,
    kills1000: () => career.bestKills >= 1000,
    career10k: () => career.kills >= 10000,
    strike500: () => career.bestStrikeKills >= 500,
    flawless: () => career.flawless >= 1,
    wave10: () => career.bestWave >= 10,
    extracted: () => career.extractions >= 1,
    challengeS: () => career.bestGrade === 'S',
    fivePlaces: () => BIOMES.filter((biome) => bestFor(biome)).length >= 5,
  };
  return BADGES.filter((id) => !career.badges.includes(id) && rules[id]());
}

/** Write the record and return the badges this battle earned for the first time. */
function commit(career: Career): BadgeId[] {
  const fresh = earned(career);
  career.badges = [...career.badges, ...fresh];
  store(KEY, career);
  return fresh;
}

/** Book a battle that was played to its end; returns the badges it earned for the first time. */
export function noteBattle(result: MissionResult) {
  const career = readCareer();
  career.battles += 1;
  career.kills += result.kills;
  career.seconds += result.time;
  career.strikes += result.strikes;
  career.bestKills = Math.max(career.bestKills, result.kills);
  career.bestStrikeKills = Math.max(career.bestStrikeKills, result.killsBy.strike ?? 0);
  career.bestWave = Math.max(career.bestWave, result.wave ?? 0);
  if (result.extracted) career.extractions += 1;
  if (result.won) {
    career.wins += 1;
    if (!result.ejects) career.flawless += 1;
  }
  return commit(career);
}

/** Book the grade of a challenge run, where it is the best one yet. */
export function noteGrade(grade: string) {
  const career = readCareer();
  if (gradeRank(grade) > gradeRank(career.bestGrade)) career.bestGrade = grade;
  return commit(career);
}

/** The story was seen to its end. */
export function noteStoryEnd() {
  const career = readCareer();
  career.storyFinished = true;
  return commit(career);
}
