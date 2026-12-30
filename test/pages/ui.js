// Dev page: the menus, and the HUD over a fake first-person view or a live scene (test/dev-ui.mjs, which lists the scenes).
import { SETTINGS, SOUND, STRIKES, PLAYER, WEAPONS, UPGRADES, PERKS as PERK_DEFS, MISSIONS, LOADING, GAME, TURRETS } from '../../src/config/index.ts';
import { setLanguage } from '../../src/text/index.ts';
import { RECORDS } from '../../src/config/presentation/ui.ts';
import { createWorld, stepWorld, emptyInput, missionMap } from '../../src/sim/world.ts';
import { spawnEnemy } from '../../src/sim/enemies.ts';
import { startAssault } from '../../src/sim/director/assault.ts';
import { standOf, updateDefence } from '../../src/sim/director/defence.ts';
import { createHud } from '../../src/ui/hud.ts';
import { ordersOf } from '../../src/ui/orders.ts';
import { createResults } from '../../src/story/results.ts';
import { describeMods } from '../../src/story/consequences.ts';
import { createScreens } from '../../src/ui/screens.ts';
import { buildMapSteps, skirmishRecipe } from '../../src/sim/worldgen/index.ts';
import { freeCampaign } from '../../src/core/campaign/progress.ts';
import { challengeFor } from '../../src/core/campaign/challenge.ts';
import { createRng } from '../../src/core/rng.ts';
import { createPerfOverlay, perfReport } from '../../src/ui/perf.ts';
import { createBackdrop } from '../../src/render/backdrop.ts';
import { createRenderer } from '../../src/render/renderer3d.ts';
import { runNow } from '../../src/core/tasks.ts';
import { createPerf } from '../../src/core/perf.ts';
import { prepare, showWorld } from '../lib/scene.js';

setLanguage(new URLSearchParams(location.search).get('lang'));
const [scene, arg, state] = (location.hash.slice(1).split('+')[0] || 'mech').split(':');
/** Maps of the menus get made-up bases until the generator places them. */
const withBases = (map) => { const { w, h } = map.arena; map.anchors.bases ??= [[w * 0.2, h * 0.24], [w * 0.8, h * 0.7]]; return map; };
const nextFrame = () => new Promise((r) => setTimeout(r, 60));
/** Wait until the free-play preview has a map (the "next" button enables), then optionally press it. */
async function whenPreview(press) {
  const t0 = performance.now();
  let btn;
  while (!(btn = [...document.querySelectorAll('.btn.primary')].find((b) => !b.disabled))) await nextFrame();
  console.log(`dev: preview ready in ${(performance.now() - t0).toFixed(0)} ms`);
  if (press) { btn.click(); await nextFrame(); }
  window.__ready = true;
}
const canvas = document.getElementById('game');
const W = innerWidth, H = innerHeight;
canvas.width = W; canvas.height = H;
const audio = { play() {}, setVolume() {}, trial() {} };
const perf = createPerf();
const perfStats = () => ({ calls: 1184, triangles: 2412908, programs: 96, scale: 1, width: W, height: H, gpu: 'ANGLE (Example GPU, D3D11)', gpuMs: null });
const perfText = () => perfReport(perf, perfStats(), { 품질: '높음', 장소: '개발 화면' });
const screens = createScreens(document.getElementById('screen'), audio, { perfText });
fillPerf();
/** Ten seconds of made-up frames and one loading for the performance display. */
function fillPerf() {
  for (const id of ['map', 'textures', 'terrain', 'sky', 'props', 'units', 'shaders', 'sounds']) { perf.phase(id); perf.phaseSlice(6 + id.length); }
  perf.phasesDone();
  for (let i = 0, t = 0; i < 900; i++) {
    perf.section('sim', 1.2 + Math.sin(i) * 0.4);
    perf.section('render', 2.8);
    if (i === 500) perf.note('explosion');
    perf.frame(t += i === 500 ? 62 : 11 + Math.sin(i * 1.7));
  }
}

