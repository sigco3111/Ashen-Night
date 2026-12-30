// The weekly challenge: what this week's battle is, what the player did in it so far, and the way in.
import { DIFFICULTY, MISSIONS, STRIKES, WEAPONS } from '../../config/index.ts';
import { clock } from '../../core/text.ts';
import { T, language } from '../../text/index.ts';
import { h } from '../dom.ts';
import { optionLabel } from '../skirmish.ts';
import { panel } from './kit.ts';
import type { ChallengeSetup } from '../../core/campaign/challenge.ts';
import type { ChallengeRun } from '../challenge.ts';
import type { Kit } from './kit.ts';

/** "12월 29일" in the language that is on. */
const day = (at: number) => new Intl.DateTimeFormat(language === 'ko' ? 'ko-KR' : 'en-GB', { month: 'short', day: 'numeric' }).format(new Date(at));

/** One line of the brief: what it is called on the left, what it is on the right. */
const row = (label: string, value: string) => h('div', { class: 'ln' }, h('span', {}, label), h('b', {}, value));

/** What the challenge is: the ground and the mech, then the rules and the record of the week. */
const brief = (setup: ChallengeSetup, best: ChallengeRun | null) => {
  const words = T.screens.challenge, place = setup.place;
  const ground = [optionLabel('biome', place.biome), optionLabel('weather', place.weather), optionLabel('time', place.time)].join(' · ');
  const mech = WEAPONS[setup.weapon]?.name ?? setup.weapon, strikes = setup.loadout.map((id) => STRIKES[id]?.name ?? id).join(' · ');
  return [
    h('div', { class: 'note small' }, `${words.week(day(setup.from), day(setup.to - 86400000))} · ${words.opens}`),
    h('div', { class: 'lists' },
      h('div', { class: 'list' }, row(words.place, ground), row(T.screens.difficulty, DIFFICULTY[setup.difficulty]?.label ?? setup.difficulty),
        row(words.mech, mech), row(words.loadout, strikes)),
      h('div', { class: 'list' }, row(words.rules, words.swarm(setup.swarm.toFixed(2))),
        row(words.best, best ? `${words.grade} ${best.grade} · ${T.screens.points(best.score.toLocaleString())} · ${clock(best.time)}` : words.none))),
    h('div', { class: 'note small' }, words.noShop),
  ];
};

/** challenge(setup, best) resolves true when the player starts it, false when they go back. */
export const createChallenge = (kit: Kit) => (setup: ChallengeSetup, best: ChallengeRun | null) => kit.menu<boolean>((done) => panel({ width: 720 },
  h('h2', {}, T.screens.challenge.title),
  ...brief(setup, best),
  h('div', { class: 'row actions' }, kit.button(T.screens.back, () => done(false)), kit.button(T.screens.challenge.start, () => done(true), { primary: true }))));

/** Where the challenge is fought, as the loading screen names it: the free-play title, since it is that battlefield. */
export const challengeEyebrow = () => MISSIONS.skirmish.title;
