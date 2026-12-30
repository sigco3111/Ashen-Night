// Strike cards of the preparation screens, and the picker that sorts them by job.
import { ALLIES, JOBS, STRIKES, STRIKE_GROWTH, TURRETS } from '../../config/index.ts';
import { TOP_LEVEL, strikeAt } from '../../core/campaign/arsenal.ts';
import { laneHalf, salvoCount, salvoSpan } from '../../sim/salvo.ts';
import { T } from '../../text/index.ts';
import { codeEl, h } from '../dom.ts';
import { strikeIcon } from '../icons.ts';
import { card, pickable, levelPips, pill, pips, remark } from './cards.ts';
import type { CardOptions, Meter } from './cards.ts';

type Strike = typeof STRIKES[string];

/** From which value on a meter shows one more pip. */
const STEPS = {
  damage: [1, 400, 1000, 3000, 8000], area: [0, 1e5, 2e5, 4e5, 8e5], stay: [0, 3, 12, 30, 55],
};
const WINDOW = 5; // s: what burns or shoots for longer counts with this much of its damage, next to what hits at once

const circle = (radius: number) => Math.PI * radius * radius;

/** What one ally deals out a second, loading included. */
const firepower = ({ damage, rate, mag, reload: [least, most] }: { damage: number; rate: number; mag: number; reload: readonly number[] }) => (damage * mag) / (mag / rate + (least + most) / 2);

/** How a strike of each kind does its work: {area (square units it covers), hit (what it does to one machine in there), stay (s), ap (where the strike has none of its own)}. */
function workOf(def: Strike): { hit?: number; area?: number; stay?: number; ap?: number } {
  switch (def.kind) {
    case 'strafe':
    case 'airstrike':
    case 'barrage':
    case 'carpet': {
      const area = def.kind === 'strafe' || def.kind === 'airstrike' ? def.length * laneHalf(def) * 2 : circle(def.spread);
      const hit = ((def.blast ?? def.damage) * salvoCount(def) * circle(def.splash)) / area;
      return { area, hit, stay: salvoSpan(def) };
    }
    case 'sentry': {
      const guns = def.guns.map((id) => TURRETS[id]);
      const hit = guns.reduce((sum, { damage, rate }) => sum + damage * rate * WINDOW, 0);
      return { area: circle(guns[0].range), hit, stay: guns[0].ammo / guns[0].rate };
    }
    case 'rail':
      return { area: 1, hit: def.damage * def.shots, stay: 0 };
    case 'wing':
      return { area: circle(def.range), hit: def.damage * def.rate * def.craft * WINDOW, stay: def.life };
    case 'squad': { // until they are broken; their best gun says what they get through
      const units = Object.entries(def.force).map(([type, count]) => ({ count, ...ALLIES[type] }));
      const hit = units.reduce((sum, unit) => sum + unit.count * firepower(unit) * WINDOW, 0);
      return { hit, stay: Infinity, ap: Math.max(...units.map((unit) => unit.ap)) };
    }
    case 'lance':
    case 'fire':
      return { area: circle(def.radius), hit: def.dps * Math.min(WINDOW, def.life), stay: def.life };
    case 'emp':
    case 'resupply':
      return { area: circle(def.radius), hit: def.damage, stay: def.life };
    case 'quake': // nothing is hurt; what it buys is the time nothing stands up in
      return { area: circle(def.radius), hit: 0, stay: def.stun };
    case 'armada':
    case 'mechdrop':
      return {};
  }
}

/** Only show meters for properties this strike has. */
function metersOf(def: Strike) {
  const words = T.screens.cards, { area, hit, stay, ap = def.ap } = workOf(def);
  const meters: Meter[] = [];
  if (hit) meters.push({ label: words.damage, pips: pips(hit, STEPS.damage) });
  if (area) meters.push({ label: words.area, pips: pips(area, STEPS.area) });
  if (ap) meters.push({ label: words.ap, pips: levelPips(ap) });
  if (stay) meters.push({ label: words.stay, pips: pips(stay, STEPS.stay) });
  meters.push({ label: words.wait, text: T.screens.seconds(def.cooldown) });
  return meters;
}