const strikes = (pick) => Object.keys(STRIKES).filter((id) => !STRIKES[id].special && pick(STRIKES[id]));
const FULL = Object.fromEntries(Object.entries(UPGRADES).map(([id, { costs }]) => [id, costs.length]));
/** What a player brings to the preparation screen: nothing bought and no parts, or plenty; a few things; everything; names and descriptions twice as long. */
for (const u of Object.values(UPGRADES)) while (u.costs.length < 5) u.costs.push(u.costs.at(-1) + 60); // as many levels as the config may get
const CAMPAIGNS = {
  poor: { salvage: 0, unlocked: strikes((d) => d.unlocked), upgrades: {} },
  broke: { salvage: 75, unlocked: strikes((d) => d.unlocked), upgrades: { armor: 3, uplink: 2 } },
  rich: { salvage: 990, unlocked: strikes((d) => d.unlocked), upgrades: {} },
  some: { salvage: 75, unlocked: strikes((d) => !d.cost), upgrades: { armor: 1 } },
  all: { salvage: 990, unlocked: strikes(() => true), upgrades: FULL },
};
CAMPAIGNS.long = CAMPAIGNS.rich;
function campaign(state = 'some') {
  if (state === 'long') for (const d of [...Object.values(STRIKES), ...Object.values(UPGRADES)]) Object.assign(d, { name: `${d.name} 집중 지원 사격 편대`, desc: `${d.desc}, ${d.desc}` });
  return { loadout: ['barrage', 'sentry'], weapons: ['gatling'], weapon: 'gatling', strikeLevels: {}, abilities: [], ...CAMPAIGNS[state] };
}
const PARTS = [{ id: 'reward', label: '밤을 버틴 보상', amount: 40 }, { id: 'bases', label: '부순 거점 2곳', amount: 50 }, { id: 'sides', label: '보조 목표', amount: 40 },
  { id: 'caches', label: '찾은 보급품', amount: 15 }, { id: 'wreck', label: '잔해', amount: 0 }];
