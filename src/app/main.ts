// App controller: title → story ↔ missions → ending. Owns the frame loop, saving and settings (loading.ts and mission.ts
// prepare and play one battlefield).
import stories from 'story-json';
import workerCode from 'sound-worker';
import song from 'song-file';
import { GAME, STRIKES, DIFFICULTY, LOADING, MISSIONS, SCREENS } from '../config/index.ts';
import { fillSlots, fitLevels, kitFor, newCampaign, refundClosed, unlockStrike, nthOf, STARTING_STRIKES, LOADOUT_STRIKES } from '../core/campaign/progress.ts';
import { challengeFor, gradeOf } from '../core/campaign/challenge.ts';
import { createPerf } from '../core/perf.ts';
import { forget, load, store } from '../core/storage.ts';
import { inBackground } from '../core/tasks.ts';
import { markFinished, modesOpen, noteChoices } from '../core/campaign/unlocks.ts';
import { buildMissionMap } from '../sim/world.ts';
import { explode } from '../sim/combat.ts';
import { createStory } from '../story/story.ts';
import { readStory } from '../story/reader.ts';
import { nightAhead, printOf, resumeStory } from '../story/resume.ts';
import { applyMissionResult, describeMods, factsOf } from '../story/consequences.ts';
import { T, language } from '../text/index.ts';
import { createRenderer } from '../render/renderer3d.ts';
import { createBackdrop } from '../render/backdrop.ts';
import { createAudio } from '../audio/index.ts';
import { createHud } from '../ui/hud.ts';
import { forgetMet } from '../ui/met.ts';
import { landOf, ordersOf } from '../ui/orders.ts';
import { createScreens } from '../ui/screens.ts';
import { createPerfOverlay, perfReport } from '../ui/perf.ts';
import { codeText } from '../ui/dom.ts';
import { shareCode } from '../ui/skirmish.ts';
import { bestChallenge, recordChallenge } from '../ui/challenge.ts';
import { noteBattle, noteGrade, noteStoryEnd } from '../ui/career.ts';
import { createInput } from './input.ts';
import { rememberedLanguage, speak } from './language.ts';
import { createLoader } from './loading.ts';
import { createMissionRunner } from './mission.ts';
import { newerRelease } from './release.ts';
import { keepNight, nightAgain } from './replays.ts';
import { createResults } from '../story/results.ts';
import { SHORTCUT_SALVAGE, nightOf, skipTo, skirmishOf } from './shortcuts.ts';
import { steady } from './steady.ts';
import type { Campaign } from '../core/campaign/progress.ts';
import type { StoryReader } from '../story/story.ts';
import type { StoryResults } from '../story/results.ts';
import type { Load } from './loading.ts';
import type { FrameLoop } from './mission.ts';
import type { GameMap } from '../sim/terrain.ts';
import type { Replay } from '../ui/screens/menus.ts';
import type { FreePlay } from '../ui/screens/freeplay.ts';
import type { Mods } from '../sim/types.ts';

type Night = Pick<Load, 'onWon'> & { keep(): void; begun(): void; replay?: boolean };
type FreeSetup = Pick<FreePlay, 'skirmish' | 'code' | 'weapon' | 'name'> & Partial<Pick<FreePlay, 'map'>> &
  Pick<Campaign, 'seed' | 'difficulty' | 'loadout' | 'abilities' | 'upgrades' | 'strikeLevels'>;

speak(rememberedLanguage());

function pageElement(id: string) {
  const element = document.getElementById(id);
  if (!element) throw new Error('Missing page element #' + id);
  return element;
}

function pageCanvas(id: string): HTMLCanvasElement {
  const element = pageElement(id);
  if (isCanvas(element)) return element;
  throw new Error('Expected canvas #' + id);
}

function isCanvas(element: HTMLElement): element is HTMLCanvasElement {
  return element.tagName.toLowerCase() === 'canvas';
}

