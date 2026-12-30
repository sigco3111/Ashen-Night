// Map preview / minimap palette, free-play setup, endless records, danger hints and radio rate limits.

import { hudColors, mapColors, screenColors } from '../../theme/canvas.ts';
import { canvasFonts } from '../../theme/typography.ts';

export { CANVAS_FONT } from '../../theme/typography.ts';
export { hudColors as HUD_COLORS };

/** 2D canvases are drawn at the screen's pixel density up to this. */
export const MAX_DPR = 2;

/** Static map drawing (preview and radar layer). Colours are [r, g, b] per SURFACE id name. */
export const MAPVIEW = {
  surface: mapColors.surface,
  shade: 0.045, // hillshade strength per unit of height difference across one cell
  heightTint: 0.0011, // lighten per unit of height above 0 (mountains frame the arena)
  outside: 0.62, // brightness outside the arena
  water: mapColors.water,
  road: { // colour, width × half
    highway: [mapColors.road.highway, 1], street: [mapColors.road.street, 1],
    dirt: [mapColors.road.dirt, 0.9], rail: [mapColors.road.rail, 0.8],
  },
  railTie: mapColors.railTie,
  bridge: mapColors.bridge,
  rubble: mapColors.rubble,
  shadow: { k: 0.018, max: 7, color: mapColors.shadow }, // drop shadow offset px per unit of obstacle height (preview only)
  minPx: 1.2, // smallest drawn footprint (px)
  softFrom: 3, // device px per surface cell from which the ground is softened (previews)
  // obstacle kind -> group; groups pick colours (tall buildings get lighter by height)
  groups: {
    home: ['house', 'barn', 'church', 'shop', 'greenhouse', 'kiosk', 'gasstation'],
    block: ['apartment', 'highrise', 'building'],
    ruin: ['ruin', 'wreck'],
    industry: ['warehouse', 'factory', 'crane', 'piperack', 'container', 'rig', 'conveyor', 'minemouth', 'excavator', 'floodgate', 'dam', 'silo', 'chimney', 'coolingtower', 'transformer'],
    tall: ['watertower', 'tower', 'pylon', 'turbine'],
    tank: ['tank'],
    tree: ['tree', 'bush', 'eggs'],
    stone: ['rock', 'cliff', 'crag', 'boulder', 'mesa', 'icewall', 'pillar', 'spire', 'rib'],
    vehicle: ['car', 'bus', 'truck', 'wagon'],
    cover: ['wall', 'fence', 'sandbag', 'bunker', 'watchtower', 'crate', 'haystack', 'billboard', 'scutes'],
  },
  grown: ['eggs', 'spire', 'rib', 'scutes'], // what the swarm has put there: nobody knows of it under closed ash
  colors: mapColors.obstacles,
  slice: { rows: 8, things: 200 }, // pixel rows and drawn things between two yields
  patchesPerFrame: 4, // collapses redrawn at most in one frame
  explosive: mapColors.explosive, // ring around explosive obstacles
  preview: { ...mapColors.preview, edgeDash: [5, 4] }, // menu previews: ground colour and arena outline
  anchors: { // glyphs of ui/blips.ts
    player: { color: mapColors.player, shape: 'triangle', blip: 6.5 }, structure: { color: mapColors.structure, shape: 'diamond', blip: 7 },
    nest: { color: mapColors.nest, shape: 'dot', blip: 5.3 }, boss: { color: mapColors.boss, shape: 'diamond', blip: 7 },
    way: { color: mapColors.nest, blip: 6 }, // where the swarm comes from
  },
  // the swarm's bases by size (BASES.sizes), here, on the radar and on the held map
  bases: {
    small: { color: hudColors.base, shape: 'pod', blip: 4.5 },
    medium: { color: hudColors.base, shape: 'hive', blip: 6.5 },
    large: { color: mapColors.fortress, shape: 'fortress', blip: 9 },
    brood: { color: hudColors.base, shape: 'pod', blip: 5 }, plated: { color: mapColors.fortress, shape: 'hive', blip: 7 },
  },
  // the walls of a pass: a bar over every gate and the wall's name beside the arena, by whose they are; `now`: the one that is fought over,
  // `next`: one still to come, `past`: one given up or broken through (null: its bars are gone)
  lines: {
    width: 5, gap: 10, font: canvasFonts.small,
    held: { now: mapColors.structure, next: mapColors.nextLine, past: mapColors.lostLine },
    hostile: { now: hudColors.screen, next: hudColors.sealed, past: null, pastName: hudColors.ally },
  },
  frontier: { color: mapColors.frontier, dash: [4, 6], width: 1 }, // how far north the player's side gets
  roof: { color: mapColors.roof, step: 190, width: 1 }, // hatching where strikes burst on the swarm's roof
  falling: { color: mapColors.falling, step: 95, width: 2 }, // and where it is coming down
};

