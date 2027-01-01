// One shared store for every page, saved in the visitor's own browser.
import { FEELINGS, POSES } from "./data.ts";
import type { AreaId, FeelingId, SoreId } from "./data.ts";
import { areaMinutes, buildSession, sessionSeconds } from "./engine.ts";
import type { Session, SessionItem } from "./engine.ts";
import { dayRange } from "./dates.ts";

export type After = "better" | "same" | "worse";

export interface HistoryEntry {
  id: string;
  day: string;
  name: string;
  minutes: number;
  areas: Partial<Record<AreaId, number>>;
  after?: After;
  sample?: boolean;
}

export interface PlanDay {
  /** "feeling:tight", "saved:abc" or "rest". */
  ref: string;
  minutes: number;
  time: string;
}

export interface State {
  feeling: FeelingId;
  minutes: number;
  sore: SoreId[];
  draft: { id: string | null; name: string; items: SessionItem[] };
  saved: Session[];
  plan: Record<string, PlanDay>;
  log: HistoryEntry[];
  goal: number;
  theme: "light" | "dark" | null;
  voice: boolean;
  music: boolean;
  track: number;
}

const STORE_KEY = "yoga-planner";

export const BLANK: State = {
  feeling: "good", minutes: 20, sore: [],
  draft: { id: null, name: "", items: [] },
  saved: [], plan: {}, log: [], goal: 400,
  theme: null, voice: true, music: true, track: 0,
};

/** Made-up history so the charts have something to show on a first visit. */
export function sampleLog(today = new Date()): HistoryEntry[] {
  const days = dayRange(-29, 29, today);
  const pattern = "20 0 15 10 0 25 0 0 15 20 0 10 15 0 20 35 0 0 10 15 20 0 15 0 25 10 0 20 15".split(" ").map(Number);
  const after: After[] = ["better", "better", "same", "better", "worse", "better", "better", "same"];
  const log: HistoryEntry[] = [];
  days.forEach((day, i) => {
    if (!pattern[i]) return;
    const feeling = FEELINGS[(i * 3) % FEELINGS.length];
    const session = buildSession(feeling.id, pattern[i]);
    log.push({
      id: "sample-" + i, day, name: session.name, minutes: pattern[i],
      areas: areaMinutes(session.items), after: after[log.length % after.length], sample: true,
    });
  });
  return log;
}

export function defaultPlan(days: string[]): Record<string, PlanDay> {
  const week: [string, number][] = [
    ["feeling:good", 20], ["feeling:tight", 15], ["feeling:tired", 10], ["feeling:stiff", 20],
    ["rest", 15], ["feeling:restless", 30], ["feeling:tired", 15],
  ];
  return Object.fromEntries(days.map((day, i) => [day, { ref: week[i % 7][0], minutes: week[i % 7][1], time: "07:30" }]));
}

/** Accepts whatever was saved and falls back to defaults for anything broken. */
export function cleanState(raw: unknown): State {
  const data = (raw && typeof raw === "object" ? raw : {}) as Partial<State>;
  const known = (items: unknown): SessionItem[] =>
    (Array.isArray(items) ? items : []).filter(
      (i) => i && POSES.some((p) => p.id === i.poseId) && Number.isFinite(i.seconds) && i.seconds > 0,
    );
  return {
    ...BLANK,
    ...data,
    sore: Array.isArray(data.sore) ? data.sore : [],
    log: Array.isArray(data.log) ? data.log.filter((e) => e && e.day && Number.isFinite(e.minutes)) : [],
    plan: data.plan && typeof data.plan === "object" ? data.plan : {},
    saved: (Array.isArray(data.saved) ? data.saved : [])
      .map((s) => ({ ...s, items: known(s?.items) }))
      .filter((s) => s.items.length),
    draft: { ...BLANK.draft, ...data.draft, items: known(data.draft?.items) },
  };
}

let current: State = BLANK;
let loaded = false;
const listeners = new Set<() => void>();

function announce() {
  listeners.forEach((fn) => fn());
}

