// Playing one world: loading, the drop, fixed simulation steps, pause, and the way out.
import { CONTROLS, GAME, PICKUP } from '../config/index.ts';
import { stepWorld } from '../sim/world.ts';
import { startOpening } from '../sim/player.ts';
import { missionResult } from '../sim/director.ts';
import { angleTo, approach } from '../core/math.ts';
import { fallOf } from '../core/flight/opening.ts';
import { T } from '../text/index.ts';
import { steady } from './steady.ts';
import type { World, WorldOptions, Input, GameEvent } from '../sim/types.ts';
import type { MissionResult } from '../sim/director.ts';
import type { Settings } from '../ui/screens/settings.ts';
import type { MissionId } from '../config/index.ts';
import type { Services, Load, createLoader } from './loading.ts';
import type { createInput } from './input.ts';

export interface FrameLoop {
  mode: 'mission' | 'menu' | 'loading';
  last: number;
  mood: number;
  world: World | null;
  onFrame: ((elapsed: number) => void) | null;
}
interface MissionServices extends Services {
  loop: FrameLoop;
  loader: ReturnType<typeof createLoader>;
  input: ReturnType<typeof createInput>;
  settings: Settings;
  openSettings(): Promise<void>;
}
type Won = NonNullable<Load['onWon']>;
type Outcome = { status: 'title' | 'restart' | 'won' | 'lost'; result: MissionResult };

/** Closing or reloading the tab in the middle of a mission asks first. */
function confirmLeaving(event: BeforeUnloadEvent) {
  event.preventDefault();
  event.returnValue = true; // browsers of before 2023 ask only with this
}

/** Where the player looks at first: at the middle of the places the swarm comes from, where those are set, or from beside the road at the head of a convoy. */
function firstLook({ heads, trucks, map, player }: World) {
  return heads ? angleTo(player.x, player.y, ...heads[heads.length >> 1]) : trucks.length ? angleTo(player.x, player.y, ...map.anchors.player) : player.aim;
}