const canvas = pageCanvas('game');
const audio = createAudio({ workerCode, song });
const perf = createPerf();
const screens = createScreens(pageElement('screen'), audio, { perfText, calm: () => settings.reduceShake || matchMedia('(prefers-reduced-motion: reduce)').matches });
const hud = createHud(pageElement('hud'));
const input = createInput(canvas);
const settings = input.settings;
audio.setVolume(settings);
hud.applySettings(settings);
// Created by start, before the first frame.
let renderer: ReturnType<typeof createRenderer>, backdrop: ReturnType<typeof createBackdrop>;
let loader: ReturnType<typeof createLoader>, missions: ReturnType<typeof createMissionRunner>;
let overlay: ReturnType<typeof createPerfOverlay>;
let campaign: Campaign | null = null, story: StoryReader | null = null;
const storyPrint = printOf(stories), newer = newerRelease();

function save() {
  if (!campaign || !story) throw new Error('Cannot save without an active story');
  campaign.storyState = story.save();
  campaign.print = storyPrint;
  store(GAME.saveKey, campaign);
}

// ---------- frame loop ----------
/** mode: 'menu' (2D backdrop), 'loading' (nothing is drawn: the loading screen covers the page) or 'mission' (onFrame). */
const loop: FrameLoop = { mode: 'menu', world: null, last: 0, mood: 0, onFrame: null };
const draw = steady((now: number, dt: number) => {
  if (loop.mode === 'mission') {
    perf.frame(now);
    loop.onFrame?.(dt);
  } else if (loop.mode === 'menu') backdrop(dt, loop.mood);
});
function frame(now: number) {
  requestAnimationFrame(frame); // first: whatever goes wrong in this one, there is a next
  const dt = Math.min(GAME.maxFrame, (now - (loop.last || now)) / 1000);
  loop.last = now;
  draw(now, dt);
}

// ---------- story ----------
async function runStory(run: Campaign, reader: StoryReader): Promise<void> {
  const view = screens.createStoryView();
  const openView = () => {
    view.mount();
    audio.startMusic('story');
  };
  loop.mode = 'menu';
  openView();
  const finished = await readStory(reader, view, {
    onUnlock: (id) => unlock(run, id),
    async onMission(id) {
      run.pendingMission = id;
      save();
      if (!(await playMission(run, reader, id))) return false;
      openView();
      loop.mood = nthOf(id) >= SCREENS.lateFrom ? 1 : 0;
      return true;
    },
  });
  view.close();
  if (!finished) return boot();
  const opened = !modesOpen(settings);
  markFinished();
  toastBadges(noteStoryEnd());
  forget(GAME.saveKey);
  await screens.ending(opened);
  campaign = null;
  return boot();
}

/** Say what each badge a battle earned is. */
const toastBadges = (ids: ReturnType<typeof noteBattle>) => ids.forEach((id) => screens.toast(T.screens.career.earned(T.screens.badges[id].name)));

function unlock(run: Campaign, id: string) {
  if (!unlockStrike(run, id)) return;
  const { name, code } = STRIKES[id];
  screens.toast(`${T.screens.app.newStrike(name)}  ${codeText(code)}`);
}

// ---------- missions ----------
/** Play a night of the story until it is won. Resolves false when the player left for the title. */
async function playMission(run: Campaign, reader: StoryReader, id: number) {
  let paid: number | null = null; // the salvage of the night as far as it has been given out
  const facts = factsOf(reader);
  noteChoices(facts);
  const left = await playNight(run, id, createResults(id, facts, true, undefined, settings.swarm), {
    keep: save,
    begun: () => keepNight(id, run, facts),
    onWon(result) { // as soon as the night is won, and again before the results: a page closed in between has still won it
      run.salvage += result.salvage - (paid ?? 0);
      if (paid === null) applyMissionResult(id, reader, result);
      paid = result.salvage;
      run.pendingMission = null;
      save();
    },
  });
  if (left) campaign = null;
  return !left;
}

