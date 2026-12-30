// The week's challenge: which battlefield, machine and rules it is, and what a run is worth (config/missions/challenge.ts).
import { CHALLENGE } from '../../config/index.ts';

export interface ChallengePlace { biome: string; settlement: string; size: string; weather: string; time: string }
export interface ChallengeSetup {
  index: number; id: string; from: number; to: number; seed: number;
  place: ChallengePlace; difficulty: string; weapon: string; loadout: string[]; swarm: number;
  upgrades: Record<string, number>; strikeLevels: Record<string, number>; abilities: string[];
}

const pick = <Item>(list: readonly Item[], index: number) => list[((index % list.length) + list.length) % list.length];
const SEED_MAX = 999999; // as the free-play setup has them: six digits, easy to say

/** The week `at` falls in: {index, id, from, to}, counted from the epoch in weeks. */
export function challengeWeek(at = Date.now()) {
  const epoch = Date.parse(CHALLENGE.epoch), index = Math.floor((at - epoch) / CHALLENGE.week);
  return { index, id: `w${index}`, from: epoch + index * CHALLENGE.week, to: epoch + (index + 1) * CHALLENGE.week };
}

/** This week's challenge: the same for everyone who opens the game in the same week. */
export function challengeFor(at = Date.now()): ChallengeSetup {
  const week = challengeWeek(at), n = week.index;
  return {
    ...week,
    seed: 1 + ((Math.imul(n, 2654435761) >>> 0) % SEED_MAX),
    place: { ...pick(CHALLENGE.places, n) },
    difficulty: pick(CHALLENGE.difficulties, n),
    weapon: pick(CHALLENGE.weapons, n),
    loadout: [...pick(CHALLENGE.loadouts, n)],
    swarm: pick(CHALLENGE.swarm, n),
    upgrades: { ...CHALLENGE.mech.upgrades },
    strikeLevels: { ...CHALLENGE.mech.strikeLevels },
    abilities: [...CHALLENGE.mech.abilities],
  };
}

/** 'S', 'A', 'B' or 'C' for the score of a run. */
export function gradeOf(score: number) {
  return CHALLENGE.grades.find((grade) => score >= grade.at)?.id ?? 'C';
}

/** The rank of a grade, for keeping the better of two: S 3, A 2, B 1, C 0. */
export const gradeRank = (grade: string) => 3 - ['S', 'A', 'B', 'C'].indexOf(grade);
