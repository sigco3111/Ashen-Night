// The week of the challenge, and what a run of it is worth: the same week is the same fight for everybody.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CHALLENGE } from '../src/config/index.ts';
import { challengeFor, challengeWeek, gradeOf, gradeRank } from '../src/core/campaign/challenge.ts';

const at = (iso) => Date.parse(iso);

test('a week lasts seven days, counted from the epoch', () => {
  assert.equal(challengeWeek(at('2025-12-29T00:00:00+09:00')).index, 0);
  assert.equal(challengeWeek(at('2026-01-04T23:59:00+09:00')).index, 0);
  assert.equal(challengeWeek(at('2026-01-05T00:00:00+09:00')).index, 1);
  const week = challengeWeek(at('2026-01-02T10:00:00+09:00'));
  assert.equal(week.to - week.from, CHALLENGE.week);
});

test('everyone in the same week gets the same challenge', () => {
  const a = challengeFor(at('2026-01-02T10:00:00+09:00')), b = challengeFor(at('2026-01-04T23:00:00+09:00'));
  assert.deepEqual(a, b);
  assert.ok(a.seed >= 1 && a.seed <= 999999, 'the seed is one the setup screen could show');
  assert.ok(a.loadout.length > 0 && a.loadout.length <= 4, 'the loadout fits the slots');
  assert.ok(a.place.biome && a.place.weather && a.place.time && a.place.size);
});

test('no two weeks running are the same fight', () => {
  const weeks = Array.from({ length: 12 }, (_, index) => challengeFor(at('2025-12-29T00:00:00+09:00') + index * CHALLENGE.week));
  const same = weeks.find((week, index) => index > 0 && week.place.biome === weeks[index - 1].place.biome);
  assert.equal(same, undefined, 'the ground changes every week');
  assert.ok(new Set(weeks.map((week) => week.seed)).size === weeks.length, 'every week has its own map');
});

test('grades follow the score, S first', () => {
  assert.equal(gradeOf(Number.MAX_SAFE_INTEGER), 'S');
  assert.equal(gradeOf(0), 'C');
  for (const grade of CHALLENGE.grades) assert.equal(gradeOf(grade.at), grade.id);
  assert.ok(gradeRank('S') > gradeRank('A') && gradeRank('A') > gradeRank('B') && gradeRank('B') > gradeRank('C'));
});
