import type { Kit, LegOptions } from '../kit.ts';
import { VISUALS } from '../../config/index.ts';
// The heavy walkers of the swarm, up to the colossus. Radius ≈ 1, front = +X; what a machine does is what its body is built for:
// a shell to hide under, a tank to spit from, horns to ram with, stilts to aim from, a back to breed on.
import { around, ball, box, cone, cyl, ring } from '../kit.ts';
import { bands, blade, bulge, hide, horn, slab } from '../shapes.ts';

const PI = Math.PI;

/** A leg with a muscle of armour on its thigh. */
function thickLeg(kit: Kit, hip: number[], knee: number[], foot: number[], width: number, phase: number, options?: LegOptions) {
  const legData = kit.leg(hip, knee, foot, width, phase, options);
  bulge(kit, hip, [knee[0], knee[1] + width * 0.2, knee[2] * 1.03], width * 1.25, { leg: { ...legData, w: 0.2 } });
  return legData;
}

/** 갑충: a shield that walks. It hides behind a tilted wall with a lit slit, under a split shell, on six thick legs; behind it is soft. */
export function beetle(kit: Kit) {
  kit.body(hide([[-0.95, 0.56, 0.36, 0.26], [-0.5, 0.6, 0.6, 0.4, 0.34], [0.1, 0.62, 0.68, 0.42, 0.36], [0.6, 0.6, 0.52, 0.36, 0.3], [0.8, 0.58, 0.36, 0.26]]));
  // the shell: two wing cases with a seam of heat on their flanks and a spine in the groove between them
  kit.mirror((side) => {
    kit.body(ball(0.72, 1), { at: [-0.3, 0.78, 0.27 * side], scale: [1.22, 0.64, 0.66], rot: [0.18 * side, 0, 0.06], m: 'plate' });
    kit.body(ball(0.5), { at: [0.12, 0.92, 0.3 * side], scale: [0.95, 0.66, 0.72], rot: [0.2 * side, 0, -0.1], m: 'armor' });
    kit.glow(box(1.1, 0.04, 0.05), { at: [-0.32, 0.72, 0.735 * side], c: 'seam' });
  });
  horn(kit, [[-1.08, 0.86, 0], [-0.7, 1.16, 0], [-0.2, 1.24, 0], [0.4, 1.12, 0]], 0.1, { tip: 0.8, seg: 5, m: 'joint' });
  // the rear it hides: soft rings with heat between them
  for (let index = 0; index < 3; index++) {
    const radius = 0.44 - index * 0.09, x = -0.92 - index * 0.14, y = 0.56 - index * 0.04;
    kit.body(ball(radius), { at: [x, y, 0], scale: [0.42, 0.86, 1.1], m: 'membrane' });
    kit.glow(ring(radius * 0.99, 0.045, 9), { at: [x - 0.08, y, 0], rot: [0, PI / 2, 0], scale: [1.08, 0.84, 1], c: 'core' });
  }
  // the shield leans back over it: lip, wall, slit and brow in one curve
  const wall = { at: [0.2, -0.26, 0], rot: [0, 0, 0.3] };
  kit.body(slab([[0.8, 0.1], [1.07, 0.07], [1.05, 0.24], [0.84, 0.26]], 0.66), { ...wall, m: 'joint' });
  kit.body(slab([[0.86, 0.2], [1.0, 0.22], [0.98, 0.66], [0.86, 0.66]], 0.86), { ...wall, m: 'plate' });
  kit.glow(slab([[0.86, 0.64], [0.92, 0.64], [0.92, 0.77], [0.86, 0.77]], 0.74), { ...wall, c: 'eye' });
  kit.body(slab([[0.84, 0.75], [1.02, 0.75], [0.96, 1.2], [0.86, 1.3]], 0.86), { ...wall, m: 'plate' });
  kit.body(blade([[-0.06, 0], [0.3, 0.02], [0.24, 0.2], [0, 0.5], [-0.1, 0.4]], 0.26), { at: [1.08, 0.12, 0], m: 'joint' }); // ram
  kit.mirror((side) => {
    horn(kit, [[0.66, 1.1, 0.46 * side], [0.86, 1.3, 0.56 * side], [0.98, 1.56, 0.56 * side]], 0.12, { m: 'plate' });
    [[0.32, 0.7], [-0.1, -0.05], [-0.48, -0.85]].forEach(([x, foot], index) => {
      thickLeg(kit, [x, 0.5, 0.5 * side], [x * 0.4 + foot * 0.6, 0.8, 0.94 * side], [foot, 0, 1.12 * side], 0.17, (index % 2 === 0) === (side > 0) ? 0 : PI, { shin: 'plate' });
    });
  });
}

