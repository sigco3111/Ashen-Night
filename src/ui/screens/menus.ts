// Menus that only ask for a pick: title, difficulty, controls, pause, a lost night, the ending.
import { CONTROLS, DIFFICULTY, GAME, MISSIONS, NIGHT_ORDER, PROJECT } from '../../config/index.ts';
import { LANGUAGES, T, language } from '../../text/index.ts';
import { esc, h, keyLabel } from '../dom.ts';
import { lockIcon } from '../icons.ts';
import { difficultyRow, panel } from './kit.ts';
import type { PerfCopy } from './settings.ts';
import type { MissionResult } from '../../sim/director.ts';
import type { Kit } from './kit.ts';

type TitlePick = 'new' | 'continue' | 'replay' | 'skirmish' | 'challenge' | 'epilogue' | 'career' | 'controls' | 'settings' | 'credits' | { language: string };
export type Replay = { night: number; difficulty: string };
type NewVersion = Promise<string | null>;

const kbds = (codes: readonly string[]) => codes.map((code) => `<kbd>${keyLabel(code)}</kbd>`).join('');

/** The keys of the controls that are played with, as markup, by T.screens.keys.rows. */
function controlKeys({ mouse, leftClick, rightClick, click, hold, afterCode }: typeof T.screens.keys) {
  return {
    look: mouse, move: '<kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd>', fire: hold(leftClick), rockets: rightClick, dash: '<kbd>Shift</kbd>',
    jump: kbds(CONTROLS.jump), code: '<kbd>↑</kbd><kbd>↓</kbd><kbd>←</kbd><kbd>→</kbd>', throw: afterCode(leftClick), cancel: kbds(CONTROLS.cancel),
    map: hold(kbds(CONTROLS.map)), pause: kbds(CONTROLS.pause), turnPage: `${click} <kbd>Space</kbd>`, skip: kbds(CONTROLS.skipStory),
    pick: kbds(CONTROLS.pick.map((keys) => keys[0])), extract: kbds(CONTROLS.extract),
  };
}

/** The ways to play beside the story, in the order of the title screen. */
const FREE_MODES = ['replay', 'skirmish'] as const;
const modeName = (id: 'replay' | 'skirmish') => ({ replay: T.screens.replay, skirmish: T.screens.freePlay })[id];

/** 'Third night', as the title of that night has it; nothing for a number past the last. */
const nightName = (night: number) => MISSIONS[night]?.title.split(' · ')[0];