/** Radar static layer. */
export const RADAR_MAP = {
  pxPerUnit: 0.16, // offscreen layer resolution: what the radar shows (size / 2 / range) on a 2x screen
  margin: 1200, // drawn beyond the arena: the radar's range
  alpha: 0.85,
};

/** Free-play setup screen. */
export const SKIRMISH_UI = {
  defaults: { biome: 'random', settlement: 'random', size: 'medium', weather: 'random', time: 'random' },
  difficulty: 'normal',
  previewPx: 440, // preview canvas size (CSS px)
  prepPreviewPx: 300, // night preview on the campaign prep screen
  previewMargin: 0.06, // fraction of the arena shown beyond its edge
  debounce: 260, // ms after the last change before rebuilding the preview
  seedMax: 999999, // seeds are 1..seedMax (6 digits are easy to share)
};

/** What is remembered beside the story (localStorage keys appended to GAME.saveKey): records and the last setup of free play, and what the player has seen. */
export const RECORDS = {
  bestKey: ':endless-best', // per-biome best { [biome]: {score, time, kills, seed, at} }
  lastKey: ':skirmish-last', // last setup options
  taughtKey: ':taught', // what has been taught once, by id (ui/taught.ts)
  replayKey: ':replay', // how each night of the story was last begun (app/replays.ts)
  metKey: ':met', // kinds of the swarm that have been met, by id (ui/met.ts)
  finishedKey: ':finished', // the story has been finished once (core/campaign/unlocks.ts)
  chosenKey: ':chosen', // what has been decided in it at some time (core/campaign/unlocks.ts)
  challengeKey: ':challenge', // best run of each week of the weekly challenge, by week id (ui/challenge.ts)
  careerKey: ':career', // every battle fought and the badges it earned (ui/career.ts)
};

/** Whose armour the preparation shows once they have been met (ui/met.ts), and the night that brings each: whoever is past it has met them. */
export const FOES = { mite: 1, flyer: 1, bomber: 1, leaper: 1, spitter: 2, reaver: 5, brood: 2, beetle: 1, charger: 1, mortar: 3, nest: 3, colossus: 1, massif: 4 };

/** Other machines that are one of FOES to the player. */
export const FOE_KIN = { greatnest: 'nest', mothernest: 'nest', greatfurnace: 'furnace' };

/** A large one counts as met from this near on, units, looked at every so many s. */
export const ENCOUNTER = { near: 2200, every: 1 };

/** HUD reactions to world events. */
export const WORLD_HUD = {
  denied: 2.6, // s the word stands that something was refused (page.html @keyframes denied)
  shieldBar: 6, // s after a hit on it that the bar of the last base's shield stays
  gate: { h: 75, hit: 2.5 }, // height of a gate's label; s after a hit during which it counts as under attack
  rally: { h: 60 }, // height of the mark to fall back to
  screen: { h: 175, repeat: 14 }, // height of the label over a gate of the swarm's; s between two hints that its furnaces have to go out
  // warnings within range; extra s after t; default t; label height; how near an event ends a warning
  danger: { range: 900, life: 0.4, tankT: 2, tankH: 40, flankT: 3.5, burrowT: 2, assaultH: 60, beamH: 200, clearRange: 40 },
  tall: { from: 40, climb: 0.3 }, // the boss's marker stands at most this high, plus this much per unit of distance (then its head is in view)
};

/**
 * What the HUD points at, by kind (ui/hud/targets.ts). color: a key of HUD_COLORS; blip: half size on radar and map in px (0: not
 * drawn there), shape: its form (ui/blips.ts); far: also shown from beyond the radar's range, on its rim and on the compass;
 * edge: an arrow at the edge of the screen while out of view; marker: false for no label in the world; urgent: the look of a threat;
 * strong: a larger label, for the one place to go to now; quiet: read only from near by or under the crosshair (LABEL_UI), aimed: only
 * under it; dot: while it is not read a small dot stands for it; ring: a ring around the place itself; noDistance: none under the label.
 */