/** 알집충: a bloated sac on six short legs, the eggs glowing through its skin. When it bursts they come out and run. */
export function cluster(kit: Kit) {
  kit.body(hide([[-0.92, 0.6, 0.3, 0.2], [-0.45, 0.68, 0.5, 0.36, 0.3], [0.1, 0.72, 0.56, 0.4, 0.34], [0.55, 0.64, 0.38, 0.26], [0.8, 0.56, 0.22, 0.14]]));
  // the sac: a pair of bulges a side, the eggs lit inside them, and a band of heat where the skin is stretched
  kit.mirror((side) => {
    for (let index = 0; index < 2; index++) {
      const x = -0.4 + index * 0.5;
      kit.body(ball(0.44, 1), { at: [x, 0.94, 0.28 * side], scale: [1.12, 0.92, 0.8], m: 'membrane' });
      kit.glow(ball(0.2), { at: [x, 1.02, 0.42 * side], c: 'core' });
      kit.glow(ball(0.13), { at: [x - 0.12, 0.88, 0.46 * side], c: 'seam' });
    }
  });
  kit.body(ball(0.52, 1), { at: [-0.08, 1.0, 0], scale: [1.3, 1.02, 0.98], m: 'plate' });
  kit.glow(ring(0.54, 0.045, 10), { at: [-0.08, 1.0, 0], rot: [0, 0, 0], c: 'seam' });
  // head: a small jaw on a short neck, and the sensor that looks ahead
  kit.body(ball(0.3), { at: [0.8, 0.62, 0], scale: [1.25, 0.9, 0.9], m: 'armor' });
  kit.glow(box(0.1, 0.05, 0.34), { at: [0.97, 0.68, 0], c: 'eye' });
  kit.mirror((side) => {
    [[0.45, 0.62], [-0.05, -0.04], [-0.55, -0.66]].forEach(([x, foot], index) => {
      kit.leg([x, 0.58, 0.34 * side], [x * 0.6 + foot * 0.4, 0.68, 0.78 * side], [foot, 0, 0.96 * side], 0.13, index % 2 ? 0 : PI, { shin: 'joint' });
    });
  });
}

