// The player's record: every battle fought, and the badges those battles earned.
import { clock } from '../../core/text.ts';
import { T } from '../../text/index.ts';
import { h } from '../dom.ts';
import { BADGES, readCareer } from '../career.ts';
import { panel } from './kit.ts';
import type { Kit } from './kit.ts';

/** career() shows the record until the player closes it. */
export const createCareer = (kit: Kit) => () => kit.menu<void>((done) => {
  const career = readCareer(), words = T.screens.career;
  const totals: [string, string][] = [
    [words.battles, career.battles.toLocaleString()],
    [words.wins, career.wins.toLocaleString()],
    [words.kills, career.kills.toLocaleString()],
    [words.time, clock(career.seconds)],
    [words.strikes, career.strikes.toLocaleString()],
  ];
  return panel({ width: 720 },
    h('h2', {}, words.title, h('span', { class: 'muted' }, ` ${words.count(career.badges.length, BADGES.length)}`)),
    h('div', { class: 'lists' },
      h('div', { class: 'list' }, h('div', { class: 'rows' }, totals.map(([label, value]) =>
        h('div', { class: 'ln' }, h('span', {}, label), h('b', {}, value))))),
      h('div', { class: 'list' }, h('div', { class: 'rows' }, BADGES.map((id) => {
        const badge = T.screens.badges[id], has = career.badges.includes(id);
        return h('div', { class: `ln ${has ? '' : 'muted'}` },
          h('span', {}, has ? badge.name : `— ${badge.name}`), h('span', {}, badge.desc));
      })))),
    h('div', { class: 'row actions' }, kit.button(T.screens.close, () => done())));
});