export const TARGETS = {
  beacon: { color: 'objective', blip: 3, marker: false },
  turret: { color: 'ally', quiet: true, dot: true }, // one the player called
  post: { color: 'ally', blip: 3.6, shape: 'post', quiet: true }, // a gun of a settlement or a wall
  ally: { color: 'ally', quiet: true, aimed: true },
  station: { color: 'supply', blip: 4, far: true, quiet: true, dot: true },
  mech: { color: 'ally', blip: 5, edge: true, far: true },
  respawn: { color: 'ally', blip: 4, edge: true, far: true },
  base: { color: 'base', blip: 5.5, shape: 'hive', far: true }, // shape and size by the base's own (MAPVIEW.bases)
  barrier: { color: 'screen', blip: 4, shape: 'gate', far: true }, // a gate of the swarm's, shut by its screen
  furnace: { color: 'furnace', blip: 4, shape: 'furnace' },
  side: { color: 'side', blip: 4, edge: true, far: true },
  straggler: { color: 'big', blip: 3.5, far: true },
  site: { color: 'objective', blip: 5, edge: true, far: true },
  truck: { color: 'objective', blip: 4, edge: true, far: true },
  train: { color: 'ally', blip: 4 }, // an evacuation train: a bar over it
  prey: { color: 'objective', blip: 5, edge: true, far: true }, // machines the night is about
  block: { color: 'danger', blip: 4.5, shape: 'gate', far: true }, // what lies over the convoy's road
  rally: { color: 'ally', blip: 6, edge: true, far: true, strong: true }, // where everybody falls back to
  camp: { color: 'ally', blip: 3.6, marker: false }, // where reinforcements drop behind a wall that was broken through
  extract: { color: 'extract', blip: 5, edge: true, far: true },
  lift: { color: 'extract', blip: 6, edge: true, far: true, strong: true }, // the carrier that takes the player home
  boss: { color: 'big', blip: 7, edge: true, far: true },
  assault: { color: 'danger', edge: true, urgent: true }, // radar and compass draw its side instead
  landing: { color: 'objective', blip: 3.5, shape: 'dot' }, // where a ready beacon would come down
  thorn: { color: 'garrison', blip: 3, shape: 'triangle' },
  gland: { color: 'furnace', blip: 4, shape: 'furnace' }, // what feeds the mother's shield
  signal: { color: 'objective', blip: 6, edge: true, far: true, strong: true }, // the house that the distress signal comes from
  mine: { color: 'garrison', blip: 1.6, shape: 'dot' },
  escape: { color: 'ally', blip: 5, edge: true, far: true, urgent: true, strong: true }, // the way out from under a roof that is coming down
  danger: { color: 'danger', blip: 5, shape: 'triangle', edge: true, urgent: true },
  weak: { color: 'warn', shape: 'ring', ring: true, noDistance: true }, // where a giant can be hurt (ui/hud/weakspot.ts)
  titan: { color: 'big', blip: 7.5, edge: true, far: true, urgent: true }, // the giant while it is still beyond the border
};

/** The mark on what glows in a giant: from how near on it shows, and how many `hits` of the player's there, `apart` s from each other, it takes until they know. */
export const WEAK_UI = { near: 1900, hits: 3, apart: 1 };

/**
 * Labels in the world (ui/hud/labels.ts). near, aimed: how far off what stands on the player's side is read, and under the crosshair, give or take
 * `slack` px (it counts as `girth` × its height wide to either side); × keep once it is; most: of those at a time; stay: how much nearer (share) another has to be to take the place of one that is read;
 * fade: how fast they come and go (1/s). loads: the room of the lines beside the crosshair (LOAD_UI), from its middle, in units of clamp(least, share of the window's height, most) px: only a `strong` label lies there. The rest is the room they take on the screen, px as in page.html .mk; letter: width in em.
 */
export const LABEL_UI = {
  near: 600, aimed: 1800, slack: 14, girth: 0.25, keep: 1.08, most: 3, stay: 0.85, fade: 5,
  loads: { from: 96, to: 176, up: 58, down: 78, unit: [0.9, 0.001, 1.4] },
  size: { plain: 15, strong: 19, metres: 13 }, letter: { wide: 0.8, narrow: 0.5 }, bar: { plain: 150, quiet: 54, high: 12 }, lift: { plain: 11, icon: 17 }, pad: 6, gap: 3,
};