/** 산포기: a tank of acid with a barrel. The banded tank fills its back, the neck beside it rears to fire; three long legs set it up like a tripod. */
export function spitter(kit: Kit) {
  kit.body(hide([[-0.8, 0.74, 0.18, 0.12], [-0.3, 0.72, 0.36, 0.2], [0.2, 0.7, 0.34, 0.22, 0.2], [0.5, 0.64, 0.2, 0.16], [0.68, 0.56, 0.08, 0.06]]), { m: 'plate' });
  const sac = { pivot: [-0.4, 1.24, 0], k: 0.12 };
  kit.on({ pulse: sac }, () => {
    kit.glow(ball(0.56, 1), { at: sac.pivot, scale: [1.1, 1, 0.95], c: 'core' });
    for (let index = 0; index < 4; index++) { // hoops, tight around the tank
      const x = -0.36 + index * 0.24, radius = 0.56 * Math.sqrt(1 - (x / 0.616) ** 2) + 0.015;
      kit.body(ring(radius, 0.05, 9, PI * 1.25), { at: [sac.pivot[0] + x, sac.pivot[1], 0], rot: [0, PI / 2, -PI * 0.125], m: index % 2 ? 'plate' : 'armor' });
    }
    horn(kit, [[-0.98, 1.48, 0], [-0.72, 1.75, 0], [-0.36, 1.84, 0], [0.02, 1.68, 0]], 0.06, { tip: 0.9, seg: 4, m: 'joint' }); // the rail that holds them
  });
  const neck = { pivot: [0.25, 0.8, 0], k: 0.45 }, tilt = 0.45; // off the vertical
  kit.on({ head: neck }, () => {
    horn(kit, [[0.24, 0.7, 0], [0.42, 1.16, 0], [0.72, 1.78, 0]], 0.17, { tip: 0.85, seg: 6, m: 'hull' });
    for (let index = 0; index < 3; index++) kit.body(ring(0.175 - index * 0.008, 0.035, 8), { at: [0.4 + index * 0.1, 1.1 + index * 0.21, 0], rot: [PI / 2, -tilt, 0], m: 'plate' });
    kit.body(cyl(0.22, 0.15, 0.24, 7, true), { at: [0.75, 1.84, 0], rot: [0, 0, -tilt], m: 'armor' });
    kit.glow(ring(0.19, 0.05, 9), { at: [0.8, 1.95, 0], rot: [PI / 2, -tilt, 0], c: 'hot' });
    kit.glow(cyl(0.17, 0.17, 0.03, 7), { at: [0.78, 1.9, 0], rot: [0, 0, -tilt], c: 'core' });
  });
  kit.eyes([[0.56, 0.7, 0.11], [0.46, 0.8, 0.13]], 0.05);
  kit.mirror((side) => horn(kit, [[0.58, 0.54, 0.09 * side], [0.78, 0.46, 0.14 * side], [0.86, 0.36, 0.06 * side]], 0.05,
    { m: 'joint', seg: 3, jaw: { pivot: [0.55, 0.56, 0.08 * side], k: side * 0.6 } }));
  const legs = [[[0.2, 0.7, 0.26], [0.44, 1.18, 0.74], [0.7, 0.04, 0.98]], [[0.2, 0.7, -0.26], [0.44, 1.18, -0.74], [0.7, 0.04, -0.98]],
    [[-0.68, 0.72, 0], [-1.16, 0.92, 0], [-1.28, 0.04, 0]]];
  legs.forEach(([hip, knee, foot], index) => {
    const legData = kit.leg(hip, knee, foot, 0.13, (index * PI * 2) / 3);
    kit.body(cone(0.13, 0.2, 5), { at: [foot[0], 0.1, foot[2]], m: 'joint', leg: legData });
  });
}

/**
 * 돌격기: a ram with its head down. Everything leans forward: a hood of shell humped over the shoulders, narrow hips behind, two great
 * horns low in front, and at the rear a radiator that runs hot.
 */
