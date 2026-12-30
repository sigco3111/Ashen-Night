import * as pigment from '../../theme/effects.ts';
import * as swatch from '../../theme/materials.ts';
import type { Catalog, Tuning } from '../records.ts';
// Unit models, team colours and animation tuning (effects live in config/presentation/fx.ts).
// Distances are sim units (≈10 cm); times are seconds; colours are CSS hex strings. Unit sizes come from
// ENEMIES[type].radius/height and ALLIES[type].radius/height; this file only shapes how they look and move.
import { GIANT } from '../combat/giant.ts';

/** What the swarm grows around its nests: ash and iron with a magenta glow, unlike its walking machines. */
const GROWN = { hull: pigment.mauve277, joint: pigment.mauve245, plate: pigment.mauve361, armor: pigment.mauve514, glow: pigment.pink687, seam: pigment.pink497 };
/** What it casts to last: dark iron round a fire that is hottest at its bed. */
const CAST = {
  hull: pigment.clay269, joint: pigment.gray216, plate: pigment.clay310, armor: pigment.clay393, rust: pigment.umber349, girder: pigment.clay341, steel: pigment.clay436,
  glow: pigment.orange726, hot: pigment.amber824, core: pigment.flame682, seam: pigment.flame666,
};

/** The heaps on the convoy's road: burnt wrecks, poles and slabs under what has grown over them. */
const HEAPED = {
  ...GROWN, hull: pigment.mauve282, plate: pigment.mauve367, rock: pigment.stone506, rust: pigment.umber337, paint: pigment.moss636, girder: pigment.gray342, rubber: pigment.gray183, steel: pigment.gray579, glass: pigment.steel165, wood: pigment.umber361, core: pigment.flame570, hot: pigment.orange752,
};

/** The higher nests: wet flesh under dark chitin, and the amber of their brood shining through it. */
const CHITIN = {
  hull: pigment.rose329, membrane: pigment.red436, joint: pigment.rose271, plate: pigment.rose386, armor: pigment.brick452, glow: pigment.orange752,
  hot: pigment.amber849, core: pigment.flame642, eye: pigment.orange818, seam: pigment.flame689
};

// On armored walkers the hot rear core marks the weak point. The visor and seams are dimmer.
const REAR_CORE = {
  eye: pigment.flame537, seam: pigment.flame480, core: pigment.amber850,
  gain: { eye: 0.65, seam: 0.3, core: 1.1 },
};