function load() {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(STORE_KEY);
  } catch { /* storage blocked: the app still works for this visit */ }
  let parsed: unknown = null;
  try {
    parsed = raw ? JSON.parse(raw) : null;
  } catch { /* damaged data: start again */ }
  current = parsed ? cleanState(parsed) : { ...BLANK, log: sampleLog() };
  // Every one of the next seven days needs an entry; past days are dropped.
  const week = dayRange(0, 7);
  const fresh = defaultPlan(week);
  current.plan = Object.fromEntries(week.map((day) => [day, current.plan[day] ?? fresh[day]]));
}

export const store = {
  get: (): State => {
    if (!loaded && typeof window !== "undefined") {
      loaded = true;
      load();
      window.addEventListener("storage", (e) => {
        if (e.key === STORE_KEY) {
          load();
          announce();
        }
      });
    }
    return current;
  },
  /** Used while the page is rendered on the server. */
  blank: (): State => BLANK,
  set: (change: Partial<State>) => {
    current = { ...store.get(), ...change };
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(current));
    } catch { /* storage full or blocked */ }
    announce();
  },
  subscribe: (fn: () => void) => {
    listeners.add(fn);
    return () => void listeners.delete(fn);
  },
};

export function newId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

/** Looks up the session behind a plan entry. Returns null on rest days. */
export function plannedSession(state: State, day: PlanDay | undefined): Session | null {
  if (!day || day.ref === "rest") return null;
  const [kind, id] = day.ref.split(":");
  if (kind === "saved") return state.saved.find((s) => s.id === id) ?? null;
  return buildSession(id as FeelingId, day.minutes, state.sore);
}

export function deleteSaved(id: string) {
  const state = store.get();
  const plan = Object.fromEntries(
    Object.entries(state.plan).map(([day, p]) => [day, p.ref === "saved:" + id ? { ...p, ref: "rest" } : p]),
  );
  store.set({ plan, saved: state.saved.filter((s) => s.id !== id) });
}

export function saveDraft(): boolean {
  const state = store.get();
  const { id, name, items } = state.draft;
  if (!items.length) return false;
  const session: Session = { id: id ?? newId(), name: name.trim() || "My session", items };
  const exists = state.saved.some((s) => s.id === session.id);
  store.set({
    saved: exists ? state.saved.map((s) => (s.id === session.id ? session : s)) : [...state.saved, session],
    draft: BLANK.draft,
  });
  return true;
}

export interface Summary {
  days: { day: string; minutes: number; names: string[] }[];
  total: number;
  sessions: number;
  best: { day: string; minutes: number } | null;
  /** Least practised first. */
  areas: { id: AreaId; minutes: number }[];
  after: Record<After, number>;
}

/** Everything the Progress page shows, for the last thirty days. */
export function summarise(log: HistoryEntry[], areaIds: AreaId[], today = new Date()): Summary {
  const keys = dayRange(-29, 30, today);
  const recent = log.filter((e) => keys.includes(e.day));
  const days = keys.map((day) => {
    const mine = recent.filter((e) => e.day === day);
    return { day, minutes: mine.reduce((s, e) => s + e.minutes, 0), names: mine.map((e) => e.name) };
  });
  const top = days.reduce((a, b) => (b.minutes > a.minutes ? b : a));
  const after: Record<After, number> = { better: 0, same: 0, worse: 0 };
  recent.forEach((e) => e.after && after[e.after]++);
  return {
    days,
    total: days.reduce((s, d) => s + d.minutes, 0),
    sessions: recent.length,
    best: top.minutes ? top : null,
    areas: areaIds
      .map((id) => ({ id, minutes: Math.round(recent.reduce((s, e) => s + (e.areas?.[id] ?? 0), 0)) }))
      .sort((a, b) => a.minutes - b.minutes),
    after,
  };
}

/** Adds a finished (or part-finished) practice. Under a minute is not kept. */
export function logPractice(name: string, done: SessionItem[], after?: After) {
  const seconds = sessionSeconds(done);
  if (seconds < 60) return;
  const entry: HistoryEntry = {
    id: newId(), day: dayRange(0, 1)[0], name, minutes: Math.round(seconds / 60), areas: areaMinutes(done), after,
  };
  store.set({ log: [...store.get().log, entry] });
}