const jobPill = ({ job }: Strike) => pill(JOBS[job].name, 'job');

/** Card of a strike at an upgrade level; how: {tags (after its name: its job, unless a heading has said it), plus what else card() takes}. */
export function strikeCard(id: string, { level = 0, tags = [jobPill(STRIKES[id])], ...how }: CardOptions = {}) {
  const def = strikeAt(id, level), { name, desc, color, code } = def;
  return card({ icon: strikeIcon(def), color, name, desc, tags,
    meters: metersOf(def), under: codeEl(code), ...how });
}

/** The way back into a mech is always along and has nothing to choose by. */
function recallCard() {
  const { name, desc, color, code } = STRIKES.mechdrop;
  return card({ icon: strikeIcon(STRIKES.mechdrop), color, name, desc, cls: 'given', under: codeEl(code) });
}

function growthText(trait: string, step: string | readonly string[] | undefined, level: number) {
  const { growth } = T;
  if (trait === 'bombers') return growth.bombers(undefined, level);
  if (typeof step === 'string') {
    switch (trait) {
      case 'wait':
      case 'area':
      case 'life':
      case 'pour':
      case 'power':
      case 'radius':
        return growth[trait](step);
    }
  } else if (step) {
    if (trait === 'turrets' && step.every((gun) => gun === 'gun' || gun === 'rocket')) return growth.turrets(step, level);
    if (trait === 'stay' || trait === 'squad' || trait === 'craft') return growth[trait](step);
  }
  throw new Error('Invalid strike upgrade ' + trait);
}

const levelPill = (level: number) => pill(`${level}/${TOP_LEVEL}`);

/** What upgrades add to the strikes taken along, a card each; endOf(id, level) gives how a card ends. */
export const growthCards = (loadout: string[], levels: Record<string, number>, endOf: (id: string, level: number) => CardOptions) => loadout.map((id) => {
  const { name, color } = STRIKES[id], { trait, step } = STRIKE_GROWTH[id], level = levels[id] || 0;
  return card({ icon: strikeIcon(STRIKES[id]), color, name, tags: [levelPill(level)], desc: growthText(trait, step, Math.min(level, TOP_LEVEL - 1)), ...endOf(id, level) });
});

/** The end of the card of a strike that tonight does not allow. */
const closedNote = (parts: number) => h('div', { class: 'closed' }, remark(T.screens.cards.closed), parts ? h('b', {}, T.screens.cards.refunded(parts)) : null);

/** Cards by job that toggle ids in `selected`, then onChange(next); `levels` are those of the upgrades. slots: how many can be taken; allowed(id): whether it can be taken along at all; refunds: {id: parts} that came back for one that cannot. */
export function strikePicker(
  click: () => void, ids: string[], selected: string[], levels: Record<string, number>,
  onChange: (ids: string[]) => void,
  { slots, allowed, refunds }: { slots: number; allowed(id: string): boolean; refunds: Record<string, number> }
) {
  const toggle = (id: string) => () => {
    click();
    if (selected.includes(id)) onChange(selected.filter((selectedId) => selectedId !== id));
    else if (selected.length < slots) onChange([...selected, id]);
  };
  const pick = (id: string) => {
    if (!allowed(id)) return strikeCard(id, { level: levels[id] || 0, tags: [], cls: 'locked', end: closedNote(refunds[id]) });
    const on = selected.includes(id);
    const level = levels[id] || 0, tags = [STRIKES[id].story && pill(T.screens.cards.story), level > 0 && levelPill(level)];
    return strikeCard(id, { level, cls: on ? 'sel' : '', tags, ...pickable(id, on, toggle(id)) });
  };
  const groups = Object.entries(JOBS).map(([job, { name }]) => ({ name, ids: ids.filter((id) => STRIKES[id].job === job) }))
    .filter((group) => group.ids.length);
  return [...groups.flatMap(({ name, ids: own }) => [h('div', { class: 'job-head' }, name), ...own.map(pick)]), recallCard()];
}