/** Creates the runner. loop: the app's frame loop state; openSettings() shows the settings and resolves once they are saved. */
export function createMissionRunner({ loop, renderer, loader, audio, hud, input, screens, perf, settings, openSettings }: MissionServices) {
  const listener = { x: 0, y: 0, z: 0, yaw: 0, fall: 0 };

  /** Run f and book its time under a section of the performance log. */
  function timed<Result>(section: string, work: () => Result) {
    const from = performance.now();
    const out = work();
    perf.section(section, performance.now() - from);
    return out;
  }

  // one event that fails takes nothing else of its step with it
  const show = steady((ev: GameEvent) => renderer.handleEvent(ev)), sound = steady((ev: GameEvent) => audio.play(ev, listener)), report = steady((ev: GameEvent) => hud.handleEvent(ev));
  function dispatch(world: World, onWon: Won) {
    listener.x = world.player.x;
    listener.y = world.player.y;
    listener.z = world.player.z;
    listener.fall = fallOf(world);
    listener.yaw = input.state.yaw;
    const events = world.events.drain();
    for (const ev of events) {
      if (ev.type in T.screens.perf.notes) perf.note(ev.type);
      if (ev.type === 'nightWon') onWon(missionResult(world)); // whatever comes now, the night is won
    }
    timed('render', () => events.forEach(show));
    timed('audio', () => events.forEach(sound));
    timed('ui', () => events.forEach(report));
  }

  /**
   * Load and play a world to its end; load: see loader.enter, and onWon(result) the moment it can't be lost any more, though the player may stay on and
   * more may come of it. Resolves {status: 'won'|'lost'|'restart'|'title', result}. */
  async function run(missionId: MissionId, options: WorldOptions, load: Load) {
    loop.mode = 'loading';
    screens.setMissionView(true);
    renderer.resize();
    const takeSeat = () => { audio.resume(); input.requestLock(); };
    const world = await loader.enter(missionId, { ...options, swarm: options.swarm ?? settings.swarm }, { ...load, onDrop: takeSeat });
    const out = world ? await play(world, takeSeat, load.onWon ?? (() => {})) : { status: 'title' as const };
    screens.setMissionView(false);
    loop.mode = 'menu';
    return out;
  }

  function play(world: World, takeSeat: () => void, onWon: Won) {
    let paused = false, acc = 0, ending = 0, outcome: MissionResult | null = null, unseated = 0, lastInput: Input | null = null;
    const view = { yaw: 0, pitch: 0, fov: 0, reduceShake: false };
    input.state.yaw = firstLook(world);
    input.state.pitch = 0;
    startOpening(world, input.state.yaw);
    hud.mount(world);
    input.setEnabled(true);
    window.addEventListener('beforeunload', confirmLeaving);
    audio.startMusic('combat');
    perf.resume();

    /** Advance the simulation by dt in fixed steps; a page that cannot keep up slows down instead of piling up steps. */
    function advance(dt: number) {
      acc += dt;
      for (let stepIndex = 0; acc >= GAME.fixedDt && stepIndex < GAME.maxStepsPerFrame; stepIndex++) {
        acc -= GAME.fixedDt;
        timed('sim', () => {
          lastInput = input.sample(world.player, renderer.aimPoint());
          stepWorld(world, lastInput, GAME.fixedDt);
        });
        dispatch(world, onWon);
      }
      acc %= GAME.fixedDt;
    }

    /** Ask for the seat back when the pointer has been free for a moment (not while the lock is still being granted). */
    function promptForSeat(dt: number) {
      unseated = input.state.locked ? 0 : unseated + dt;
      if (unseated > CONTROLS.seatPromptAfter) screens.showLockPrompt(takeSeat);
      else screens.hideLockPrompt();
    }

    let led: number | null = null; // how far down the ride has bent the head, or NaN once the player moves it
    /** On the way up the head sinks to the field below, and turns nowhere, until the player takes over. */
    function lead(dt: number) {
      const { state } = input, { turn, down } = PICKUP.ride;
      if (world.lift?.state !== 'away' || dt <= 0) return;
      if (led !== null && led !== state.pitch) { led = NaN; return; }
      state.pitch += (down - state.pitch) * approach(turn, dt);
      led = state.pitch;
    }

    function draw(dt: number) {
      lead(dt);
      view.yaw = input.state.yaw;
      view.pitch = input.state.pitch;
      view.fov = settings.fov;
      view.reduceShake = settings.reduceShake;
      timed('render', () => renderer.frame(world, view, dt));
      const sample = lastInput;
      if ((world.status === 'running' || world.ending) && sample) timed('ui', () => hud.update(world, sample, renderer.project));
      timed('audio', () => (paused ? audio.hold() : audio.update(world, listener, dt)));
    }

    return new Promise<Outcome>((resolve) => {
      const finish = (status: Outcome['status']) => {
        window.removeEventListener('beforeunload', confirmLeaving);
        input.setEnabled(false);
        input.exitLock();
        screens.hideLockPrompt();
        hud.clear();
        loop.world = null;
        loop.onFrame = null;
        audio.stopMusic();
        resolve({ status, result: outcome ?? missionResult(world) });
      };

      /** The scene again, after a change of quality or a lost graphics context. */
      const rebuildScene = async () => {
        loop.mode = 'loading';
        const kept = await loader.rebuild(settings.quality, world);
        loop.mode = 'mission';
        perf.resume();
        return kept;
      };

      const pause = async () => {
        paused = true;
        input.setEnabled(false);
        screens.hideLockPrompt();
        for (;;) {
          const pick = await screens.pause();
          if (pick === 'controls') { await screens.controls(); continue; }
          if (pick === 'settings') { await openSettings(); world.swarm = settings.swarm; }
          if (['settings', 'resume'].includes(pick) && !renderer.intact(settings.quality)) {
            if (!(await rebuildScene())) return finish('title');
            continue;
          }
          if (pick === 'settings') continue;
          screens.clear();
          if (pick !== 'resume') return finish(pick);
          paused = false;
          unseated = 0;
          input.setEnabled(true);
          input.requestLock();
          return;
        }
      };

      loop.onFrame = (dt) => {
        const running = world.status === 'running', visible = renderer.intact();
        if (!paused && running && (input.takePause() || !visible)) { pause(); return; }
        if (!paused && running) {
          promptForSeat(dt);
          advance(dt);
        } else if (!paused) {
          screens.hideLockPrompt();
          outcome ??= missionResult(world); // what happens from here on counts for nothing
          if (world.ending) advance(dt); else hud.end();
          ending += dt;
          if (ending > (world.ending || GAME.endDelay) || world.lift?.fade === 1) { finish(world.status === 'won' ? 'won' : 'lost'); return; } // the way home has faded out by itself
        }
        if (visible) draw(paused ? 0 : dt);
      };
      loop.world = world;
      loop.mode = 'mission';
    });
  }

  return { run };
}