const told = (id) => ({ orders: { ...ordersOf(id), rewards: describeMods({ returned: { tank: 1, walker: 4, launcher: 6, trooper: 26 }, escort: 24, walkers: 4, townSentries: true }) } });
/** A past night with results to pick, one of them locked. */
function again(id) {
  const facts = { defended: 'generator', n2_held: true, gates_held: 3, saved: 5, guns_lost: '', tanks_left: 1, walkers_left: 4, launchers_left: 6, troopers_left: 26 };
  const results = createResults(id, facts, true, (choice) => choice !== 'clinic'), map = withBases(missionMap(id, { seed: 1234 }));
  return { orders: ordersOf(id, results.mods), results, repick: () => ({ orders: ordersOf(id, results.mods), map }) };
}
const MENU = {
  title: () => screens.title({ night: arg === 'new' ? null : 3, modesOpen: arg === 'all', newer: Promise.resolve(arg === 'newer' ? '9.99.9' : null) }),
  credits: () => screens.credits(),
  replay: () => screens.replay({}),
  prep: () => screens.prep(campaign(arg), 2, told(2)),
  settings: () => screens.settings({ ...SETTINGS.defaults, ...SOUND.volume, quality: 'medium', fullscreen: true }),
  controls: () => screens.controls(),
  results: () => screens.results({ kills: 412, time: 205, strikes: 9, salvage: 145, parts: PARTS, structureAlive: true, structureHp: 0.62, ejects: 1, allyLosses: 12, killsBy: { player: 251, strike: 38, sentry: 74, ally: 49, env: 0 } }, 2),
  pause: () => screens.pause(),
  /** loading:45 shows 45 %, loading:ready the prompt, loading:fail the failure; loading:45:4 the goals of another mission than the second night. */
  loading: () => {
    const id = state ?? 2, view = screens.loading({ eyebrow: MISSIONS[id].title, ...ordersOf(id), arena: MISSIONS[id].arena, expected: LOADING.pace.first });
    runNow(view.show(createWorld(+id || id, { seed: 7 })));
    const percent = +arg;
    if (arg === 'fail') return view.fail('그래픽 장치가 응답하지 않아요. 새로고침한 뒤 다시 시도해 주세요.');
    view.hold(percent / 100 || 0);
    if (arg === 'ready') view.ready(() => { window.__dropped = navigator.userActivation.isActive; }).then(() => view.hide());
  },
  skirmish: () => {
    localStorage.setItem(GAME.saveKey + RECORDS.lastKey, JSON.stringify({ ...freeCampaign(null, 'normal'), options: { biome: arg || 'township', settlement: 'random', size: 'medium', weather: 'rain', time: 'night' }, seed: 482193 }));
    screens.skirmish();
    return whenPreview(false);
  },
  loadout: () => { localStorage.removeItem(GAME.saveKey + RECORDS.lastKey); screens.skirmish(); return whenPreview(true); },
  challenge: () => screens.challenge(challengeFor(), { score: 7420, time: 604, kills: 3108, grade: 'A', at: Date.now() }),
  career: () => {
    localStorage.setItem(GAME.saveKey + RECORDS.careerKey, JSON.stringify({ battles: 14, wins: 9, kills: 12840, seconds: 9132, strikes: 231, bestKills: 1418, bestStrikeKills: 604, bestWave: 11, extractions: 3, flawless: 4, storyFinished: true, bestGrade: 'A', badges: ['firstWin', 'storyEnd', 'kills100', 'kills1000', 'career10k', 'flawless', 'wave10', 'extracted'] }));
    screens.career();
  },
  endless: () => {
    localStorage.setItem(GAME.saveKey + RECORDS.bestKey, JSON.stringify({ metro: { score: 1313, time: 611, kills: 702, code: '1-00000', name: '회색 둑길' } }));
    screens.endlessResults({ kills: 1184, time: 1007, score: 2191, wave: 9, wrecked: 46, caches: 3, strikes: 31, ejects: 2, allyLosses: 31, killsBy: { player: 702, strike: 164, sentry: 205, ally: 96, env: 17 } }, { biome: 'metro', name: '불 꺼진 환승역', seed: 482193, code: '482193-r3mrr' });
  },
  prepagain: () => screens.prep(campaign(state), +arg || 2, again(+arg || 2), withBases(missionMap(+arg || 2, { seed: 1234 })), true),
  prepmap: () => screens.prep(campaign(state), +arg || 2, told(+arg || 2), withBases(missionMap(+arg || 2, { seed: 1234 }))),
};
const ASYNC = new Set(['skirmish', 'loadout']);
if (MENU[scene]) {
  const bg = document.getElementById('bg');
  bg.width = W; bg.height = H;
  const draw = createBackdrop(bg);
  const t0 = performance.now();
  for (let i = 0; i < 40; i++) draw(0.1, 0);
  console.log(`backdrop ${((performance.now() - t0) / 40).toFixed(2)} ms/frame`);
  MENU[scene]();
  if (!ASYNC.has(scene)) window.__ready = true;
} else if (scene === 'live') runLive();
else runHud();

/**
 * Real renderer + HUD on a free-play map (live:biome:weather:time[:tab]), a few seconds simulated: readability check.
 * window.__show(state) then stages one of LIVE_STATES over the same scene for a screenshot.
 */