export function charger(kit: Kit) {
  const { armor, tusk } = VISUALS.enemies.charger.palette;
  kit.body(hide([[-1, 0.6, 0.26, 0.22], [-0.62, 0.7, 0.42, 0.32, 0.3], [-0.12, 0.86, 0.58, 0.46, 0.42], [0.35, 0.94, 0.66, 0.5, 0.46],
    [0.75, 0.78, 0.5, 0.36, 0.34], [0.98, 0.66, 0.3, 0.22]]));
  bands(kit, [[-0.98, 0.64, 0.4, 0.34], [-0.45, 0.8, 0.62, 0.5], [0.2, 0.98, 0.84, 0.62]], 3, { seg: 8, flare: 1.08 });
  kit.body(hide([[-0.1, 1, 0.74, 0.54], [-0.02, 1, 0.94, 0.68], [0.4, 1, 0.94, 0.66], [0.82, 0.9, 0.78, 0.48], [1.1, 0.8, 0.52, 0.22]], 9, [-0.12, PI + 0.12]), { m: 'plate' }); // hood
  for (let index = 0; index < 4; index++) {
    const x = 0.5 - index * 0.34, y = [1.6, 1.62, 1.38, 1.16][index];
    horn(kit, [[x, y - 0.06, 0], [x - 0.12, y + 0.14, 0], [x - 0.34, y + 0.24, 0]], 0.13 - index * 0.012, { seg: 4, m: 'plate' });
  }
  kit.on({ head: { pivot: [0.6, 0.8, 0], k: 0.2 } }, () => {
    kit.body(hide([[0.7, 0.66, 0.52, 0.24, 0.34], [1.06, 0.56, 0.44, 0.22, 0.26], [1.28, 0.44, 0.24, 0.12, 0.14]], 7), { m: 'joint' }); // its blunt brow
    kit.mirror((side) => {
      kit.glow(box(0.08, 0.1, 0.36), { at: [1.13, 0.74, 0.24 * side], rot: [0.12 * side, 0.6 * side, 0], c: 'eye' });
      horn(kit, [[0.8, 0.6, 0.42 * side], [1.16, 0.38, 0.68 * side], [1.56, 0.5, 0.72 * side], [1.8, 0.92, 0.56 * side]], 0.24, {
        tip: 0.03, seg: 6, gradient: { root: armor, tip: tusk },
      });
      kit.body(ring(0.2, 0.06, 8), { at: [1.02, 0.45, 0.59 * side], rot: [0, PI / 2 - 0.6 * side, 0.5], m: 'joint' });
    });
  });
  kit.mirror((side) => kit.glow(box(0.62, 0.05, 0.05), { at: [-0.44, 0.78, 0.64 * side], rot: [0, 0.28 * side, 0.24], c: 'seam' }));
  // the radiator: a glowing bed between fins
  kit.glow(ball(0.33, 1), { at: [-1.04, 0.66, 0], scale: [0.75, 1, 1.05], c: 'core' });
  for (let index = -1; index <= 1; index++) {
    kit.body(blade([[0.2, -0.34], [0.2, 0.36], [-0.12, 0.4], [-0.29, 0.1], [-0.14, -0.32]], 0.07), { at: [-1.04, 0.66, index * 0.2], m: 'joint' });
  }
  kit.mirror((side) => { // it gallops: both forelegs almost at once, then the others; the forelegs are pillars
    const phase = side > 0 ? 0 : 0.7;
    const fore = thickLeg(kit, [0.42, 0.86, 0.56 * side], [0.62, 0.92, 0.98 * side], [0.74, 0.04, 1.02 * side], 0.25, phase, { shin: 'plate' });
    kit.body(cyl(0.16, 0.24, 0.22, 7), { at: [0.74, 0.11, 1.02 * side], m: 'joint', leg: fore });
    thickLeg(kit, [-0.08, 0.66, 0.48 * side], [-0.1, 0.84, 0.84 * side], [-0.12, 0, 0.98 * side], 0.18, phase + PI * 0.8);
    thickLeg(kit, [-0.55, 0.6, 0.34 * side], [-0.72, 0.72, 0.66 * side], [-0.88, 0, 0.8 * side], 0.15, phase + PI);
  });
}

/**
 * 약탈기: a gun on stilts. Four legs thinner than its barrel carry a slung pod high over the roofs; its eye sits on top and the
 * lance runs through it.
 */