/** Any night once more, from the title. Neither the story nor its save hears of it, and it earns no parts. */
async function runReplay() {
  story = null; // the settings of the pause would save it with this mech
  let previous: Partial<Replay> = {};
  for (;;) {
    const setup = await screens.replay(previous);
    if (!setup) break;
    previous = setup;
    const { night, difficulty } = setup, again = nightAgain(night, stories[language], settings.swarm);
    const run = { ...again.campaign, difficulty };
    campaign = run;
    const keep = () => keepNight(night, run);
    const left = await playNight(run, night, again.results, { keep, begun: keep, replay: true });
    setup.difficulty = run.difficulty; // it may have been changed on the way
    campaign = null;
    if (left === 'title') return;
  }
}

/**
 * Prepare and play a night with the campaign's mech until it is won, then show the results. results: how the nights before it went (createResults), which can be picked
 * for a past one. how: {keep() stores the campaign when it changed, begun() remembers how the night is begun, onWon(result) once the night is won and once more when the player leaves it, replay: a past night, whose preparation may be left}. Resolves null when won, else how the player left:
 * 'back' or 'title'. The first night of the story has no preparation: there is nothing to spend and nothing to choose from yet.
 */
async function playNight(run: Campaign, id: number, results: StoryResults, { keep, begun, onWon, replay = false }: Night) {
  refundClosed(run, id);
  fillSlots(run, id);
  const prepared = replay || nthOf(id) > 1, told = () => ({ ...ordersOf(id, results.mods, run.refunds), rewards: describeMods(results.mods, undefined, settings.swarm) });
  let again = false; // the last attempt was lost
  for (;;) {
    // fresh each attempt: the last one may lie in ruins
    const mapFor = (mods: Mods) => inBackground(buildMissionMap(id, { seed: run.seed, mods }), LOADING.idleBudget);
    let mapJob = mapFor(results.mods), place = landOf(id, results.mods);
    /** Other results were picked: what is told of the night then, and its map, a new one where they lead elsewhere. */
    const repick = () => {
      if (landOf(id, results.mods) !== place) {
        mapJob.stop();
        mapJob = mapFor(results.mods);
        place = landOf(id, results.mods);
      }
      return { orders: told(), map: mapJob.done };
    };
    if (prepared && await screens.prep(run, id, { orders: told(), ...(replay && { results, repick }) }, mapJob.done, replay) === 'back') {
      mapJob.stop();
      return 'back';
    }
    begun();
    const { mods } = results, orders = told();
    const kit = { ...kitFor(run, id), mods };
    const info = { eyebrow: MISSIONS[id].title, title: landOf(id, mods), ...orders, arena: MISSIONS[id].arena };
    const out = await missions.run(id, { ...kit, replay, again }, { mapJob, info, onWon });
    if (out.status === 'won') {
      onWon?.(out.result);
      toastBadges(noteBattle(out.result));
      await screens.results(out.result, id, replay);
      return null;
    }
    if (out.status === 'title') { keep(); return 'title'; }
    if (out.status === 'restart') continue;
    again = true;
    const order = Object.keys(DIFFICULTY);
    const difficultyIndex = order.indexOf(run.difficulty);
    const pickFail = await screens.fail(difficultyIndex > 0, out.result);
    if (pickFail === 'ease') run.difficulty = order[difficultyIndex - 1];
    if (pickFail === 'title') { keep(); return 'title'; }
  }
}

/** Free play, which never touches the save of the story: set it up (or take the `setup` as it is), play it, see the record; again with the same setup or with another. */
async function runFreePlay(setup?: FreeSetup | null) {
  setup ??= await screens.skirmish();
  while (setup) {
    let map = setup.map; // the exact map the preview showed
    for (;;) {
      const out = await playFreely(setup, map);
      if (out.status === 'title') return;
      map = undefined; // the played one is wrecked: the seed makes it anew
      if (out.status === 'restart') continue;
      toastBadges(noteBattle(out.result));
      const pick = await screens.endlessResults(out.result, { ...out.result.place, ...setup });
      if (pick === 'menu') return;
      if (pick === 'setup') { setup = await screens.skirmish(); break; }
    }
  }
}

