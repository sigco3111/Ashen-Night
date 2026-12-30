import * as pigment from '../theme/effects.ts';
import type { Kit, ModelDetail } from './kit.ts';
// The swarm (잿떼): feral mining machines, radius ≈ 1. Their bodies are listed in swarm/ by kind; here they get their colours.
import * as THREE from 'three';
import { ENEMIES, VISUALS } from '../config/index.ts';
import { collect } from './kit.ts';
import { massif } from './massif.ts';
import { MITES, bomber, flyer, leaper } from './swarm/fodder.ts';
import { beetle, brood, charger, cluster, colossus, reaver, spitter } from './swarm/heavies.ts';
import { gland, greatnest, mothernest, scute } from './swarm/greatnests.ts';
import { HEAPS } from './swarm/heaps.ts';
import { furnace, greatfurnace, mine, mortar, nest, thorn } from './swarm/planted.ts';

/** Builders by type: one, or a list of bodies that a crowd of them mixes. */
const plans = { mite: MITES, leaper, beetle, cluster, spitter, bomber, charger, flyer, reaver, mortar, thorn, furnace, greatfurnace, heap: HEAPS, mine, brood, nest, greatnest, mothernest, gland, colossus,
  massif };
const BUILDERS: Record<string, ((kit: Kit) => void)[]> = Object.fromEntries(
  Object.entries(plans).map(([type, plan]) => [type, Array.isArray(plan) ? plan : [plan]]),
);

/** How many different bodies machines of a type come in. */
export const bodiesOf = (type: string) => BUILDERS[type].length;

const shade = (hex: THREE.ColorRepresentation, amount: number) => '#' + new THREE.Color(hex).multiplyScalar(amount).getHexString();
const tint = (hex: THREE.ColorRepresentation, toward: THREE.ColorRepresentation, amount: number) => '#' + new THREE.Color(hex).lerp(new THREE.Color(toward), amount).getHexString();

/** Body and glow colours derived from a type's config colours: wet, dark chitin over a soft waxy body. */
function enemyPalette(type: string) {
  const { color: glow, body } = ENEMIES[type];
  const hull = tint(shade(body, VISUALS.material.bodyLift), pigment.clay363, 0.3);
  return {
    hull, plate: tint(shade(hull, 1.25), pigment.umber414, 0.35), armor: tint(shade(hull, 1.5), pigment.umber468, 0.35),
    joint: tint(shade(hull, 0.62), pigment.clay254, 0.3), membrane: tint(hull, pigment.umber438, 0.45),
    glow, eye: tint(glow, pigment.sand933, 0.2), hot: tint(glow, pigment.sand957, 0.35), seam: tint(shade(glow, 0.75), pigment.flame653, 0.55), core: shade(glow, 0.6),
    gain: VISUALS.material.enemyGlow, // dim seams lean red, like embers
    ...VISUALS.enemies[type].palette,
  };
}

/** {body, glow, height} for a swarm type (geometry in model units); tess is the quality's tessellation level, body one of bodiesOf(type). */
export function* buildEnemyModel(type: string, tess: ModelDetail = 0, body = 0) {
  const { weak } = ENEMIES[type];
  return yield* collect(enemyPalette(type), tess, BUILDERS[type][body]).build({ weak: weak?.lit ? null : weak, belt: VISUALS.giants[type]?.belt, height: VISUALS.giants[type]?.top });
}

/** Step generator: the piece that a higher nest's scutes are drawn with. */
export function* buildScuteModel(tess = 0) {
  return yield* collect({ ...VISUALS.scutes.palette, gain: VISUALS.material.enemyGlow }, tess, scute).build({ height: 1 });
}