/** The bar over an evacuation train: how high over the ground, from which share of its hull on it is a warning (TRAIN.warnAt), and for so many s after a hit an arrow leads to it. */
export const TRAIN_UI = { height: 86, calm: 4 };

/**
 * The sides the swarm comes from, on the compass strip, the radar rim and the map (ui/hud/approaches.ts). width: px of the rim;
 * alpha of an assault swings between two values `pulse` times a second, fan: its share in the fan toward it. A pack's mark is
 * short and thin, stays `life` s and fades over the last `fade`; spread: its half-angle, also how near two packs count as one side.
 */
export const APPROACH_UI = {
  assault: { width: 9, pulse: 1.6, alpha: [0.35, 0.95], fan: 0.2 },
  pack: { width: 5, spread: 0.16, alpha: 0.85, life: 9, fade: 3 },
};
/** Target pips on the compass strip: height and half size (px); band: height of an approach there per px of its rim width. */
export const COMPASS_PIP = { y: 5.5, r: 4, band: 0.66 };
/** Targets on the held map: size against the radar's, name labels, and the ring a pack's side is drawn on around the player (px). */
export const TAC_LABEL = { blip: 1.2, gap: 14, font: canvasFonts.small, packRing: 26, edge: 10 };

/** Swarm bases: how near the player sees a base's label in the world, its height while the core is unknown. */
export const BASE_UI = { near: 1100, height: 120 };
/** Furnaces: how near the player sees the label of one that feeds a gate of the wall ahead, or a base. */
export const FURNACE_UI = { near: 1000 };
/**
 * What is dug in around a nest: a thorn tower has its label from `thornNear`. Mines are dots on radar and map within `mineRadar`; the
 * nearest one has its name within `mineNear`, or within `mineAimed` while the crosshair passes less than `aimSlack` beside it.
 */
export const GARRISON_UI = { glandNear: 1500, thornNear: 800, mineRadar: 450, mineNear: 240, mineAimed: 700, aimSlack: 26 };
/**
 * Dawn: where the machines are that are left. Up to markLast of them are marked one by one, more as groups with their number: at most
 * `groups`, each `spread` units about its middle, looked at anew every so many s; glide: how fast a mark follows (1/s); h: its height.
 */
export const DAWN_UI = { markLast: 12, groups: 5, spread: 700, every: 0.4, glide: 3, h: 70 };

/**
 * The warnings of a hurt player, one entry per stage of HEALTH_STAGES (ui/hud/health.ts; the words: T.hud.health). beat: s of one slow
 * swell of the red edge (none: it stands still; never under 0.65). How far the red reaches is painted in page.html .hud-edge.
 */
export const HEALTH_ALERT = {
  stages: [{}, { beat: 1.9 }, { beat: 1 }],
};

/** Seconds the hint about a newly learned ability stays (T.radio.abilityHints). */
export const ABILITY_HINT_LIFE = 9;
/** How to fire the rockets is told once a machine at least this heavy (ENEMIES mass) is so near, until the first salvo or for `life` s; look: s between two looks for one. */
export const ROCKET_HINT = { mass: 3, near: 2200, life: 14, look: 0.5 };
/** Radians of turning after which the first-night hint counts "look around" as done. */
export const TUTORIAL_LOOK = 0.6;