async function runLive() {
  const [, biome = 'township', weather = 'rain', time = 'night'] = location.hash.slice(1).split('+')[0].split(':');
  document.body.classList.add('in-mission');
  const opts = { biome, settlement: 'random', size: 'small', weather, time };
  const map = missionMap('skirmish', { skirmish: opts, seed: 482193 });
  localStorage.setItem(GAME.saveKey + RECORDS.bestKey, JSON.stringify({ [map.biome]: { score: 640, time: 512, kills: 128, name: map.name } }));
  const world = createWorld('skirmish', { skirmish: opts, seed: 482193, loadout: ['barrage', 'sentry'], map });
  const renderer = createRenderer(canvas, { quality: 'medium' });
  renderer.resize();
  await prepare(renderer);
  await showWorld(renderer, world);
  const hud = createHud(document.getElementById('hud'));
  runNow(hud.prepare(world));
  hud.mount(world);
  const input = emptyInput();
  const p = world.player;
  input.yaw = p.aim; input.pitch = -0.05;
  input.ax = p.x + Math.cos(p.aim) * 500; input.ay = p.y + Math.sin(p.aim) * 500;
  const view = { yaw: input.yaw, pitch: input.pitch, fov: 78, reduceShake: true };
  const draw = () => { view.pitch = input.pitch; renderer.frame(world, view, 0.016); hud.update(world, input, renderer.project); };
  let frames = 0;
  const tick = () => {
    for (let i = 0; i < 30; i++) {
      stepWorld(world, input, 1 / 60);
      for (const ev of world.events.drain()) { renderer.handleEvent(ev); hud.handleEvent(ev); }
    }
    renderer.frame(world, view, 0.5);
    hud.update(world, input, renderer.project);
    if (++frames < 5) requestAnimationFrame(tick);
    else { if (location.hash.split('+')[0].endsWith(':tab')) { input.mapHeld = true; hud.update(world, input, renderer.project); } window.__ready = true; }
  };
  window.__show = (state) => {
    Object.assign(input, { mapHeld: false });
    LIVE_STATES[state](world, hud, input);
    draw();
    world.time += 0.06; // inside the kill ring's opening
    draw();
  };
  tick();
}

