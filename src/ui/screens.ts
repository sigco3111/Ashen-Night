// Everything shown in #screen: menus, story, preparation, loading, results and endings (the parts live in ui/screens/).
// Screens that ask something return a promise of the player's pick.
import { createLoadingScreen } from './loading.ts';
import { createCredits } from './screens/credits.ts';
import { createFreePlay } from './screens/freeplay.ts';
import { createChallenge } from './screens/challenge.ts';
import { createCareer } from './screens/career.ts';
import { createKit } from './screens/kit.ts';
import { T } from '../text/index.ts';
import { h } from './dom.ts';
import { createMenus } from './screens/menus.ts';
import { createPrep } from './screens/prep.ts';
import { createResults } from './screens/results.ts';
import { createPerfCopy, createSettings } from './screens/settings.ts';
import { createStoryScreens } from './screens/story.ts';
import type { Audio } from './screens/kit.ts';
import type { LoadInfo } from './loading.ts';

/** perfText() -> the performance record that the copy buttons offer (no buttons without it); calm(): the player wants less motion. */
export function createScreens(root: HTMLElement, audio: Audio, { perfText = null, calm = () => false }: { perfText?: (() => string) | null; calm?: () => boolean } = {}) {
  const kit = createKit(root, audio), perfCopy = createPerfCopy(kit, perfText);
  const menus = createMenus(kit, perfCopy), prep = createPrep(kit, menus.controls);
  return {
    ...menus,
    ...createStoryScreens(kit),
    ...createResults(kit, calm),
    ...createLockPrompt(root),
    settings: createSettings(kit, perfCopy),
    credits: createCredits(kit),
    prep,
    skirmish: createFreePlay(kit, prep),
    challenge: createChallenge(kit),
    career: createCareer(kit),
    toast: kit.toast,
    loading: (info: LoadInfo) => createLoadingScreen(root, audio, info),
    /** Page layout: menus over the 2D backdrop, or a mission's canvas. */
    setMissionView: (on: boolean) => document.body.classList.toggle('in-mission', on),
    clear: () => kit.show(null),
  };
}

function createLockPrompt(root: HTMLElement) {
  let prompt: HTMLElement | null = null;
  return {
    /** onClick runs inside the click (it asks for the pointer lock). Safe to call every frame. */
    showLockPrompt(onClick: () => void) {
      if (prompt && root.contains(prompt)) return;
      prompt = h('div', { class: 'lock-prompt', onclick: onClick }, h('div', { class: 'lp' },
        h('div', { class: 'big' }, T.screens.lock),
        h('div', { class: 'small' }, h('kbd', {}, 'Esc'), ` ${T.hud.pause}`)));
      root.append(prompt);
    },
    hideLockPrompt() {
      prompt?.remove();
      prompt = null;
    },
  };
}
