// What a battle came to: one sheet for a night of the story and an endless run.
import { BREACH, DEFENCE_RECIPE, MISSIONS, WEAPONS } from '../../config/index.ts';
import { clock } from '../../core/text.ts';
import { T } from '../../text/index.ts';
import { h } from '../dom.ts';
import { optionLabel, recordEndless } from '../skirmish.ts';
import type { ChallengeSetup } from '../../core/campaign/challenge.ts';
import type { ChallengeRun } from '../challenge.ts';
import { resultSheet } from './resultsheet.ts';
import type { MissionResult } from '../../sim/director.ts';
import type { Sheet, Figure } from './resultsheet.ts';
import type { Kit } from './kit.ts';

type ResultWords = typeof T.screens.results;
type Definition = typeof MISSIONS[keyof typeof MISSIONS];

const percent = (count: number) => `${count}%`;
const parts = (count: number) => `+${count.toLocaleString()}`;

/** "2 / 3" with a mark for each. */
const tally = (label: string, count: number, of: number) => ({ label, text: `${count} / ${of}`, marks: Array.from({ length: of }, (_, index) => +(index < count)), bad: !count });
const held = ({ time }: MissionResult, mission: Definition, words: ResultWords) => ({ label: words.survived, count: time, format: clock });

/** The figure a battle was about, by mission.objective. */
const OUTCOMES: Record<string, (result: MissionResult, mission: Definition, words: ResultWords) => Figure> = {
  rampart: (res, mission, words) => (res.structureAlive
    ? held(res, mission, words)
    : { label: T.structures.refuge.name, text: words.collapsed, marks: [0], bad: true }), // what the night was lost with
  endless: held,
  defend: ({ structureAlive, structureHp: hp, evacuated, stationStands }, mission, words) => (stationStands
    ? { label: words.evacuated, count: evacuated, format: words.persons, bad: !structureAlive }
    : structureAlive
    ? { label: words.building, count: Math.max(1, Math.round(hp * 100)), format: percent, marks: [hp] }
    : { label: words.buildingLost, text: words.collapsed, marks: [0], bad: true }),
  nests: (res, { nests }, words) => tally(words.nests, nests!, nests!), // the night is not won before
  lines: ({ linesHeld }, { recipe }, words) => tally(words.lines, linesHeld!, DEFENCE_RECIPE.special.stronghold.lines.length),
  breach: ({ linesBroken, baseDown }, mission, words) => (linesBroken === BREACH.lines.length && !baseDown
    ? { label: words.base, text: words.baseStands, bad: true } // all walls are down and it is lost: the base is what was missing
    : tally(words.walls, linesBroken!, BREACH.lines.length)),
  convoy: ({ trucksSaved, trucksTotal }, mission, words) => tally(words.trucks, trucksSaved, trucksTotal),
  finale: (res, mission, words) => ({ label: words.boss, text: words.bossDown }),
};
const outcome = (res: MissionResult, mission: Definition) => ({ ...OUTCOMES[mission.objective](res, mission, T.screens.results), main: true });

/** id: 'won' | 'half' | 'extracted' */
const verdictOf = (id: 'won' | 'half' | 'extracted') => ({ text: T.screens.results[id], look: id === 'half' ? 'half' : undefined });

const kills = (res: MissionResult) => ({ label: T.screens.results.kills, count: res.kills });

/** The score, with the run to compare it with: the best so far, or the one that was just beaten. */
function score(points: number, { isNew, previous, best }: { isNew: boolean; previous: { score: number; time: number } | null; best: { score: number; time: number } | null }) {
  const other = isNew ? previous : best, words = T.screens.results;
  const than = other && `${isNew ? words.previous : words.best} ${T.screens.points(other.score.toLocaleString())} · ${clock(other.time)}`;
  return { label: words.score, count: points, tag: isNew && words.newRecord, than };
}

/** Rows about the fight. What did not happen has no row. */
const fightRows = ({ strikes, ejects, killsBy = {} as MissionResult['killsBy'], allyLosses, peopleLost, leftBehind }: MissionResult, words = T.screens.results) => ([
  [words.leftBehind, leftBehind, words.persons],
  [words.strikes, strikes], [words.byStrikes, killsBy.strike], [words.byTurrets, killsBy.sentry], [words.byAllies, killsBy.ally],
  [words.byEscorts, killsBy.wing], [words.lostAllies, allyLosses, words.machines], [words.people, peopleLost, words.persons], [words.ejects, ejects, words.times],
] as [string, number | undefined, ((count: string) => string)?][]).filter(([, count]) => count).map(([label, count, format = String]) => [label, format(count!.toLocaleString())]);