function playFreely(setup: FreeSetup, map: GameMap | undefined) {
  const id = 'skirmish', kit = kitFor(setup, id);
  return missions.run(id, { ...kit, skirmish: setup.skirmish, map }, { info: { eyebrow: MISSIONS[id].title, title: setup.name ?? landOf(id), ...ordersOf(id) } });
}

/**
 * This week's challenge: the same battlefield, the same machine and the same rules for everyone who plays it this week, with no
 * shop in the way. Its best run is kept for the week, and the grade of the run stands in the record.
 */
async function runChallenge() {
  const setup = challengeFor(), id = 'skirmish' as const;
  for (;;) {
    if (!(await screens.challenge(setup, bestChallenge(setup.id)))) return;
    const run: Campaign = {
      ...newCampaign(setup.difficulty), seed: setup.seed, weapon: setup.weapon, loadout: [...setup.loadout],
      unlocked: [...new Set([...STARTING_STRIKES, ...setup.loadout])],
      upgrades: { ...setup.upgrades }, strikeLevels: { ...setup.strikeLevels }, abilities: [...setup.abilities],
    };
    const out = await missions.run(id, { ...kitFor(run, id), skirmish: setup.place, swarm: setup.swarm },
      { info: { eyebrow: T.screens.challenge.title, title: landOf(id), ...ordersOf(id) } });
    if (out.status === 'title') return;
    if (out.status === 'restart') continue;
    const grade = gradeOf(out.result.score);
    const record = recordChallenge(setup.id, { score: out.result.score, time: out.result.time, kills: out.result.kills, grade, at: Date.now() });
    toastBadges(noteBattle(out.result));
    toastBadges(noteGrade(grade));
    const pick = await screens.challengeResults(out.result, { setup, grade, record });
    if (pick === 'menu') return;
  }
}

/**
 * The eighth night: the fortress at first light, with every strike in hand and the quake among them. Nothing is kept but
 * the record of the battle, and it is played again as often as the player likes.
 */
async function runEpilogue() {
  for (;;) {
    const run: Campaign = {
      ...newCampaign('normal'), unlocked: [...LOADOUT_STRIKES], loadout: ['quake', 'barrage', 'sentry', 'resupply'],
      seed: 1 + Math.floor(Math.random() * 999999), weapon: 'gatling',
    };
    const out = await missions.run('epilogue', { ...kitFor(run, 'epilogue'), seed: run.seed },
      { info: { eyebrow: T.missions.epilogue.title, title: landOf('epilogue'), ...ordersOf('epilogue') } });
    if (out.status === 'title') return;
    if (out.status === 'restart') continue;
    toastBadges(noteBattle(out.result));
    const pick = await screens.epilogueResults(out.result);
    if (pick === 'menu') return;
  }
}

/**
 * Settings, with the difficulty of the story `run` if there is one, and the language outside a mission, whose HUD has its words already.
 * A new quality preset is the caller's to apply.
 */
async function openSettings(run = campaign) {
  const { difficulty, language: spoken, ...preferences } = await screens.settings({ ...settings, difficulty: run?.difficulty, language: loop.world ? null : language });
  if (spoken) speak(spoken);
  input.applySettings({ ...preferences, language });
  audio.setVolume(preferences);
  hud.applySettings(preferences);
  overlay.show(preferences.perf);
  if (!run || difficulty === undefined || run.difficulty === difficulty) return;
  run.difficulty = difficulty;
  if (run === campaign && story) save(); // leaving for the title from the pause must not lose it
}

/** Text of the "copy performance record" buttons. */
function perfText() {
  const world = loop.world, { perf: words, options } = T.screens;
  return perfReport(perf, renderer.stats(), {
    [words.version]: GAME.version,
    [words.quality]: options.qualities[settings.quality],
    [words.place]: world ? [world.mission.title, world.map.name].filter(Boolean).join(' · ') : words.menu,
  });
}