/** Point `d` units ahead of the player, turned by `a` radians from the view. */
const ahead = (w, d, a = 0) => [w.player.x + Math.cos(w.player.aim + a) * d, w.player.y + Math.sin(w.player.aim + a) * d];
const PERKS = ['feeder', 'plating', 'scope'].map((id, i) => ({ id, name: PERK_DEFS[id].name, desc: PERK_DEFS[id].desc, level: i === 1 ? 2 : 1 }));
/** HUD states staged over a scene: gameplay fields set by hand, as docs/ARCHITECTURE.md describes them. */
const LIVE_STATES = {
  /** A colossus ahead whose weak spot the player does not know yet. */
  weak(w, hud, input) {
    const [x, y] = ahead(w, 620), e = Object.assign(spawnEnemy(w, 'colossus', x, y), { facing: w.player.aim + Math.PI });
    w.bigEnemies = [e];
    w.boss = e;
    Object.assign(input, { pitch: 0.28 });
  },
  /** Two turrets, a machine squad and the station the player stands in; not for the live scene, whose units need more fields. */
  support(w, hud) {
    const p = w.player, [tx, ty] = ahead(w, 260, -0.32), [rx, ry] = ahead(w, 420, 0.4), [sx, sy] = ahead(w, 210, 0.2);
    w.sentries = [
      { id: 71, x: tx, y: ty, hp: 100, maxHp: 100, plates: [], plateHp: 0, ammo: 314, maxAmmo: 450, aim: 0, kind: 'gun', def: TURRETS.gun, spin: 1, kills: 41, firing: true },
      { id: 72, x: rx, y: ry, hp: 100, maxHp: 100, plates: [], plateHp: 0, ammo: 62, maxAmmo: 350, aim: 0, kind: 'rocket', def: TURRETS.rocket, spin: 0, kills: 9, firing: false },
      { id: 73, x: p.x, y: p.y - 700, ammo: Infinity, maxAmmo: Infinity, hp: 100, maxHp: 100, plates: [], plateHp: 0, aim: 0, kind: 'gun', def: TURRETS.gun, spin: 0, kills: 3, firing: false, town: true },
    ];
    w.pickups = [{ kind: 'resupply', x: sx, y: sy, life: 27.5, maxLife: 40, def: STRIKES.resupply }];
    w.allies = Array.from({ length: 14 }, (_, i) => {
      const [x, y] = ahead(w, 130 + (i % 4) * 40, -1.2 + i * 0.18);
      return { id: 100 + i, type: i % 5 ? 'trooper' : 'launcher', name: '경기갑', x, y, hp: 60, maxHp: 90 };
    });
    w.stats.killsBy = { player: 220, strike: 30, sentry: 53, ally: 87, env: 4 };
    Object.assign(p, { atStation: true, overcharge: 5.4 });
    hud.handleEvent({ type: 'resupplied', x: sx, y: sy });
    hud.handleEvent({ type: 'sentryEnd', x: tx, y: ty, kills: 128 });
  },
  supportmap(w, hud, input) { LIVE_STATES.support(w, hud); input.mapHeld = true; },
  feel(w, hud) {
    const p = w.player;
    p.rocketCd = 3.2;
    w.time += 9; // past the radio's gap so the callout shows
    hud.handleEvent({ type: 'hit', x: p.x, y: p.y, owner: 'player', crit: true });
    for (let i = 0; i < 4; i++) hud.handleEvent({ type: 'kill', x: p.x, y: p.y, owner: 'player', crit: i === 3, enemy: 'mite' });
    const a = w.allies[0];
    if (a) hud.handleEvent({ type: 'allyCallout', id: a.id, kind: 'contact', x: a.x, y: a.y });
  },
  /** The main gun in the middle of a burst; it and the rockets loading; both just loaded. */
  rounds(w) { Object.assign(w, { weapon: WEAPONS.scatter }); Object.assign(w.player, { rounds: 2, reload: 0, rocketCd: 0 }); },
  loading(w) { LIVE_STATES.rounds(w); Object.assign(w.player, { rounds: 0, reload: 0.7, rocketCd: 3.2 }); },
  loaded(w, hud) {
    LIVE_STATES.loading(w);
    hud.update(w, { yaw: w.player.aim, pitch: 0 }, null);
    Object.assign(w.player, { rounds: w.weapon.mag, reload: 0, rocketCd: 0 });
  },
  side(w, hud, input) {
    const [x1, y1] = ahead(w, 420, 0.12), [x2, y2] = ahead(w, 900, 2.4);
    w.sides = [
      { id: 's1', kind: 'survivors', name: '생존자 구출', x: x1, y: y1, r: 130, state: 'active', progress: 0.45, t: 38, total: 150, holding: true, reward: { kind: 'squad', name: '생존자 합류', amount: 3 } },
      { id: 's2', kind: 'beacon', name: '방공 표지등 복구', x: x2, y: y2, r: 90, state: 'active', progress: 0.1, t: 120, total: 180, reward: { kind: 'strike', name: '무상 포화 지원' } },
      { id: 's3', kind: 'cache', name: '자료 회수', x: x1, y: y1, r: 60, state: 'done', progress: 1, reward: { kind: 'salvage', name: '회수품 +40', amount: 40 } },
    ];
    hud.handleEvent({ type: 'sideStart', id: 's1', name: w.sides[0].name, x: x1, y: y1, r: 130 });
    hud.handleEvent({ type: 'sideDone', id: 's3', name: '자료 회수', reward: w.sides[2].reward });
  },
  sidemap(w, hud, input) { LIVE_STATES.side(w, hud, input); input.mapHeld = true; },
  /** Swarm bases: one beside the player, one further off, one already broken; a raid and a pack on their way. */
  bases(w, hud) {
    const place = (id, name, d, a, more) => { const [x, y] = ahead(w, d, a); return { id, name, x, y, r: 260, size: 'medium', state: 'active', raidT: 20, core: { type: 'nest', x, y, hp: 1650, maxHp: 2550 }, ...more }; };
    w.bases = [place(1, '북쪽 거점', 620, 0.22, {}), place(2, '서쪽 거점', 2100, -1.4, {}), place(3, '동쪽 거점', 900, 1.9, { state: 'done', core: null })];
    const [near, far, gone] = w.bases;
    hud.handleEvent({ type: 'baseAlert', id: 1, name: near.name, x: near.x, y: near.y });
    hud.handleEvent({ type: 'baseDown', id: 3, name: gone.name, x: gone.x, y: gone.y, r: 260, salvage: 25, score: 400 });
    hud.handleEvent({ type: 'raid', id: 2, name: far.name, x: far.x, y: far.y, a: w.player.aim - 1.4, n: 24 });
    const [x, y] = ahead(w, 1500, 0.5);
    hud.handleEvent({ type: 'pack', a: w.player.aim + 0.5, x, y, n: 40 });
  },
  basesmap(w, hud, input) { LIVE_STATES.bases(w, hud); input.mapHeld = true; },
  /** Dawn: seven machines left. */
  dawn(w, hud) {
    w.enemies.length = 7;
    w.dawn = { t: 12, left: 7, quiet: 0 };
    hud.handleEvent({ type: 'dawn', left: 7 });
  },
  dawnmap(w, hud, input) { LIVE_STATES.dawn(w, hud); input.mapHeld = true; },
  /** The giant shows on the horizon. */
  titan(w, hud) {
    const x = w.player.x, y = -1500, enemy = spawnEnemy(w, 'massif', x, y, { abroad: true });
    enemy.facing = Math.PI / 2;
    w.giant = { state: 'coming', enemy };
    hud.handleEvent({ type: 'titanWarn', x, y });
  },
  /** The giant has arrived, still far away. */
  giant(w, hud) {
    const [x, y] = ahead(w, 1700, -0.5);
    w.boss = spawnEnemy(w, 'massif', x, y);
    w.boss.hp *= 0.82;
    hud.handleEvent({ type: 'bossArrive', x, y, enemy: 'massif', spots: [[x, y]] });
  },
  giantmap(w, hud, input) { LIVE_STATES.giant(w, hud); input.mapHeld = true; },
  /** The three lines (scene `hold`): one gate low, one about to fall, one under attack. */
  gates(w, hud) {
    const [west, middle, east] = w.structures;
    Object.assign(west, { hp: west.maxHp * 0.44, calm: 0.4 });
    Object.assign(middle, { hp: middle.maxHp * 0.81, calm: 0.2 });
    Object.assign(east, { hp: east.maxHp * 0.19, calm: 9 });
    hud.handleEvent({ type: 'gateWarn', name: east.name, share: 0.19, x: east.x, y: east.y });
  },
  gatesmap(w, hud, input) { LIVE_STATES.gates(w, hud); input.mapHeld = true; },
  /** An assault on every gate is announced. */
  heads(w, hud) {
    startAssault(w, 400);
    tellHud(w, hud);
  },
  headsmap(w, hud, input) { LIVE_STATES.heads(w, hud); input.mapHeld = true; },
  /** The line falls: everybody goes back to the next one; `fallbackaway` with the view turned toward it. */
  fallback(w, hud) {
    standOf(w).sites.at(-1).hp = 0;
    updateDefence(w, 1 / 60);
    tellHud(w, hud);
  },
  fallbackaway(w, hud, input) { LIVE_STATES.fallback(w, hud); input.yaw += Math.PI; },
  fallbackmap(w, hud, input) { LIVE_STATES.fallback(w, hud); input.mapHeld = true; },
  /** The next line stands, the player at its middle. */
  ready(w, hud) {
    if (w.defence.phase === 'hold') LIVE_STATES.fallback(w, hud);
    updateDefence(w, 30);
    [w.player.x, w.player.y] = w.rally;
    tellHud(w, hud);
  },
  readymap(w, hud, input) { LIVE_STATES.ready(w, hud); input.mapHeld = true; },
  /** Only the mast is left. */
  mast(w, hud) { while (w.defence.index < 3) { LIVE_STATES.fallback(w, hud); LIVE_STATES.ready(w, hud); } },
  prompt(w) { w.sides = []; w.extract = null; w.canExtract = true; },
  extract(w, hud) {
    const [x, y] = ahead(w, 520, -0.15);
    w.canExtract = false;
    w.extract = { x, y, r: 160, t: 34, total: 60, state: 'inbound', board: 0, holding: false };
    hud.handleEvent({ type: 'extractCall', x, y, t: 34 });
  },
  board(w, hud) {
    const [x, y] = ahead(w, 330, 0.05);
    w.extract = { x, y, r: 160, t: 6.4, total: 12, state: 'boarding', board: 0.45, holding: false };
    hud.handleEvent({ type: 'extractArrive', x, y });
  },
  picks(w, hud) {
    w.extract = null;
    w.perks = { plating: 1 };
    w.picks = { options: PERKS, t: 9.2 };
    hud.handleEvent({ type: 'picksOffer', options: PERKS });
  },
  picked(w, hud) {
    LIVE_STATES.picks(w, hud);
    hud.update(w, { yaw: w.player.aim, pitch: 0 }, null);
    hud.handleEvent({ type: 'picked', id: 'feeder', name: PERK_DEFS.feeder.name, level: 1 });
  },
};

