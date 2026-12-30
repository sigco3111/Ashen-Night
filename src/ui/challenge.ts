// The weekly challenge's record: the best run of each week (config/presentation/ui.ts RECORDS.challengeKey).
import { GAME } from '../config/index.ts';
import { RECORDS } from '../config/presentation/ui.ts';
import { load, store } from '../core/storage.ts';
import { gradeRank } from '../core/campaign/challenge.ts';

export interface ChallengeRun { score: number; time: number; kills: number; grade: string; at: number }

const KEY = GAME.saveKey + RECORDS.challengeKey;
const KEEP = 8; // weeks remembered: the best of the last eight, the older ones drop off

const all = () => load<Record<string, ChallengeRun>>(KEY) ?? {};

/** The best run of week `id`, or null. */
export const bestChallenge = (id: string) => all()[id] ?? null;

/** Store a run of week `id` when it beats what was there (a higher score, or the same score at a better grade). {best, previous, isNew}. */
export function recordChallenge(id: string, run: ChallengeRun) {
  const kept = all(), previous = kept[id] ?? null;
  const isNew = !previous || run.score > previous.score || (run.score === previous.score && gradeRank(run.grade) > gradeRank(previous.grade));
  if (!isNew) return { best: previous, previous, isNew };
  const next = { ...kept, [id]: run }, weeks = Object.keys(next).sort((a, b) => Number(b.slice(1)) - Number(a.slice(1))).slice(0, KEEP);
  store(KEY, Object.fromEntries(weeks.map((week) => [week, next[week]])));
  return { best: run, previous, isNew };
}