export function reaver(kit: Kit) {
  kit.body(hide([[-0.95, 4.24, 0.16, 0.14], [-0.6, 4.28, 0.36, 0.3, 0.36], [-0.1, 4.36, 0.4, 0.32, 0.46], [0.4, 4.46, 0.26, 0.24, 0.3],
    [0.78, 4.54, 0.16, 0.16]]));
  bands(kit, [[-0.95, 4.28, 0.24, 0.22], [-0.4, 4.34, 0.46, 0.42], [0.5, 4.48, 0.32, 0.3]], 3);
  kit.mirror((side) => { // drums that feed the gun
    kit.body(cyl(0.17, 0.17, 0.5, 7), { at: [-0.55, 3.96, 0.24 * side], rot: [0, 0, PI / 2 + 0.1], m: 'joint' });
    kit.glow(ring(0.17, 0.03, 8), { at: [-0.55, 3.96, 0.24 * side], rot: [0, PI / 2, 0], c: 'core' });
    kit.glow(box(0.8, 0.045, 0.045), { at: [-0.1, 4.32, 0.43 * side], rot: [0, 0.12 * side, 0.14], c: 'seam' });
  });
  const lance = { pivot: [-0.1, 4.5, 0], k: 0.06 };
  kit.on({ head: lance }, () => {
    kit.strut('body', [0.5, 4.52, 0], [2.1, 4.6, 0], 0.13, { m: 'joint', seg: 6, taper: 0.6 });
    kit.mirror((side) => kit.body(blade([[0, -0.05], [1.2, 0.03], [1.36, 0.1], [1.1, 0.12], [0, 0.14]], 0.08),
      { at: [0.62, 4.5, 0.15 * side], rot: [0, 0.03 * side, 0.05], m: 'armor' }));
    for (let index = 0; index < 3; index++) {
      kit.glow(ring(0.15 - index * 0.015, 0.035, 6), { at: [0.98 + index * 0.36, 4.55 + index * 0.018, 0], rot: [0, PI / 2, 0], c: 'core' });
    }
    kit.glow(ball(0.1), { at: [2.1, 4.6, 0], c: 'hot' });
  });
  // the eye in its hood
  kit.body(cyl(0.12, 0.2, 0.34, 6), { at: [0.14, 4.82, 0], m: 'joint' });
  kit.body(hide([[-0.22, 5.02, 0.14, 0.14], [0.08, 5.08, 0.28, 0.24], [0.42, 5.04, 0.26, 0.24]], 8), { m: 'armor' });
  kit.glow(ball(0.2), { at: [0.38, 5.04, 0], scale: [0.6, 1, 1.05], c: 'eye' });
  kit.strut('body', [-0.12, 5.12, 0.08], [-0.62, 5.38, 0.12], 0.03, { m: 'joint' });
  for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    const legData = kit.leg([x * 0.24, 4.2, z * 0.3], [x * 0.62, 5.0, z * 0.72], [x * 0.92, 0.04, z * 0.96], 0.15, x * z > 0 ? 0 : PI,
      { mid: [x * 0.74, 2.5, z * 0.8], thigh: 'armor', shin: 'plate' });
    kit.body(cone(0.13, 0.7, 5), { at: [x * 0.88, 0.32, z * 0.93], m: 'armor', leg: legData });
    kit.glow(ball(0.07), { at: [x * 0.74, 2.5, z * 0.88], c: 'seam', leg: { ...legData, w: 0.6 } });
  }
}

/** 군체: the brood carrier. A broad plated back on eight legs, loaded with glowing domes that stand in sockets well apart from each other. */
export function brood(kit: Kit) {
  kit.body(hide([[-1.28, 0.62, 0.3, 0.2], [-0.85, 0.66, 0.66, 0.34, 0.4], [-0.2, 0.7, 0.88, 0.4, 0.52], [0.45, 0.7, 0.82, 0.38, 0.48], [0.95, 0.66, 0.46, 0.28, 0.34]], 8));
  bands(kit, [[-1.36, 0.6, 0.42, 0.26], [-0.8, 0.7, 0.84, 0.42], [-0.1, 0.76, 1.02, 0.49], [0.55, 0.74, 0.94, 0.47], [1, 0.7, 0.64, 0.38]], 5, { seg: 8, flare: 1.06 });
  // the eggs: no higher than the hoops over the great one, since that is as high as a round can hit
  const nest = [-0.2, 1.3, 0, 0.36];
  [nest, [0.38, 1.22, 0.44, 0.23], [0.38, 1.22, -0.44, 0.23], [-0.8, 1.16, 0.48, 0.24], [-0.8, 1.16, -0.48, 0.24],
    [-1.18, 0.98, 0, 0.2]].forEach(([x, y, z, radius], index) => {
    const pulse = { pivot: [x, y, z], k: 0.08, phase: index };
    kit.glow(ball(radius, 1), { at: [x, y, z], scale: [1, index ? 1.2 : 0.95, 1], c: 'core', pulse });
    kit.body(cyl(radius * 1.04, radius * 1.2, radius * 1.3, 8), { at: [x, y - radius * 0.62, z], m: 'joint' });
    kit.body(ring(radius * 1.06, 0.045, 9), { at: [x, y + radius * 0.05, z], rot: [PI / 2, 0, 0], m: 'armor' });
  });
  for (const turn of [PI / 4, -PI / 4]) kit.body(ring(nest[3] * 1.04, 0.032, 9, PI), { at: nest.slice(0, 3), rot: [0, turn, 0], m: 'armor' });
  // a low wedge of a head with heavy mandibles
  kit.body(hide([[0.8, 0.68, 0.44, 0.3, 0.26], [1.12, 0.64, 0.42, 0.24, 0.24], [1.42, 0.5, 0.26, 0.12, 0.14]], 7), { m: 'armor' });
  kit.eyes([[1.32, 0.68, 0.14], [1.16, 0.8, 0.26]], 0.07, 'hot');
  kit.mirror((side) => horn(kit, [[1.22, 0.46, 0.3 * side], [1.5, 0.38, 0.4 * side], [1.72, 0.32, 0.14 * side]], 0.11,
    { m: 'plate', jaw: { pivot: [1.18, 0.5, 0.28 * side], k: side * 0.6 } }));
  kit.mirror((side) => [[0.62, 1.05], [0.22, 0.35], [-0.2, -0.35], [-0.62, -1.05]].forEach(([x, foot], index) => {
    thickLeg(kit, [x, 0.6, 0.66 * side], [x * 0.4 + foot * 0.6, 0.98, 1.08 * side], [foot, 0, 1.28 * side], 0.13, (index % 2 === 0) === (side > 0) ? 0 : PI);
  }));
}