const visualsData = {
  /** Team colours: the swarm glows orange/red, everything on the player's side glows cyan/blue. */
  team: {
    enemyRim: pigment.flame708, // warm silhouette rim on swarm bodies
    allyRim: pigment.sky747,
    allyGlow: pigment.cyan865,
    allyLamp: pigment.sky723, // status lamps and eyes: saturated, because they glow
    heroGlow: pigment.amber822, // the amber lamps of our machines
    playerShot: pigment.gold885,
    enemyShot: pigment.flame691,
    danger: pigment.red645,
    friendly: pigment.gold886,
    stunTint: pigment.sky831,
    flash: pigment.sand968,
  },

  /**
   * Per-quality unit budgets: wreck count and life, shadows, model tessellation (0: low-poly shapes), surface
   * detail (procedural or texture-library micro relief), wet clearcoat on the swarm and the mech's own shadow caster
   * (effect pools are in config/presentation/fx.ts FX.quality). Swarm units nearer than lodNear use the `tess` models, the rest the
   * cheap level-0 ones.
   */
  quality: {
    low: { shadows: false, corpses: 80, corpseLife: 8, tess: 0, lodNear: 0, detail: false, wet: false, selfShadow: false },
    medium: { shadows: true, corpses: 200, corpseLife: 14, tess: 1, lodNear: 420, detail: true, wet: true, selfShadow: true },
    high: { shadows: true, corpses: 360, corpseLife: 22, tess: 2, lodNear: 560, detail: true, wet: true, selfShadow: true },
  },

  /**
   * Instances a unit batch has room for (living units and wrecks of one body and level of detail); mites come in
   * thousands, shared by three bodies, allies in dozens, turrets by the dozen, pods in twos and threes. A batch that fills up
   * doubles its buffers, which is a hitch where it happens. furnace: the breakthrough has two at each of its six gates, and three great ones at its base; basePart: the most of one part is
   * the cables of a large base (`bases.sizes`: 26), for four of those.
   */
  capacity: {
    scute: 160, greatnest: 16, mothernest: 16, gland: 16, heap: 16, mite: 2880, unit: 640, ally: 224, few: 16,
    sentry: 72, plate: 512, massif: 16, furnace: 32, greatfurnace: 8, basePart: 112
  },

  /**
   * The scutes around a higher nest (units/scutes.ts). lap: × the gap they close; tall: share of the nest's height, uneven by so much; out: × its radius; deep: how thick for their
   * width; sunk, lean: into the ground, rad inward; char, glow [whole, + worn, + just hit], loose: how they show what they have lost; heat: per share lost, cooling 1/s; thrown: how far off
   * one falls.
   */
  scutes: {
    lap: 1.12, tall: 0.86, uneven: 0.07, out: 1.0, deep: 0.85, sunk: 6, lean: 0.2, char: 0.62, glow: [0.35, 2.6, 2], loose: 0.12, flash: 0.35, heat: { per: 9, cool: 4 }, thrown: 70, palette: CHITIN,
    corpse: { drop: 0.55, tilt: 1.5, breaks: 0.2, lifeScale: 1.5 },
  },

  /** Shared unit material look. */
  material: {
    /**
     * [roughness, metalness, wet clearcoat 0..1] per surface class used by the model builders. Swarm carapace is wet
     * and glossy, soft bodies are waxy, the player's machines are worn painted steel.
     */
    surfaces: {
      hull: [0.5, 0.12, 0.35], // soft body / main shell
      plate: [0.42, 0.2, 0.45], // carapace plates
      armor: [0.36, 0.28, 0.6], // heavy carapace / armour: catches the moon and the flood light
      joint: [0.6, 0.2, 0.15], // joints, cables, barrels
      membrane: [0.38, 0.0, 0.6], // wings
      rubber: [0.66, 0.0, 0], // the pilot's gloves
      gun: [0.45, 0.4, 0], // gunmetal and polymer
      glass: [0.08, 0.2, 0], // visors, cab windows
      paint: [0.55, 0.28, 0], // painted steel
      accent: [0.45, 0.25, 0], // painted markings
      steel: [0.36, 0.8, 0], // bare worn steel
      rock: [0.93, 0.02, 0.04], // quarried stone
      ash: [0.97, 0, 0], // ash and snow lying on it
      rust: [0.78, 0.35, 0.05], // old plate and pipes
      girder: [0.6, 0.55, 0.05], // lattice, cables, rails
    },
    bodyLift: 1.2, // multiplies ENEMIES[type].body so dark hulls still read at night
    rimPower: 3,
    /** Swarm rim: a faint warm back-scatter that grows with distance so hordes stay readable at night. */
    enemyRim: { strength: 0.1, far: 2.2, near: 250, to: 1400, giant: 0.5 }, // giant: share of it on a giant, whose own fires show it
    /** Ally rim: a cyan outline that grows with distance, so that a machine in the dark reads as a friend. */
    allyRim: { strength: 0.55, near: 60, to: 700, from: 0.25 }, // from: share of it seen up close
    flashGain: 9, // e.flash seconds → flash strength
    flashBody: 18, flashLeast: 0.15, // bodies wider than flashBody (radius) flash weaker, by the square of it, down to flashLeast
    flashTire: { rate: 7, most: 0.9 }, // under constant fire the flash fades by up to `most`, at `rate` per second
    flashEmissive: 0.8,
    flashShape: [0.2, 0.25, 260], // so that the body keeps its form: brightness at its rim, and right in front of the camera, full from this far
    stunMix: 0.55,
    bare: { gain: 0.2, fade: 0.8 }, // a machine's armour thinned by an EMP: a glow in that strike's colour, fading over its last `fade` s
    grime: 0.12, grimeScale: 7, // per-panel brightness variation (± fraction) and panels per model unit
    /**
     * Micro surface detail ('medium'+): the texture library's ORM map (cavity AO as height, roughness) stretched to
     * `stretch` × its tile size, or procedural noise at `scale` tiles per sim unit without it; colour and roughness
     * modulation, bump depth (sim units).
     */
    detail: {
      enemy: { texture: 'chitin', stretch: 2.5, scale: 0.05, color: 0.14, rough: 0.25, bump: 0.15 },
      giant: { texture: 'rock', stretch: 2.6, scale: 0.02, color: 0.4, rough: 0.2, bump: 1.4 },
      ally: { texture: 'paintedMetal', stretch: 1, scale: 0.06, color: 0.22, rough: 0.3, bump: 0.05 },
      own: { texture: 'paintedMetal', stretch: 0.3, scale: 0.2, color: 0.06, rough: 0.05, bump: 0 }, // the player's own mech: seen from close by, so clean and flat
    },
    clearcoatRoughness: 0.3, // wet film on the swarm
    weak: { color: pigment.brick348, mix: 0.45, glow: pigment.flame689, gain: 0.06, pulse: 2.4 }, // dark, wet soft tissue with a faint pulse (ENEMIES[type].weak)
    giantGrimeScale: 24, // panels per model unit of a giant (10 m)
    giantWeak: { color: pigment.umber322, mix: 0.4, glow: pigment.flame686, gain: 0.02, pulse: 1.1 }, // plate stained by the heat of the furnaces behind it
    torn: { color: pigment.red320, glow: pigment.red642, gain: 0.1, edge: 0.14 }, // a giant's shell where a slab broke off: raw metal and flesh, darker than any weak spot; edge: the burnt rim around it, share of its reach
    belt: {
      color: pigment.flame682, gain: 2, edge: 0.18, ember: 0.12, banked: 0.05
    }, // the weak belt of a giant: fire behind the cracks in its plates; banked: what is left of its fires' light where its shut mouth covers them; edge: how softly it ends (model units); ember: the glow of the embers on the charred hull around it
    giantFar: [1000, 0.15], // haze on a giant: from this far on the fog counts only this share of the way, so that it stands out on the horizon
    char: 0.72, // how dark a burnt-out wreck gets
    ember: pigment.flame683, emberGain: 1.1, // glowing embers on smouldering wrecks
    glowFog: false, // eyes stay visible through the ash fog: readable hordes at range
    viewRimStrength: 0.03,
    weatherRim: { rain: 1.6, storm: 1.8, fog: 1.7, snow: 1.35, ash: 1.25 }, // rim multiplier per weather kind (readable at night in rain)
    /** Swarm glow per part class: eyes stay hot for readability, seams between plates are only a dim ember. */
    enemyGlow: { eye: 1, hot: 0.85, core: 0.55, seam: 0.3, glow: 0.7, fire: 0.75, lamp: 1.3 },
    /** Player-side glow per class: status lights bright enough to tell friend from foe across a field. */
    allyGlow: { eye: 0.9, hot: 0.9, core: 0.8, seam: 0.4, glow: 1.1, lamp: 1 },
  },

  /** Measured ground speed: how fast it follows (1/s), and the jump in one frame that is a teleport and restarts the gait. */
  gait: { velocityEase: 14, teleport: 80 },

  /**
   * Wading: on water, shallows and mud units sink by `sink` × their height and their gait shortens to `stride`
   * (eased at `rate` per second); in deeper water they swim (MAP_RULES.afloat).
   */
  wade: {
    shallow: { sink: 0.1, stride: 0.75 }, water: { sink: 0.28, stride: 0.55 }, mud: { sink: 0.05, stride: 0.8 },
    rate: 5, tallest: 280, // tallest: a giant sinks no deeper than a machine this high
  },

  /**
   * Enemy rendering per type. scale multiplies sim radius; legAmp is the full foot sweep (fraction of radius, reached at
   * enemyAnim.fullSweep of the type's speed; slower units take shorter steps at the same cadence). A planted foot moves
   * back linearly for half the cycle, so one cycle covers 4 × sweep and feet do not slide; maxGait caps leg cycles per
   * second; bob (fraction of radius) and sway (radians) follow the gait; lean is body roll per rad/s of turning; glow is the base glow (>1 blooms).
   * gait: crawl (scuttle), hop (off both legs at once, pitching by `hop` radians), gallop (pitching run), stomp (heavy drops),
   * hover (wings), static (none).
   * coarse: rough, dirty and dull like the giants' rock and iron, and seen through the haze from as far, in place of wet chitin.
   * uniform: scale height with the radius instead of ENEMIES.height (fliers, whose model is centred on its altitude).
   * corpse: drop (fraction of model height the body settles), breaks (wreck splits apart), tilt (max random roll).
   * states: its own body language in place of enemyAnim.states; settle: how fast it sinks and bows into one (1/s; none: at once); blink: its glow dims by `dim` and back, `rate` rad/s.
   */
  enemies: {
    mite: { scale: 1.1, legAmp: 0.38, maxGait: 7, bob: 0.06, sway: 0.05, lean: 0.07, glow: 1.5, gait: 'crawl', corpse: { drop: 0.3, tilt: 0.45 } },
    leaper: {
      scale: 1.05, legAmp: 0.34, maxGait: 4, bob: 0.34, sway: 0.02, lean: 0.1, glow: 1.45, gait: 'hop', hop: 0.14,
      palette: { hull: pigment.brick326, plate: pigment.brick380, armor: pigment.brick444 }, corpse: { drop: 0.42, tilt: 0.5 },
    },
    beetle: {
      scale: 1, legAmp: 0.28, maxGait: 4, bob: 0.03, sway: 0.04, lean: 0.05, glow: 1.3, gait: 'crawl',
      palette: { ...REAR_CORE, hull: pigment.stone343, plate: pigment.stone397, armor: pigment.stone457 }, corpse: { drop: 0.26, tilt: 0.2 },
    },
    cluster: {
      scale: 1, legAmp: 0.24, maxGait: 3.4, bob: 0.05, sway: 0.03, lean: 0.04, glow: 1.6, gait: 'crawl',
      palette: { hull: pigment.moss358, plate: pigment.moss430, armor: pigment.moss492, joint: pigment.moss358 }, corpse: { drop: 0.4, tilt: 0.55 },
    },
    spitter: {
      scale: 1, legAmp: 0.36, maxGait: 4, bob: 0.05, sway: 0.05, lean: 0.06, glow: 1.5, gait: 'crawl',
      palette: { hull: pigment.mauve322, plate: pigment.lilac374, armor: pigment.rose438, joint: pigment.mauve259 }, corpse: { drop: 0.34, tilt: 0.5 },
    },
    bomber: {
      scale: 1, legAmp: 0.26, maxGait: 7, bob: 0.06, sway: 0.2, lean: 0.06, glow: 1.5, gait: 'crawl',
      palette: { hull: pigment.sand360, plate: pigment.sand424, armor: pigment.sand493 }, corpse: { drop: 0.15, tilt: 0.3, breaks: 0.8 },
    },
    charger: {
      scale: 1, legAmp: 0.36, maxGait: 3.5, bob: 0.06, sway: 0.02, lean: 0.07, glow: 1.4, gait: 'gallop', gallop: 0.08,
      palette: { ...REAR_CORE, hull: pigment.clay322, plate: pigment.clay371, armor: pigment.umber433, joint: pigment.clay273, tusk: pigment.tuskRed }, corpse: { drop: 0.34, tilt: 0.3 },
    },
    // origin at the body centre: rests above it
    flyer: {
      scale: 1.15, legAmp: 0.4, maxGait: 6, bob: 0.25, sway: 0.1, lean: 0.12, glow: 1.5, gait: 'hover', uniform: true, hover: 46,
      flapRate: 70, palette: { hull: pigment.clay283, plate: pigment.clay338, membrane: pigment.orange439 }, corpse: { drop: -1.2, tilt: 0.6 },
    },
    reaver: {
      scale: 1, legAmp: 0.65, maxGait: 1.6, bob: 0.03, sway: 0.03, lean: 0.03, glow: 1.4, gait: 'stomp',
      corpse: { drop: 0.55, tilt: 0.25, breaks: 0.6 },
    },
    mortar: { scale: 1, legAmp: 0, maxGait: 1, bob: 0, sway: 0, lean: 0, glow: 1.3, gait: 'static', corpse: { drop: 0.1, tilt: 0.1, breaks: 0.5 } },
    thorn: {
      scale: 1, legAmp: 0, maxGait: 1, bob: 0, sway: 0, lean: 0, glow: 1.35, gait: 'static', atkRate: 5, palette: GROWN,
      // the bulb swells, leaning in, then spends itself
      states: { charge: { atk: 1, pitch: -0.05, glow: 2.6 }, burst: { atk: 0.2, pitch: 0.09, glow: 1.9, shake: 0.7 } },
      corpse: { drop: 0.3, tilt: 0.5, breaks: 0.5 },
    },
    furnace: { // its fire is out well before the wreck lies still, so that a dead one never looks alive
      scale: 1, legAmp: 0, maxGait: 1, bob: 0, sway: 0, lean: 0, glow: 1.7, gait: 'static', blink: { dim: 0.18, rate: 3.3 }, palette: CAST,
      corpse: { drop: 0.16, tilt: 0.35, breaks: 0.45, collapse: 0.9, glowOut: 0.5, charTime: 1, lifeScale: 1.6 },
    },
    greatfurnace: {
      scale: 1, legAmp: 0, maxGait: 1, bob: 0, sway: 0, lean: 0, glow: 1.7, gait: 'static', blink: { dim: 0.18, rate: 2.4 }, palette: CAST,
      corpse: { drop: 0.16, tilt: 0.25, breaks: 0.45, collapse: 1.2, glowOut: 0.5, charTime: 1, lifeScale: 1.8 },
    },
    mine: {
      scale: 1, legAmp: 0, maxGait: 1, bob: 0, sway: 0, lean: 0, glow: 1.9, gait: 'static', blink: { dim: 0.75, rate: 2.6 }, palette: GROWN,
      corpse: { drop: 0.4, tilt: 0.3, breaks: 0.9, lifeScale: 0.35 },
    },
    brood: {
      scale: 1, legAmp: 0.16, maxGait: 2.5, bob: 0.02, sway: 0.02, lean: 0.03, glow: 1.35, gait: 'crawl',
      corpse: { drop: 0.3, tilt: 0.15, breaks: 0.45 },
    },
    nest: { scale: 1, legAmp: 0, maxGait: 1, bob: 0, sway: 0, lean: 0, glow: 1.4, gait: 'static', corpse: { drop: 0.25, tilt: 0, breaks: 0.7 } },
    heap: {
      scale: 1, legAmp: 0, maxGait: 1, bob: 0, sway: 0, lean: 0, glow: 1, gait: 'static', blink: { dim: 0.6, rate: 1.4 }, near: 900, coarse: true, uniform: true, palette: HEAPED, corpse: { drop: 0.7, tilt: 0.1, breaks: 0.95, lifeScale: 0.5 },
    },
    greatnest: {
      scale: 1, legAmp: 0, maxGait: 1, bob: 0, sway: 0, lean: 0, glow: 1.2, gait: 'static', near: 900, palette: CHITIN, corpse: { drop: 0.3, tilt: 0, breaks: 0.7, collapse: 2.2 },
    },
    mothernest: {
      scale: 1, legAmp: 0, maxGait: 1, bob: 0, sway: 0, lean: 0, glow: 1.15, gait: 'static', near: 1500, palette: CHITIN, corpse: { drop: 0.42, tilt: 0.06, breaks: 0.6, collapse: 4, lifeScale: 3 },
    },
    gland: {
      scale: 1, legAmp: 0, maxGait: 1, bob: 0, sway: 0, lean: 0, glow: 1.5, gait: 'static', blink: { dim: 0.45, rate: 2.1 }, palette: CHITIN, corpse: { drop: 0.35, tilt: 0.3, breaks: 0.9 },
    },
    colossus: {
      maw: { at: [2.12, 1.32], pivot: [1.05, 1.66], turn: 0.35 }, // where its beam comes out, in model units; pivot, turn: the joint of its head and how far that goes up in the attack pose (models/swarm/heavies.ts)
      scale: 0.7, legAmp: 0.2, maxGait: 0.8, bob: 0.02, sway: 0.025, lean: 0.03, glow: 1.5, gait: 'stomp',
      states: { barrage: { glow: 1.6, amp: 0 }, summon: { glow: 1.5, amp: 0 } }, // its mouth stays shut: it opens for the beam and the slam alone (sim/enemies/stance.ts)
      corpse: { drop: 0.26, tilt: 0.12, breaks: 0.35 },
    },
    // 1 model unit = 15 m. poise: share of the state poses' pitch, crouch and tremble it takes; acts: what it does with its body in a state
    // (units/pose.ts ACT) instead of the common attack pose; near: the smooth model up to here; gape: how fast its mouth opens for a beam and shuts after it (1/s); walksIn: it does not climb out of the ground
    massif: {
      scale: 100 / 220, legAmp: 0.95, maxGait: 0.4, bob: 0.1, sway: 0.006, lean: 0.01, glow: 1.45, gait: 'stomp', poise: 0.16, settle: 2.6, atkRate: 2.2, gape: 2.6,
      near: 2200, walksIn: true,
      acts: { slam: 'rear', quake: 'stamp', summon: 'gates' }, maw: { at: [2.45, 4.65] },
      states: { stagger: { pitch: -0.55, crouch: 0.45, glow: 0.4, shake: 3, amp: 0 } },
      scorched: [0.126, 0.252, 0.42], // how black its hull is with one, two, three slabs gone; its wounds open by it (units/materials.ts)
      palette: {
        rock: pigment.stone429, rust: pigment.umber382, girder: pigment.gray400, steel: pigment.gray527, armor: pigment.stone413, plate: pigment.clay368, hull: pigment.clay330,
        joint: pigment.gray279, paint: pigment.amber606, membrane: pigment.brick389, ash: pigment.gray710, fire: pigment.flame703, lamp: pigment.denim460,
      },
      corpse: {
        drop: 0.36, tilt: 0.16, breaks: 0.16, foldTo: 0.12, collapse: 6.5, buckle: 0.3, breakTime: 9, charTime: 16, glowOut: 8, sink: 14,
        lifeScale: 3.5, keep: true,
      },
    },
  },

  /**
   * Body language per sim state (applies to any enemy in that state). atk 0..1 drives heads, jaws, scythes, launcher
   * necks and sacs (see models/kit.ts MODE); pitch is nose-up radians; crouch scales height; glow multiplies the glow;
   * shake is a jitter (fraction of radius); amp multiplies the leg sweep.
   */
  enemyAnim: {
    spawnRise: 0.45, // seconds to climb out of the ground
    shakeRate: 55, shake: 0.06,
    atkRate: 10, // how fast the attack pose blends (1/s)
    leanRate: 6, maxLean: 0.3,
    leapPitchGain: 0.012, leapPitchMax: 0.6,
    fuseRate: 7, fuseAccel: 14, fuseGlow: 1.8,
    hoverBobRate: 3.2, hoverTilt: 0.0025, hoverTiltMax: 0.3, // flier nose-down per unit of speed
    fullSweep: 0.3, // fraction of a type's speed at which its legs reach full sweep
    stunGlow: 0.35,
    // while it listens (e.rapt): it bows (rad), its head sags (share of the attack pose, the other way), its legs give (`sink` of its height), it breathes (share of its height, rad/s) and sways (rad), each 0.6 to
    // 1.4 of that; color, gain: of the violet light on it, on what glows by itself and on its hull (hull); far: share of that on the hulls of the tide
    listen: { bow: 0.09, sag: 0.55, sink: 0.13, breath: 0.018, rate: 1.1, sway: 0.03, color: swatch.violet641, gain: 1.4, hull: 1.4, far: 0.8 },
    deadSweepFrames: 120, // forget animation state of vanished ids this often
    states: {
      move: {},
      idle: { amp: 0 },
      windup: { atk: 1, pitch: -0.12, crouch: 0.86, glow: 1.8, shake: 1, amp: 0.2 },
      dash: { atk: 0.7, pitch: -0.14, glow: 1.5, amp: 1.3 },
      leap: { atk: 1, amp: 0, fold: 0.3 },
      recover: { pitch: 0.07, crouch: 0.93, glow: 0.45, amp: 0.3 },
      fire: { atk: 1, glow: 1.6, amp: 0.4 },
      charge: { atk: 0.6, pitch: 0.05, glow: 1.7, amp: 0.5 },
      burst: { atk: 1, glow: 1.6, amp: 0.5 },
      dive: { atk: 1, pitch: -0.5, glow: 1.4 },
      climb: { pitch: 0.35 },
      fuse: { amp: 0, shake: 0.5 },
      slam: { amp: 0.2 },
      quake: { amp: 0 },
      sweep: { atk: 1, glow: 1.6, amp: 0 },
      rise: { amp: 0, shake: 0.6 },
      beam: { atk: 1, glow: 1.6, amp: 0 },
      barrage: { atk: 0.4, pitch: 0.08, glow: 1.6, amp: 0 },
      summon: { atk: 0.6, glow: 1.5, amp: 0 },
      spawn: { atk: 0.5, glow: 1.5 },
      stir: { atk: 1, glow: 3.2, shake: 0.25 },
      stagger: { pitch: 0.12, glow: 0.5, amp: 0.2, shake: 0.4 },
    },
    stir: { wide: 0.09, tall: 0.14, throb: 0.03, rate: 26 }, // a nest before a pack pours out of it: how far it swells, how hard and fast it throbs meanwhile
    slamHit: -0.08, quakeRear: 0.48, // rad: nose-down as a slam lands; how far a giant rears up with both forelegs
    rise: {
      deep: 1 - GIANT.lair.shows, whole: 1.15, dark: 0.1, tip: 0.13, heave: [0.1, 0.92]
    }, // a giant that gets up: so much of its height it lay in the ground, `whole` where nobody was to see it (its masts too), its fires then, how far it tips as its hind legs push first, between these shares of the time
    rear: { up: 0.62, fall: 0.86, settled: 0.02 }, // a giant's reared leg: up and falling at these shares of the windup; settled: pose this near rest is over
  },

  /**
   * Where things are on a giant, in model units: its model (models/massif.ts) is built on them and the effects read them.
   * feet: [ahead, right, phase of the gait, how high it can rear (less than 0: only together with the other)], each foot of radius foot.r is felt as it lands.
   */
  giants: {
    massif: {
      feet: [[2.05, 2.25, 0, -2.3], [2.05, -2.25, Math.PI, 2.3], [0, 2.4, Math.PI, 0], [0, -2.4, 0, 0], [-2.05, 2.25, 0, 0], [-2.05, -2.25, Math.PI, 0]],
      foot: { r: 0.78 }, top: 9, belt: [2.5, 1.95], // belt: half the length and width of the trunk that glows (its heights: ENEMIES.massif.weak); top: the height of its back, which is ENEMIES' `height`: only masts and booms stand above that
      maw: [2.5, 4.65], // [ahead, up]: the mouth its beam comes from
      wounds: { at: [[0.7, 3, 0], [1.65, 6.45, 1.2], [1.65, 6.45, -1.2]], r: 1.15 }, // [ahead, up, right] and reach: what is laid bare as each of its slabs falls
      belly: 4.65, hopper: 2.4, // heights: middle of the furnaces, the lip the slag drips from
      stacks: [[-1.9, 0.72, 8.75, 0.17], [-1.55, -0.86, 8.35, 0.2], [-0.2, 1.0, 8.05, 0.13], [0.62, -0.95, 7.7, 0.15]], // ahead, right, top, radius
      launchers: [[0.9, 0.62], [0.9, -0.62], [0.35, 0.86], [0.35, -0.86], [1.35, 0]], launcherTop: 7.35, // slag mortars on the shoulders
    },
  },

  // a small body right at the eye covers half the view: it is not drawn while its radius × spread, or its height, comes `near` it; only one no wider than `most`
  face: { spread: 1.6, near: 10, most: 34 },
  viewMargin: 220, // units and pieces of bases out of the camera's view by more than their height and this (their shadow) are not drawn

  /**
   * Swarm bases (world.bases), told apart from far off by their size (BASES.sizes): pylons in rings round the core (count, at: share of the
   * base's radius, height), thin or low so that nobody takes them for cover. The first ring is wired to the core, the others to the nearest
   * of the first unless `bare`; loop: cables from one to the next as well; glow: × its lights. clear: rad to both sides of a furnace, as
   * seen from the core, that the outer rings leave open, because the player has to see it.
   * cable (from, to: share of the pylon's height it hangs at, core: of the nest's); glow by state;
   * fall: when a pylon comes down after the core died (s: from + spread × its distance + jitter), a cable `snap` s earlier.
   */
  bases: {
    sizes: {
      small: {
        glow: 0.85,
        rings: [
          { kind: 'mast', count: 1, at: [0.62, 0.7], height: [82, 96] },
          { kind: 'claw', count: 5, at: [0.74, 0.97], height: [32, 54], bare: true },
        ],
      },
      medium: {
        glow: 1,
        rings: [
          { kind: 'mast', count: 5, at: [0.5, 0.64], height: [150, 215] },
          { kind: 'claw', count: 8, at: [0.76, 0.98], height: [52, 84] },
          { kind: 'mast', count: 3, at: [0.84, 0.95], height: [85, 120] },
        ],
      },
      large: {
        glow: 1.25,
        rings: [
          { kind: 'mast', count: 6, at: [0.42, 0.5], height: [270, 360], loop: true },
          { kind: 'claw', count: 9, at: [0.86, 0.98], height: [70, 104] },
          { kind: 'mast', count: 5, at: [0.85, 0.95], height: [160, 225] },
        ],
      },
      brood: { glow: 0.9, rings: [{ kind: 'mast', count: 2, at: [0.6, 0.7], height: [130, 170] }, { kind: 'claw', count: 6, at: [0.76, 0.98], height: [40, 70], bare: true }] },
      plated: { glow: 1.1, rings: [{ kind: 'mast', count: 4, at: [0.62, 0.72], height: [180, 250] }, { kind: 'claw', count: 8, at: [0.8, 0.98], height: [55, 90], bare: true }] },
    },
    clear: 0.27,
    lean: 0.13, upright: 200, // the tallest that leans all the way
    cable: { from: 0.93, to: 0.6, core: 0.8, sag: 0.13, snap: 0.25 },
    glow: { active: 1.6, quiet: 0.45, ease: 1.2, flicker: 0.14, rate: 2.3 },
    fall: { from: 0.35, spread: 2.6, jitter: 0.5 },
    corpse: { pylon: { drop: 0.1, tilt: 1.35, breaks: 0.4, lifeScale: 1.4 }, cable: { drop: 0.4, tilt: 0.3, lifeScale: 0.4 } },
    palette: {
      rock: pigment.gray276, rust: pigment.umber337, girder: pigment.gray351, steel: pigment.stone444, plate: pigment.clay310, joint: pigment.gray229, hull: pigment.clay289,
      seam: pigment.flame666, hot: pigment.orange822, glow: pigment.orange752,
    },
  },

  /**
   * How the swarm's screens (the dome over a large base's core, the light of its gates) falter as one of their furnaces dies: s, how far down,
   * flickers a second; weak: their strength with the last one.
   */
  screens: { time: 1.7, depth: 0.85, rate: 11, weak: 0.6 },

  /** Wrecks left by kills: they fold up and fall, burn out, smoulder, then sink (count and life per quality). */
  corpses: {
    // an entry of enemies[type].corpse may have its own collapse, breakTime, glowOut, charTime, sink and foldTo; buckle: how far it drops onto
    // its knees before it falls; foldTo: how far the legs fold; keep: newer wrecks never take its place
    collapse: 0.45, // seconds for legs to fold and the body to drop
    breakTime: 1.1, // seconds for a big wreck to split apart
    flash: 0.06, // white hit flash at the moment of death
    glowOut: 1.4, // seconds for the eyes to flicker out
    flicker: { rate: 40, low: 0.25 }, // of the dying eyes: rad/s, glow in the dark half
    charTime: 3, // seconds to char fully
    sink: 2.5, // seconds sinking into the ground at the end of life
    foldTo: 1,
    droop: -0.6, // head/jaw pose of a dead machine (negative atk: heads sag, sacs deflate)
    kept: 2, dug: 5, // so many times as many as show in a fight are remembered once they have sunk, and lie there again once the battle is over, up to `dug` a frame where nobody looks
    fall: { gravity: 900, spin: 2, fold: 0.5 }, // fliers fall out of the sky tumbling, legs half folded
    allyLife: 0.6, // allied wrecks last this fraction of the corpse life
    /**
     * What is hit hard is thrown: from this knock (units/s) on, at most at `max`, slowing down at `slow` (1/s), in an arc of `hop` units per unit/s;
     * roll: how much further over it ends up at `max` (× its tilt).
     */
    thrown: { from: 90, max: 520, slow: 5, hop: 0.07, roll: 2 },
    match: { radiusMul: 3, pad: 20, ally: 60 }, // events carry no id: the wreck takes the nearest unit within this
  },

  /**
   * Allied machines. glow: lamp level; muzzle [ahead, up, right] of the gun (effects reads it), which goes up and down about a point `hinge` ahead (else the middle); legAmp: foot sweep (metres) at
   * walkSpeed, at most × overstride; maxGait: steps/s cap; bob: body bob (fraction of height); wreck: see enemies.corpse.
   */
  allies: {
    trooper: {
      glow: 1, muzzle: [12, 17.6, 5], legAmp: 0.42, maxGait: 2.6, walkSpeed: 60, overstride: 1.6, bob: 0.02,
      wreck: { drop: 0.3, tilt: 0.7, breaks: 0.35 },
    },
    launcher: {
      glow: 1, muzzle: [8, 25, 0], legAmp: 0.36, maxGait: 2.4, walkSpeed: 55, overstride: 1.5, bob: 0.018,
      wreck: { drop: 0.24, tilt: 0.45, breaks: 0.3 },
    },
    // twin: a gun on each side, by turns
    walker: {
      glow: 1, muzzle: [16, 23.5, 8.2], twin: true, legAmp: 0.42, maxGait: 1.4, walkSpeed: 60, overstride: 1.2, bob: 0.01,
      wreck: { drop: 0.3, tilt: 0.3, breaks: 0.4 },
    },
    tank: { // on tracks: nothing swings
      glow: 1, muzzle: [56, 36, 0], hinge: 15, aimHold: 4.5, second: { ahead: 9, up: 54 }, // second: the machine guns on its roof
      legAmp: 0.1, maxGait: 1, walkSpeed: 60, overstride: 1, bob: 0,
      wreck: { drop: 0.12, tilt: 0.12, breaks: 0.5 },
    },
  },
  /**
   * How they move: the legs walk the way they go (backwards when the aim is behind by more than `backpedal`), the torso turns to the
   * aim. Rates are 1/s, angles radians. aimHold: s after a shot that the aim is still held (a type may have its own); look: idle scan [angle, turns/s];
   * recoil: how fast a kick settles; muzzleGlow: lamps flare to this for muzzleTime after a shot; still: slower than this stands.
   */
  allyAnim: {
    aimHold: 0.8, turnRate: 8, backpedal: 1.9, twistMax: 1.35, twistRate: 11, tiltRate: 7, look: [0.45, 0.13], recoil: 22, still: 4, muzzleTime: 0.07,
    muzzleGlow: 1.35,
  },
  /**
   * A wall that shows its wounds (render/props/wallscars.ts). char: how black a third gets by its harm (share of the hull), in steps of `step`; flash: of a hit × that; smoke: where it smokes, share of its
   * height; tip: armour that tips over takes `dur` s and lies there for `lies` s; crumble: what comes down in pieces (dur s, tilt rad).
   */
  wallScars: { char: 0.75, step: 0.02, flash: 4, smoke: 0.72, tip: { dur: 1.1, lies: 5 }, crumble: { dur: 1.3, tilt: 0.5 } },

  /** The player's own mech as a shadow-only body on the ground (scale cue), hidden in pilot mode; it walks as the legs do (viewModel.hull.legs). */
  mechShadow: { height: 58 },

  /**
   * Turrets: scale is sim units per model metre. barrel: the gun's six barrels in metres (from: start ahead of the head's axis, spread:
   * their distance from it, hot: their glow at full heat) around `axis` metres above the ground. spin: rad/s at world spin 1; raise: how fast the gun goes up and down to its aim (1/s); heat:
   * share gained per second of fire and lost per second of rest; jolt: shake of a firing head (units);
   * lowAmmo: share of its rounds from which its light blinks; droop: rad its barrels hang without power or rounds. town: the guns people set up themselves (tip: how far the muzzles reach,
   * kick: how far a shot pushes it back, units; great: scale of a siege gun).
   */
  sentries: {
    scale: { gun: 11.5, rocket: 11 }, axis: 2.2, barrel: { count: 6, from: 0.8, length: 2.3, spread: 0.2, r: 0.062, hot: pigment.flame684 },
    spin: 34, ease: 6, raise: 8, heat: { up: 0.45, down: 0.3, glow: 3.2 }, jolt: 0.22, glow: 1.5, lowAmmo: 0.1, droop: -0.3, blinkRate: 4, blinkGlow: 0.15,
    siege: { scale: 27, axis: 3, tip: 5.4, kick: 30, rest: 1.1 }, // the great ones of a fortress and, small, those along the edge of its walls;
    turret: { scale: 10, axis: 3, tip: 5.4, kick: 5, rest: 0.12 }, // kick: how far it recoils (units), back in `rest` s
    town: { scale: 10.5, axis: 2.1, tip: 2.35, kick: 0.5 },
    /**
     * What stands around a mounted gun (units/mounts.ts), metres of its model. plates: by kind {out: from its middle, tall, lap: × the gap they close}, lean: rad inward, char: how black they get by their harm, torn: from this share of
     * their hull down they are the torn ones, loose: rad they hang over by then; fall: how one that comes off is thrown, units a second [out, up], spin (rad/s), gravity, lies (s), sinks (s); most: how many lie about. ammo: by kind, how far behind the gun, how large.
     */
    plates: { siege: { out: 3.3, tall: 2.05 }, turret: { out: 3.2, tall: 2.05 }, gun: { out: 1.98, tall: 1.4 }, rocket: { out: 1.98, tall: 1.4 }, lap: 0.95, lean: 0.12, char: 0.75, torn: 0.5, loose: 0.22, flash: 0.5, most: 48,
      fall: { out: [40, 110], up: [50, 130], spin: 3, gravity: 330, lies: 14, sinks: 3 } },
    apart: 0.52, // the two barrels of a gun on a wall and what loads them, so far to either side
    ammo: { gun: { back: 0, scale: 11.5 }, turret: { back: 24, scale: 11 } },
    /**
     * How a great gun is loaded, as shares of the time between two shots of one barrel, each by itself (loadingOf in sim/siegeguns.ts): its breech opens and shuts, a shell comes up the rails upright and tilts at the top (`tilts`: share of its way up), is rammed in, and the cradle goes down again. hatch: the hinge [x, y] from the pivot
     * of its guns, swing: rad, rails: how far behind the pivot, low, high: where the cradle waits and where it feeds, ram: how far it pushes; jams: a gun with less of its hull than `below` does it haltingly, `times` a second.
     */
    load: {
      open: [0.07, 0.15], rise: [0.18, 0.46], ram: [0.5, 0.58], sink: [0.62, 0.86], shut: [0.64, 0.7],
      tilts: 0.6, hatch: [-2.78, 0.66], swing: 1.9, rails: -3.02, low: -2.6, high: 0.16, push: 1.5,
      jams: { below: 0.5, times: 2.6, share: 0.8 }
    },
    /** A gun that is damaged goes black by `char` at the most; what is left of one that has been destroyed: how its parts lie, [sinks (m), yaw, pitch, roll] of head and barrels, at most so many. */
    hurt: { char: 0.6 }, wreck: { most: 40, head: [0.55, 0.35, -0.16, 0.2], barrels: [0.75, 0.42, -0.34, 0.2], gone: 6 },
  },
  /**
   * Flying escorts: scale (units per metre), rotor (radians/s), lean (radians at `full` units/s, at most most), bob [units, times per second] in the
   * air, share of the way in from which they turn from their course to their aim, jolt of a firing one (units), raise: how fast the
   * gun goes up and down (1/s), glow of their lamps.
   */
  escorts: { scale: 11, rotor: 23, lean: 0.32, full: 320, most: 0.6, bob: [1.6, 0.7], turnIn: 0.55, jolt: 0.35, raise: 8, glow: 1.4 },
  /**
   * Carriers (config/fleet/carrier.ts), 46 m from bow to stern: scale (units per metre), nozzle [ahead, up, out] of their engines, bay: height of its roof and of the edges of
   * the flanks beside it over what the load stands on, half its width; glow of their lamps (all metres).
   * winch: at [ahead, up, out] the drums of its four cables (metres), rest: how far their hooks hang down while it waits (units), grip: where they hold a machine and one on
   * foot, [ahead, out, up from their feet] (units).
   */
  carrier: { scale: 10, nozzle: [11.5, 7.7, 13.4], bay: { roof: 9.2, edge: 6.6, half: 5 }, glow: 1.3,
    winch: { at: [1.7, 8, 1.8], rest: 26, grip: { mech: [9, 17, 41], pilot: [2, 3, 12] } } },
  /**
   * The landing platform (config/fleet/opening.ts PLATFORM), metres: nozzle [out from the middle, up] of its engines, hinge: height of its flaps' hinge. flaps: radians they hang
   * down in the air, s they take to come up onto the ground; clamps: radians they lie open, s they take; glow of its engines when they burn and once they are cold.
   */
  platform: { scale: 10, nozzle: [8.1, 0.42], hinge: 0.95, flaps: [1.15, 0.5], clamps: [1.45, 0.45], glow: [3.2, 0.12] },
  pickups: { mechHeight: 58, pulseRate: 0.6, pulse: [0.75, 0.25], glow: 1.5 }, // pulse: glow = [mean, swing]
  /**
   * Drop pods (their way down: SHIP.falls.pod): scale (units per metre), height at which they right themselves, and what is left of the
   * ones that brought troops.
   */
  pods: { dropKinds: ['sentry', 'resupply', 'mechdrop', 'squad'], scale: 10, upright: 420, glow: 1.5,
    husk: { max: 9, life: 16, open: 1.6, openTime: 0.5, dark: 6, sink: 3, depth: 34 } }, // landed troop pods: open, dark after `dark` s, gone after `life`
  /** Supply station: scale (units per metre), petals open to `open` radians within openTime s, tint and glow of its lamps, blink in the last `warn` s. */
  station: { scale: 11, open: 1.75, openTime: 0.8, tint: pigment.green879, glow: 1.1, warn: 4, warnRate: 2.5, dim: 0.2 },

  /**
   * First-person view model, in camera space (sim units; camera looks down −Z). The eye sits PLAYER.eye.mech above the
   * ground and the sim fires from PLAYER.muzzle (34 up, 12 aside, 32 ahead): the barrel tips sit near that point.
   * shoulder: the pauldron at each lower screen corner (scale cue), hull: what looking down shows of the mech, the chest in a
   * yaw-only frame around the eye (bob: share of the arms' it follows) and the legs standing on the ground.
   */
  viewModel: {
    mech: { arm: [13.5, -11.2, -19.5], scale: 0.6, swayGain: 0.012, lagGain: 0.025, bobAmp: 0.6, bobStride: 70, barrelAt: [0, -0.2, -9.2],
      shoulder: [17.5, -9.5, -11.5] },
    pilot: { gun: [6.5, -7, -11.5], scale: 0.55, // held at the edge of the pilot floodlight's cone (it would blow out)
      swayGain: 0.004, lagGain: 0.012, bobAmp: 0.18, bobStride: 24, kickPitch: 2,
      flash: { at: [0, 0.5, -6.5], scale: 0.6, light: [0, 0.3, -2.5] } }, // flash in model units (size × muzzle.size), light from the gun
    // Echo on the shoulder (units/passenger.ts): its place and where it climbs from; over: from the first share of its way on it goes sideways, onto the plate, by the second it is all the way up; turn: which way it looks (rad from ahead, + left); glow: of its light; how it breathes and looks around (units, rad, 1/s)
    passenger: { at: [-15.5, -5.3, -14.1], from: [-12, -13, -15.4], over: [0.4, 0.75], turn: -2.2, glow: 3, breath: { by: 0.05, rate: 1.9 }, glance: { by: 0.5, rate: 0.7 } },
    hull: {
      bob: 0.5,
      // the chest's outline at falling heights: [y, [[side, ahead], ...]], right half, nose first. The nose stays more than 72° down, so aiming at the feet stays clear
      chest: [
        [-12.5, [[1, 0.2], [3.4, -0.7], [6.4, -3.4], [6.8, -12]]],
        [-16, [[1.1, 3.2], [3.2, 1.6], [5.6, -2.4], [6.4, -13]]],
        [-19.5, [[1.1, 4.2], [2.9, 2.4], [4.8, -1.4], [5.8, -13]]],
        [-25, [[0.8, 2], [2, 0.8], [3.4, -2], [4.4, -10]]],
      ],
      // metres: joints [ahead, up] and how far out (z); scale: sim units per metre. sweep: how far a foot swings each way at walkSpeed (metres);
      // Each footstep of the simulation is one step of theirs, which its stride outruns by a little: what counts is that sight and sound fall together.
      // still: slower than this stands; hipTurn: how far the legs turn toward where it walks (radians), backpedal: beyond this they step backward;
      // in the air or a dash the legs swing less (looseSweep) and draw up (tuck); squat: least and most of their height as the eye dips;
      // gearRate: how fast they change between walking ahead and backing away (1/s); inside: they show while the camera is this near their middle
      legs: {
        hip: [-0.05, 1.36], knee: [-0.28, 0.92], ankle: [0.1, 0.38], foot: [0.3, 0.06], z: [0.46, 0.64, 0.7], scale: 16,
        sweep: 0.62, walkSpeed: 160, still: 4, hipTurn: 0.7, backpedal: 1.75, turnRate: 8, gearRate: 12, inside: 30, looseSweep: 0.3, tuck: 0.14, tuckRate: 9, squat: [0.7, 1.06],
      },
    },
    ease: 9, bobSpeed: 120, bobRoll: 0.01,
    raise: { drop: 16, pitch: 0.7, rate: 6 }, // the arms come up after a drop: units and radians they start lower, 1/s
    recoil: { kick: 3.4, pitch: 0.08, spring: 95, damp: 15 }, // units and radians a spring at 1 pushes back; spring, damp: of the sidearm and the pod
    rocketKick: 2.6,
    /**
     * The mech's main guns (WEAPONS). kick: how hard a shot hits the arm's spring (spring, damp: stiff ones snap back); slide: how far the
     * barrel runs back into its sleeve on top (model units at spring 1); jolt: × the camera's kick per shot (RENDER.camera.recoil); thump?:
     * trauma a shot shakes the camera with; flash: size ×, colour and seconds of its muzzle fire, light: × what it lights up; spin: barrel spin (rad/s added per shot, cap, slow-down rate); glow: its vents and
     * lights, from `rest` up: level added per shot, share lost per second, cap, colours at rest and at full; charge: dark after the last round
     * of a magazine, they fill as it loads; back: how far the barrel stays run back while it loads (model units).
     */
    guns: {
      gatling: { // at its rate the arms sit back a little and buzz with every round
        kick: 0.75, spring: 95, damp: 15, slide: 0, jolt: 0.75, flash: { size: 1, time: 0.045, color: pigment.amber900, light: 1 }, spin: { perShot: 2.3, max: 38, decay: 2.2 },
        glow: { rest: 0, perShot: 0.013, decay: 0.6, max: 0.7, color: pigment.flame702, hot: pigment.amber900 },
      },
      scatter: {
        kick: 26, spring: 110, damp: 16, slide: 1.8, back: 2.2, jolt: 18, thump: 0.4, flash: { size: 2.7, time: 0.09, color: pigment.amber918, light: 2.4 },
        glow: { rest: 0, perShot: 0.3, decay: 0.7, max: 0.6, color: pigment.flame702, hot: pigment.amber900 },
      },
      piercing: { // the blue line flares with the shot
        kick: 58, spring: 130, damp: 17, slide: 3.4, back: 3.4, jolt: 30, thump: 0.5, flash: { size: 2.6, time: 0.08, color: pigment.sky821, light: 2.6 },
        glow: { rest: 0.3, perShot: 0.9, decay: 1.6, max: 1, charge: true, color: pigment.blue634, hot: pigment.mist858 },
      },
      autocannon: { // four heavy thrusts, each arm back on its mark for its next
        kick: 74, spring: 125, damp: 17, slide: 6.4, back: 5.6, jolt: 34, thump: 0.52, flash: { size: 3, time: 0.08, color: pigment.amber850, light: 3.2 },
        glow: { rest: 0, perShot: 0.34, decay: 0.55, max: 0.7, color: pigment.flame682, hot: pigment.amber865 },
      },
    },
    // the arms while the gun loads: units they sink, radians they tip up and turn outward, share of the reload they take to get there and
    // back; open, home: shares at which the barrel is run back and slams forward again, over `run` of it (heard at the same: SOUND.weapons.guns)
    reload: { drop: 5, pitch: 0.24, roll: 0.55, down: 0.16, up: 0.14, open: 0.14, home: 0.84, run: 0.07 },
    ventGain: 3.2,
    slam: 0.55, // trauma of the mech's own stomp on the camera
    // time and color: of the sidearm's flash; vary: size per shot; gain: brightness; hot: colour of flash and light while the cannon is
    // overcharged, hotSize: their size ×;
    // the light sits `ahead` past the tips
    muzzle: { time: 0.045, size: 9.5, vary: [0.65, 1.2], gain: 1.7, light: 8, lightDist: 150, color: pigment.amber900, hot: pigment.mist904, hotSize: 1.3, ahead: 6 },
    pod: [19, -14, -11], podScale: 0.45,
    maxLag: 0.12,
  },

  lights: { height: 40, decay: 1 }, // point lights fall off as 1/d; a pulse's intensity is level × distance
} satisfies Tuning;

export const VISUALS = visualsData as typeof visualsData & {
  enemies: Catalog<typeof visualsData.enemies>;
  allies: Catalog<typeof visualsData.allies>;
  giants: Catalog<typeof visualsData.giants>;
};