/** perfCopy() -> node with the button that copies the performance record, or null. */
export function createMenus(kit: Kit, perfCopy: PerfCopy) {
  const { show, menu, button, link } = kit;
  const toTitle = (done: (pick: 'title') => void, how?: { primary: boolean }) => button(T.screens.toTitle, () => done('title'), how);

  /** Buttons to every language but the one that is on, each in its own words. */
  const languageButtons = (done: (pick: { language: string }) => void) => Object.entries(LANGUAGES).filter(([id]) => id !== language)
    .map(([id, name]) => button(name, () => done({ language: id }), { quiet: true, lang: id }));

  /** A line at the top of the title that shows once `newer` (a promise) has come to a version, whenever that is; it moves nothing else. */
  function newerLine(newer: NewVersion) {
    const words = T.screens.title, line = h('div', { class: 'newer hidden', role: 'status' });
    newer.then((version) => {
      if (!version) return;
      line.append(words.newer(version), link(PROJECT.play, words.toNewer));
      line.classList.remove('hidden');
    });
    return line;
  }

  return {
    /**
     * The story in the middle, the other modes under it. night: the one a save goes on with, null without a save; modesOpen: may the
     * others be played; newer: promise of the version that is out if it is a newer one, else of null. Resolves with what was picked, a language as {language}.
     */
    title({ night, modesOpen, newer }: { night: number | null; modesOpen: boolean; newer: NewVersion }) {
      const { title: words, controls, settings, credits } = T.screens;
      return menu<TitlePick>((done) => h('div', { class: 'overlay light' }, newerLine(newer), h('div', { class: 'title-wrap main' },
        h('h1', { class: 'title' }, T.title),
        h('div', { class: 'story-start' }, night === null
          ? button(words.start, () => done('new'), { primary: true })
          : [button([words.resume, nightName(night) && h('small', {}, nightName(night))], () => done('continue'), { primary: true }),
            button(words.restart, () => done('new'), { quiet: true })]),
        // the weekly challenge asks nothing of the story: it stands on its own above the modes that it opens
        h('div', { class: 'modes solo two' },
          button([h('b', {}, T.screens.challenge.title), h('small', {}, words.challengeNote)], () => done('challenge')),
          button([h('b', {}, T.missions.epilogue.title), h('small', {}, words.epilogueNote)], () => done('epilogue'))),
        h('div', { class: `modes ${modesOpen ? '' : 'locked'}` }, FREE_MODES.map((id) => button(
          modesOpen ? [h('b', {}, modeName(id)), h('small', {}, words.modes[id])] : [h('span', { class: 'lock', html: lockIcon }), modeName(id)],
          () => done(id), { disabled: !modesOpen }))),
        modesOpen ? null : h('div', { class: 'modes-note' }, words.locked),
        h('div', { class: 'row links' }, button(controls, () => done('controls'), { quiet: true }), button(settings, () => done('settings'), { quiet: true }),
          button(T.screens.career.title, () => done('career'), { quiet: true }),
          button(credits.title, () => done('credits'), { quiet: true }), languageButtons(done)),
        h('div', { class: 'foot' }, `${words.headphones} · v${GAME.version}`))));
    },

    difficulty: () => menu<string | null>((done) => panel({ width: 520 },
      h('h2', {}, T.screens.difficulty),
      Object.entries(DIFFICULTY).map(([id, { label }]) => button(
        [label, h('small', {}, T.screens.difficulties[id as keyof typeof T.screens.difficulties])],
        () => done(id), { primary: id === 'normal' }
      )),
      button(T.screens.back, () => done(null)))),

    /** The nights of the story to play again, the last one played in front. Resolves {night, difficulty}, or null (back). */
    replay({ night: last = 1, difficulty = 'normal' }: Partial<Replay>) {
      const setup = { difficulty };
      return menu<Replay | null>((done) => panel({ width: 680 },
        h('h2', {}, T.screens.replay),
        difficultyRow(kit, setup),
        h('div', { class: 'nights' }, NIGHT_ORDER.map((night) => button(MISSIONS[night].title, () => done({ ...setup, night }), { primary: night === last }))),
        h('div', { class: 'row actions' }, button(T.screens.back, () => done(null)))));
    },

    controls() {
      const { keys, controls, close } = T.screens, markup = controlKeys(keys);
      return menu<void>((done) => panel({ width: 480 },
        h('h2', {}, controls),
        h(
          'table', { class: 'controls' },
          Object.entries(keys.rows).map(([id, does]) => h('tr', {}, h('td', { class: 'muted' }, does), h('td', { html: markup[id as keyof typeof markup] })))
        ),
        button(close, () => done(), { primary: true })));
    },

    pause() {
      const { pause: words, controls, settings } = T.screens;
      return menu<'resume' | 'title' | 'restart' | 'controls' | 'settings'>((done) => panel({ width: 420 },
        h('h2', {}, words.title),
        button(words.resume, () => done('resume'), { primary: true }),
        button(controls, () => done('controls')),
        button(settings, () => done('settings')),
        button(words.restart, () => done('restart')),
        toTitle(done),
        perfCopy()));
    },

    /** lost: with what the night was lost; ownFault: a word of T.screens.fail on how the player's own fire did it. */
    fail(canEase: boolean, { lost, ownFault }: MissionResult) {
      const words = T.screens.fail;
      return menu<'retry' | 'ease' | 'title'>((done) => panel({ width: 480 },
        h('h2', {}, words.lost[lost as keyof typeof words.lost]),
        ownFault ? h('p', {}, words[ownFault as 'own' | 'ownSite']) : null,
        button(words.retry, () => done('retry'), { primary: true }),
        canEase ? button(words.ease, () => done('ease')) : null,
        toTitle(done)));
    },

    /** opened: the other modes have just become playable. */
    ending(opened: boolean) {
      const words = T.screens.ending;
      return menu<'title'>((done) => h('div', { class: 'overlay' }, h('div', { class: 'title-wrap' },
        h('h1', { class: 'title' }, words.end),
        opened ? h('p', { class: 'opened' }, words.opened) : null,
        toTitle(done, { primary: true }))));
    },

    error: (text: string) => show(h('div', { id: 'boot-err' }, h('div', { class: 'panel', html: esc(text) }))),
  };
}