/** Radio rate limits for reactive lines: global gap and per-reaction cooldown (s), distance gates (sim units). */
// A line that reacts to something is said once a night; when all of its kind have been said the banners and marks speak for themselves.
export const RADIO_RATE = {
  gap: 12, // min s between any two reactive lines
  most: 6, // lines within a minute, of whatever kind, after which a reactive one is left out
  // a line has the radio for itself for `least` s and `letter` s for each of its letters (a syllable of 한글 is two); the next one waits, and what
  // is not of the story is given up after `patience` s, to be said at the next occasion
  read: { least: 2, letter: 0.055, patience: 16 },
  atOnce: [
    'plea', 'lullaby', 'lullabyCharge', 'lullabyEnd', 'gunLost', 'massSeen', 'manGuns', 'roofCracks',
    'structureDown', 'coreDown', 'convoyLost'
  ], // lines of the story that wait for nobody
  tankWarn: { cooldown: 45, near: 700 },
  flank: { cooldown: 45 },
  burrow: { cooldown: 60, near: 1200 },
  horde: { cooldown: 0, gap: 0 },
  bossDown: { cooldown: 40, gap: 4 },
  zone: { cooldown: 20 },
  beaconWanted: { cooldown: 0, gap: 0 },
  // atOnce: an answer to what the player has just done; it does not wait for the radio, and its lines take turns however often it comes
  strikeAsk: { cooldown: 0, gap: 0, atOnce: true },
  strikeOff: { cooldown: 0, gap: 0, atOnce: true },
  strikeSirens: { cooldown: 0, gap: 0, atOnce: true },
  // as: those of one name count as one reaction; of what the player's own fire has hit the radio speaks once a night, whomever it was
  strikeHitPeople: { cooldown: 0, gap: 1, once: true, as: 'blame' },
  strikeHitCrew: { cooldown: 0, gap: 1, once: true, as: 'blame' },
  ownSelf: { cooldown: 0, gap: 1, once: true, as: 'blame' }, ownSite: { cooldown: 0, gap: 1, once: true, as: 'blame' },
  strikeDenied: { cooldown: 10, gap: 0, atOnce: true },
  strikeDeniedStation: { cooldown: 10, gap: 0, atOnce: true },
  strikeDeniedPlatform: { cooldown: 10, gap: 0, atOnce: true },
  strikeDeniedHomes: { cooldown: 10, gap: 0, atOnce: true },
  strikeDeniedPlant: { cooldown: 10, gap: 0, atOnce: true },
  strikeDeniedConvoy: { cooldown: 10, gap: 0, atOnce: true },
  strikeDeniedRoof: { cooldown: 40, gap: 0, atOnce: true }, strikeDeniedLand: { cooldown: 40, gap: 0, atOnce: true },
  strikeDeniedTied: { cooldown: 20, gap: 0, atOnce: true },
  strikeDeniedFull: { cooldown: 12, gap: 0, atOnce: true },
  shipJump: { cooldown: 90, gap: 1 },
  convoyWaits: { cooldown: 40, gap: 1 },
  convoyFlees: { cooldown: 12, gap: 0, atOnce: true },
  plantHit: { cooldown: 60 },
  plantLost: { cooldown: 0, gap: 1 },
  plantLast: { cooldown: 0, gap: 0, once: true },
  strikeMissedPeople: { cooldown: 30, gap: 1 },
  trainLostAgain: { cooldown: 0, gap: 1 },
  allyTank: { cooldown: 30, gap: 0, again: true }, // again: news each time, though in the same words; two that come at once are told as one
  squadNone: { cooldown: 120, gap: 25 },
  gunEmpty: { cooldown: 120, gap: 20 }, // of an old position in the canyon
  lineFall: { cooldown: 0, gap: 0 },
  shutOut: { cooldown: 20, gap: 0 },
  lineBreak: { cooldown: 0, gap: 0 },
  coreBared: { cooldown: 0, gap: 1 },
  shieldFed: { cooldown: 25, gap: 4, after: 10, pause: 4 }, // after so many s of fire on it, with no longer pause than that
  shieldDown: { cooldown: 0, gap: 1 },
};

/** Crosshair feedback: hit / weak-point / kill marker timings and the multi-kill count. */
export const RETICLE = {
  crit: 0.18, // s the weak-point marker stays
  flourish: 0.32, // s a kill ring takes to open and fade
  flourishScale: [0.7, 1.6],
  // kills less than `window` s apart count up; shown from `min`, at most every `step` s a new number, fades after `life`
  streak: { window: 1.6, min: 3, life: 1.3, step: 0.2 },
};

/**
 * The lines beside the crosshair that show the main gun's magazine and the rockets (ui/hud/loads.ts), in units of about a px that grow with
 * the window (page.html .hud-loads --u). r: outside the ring of the damage arcs, 113 px at its rim; span: degrees, so short that they end
 * over a strike's landing caption (.arm-lbl) and under the gauge of a place (hold.ts); steps: of the filling; fresh: s the green stays
 * clear; box: from, to and half the height of a line's picture; name: where its word begins, outward from under the lower end.
 */
export const LOAD_UI = { r: 140, span: 44, steps: 50, fresh: 1.1, box: { from: 116, to: 196, half: 76 }, name: { x: 123, y: 69 } };