/**
 * 거상: the walking furnace. A plated hull slung between four arched legs whose spikes rise over it, ribs under its belly, a jawed head in front, and on its back a burning orb in a crown of tusks.
 * It glows only where it can be hurt (`spots` in ENEMIES.colossus.weak): the orb, its eyes, and the fire in its mouth while that is open.
 */
export function colossus(kit: Kit) {
  kit.body(hide([[-1.6, 1.62, 0.3, 0.26], [-1.15, 1.7, 0.72, 0.56, 0.42], [-0.4, 1.78, 1.02, 0.78, 0.56], [0.35, 1.8, 1.02, 0.76, 0.56],
    [0.95, 1.72, 0.66, 0.5, 0.42], [1.25, 1.62, 0.4, 0.32]], 8));
  bands(kit, [[-1.72, 1.68, 0.46, 0.4], [-0.95, 1.82, 0.98, 0.76], [-0.1, 1.9, 1.16, 0.88], [0.7, 1.82, 0.98, 0.72], [1.2, 1.7, 0.62, 0.46]], 5,
    { seg: 8, flare: 1.08 });
  for (let index = 0; index < 4; index++) {
    const x = 0.62 - index * 0.56, y = [2.42, 2.6, 2.56, 2.34][index];
    kit.mirror((side) => horn(kit, [[x, y - 0.08, 0.5 * side], [x - 0.12, y + 0.16, 0.6 * side], [x - 0.34, y + 0.34, 0.62 * side]], 0.12, { seg: 4 }));
  }
  // the burning orb: seen from every side, between the tusks that close over it
  const eye = [-0.3, 3.12, 0];
  kit.body(cyl(0.34, 0.6, 0.42, 9), { at: [eye[0], 2.68, 0], m: 'joint' });
  kit.body(ring(0.38, 0.09, 10), { at: [eye[0], 2.88, 0], rot: [PI / 2, 0, 0], m: 'armor' });
  kit.glow(ball(0.27, 1), { at: eye, c: 'hot', pulse: { pivot: eye, k: 0.08 } });
  around(5, (angle) => {
    const on = (radius: number, y: number) => [eye[0] + Math.cos(angle) * radius, y, Math.sin(angle) * radius];
    horn(kit, [on(0.4, 2.76), on(0.5, 3.06), on(0.41, 3.34), on(0.17, 3.54)], 0.12, { seg: 4 });
  }, PI / 5);
  // back launchers: two banks of tubes behind the orb
  kit.mirror((side) => {
    for (let index = 0; index < 3; index++) {
      kit.body(cyl(0.12, 0.14, 0.5, 6), { at: [-0.86 - index * 0.24, 2.5 - index * 0.12, 0.34 * side], rot: [0.12 * side, 0, 0.35], m: 'joint' });
      kit.body(ring(0.1, 0.03, 6), { at: [-0.95 - index * 0.24, 2.755 - index * 0.12, 0.37 * side], rot: [PI / 2 + 0.12 * side, 0.35, 0], m: 'plate' });
    }
  });
  // its belly, behind ribs
  const belly = [0.1, 1.26, 0];
  kit.body(ball(0.5, 1), { at: belly, scale: [1.5, 0.62, 1.2], m: 'membrane', pulse: { pivot: belly, k: 0.06 } });
  for (let index = 0; index < 5; index++) {
    const x = 0.72 - index * 0.31, width = 0.86 - Math.abs(index - 2) * 0.1, low = 0.88 + Math.abs(index - 2) * 0.06;
    horn(kit, [[x, 1.62, -width], [x + 0.01, 1.14, -width * 0.72], [x + 0.02, low, 0], [x + 0.01, 1.14, width * 0.72], [x, 1.62, width]], 0.075, { tip: 1, m: 'joint' });
  }
  // neck and head: it rears on slam and beam
  const head = { pivot: [1.05, 1.66, 0], k: 0.35 };
  kit.on({ head }, () => {
    kit.body(hide([[0.9, 1.64, 0.42, 0.36], [1.3, 1.62, 0.36, 0.3], [1.55, 1.56, 0.3, 0.26]], 7), { m: 'joint' });
    kit.body(hide([[1.2, 1.68, 0.5, 0.42, 0.1], [1.55, 1.68, 0.56, 0.36, 0.14], [2.0, 1.5, 0.42, 0.24, 0.12], [2.3, 1.34, 0.18, 0.1]], 8), { m: 'armor' });
    kit.mirror((side) => horn(kit, [[1.3, 1.92, 0.4 * side], [1.05, 2.14, 0.6 * side], [0.96, 2.4, 0.66 * side]], 0.13));
    kit.mirror((side) => [[2.06, 1.62, 0.16, 0.075], [1.9, 1.72, 0.34, 0.07], [1.72, 1.86, 0.3, 0.055]].forEach(([x, y, z, radius]) => {
      kit.glow(ball(radius), { at: [x, y, z * side], c: 'hot' });
    }));
  });
  kit.glow(ball(0.23, 1), { at: [2.02, 1.32, 0], scale: [1, 0.8, 1.15], c: 'hot', throat: head }); // the fire that comes up into its open mouth
  const jaw = { head: { pivot: [1.25, 1.36, 0], k: -0.45 } };
  kit.body(hide([[1.2, 1.36, 0.36, 0.1, 0.16], [1.6, 1.26, 0.42, 0.06, 0.16], [1.98, 1.14, 0.26, 0.05, 0.1]], 7), { m: 'plate', ...jaw }); // lower jaw
  kit.mirror((side) => {
    horn(kit, [[1.78, 1.24, 0.36 * side], [2.14, 1.06, 0.5 * side], [2.4, 0.86, 0.26 * side]], 0.13, { m: 'plate', ...jaw });
    for (const [dir, phase] of [[1, side > 0 ? 0 : PI], [-1, side > 0 ? PI : 0]]) {
      const at = (x: number, y: number, z: number) => [x * dir, y, z * side];
      const hip = at(0.72, 1.62, 0.66), knee = at(1.08, 2.5, 1.46), shin = at(1.26, 1.2, 1.88);
      const legData = kit.leg(hip, knee, at(1.3, 0.04, 2), 0.3, phase, { mid: shin, thigh: 'plate', shin: 'joint' });
      bulge(kit, at(0.62, 1.6, 0.7), at(1.1, 2.54, 1.52), 0.4, { leg: { ...legData, w: 0.18 }, flat: 0.85 });
      bulge(kit, at(1.1, 2.42, 1.56), at(1.27, 1.14, 1.93), 0.34, { m: 'plate', leg: { ...legData, w: 0.5 } });
      horn(kit, [at(1.06, 2.42, 1.46), at(1.16, 2.98, 1.62), at(1.1, 3.62, 1.6)], 0.24, { tip: 0.03, leg: { ...legData, w: 0.32 } }); // spike over its knee
      kit.body(cone(0.24, 0.62, 6), { at: at(1.3, 0.3, 2), m: 'joint', leg: legData });
      for (const [x, z] of [[0.34, 0], [-0.1, 0.34], [-0.1, -0.34]]) horn(kit, [at(1.3, 0.3, 2), at(1.3 + x, 0.2, 2 + z), at(1.3 + x * 1.5, 0, 2 + z * 1.5)], 0.12, { seg: 4, leg: legData });
    }
  });
}
