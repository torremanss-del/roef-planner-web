// Leads a session pose by pose. Lives outside the pages, so moving to
// another page does not interrupt it.
import { getPose } from "./data.ts";
import type { Session, SessionItem } from "./engine.ts";
import { sound } from "./audio.ts";
import { store } from "./store.ts";

export interface PlayerState {
  session: Session | null;
  index: number;
  /** Seconds left in the current pose. */
  left: number;
  status: "idle" | "running" | "paused" | "done";
  /** Shrunk to the bar at the bottom of the page. */
  small: boolean;
}

const IDLE: PlayerState = { session: null, index: 0, left: 0, status: "idle", small: false };

/** A longer gap than this means the device slept, so the session pauses. */
const SLEEP_GAP = 90;

export function createPlayer(say: (text: string) => void, ring: (pitch?: number) => void) {
  let state = IDLE;
  let done: number[] = [];
  let turned = false;
  const subs = new Set<() => void>();

  function update(change: Partial<PlayerState>) {
    state = { ...state, ...change };
    subs.forEach((fn) => fn());
  }

  function enter(index: number) {
    const item = state.session!.items[index];
    const pose = getPose(item.poseId);
    turned = false;
    update({ index, left: item.seconds });
    ring();
    say(pose.name + ". " + pose.cue);
  }

  function finish() {
    update({ status: "done", left: 0, small: false });
    ring(1.5);
    say("Your practice is complete. Take a moment before you get up.");
  }

  return {
    get: () => state,
    idle: () => IDLE,
    subscribe: (fn: () => void) => {
      subs.add(fn);
      return () => void subs.delete(fn);
    },
    start(session: Session) {
      if (!session.items.length) return;
      done = session.items.map(() => 0);
      state = { ...IDLE, session, status: "running" };
      enter(0);
    },
    /** Move the clock on by `seconds`. */
    tick(seconds: number) {
      if (state.status !== "running") return;
      if (seconds > SLEEP_GAP) return update({ status: "paused" });
      const item = state.session!.items[state.index];
      const used = Math.min(seconds, state.left);
      const left = state.left - used;
      done[state.index] += used;
      if (left > 0.001) {
        update({ left });
        if (!turned && left <= item.seconds / 2 && getPose(item.poseId).sides) {
          turned = true;
          ring(1.25);
          say("Slowly change sides.");
        }
        return;
      }
      if (state.index + 1 >= state.session!.items.length) return finish();
      enter(state.index + 1);
      if (seconds > used) this.tick(seconds - used);
    },
    toggle() {
      if (state.status === "running") {
        update({ status: "paused" });
        sound.hush();
      } else if (state.status === "paused") update({ status: "running" });
    },
    next() {
      if (!state.session || state.status === "done") return;
      if (state.index + 1 >= state.session.items.length) finish();
      else enter(state.index + 1);
    },
    back() {
      if (!state.session || state.status === "done") return;
      const started = state.session.items[state.index].seconds - state.left > 3;
      enter(started ? state.index : Math.max(0, state.index - 1));
    },
    /** End early: go to the closing question if there is something to save. */
    end() {
      sound.hush();
      if (done.reduce((a, b) => a + b, 0) >= 60) update({ status: "done", small: false });
      else this.close();
    },
    shrink(small: boolean) {
      update({ small });
    },
    /** What was really practised; skipped time is left out. */
    practised(): SessionItem[] {
      return (state.session?.items ?? [])
        .map((item, i) => ({ ...item, seconds: done[i] ?? 0 }))
        .filter((item) => item.seconds > 0);
    },
    close() {
      sound.hush();
      update(IDLE);
    },
  };
}

export const player = createPlayer(
  (text) => store.get().voice && sound.speak(text),
  (pitch) => sound.chime(pitch),
);

/** Starts a session with the visitor's sound settings. Call from a click. */
export function startSession(session: Session) {
  const { music, track } = store.get();
  if (music && !sound.playing()) void sound.play(track);
  player.start(session);
}

let timer: ReturnType<typeof setInterval> | undefined;
let wakeLock: { release: () => Promise<void> } | null = null;

/** Runs the clock while a session is on, and keeps the screen awake. */
export function runClock(): () => void {
  let last = performance.now();
  let asking = false;
  timer = setInterval(() => {
    const now = performance.now();
    const gap = (now - last) / 1000;
    last = now;
    player.tick(gap);
    const active = player.get().status === "running";
    if (active && !wakeLock && !asking && document.visibilityState === "visible" && "wakeLock" in navigator) {
      asking = true;
      navigator.wakeLock.request("screen").then((lock) => {
        wakeLock = lock;
        lock.addEventListener("release", () => (wakeLock = null));
      }, () => {}).finally(() => setTimeout(() => (asking = false), 5000));
    } else if (!active && wakeLock) {
      void wakeLock.release();
      wakeLock = null;
    }
  }, 250);
  return () => clearInterval(timer);
}

export function toggleMusic() {
  const on = !sound.playing();
  store.set({ music: on });
  if (on) void sound.play(store.get().track);
  else sound.stop();
}

export function toggleVoice() {
  const on = !store.get().voice;
  store.set({ voice: on });
  if (on) sound.speak("Voice guide on.");
  else sound.hush();
}

export function chooseTrack(track: number) {
  store.set({ track });
  if (sound.playing()) void sound.play(track);
}