/** What the address asks for first (see shortcuts.ts), then the title. */
async function runShortcut(params: URLSearchParams) {
  const night = nightOf(params);
  if (night) return jumpTo(night);
  const setup = skirmishOf(params);
  if (setup) await runFreePlay({ ...setup, code: shareCode(setup.skirmish, setup.seed) });
  return boot();
}

async function jumpTo(night: number) {
  const run = newCampaign('normal');
  campaign = run;
  run.salvage = SHORTCUT_SALVAGE * (nthOf(night) - 1);
  story = createStory(stories[language]);
  if (!skipTo(story, night, (id) => unlock(run, id))) return boot();
  return playFrom(run, story, night);
}

/** Play a night, then go on with the story unless the player left for the title. */
async function playFrom(run: Campaign, reader: StoryReader, night: number): Promise<void> {
  run.pendingMission = night;
  return (await playMission(run, reader, night)) ? runStory(run, reader) : boot();
}

// ---------- title ----------
/** The story where a save left it. */
function storyOf(saved: Campaign) {
  const at = createStory(stories[language]);
  resumeStory(at, saved, storyPrint);
  return at;
}

async function boot(): Promise<void> {
  loop.mode = 'menu';
  loop.mood = 0;
  audio.stopMusic();
  const saved = load<Campaign>(GAME.saveKey);
  if (saved) noteChoices(factsOf(storyOf(structuredClone(fitLevels(saved)))));
  for (;;) {
    const pick = await screens.title({ night: saved && nightAhead(saved), modesOpen: modesOpen(settings), newer });
    audio.resume();
    if (typeof pick === 'object') {
      speak(pick.language);
      input.applySettings({ language });
      continue;
    }
    if (pick === 'controls') { await screens.controls(); continue; }
    if (pick === 'credits') { await screens.credits(); continue; }
    if (pick === 'settings') {
      await openSettings(saved);
      if (saved) store(GAME.saveKey, saved);
      if (!renderer.intact(settings.quality)) await loader.setQuality(settings.quality);
      continue;
    }
    if (pick === 'challenge') { await runChallenge(); continue; }
    if (pick === 'epilogue') { await runEpilogue(); continue; }
    if (pick === 'career') { await screens.career(); continue; }
    if (pick === 'replay') { await runReplay(); continue; }
    if (pick === 'skirmish') { await runFreePlay(); continue; }
    if (pick === 'new') {
      const diff = await screens.difficulty();
      if (!diff) continue;
      campaign = newCampaign(diff);
      story = createStory(stories[language]);
      forgetMet();
      return runStory(campaign, story);
    }
    if (pick === 'continue' && saved) {
      campaign = saved;
      story = storyOf(campaign);
      if (campaign.pendingMission) {
        audio.startMusic('story');
        return playFrom(campaign, story, campaign.pendingMission);
      }
      return runStory(campaign, story);
    }
  }
}

function start() {
  backdrop = createBackdrop(pageCanvas('bg'));
  try {
    renderer = createRenderer(canvas, { quality: settings.quality, checkShaders: new URLSearchParams(location.search).has('debug') });
  } catch (error) {
    screens.error(T.screens.app.noWebgl);
    throw error;
  }
  loader = createLoader({ renderer, audio, hud, screens, perf });
  missions = createMissionRunner({ loop, renderer, loader, audio, hud, input, screens, perf, settings, openSettings });
  overlay = createPerfOverlay(document.body, perf, renderer.stats);
  overlay.show(settings.perf);
  window.addEventListener('resize', renderer.resize);
  document.addEventListener('visibilitychange', perf.resume);
  requestAnimationFrame(frame);
  // for the browser tests
  const debug = {
    loop, perf, input,
    get campaign() { return campaign; },
    get story() { return story; },
    get renderer() { return renderer; },
    explode(pointX: number, pointY: number, radius: number, damage: number) {
      if (!loop.world) throw new Error('No active battlefield');
      return explode(loop.world, pointX, pointY, radius, damage, { friendly: true, source: 'debug' });
    },
  };
  Object.assign(window, { __ashen: debug });
  runShortcut(new URLSearchParams(location.search));
}

start();