/** The events so far, to the HUD. */
function tellHud(w, hud) { for (const ev of w.events.drain()) hud.handleEvent(ev); }

function runHud() {
  document.body.classList.add('in-mission');
  const mission = { boss: 7, convoy: 5, nests: 3, hold: 'defence', break: 'breach' }[scene] || (scene === 'mech' || scene === 'calling' || scene === 'armed' ? 2 : 1);
  const world = createWorld(mission, { seed: 7 });
  if (scene === 'hudmap' || scene === 'tacmap') {
    const rng = createRng(482193), side = +state || 5000;
    world.map = runNow(buildMapSteps(skirmishRecipe({ biome: arg || 'township', settlement: 'town', size: 'large', weather: 'rain', time: 'night' }, rng), rng, { w: side, h: side }, MISSIONS.skirmish));
    world.arena = world.map.arena;
    [world.player.x, world.player.y] = world.map.anchors.player;
  }
  const p = world.player;
  const yaw = -Math.PI / 2 - 0.35;
  p.aim = yaw;
  const rng = (() => { let s = 3; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();
  const types = ['mite', 'mite', 'mite', 'beetle', 'spitter', 'charger'];
  for (let i = 0; i < 160; i++) {
    const a = rng() * Math.PI * 2, r = 150 + rng() * 900;
    spawnEnemy(world, types[i % types.length], p.x + Math.cos(a) * r, p.y + Math.sin(a) * r);
  }
  spawnEnemy(world, 'brood', p.x + 300, p.y - 500);
  world.hazards.push({ kind: 'circle', x: p.x - 200, y: p.y - 300, r: 90, t: 0.3, total: 1 });
  world.time = 40;
  world.events.drain();
  const input = { yaw, pitch: -0.08, mx: 0, my: 0, tx: p.x + Math.cos(yaw) * 380, ty: p.y + Math.sin(yaw) * 380 };
  if (scene === 'tacmap') input.mapHeld = true;
  if (scene === 'calling') { world.call.entered.push('D', 'U'); world.call.cooldowns.resupply = 23; }
  if (scene === 'armed') { world.call.ready = 'barrage'; world.call.cooldowns.sentry = 41; }
  if (state) world.reinforce = +state;
  if (scene === 'pilot' || scene === 'pilotready') {
    p.mode = 'pilot'; p.maxHp = 130; p.hp = 40;
    if (scene === 'pilot') { // one waits for them already
      world.pickups.push({ kind: 'mech', x: p.x + 500, y: p.y + 200, life: 30 });
      world.mechPending = true;
    }
  } else p.hp = scene === 'mech' ? p.maxHp * 0.22 : p.maxHp * 0.8;
  if (scene === 'boss') { // the giant and the colossi it leads
    world.boss = spawnEnemy(world, 'massif', p.x + 100, p.y - 1500);
    world.boss.hp *= 0.64;
    for (const [dx, dy] of [[-300, -900], [520, -1000], [-900, -300]]) spawnEnemy(world, 'colossus', p.x + dx, p.y + dy);
  }
  p.dashCd = 1.1; p.rocketCd = 3;
  const F = (H / 2) / Math.tan((78 * Math.PI) / 360);
  const eye = PLAYER.eye[p.mode === 'pilot' ? 'pilot' : 'mech'];
  function project(x, y, hgt) {
    const c = Math.cos(input.yaw), s = Math.sin(input.yaw);
    const dx = x - p.x, dz = y - p.y, du = hgt - eye;
    const zf = dx * c + dz * s, xr = -dx * s + dz * c;
    const cp = Math.cos(input.pitch), sp = Math.sin(input.pitch);
    const z = zf * cp + du * sp, yv = -zf * sp + du * cp;
    return { x: W / 2 + (xr / z) * F, y: H / 2 - (yv / z) * F, visible: z > 1, inFront: z > 1, w: W, h: H };
  }
  // fake scene
  const ctx = canvas.getContext('2d');
  const hz = project(p.x + Math.cos(yaw) * 1e5, p.y + Math.sin(yaw) * 1e5, eye).y;
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#0a0f18'); g.addColorStop(hz / H, '#1d2430'); g.addColorStop(Math.min(1, hz / H + 0.01), '#262b2f'); g.addColorStop(1, '#3a3c3a');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  for (const e of [...world.enemies].sort((a, b) => Math.hypot(b.x - p.x, b.y - p.y) - Math.hypot(a.x - p.x, a.y - p.y))) {
    const q = project(e.x, e.y, 10);
    if (!q.visible) continue;
    const d = Math.hypot(e.x - p.x, e.y - p.y);
    ctx.fillStyle = '#e8713a';
    ctx.beginPath(); ctx.arc(q.x, q.y, Math.max(1.5, (14 * F) / d), 0, Math.PI * 2); ctx.fill();
  }
  const hud = createHud(document.getElementById('hud'));
  runNow(hud.prepare(world));
  hud.mount(world);
  hud.update(world, input, project);
  world.time += 0.5;
  for (const ev of [
    { type: 'spawn', enemy: 'charger' }, { type: 'allySpawn' },
    { type: 'hurt', fromX: p.x + 300, fromY: p.y + 40, amount: 20 },
    { type: 'hurt', fromX: p.x - 200, fromY: p.y + 400, amount: 20, friendly: true },
    { type: 'squadFill', left: 2, x: 0, y: 0 },
    { type: 'hit', x: 0, y: 0 },
    { type: scene.startsWith('pilot') ? 'eject' : 'reinforce', left: 1 },
    ...(scene === 'hudmap' ? [
      { type: 'zoneEnter', kind: world.map.zones[0]?.kind || 'town' },
      { type: 'cache', kind: 'salvage', x: p.x, y: p.y, amount: 30 },
      { type: 'tankWarn', id: 999, x: p.x + 260, y: p.y - 40, kind: 'tank', t: 2.4 },
    ] : []),
  ]) hud.handleEvent(ev);
  hud.update(world, input, project);
  if (scene === 'hudmap') { world.time += 0.9; hud.update(world, input, project); }
  if (scene === 'perf') createPerfOverlay(document.body, perf, perfStats).show(true);
  /** Cost of hud.update over 600 frames of turning and walking (ms), and of a frame with a collapse in it. */
  window.__profile = () => {
    const run = (n, before) => Array.from({ length: n }, (_, i) => {
      input.yaw += 0.01; p.x += 1; world.time += 1 / 60;
      before?.(i);
      const t0 = performance.now();
      hud.update(world, input, project);
      void document.body.offsetHeight; // the style and layout work this frame caused
      return performance.now() - t0;
    }).sort((a, b) => a - b);
    const say = (t) => `mean ${(t.reduce((s, v) => s + v, 0) / t.length).toFixed(3)} p99 ${t[Math.floor(t.length * 0.99)].toFixed(2)} max ${t.at(-1).toFixed(2)}`;
    const usual = run(600);
    const falls = run(60, (i) => { const o = world.map.obstacles.splice(i * 5, 1)[0]; world.map.rubble.push({ x: o.x, y: o.y, r: o.r, hw: o.hw, hh: o.hh, rot: o.rot }); world.map.rev = (world.map.rev || 0) + 1; });
    return `hud.update ms: usual ${say(usual)} | with a collapse ${say(falls)}`;
  };
  if (scene === 'lock') screens.showLockPrompt(() => {});
  window.__show = (state) => {
    input.mapHeld = false;
    LIVE_STATES[state](world, hud, input);
    hud.update(world, input, project);
    world.time += 0.06;
    hud.update(world, input, project);
  };
  window.__ready = true;
}