/** Turrets, the supply station and the machine squad: rows of the panel over the armour bar, heights of the world marks, line of a loss. */
export const SUPPORT_UI = {
  maxCalls: 5, // rows
  ending: { ammo: 0.15, hp: 0.35, escort: 3, call: 3 }, // shares of its rounds and of its armour from which a turret's row warns; s left of the escorts' and a strike's
  postNear: 900, // the loss of a gun of a settlement is told from here
  turretHeight: 62, gunHeight: { light: 44, rocket: 50, turret: 46, siege: 122 }, allyGap: 6, // of the label over the foot of a called turret and of a gun by its kind; over an ally's head
  stationHeight: 70,
  mechHeight: 40,
  respawnHeight: 20,
};

/** The goals (top-left panel), side objectives in the world, and the extraction of free play. */
export const OBJECTIVE_UI = {
  rallied: 420, // this near the rally point of the first night the player has fallen back to it
  intro: 6, // s the panel stands larger at the start (page.html .hud-obj.intro)
  maxSides: 4, // rows of side goals
  doneLife: 3, // s a side goal that is over stays listed
  fade: 0.6, // s it then takes to go (page.html .task.gone)
  sideHeight: 26, // marker height above ground
  outside: 90, // the mark of the way out from under a falling roof stands so far beyond its edge
  lzHeight: 70,
  ring: { points: 40, near: 1600, margin: 20 }, // landing-zone ground circle: vertices; drawn within this distance (plus its radius), and so many pixels past the rim of the screen
  liftHeight: 150, // of the mark on the carrier that waits
  extractRadius: 160, // fallback landing-zone radius when world.extract.r is missing
};

/**
 * The gauge over the crosshair while the player stands in a place that fills (ui/hud/hold.ts). life: s it stays once the place is finished or
 * lost, and after the player has left it (from minShare on); settle: s the player has to be in it, or out of it, before the gauge turns.
 */
export const HOLD_UI = {
  life: { over: 1.8, left: 3 },
  minShare: 0.05,
  settle: 0.25,
};

/** Perk pick cards during free-play breathers. */
export const PICKS_UI = {
  pickedLife: 1.3, // s the chosen card lingers before the row closes
  maxDesc: 46, // characters of description shown on a card
};

/** Menu and story screens: ms unless noted. */
export const SCREENS = {
  toast: 3300, // a little longer than its animation (page.html @keyframes toast)
  sceneLead: 1400, // a scene's title stands alone before its first line
  epilogueGuard: 250, // keys are ignored at first, so the press that opened a card does not also close it
  lateFrom: 5, // night after which the menus' backdrop turns warm and smoky
  storyLines: 5, // lines kept on the page
  speaker: screenColors.speaker, // name colour of a speaker without one of their own
};

/** Results sheet: its width (CSS px), and ms its figures take to build up (page.html @keyframes fill). */
export const RESULTS_UI = { width: 860, build: 900 };

/** Performance log (core/perf.ts) and its display (ui/perf.ts). */
export const PERF = {
  sections: ['sim', 'render', 'ui', 'audio'], // CPU parts of a frame
  window: 10, // s of play that the averages cover
  frames: 2560, // ring size: the window at 240 Hz and a little more
  // a hitch: a frame longer than `min` ms and `ratio` × the recent usual one (moves `follow` of the way per frame); `keep` latest are listed
  hitch: { min: 34, ratio: 1.8, follow: 0.05, keep: 12 },
  refresh: 500, // ms between updates of the display
};

/**
 * The bar of a loading screen (ui/loadbar.ts). curve: [times the expected time, how full it is by then], straight in between: slowly up to 80 %, more slowly from there on, and never full by itself;
 * fill: ms in which it runs full once everything is there; tick: ms between two looks at its number.
 */
export const LOAD_BAR = { curve: [[1, 0.8], [1.7, 0.9], [3, 0.95], [8, 0.98], [30, 0.99]], fill: 350, tick: 100 };

/** Loading screen. */
export const LOADING_SCREEN = {
  ash: 14, // drifting flakes behind the text (page.html .load-ash)
  /**
   * The field with the landing (ui/dropmap.ts). width, height: the most it takes, as a share of the window's, between the least and the most, CSS px; margin: units drawn around the arena; shade: laid over the ground, so that the marks
   * stand out; label: how far a name stands from its mark, ring: how far beside its own that of the landing begins; gate: width of a gate's bar.
   */
  map: {
    width: { share: 0.3, least: 280, most: 860 }, height: { share: 0.5, least: 260, most: 860 }, margin: 120,
    shade: mapColors.landingShade, label: 17, ring: 16, gate: 4, road: mapColors.landingRoad, font: canvasFonts.label
  },
};