const timeRow = ({ time }: MissionResult, objective: string) => [T.screens.results[objective === 'lines' || objective === 'defend' ? 'survived' : 'time'], clock(time)];

/** The base behind the walls of a breakthrough, once it is down. */
const baseRows = ({ baseDown }: MissionResult, words = T.screens.results) => (baseDown ? [[words.base, words.baseDown]] : []);

/** calm(): whether figures stand still from the start. */
export function createResults(kit: Kit, calm: () => boolean) {
  const show = (content: Sheet) => resultSheet(kit, calm(), content);

  return {
    /** An endless run is over: its record is stored here. setup is what skirmish() resolved. Resolves 'retry' (same place) | 'setup' | 'menu'. */
    endlessResults(res: MissionResult, { biome, code, name, weapon }: { biome: string; code: string; name?: string; weapon: string }) {
      const record = recordEndless(biome, { score: res.score, time: res.time, kills: res.kills, code, name, at: Date.now() }), words = T.screens.results;
      return show({
        verdict: res.extracted && verdictOf('extracted'),
        place: name || words.endless,
        about: [T.screens.freePlay, optionLabel('biome', biome), WEAPONS[weapon]?.name, res.ownFault ? T.screens.fail[res.ownFault as 'own' | 'ownSite'] : undefined],
        figures: [outcome(res, MISSIONS.skirmish), score(res.score, record), { label: words.wave, count: res.wave }],
        lists: [{ rows: [
          [words.kills, res.kills.toLocaleString()],
          ...[[words.wrecked, res.wrecked], [words.caches, res.caches]].filter(([, count]) => count),
          ...fightRows(res),
        ] }],
        foot: h('div', { class: 'seed-share' }, h('span', { class: 'muted' }, T.screens.free.code), h('b', {}, code),
          kit.button(words.copy, () => kit.copy(code, T.screens.free.copied))),
        choices: [[words.samePlace, 'retry'], [words.setup, 'setup'], [T.screens.toTitle, 'menu']],
      });
    },

    /** The eighth night is over: what it came to, and the way back in. Resolves 'retry' or 'menu'. */
    epilogueResults(res: MissionResult) {
      const words = T.screens.results;
      return show({
        verdict: res.extracted ? verdictOf('extracted') : false,
        place: MISSIONS.epilogue.title,
        figures: [outcome(res, MISSIONS.epilogue), { label: words.wave, count: res.wave }, { label: words.score, count: res.score }],
        lists: [{ rows: [[words.kills, res.kills.toLocaleString()], ...fightRows(res)] }],
        choices: [[words.samePlace, 'retry'], [T.screens.toTitle, 'menu']],
      });
    },

    /**
     * A run of the weekly challenge is over: what it was fought under, the grade it earned and the best of the week it stands
     * against. record: what recordChallenge() answered. Resolves 'retry' (the same challenge again) or 'menu'.
     */
    challengeResults(res: MissionResult, { setup, grade, record }: { setup: ChallengeSetup; grade: string; record: { best: ChallengeRun; previous: ChallengeRun | null; isNew: boolean } }) {
      const words = T.screens.results, challenge = T.screens.challenge;
      return show({
        verdict: res.extracted ? verdictOf('extracted') : false,
        place: `${challenge.title} · ${optionLabel('biome', setup.place.biome)}`,
        about: [optionLabel('weather', setup.place.weather), optionLabel('time', setup.place.time), T.screens.difficulty],
        figures: [
          outcome(res, MISSIONS.skirmish),
          { label: challenge.grade, text: grade, look: 'gain' },
          score(res.score, record),
          { label: words.wave, count: res.wave },
        ],
        lists: [{ rows: [[words.kills, res.kills.toLocaleString()], ...fightRows(res)] }],
        choices: [[challenge.again, 'retry'], [T.screens.toTitle, 'menu']],
      });
    },

    /** A night of the story was won. replay: it was played again, and its parts are not kept. */
    results(res: MissionResult, missionId: number, replay = false) {
      const mission = MISSIONS[missionId], main = outcome(res, mission), words = T.screens.results;
      const time = mission.objective === 'rampart' ? [] : [timeRow(res, mission.objective)];
      const ledger = res.parts.filter((part) => part.amount).map((part) => [part.label, parts(part.amount)]);
      return show({
        verdict: verdictOf(main.bad ? 'half' : 'won'),
        place: mission.title,
        figures: [main, kills(res), ...(replay ? [] : [{ label: words.gained, count: res.salvage, format: parts, look: 'gain' }])],
        lists: [
          { title: words.fight, rows: [...time, ...baseRows(res), ...fightRows(res)] },
          { title: words.ledger, rows: replay ? [] : ledger, look: 'gain' },
        ],
        choices: [[T.screens.next]],
      });
    },
  };
}
