// One shared store for every page, saved in the visitor's own browser.

const STORE_KEY = "yoga-planner";

const BLANK = {
  feeling: "good", minutes: 20, sore: [],
  draft: { id: null, name: "", items: [] },
  saved: [], plan: {}, log: [], goal: 400,
  theme: null, voice: true, music: true, track: 0,
};

/** Made-up history so the charts have something to show on a first visit. */
function sampleLog(today = new Date()) {
  const days = dayRange(-29, 29, today);
  const pattern = "20 0 15 10 0 25 0 0 15 20 0 10 15 0 20 35 0 0 10 15 20 0 15 0 25 10 0 20 15".split(" ").map(Number);
  const after = ["better", "better", "same", "better", "worse", "better", "better", "same"];
  const log = [];
  days.forEach((day, i) => {
    if (!pattern[i])
      return;
    const feeling = FEELINGS[(i * 3) % FEELINGS.length];
    const session = buildSession(feeling.id, pattern[i]);
    log.push({
      id: "sample-" + i, day, name: session.name, minutes: pattern[i],
      areas: areaMinutes(session.items), after: after[log.length % after.length], sample: true,
    });
  });
  return log;
}

function defaultPlan(days) {
  const week = [
    ["feeling:good", 20], ["feeling:tight", 15], ["feeling:tired", 10], ["feeling:stiff", 20],
    ["rest", 15], ["feeling:restless", 30], ["feeling:tired", 15],
  ];
  return Object.fromEntries(days.map((day, i) => [day, { ref: week[i % 7][0], minutes: week[i % 7][1], time: "07:30" }]));
}

/** Accepts whatever was saved and falls back to defaults for anything broken. */
function cleanState(raw) {
  const data = (raw && typeof raw === "object" ? raw : {});
  const known = (items) => (Array.isArray(items) ? items : []).filter((i) => i && POSES.some((p) => p.id === i.poseId) && Number.isFinite(i.seconds) && i.seconds > 0);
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

let current = BLANK;
let loaded = false;
const listeners = new Set();

function announce() {
  listeners.forEach((fn) => fn());
}

function load() {
  let raw = null;
  try {
    raw = localStorage.getItem(STORE_KEY);
  }
  catch { /* storage blocked: the app still works for this visit */ }
  let parsed = null;
  try {
    parsed = raw ? JSON.parse(raw) : null;
  }
  catch { /* damaged data: start again */ }
  current = parsed ? cleanState(parsed) : { ...BLANK, log: sampleLog() };
  // Every one of the next seven days needs an entry; past days are dropped.
  const week = dayRange(0, 7);
  const fresh = defaultPlan(week);
  current.plan = Object.fromEntries(week.map((day) => [day, current.plan[day] ?? fresh[day]]));
}

const store = {
  get: () => {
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
  blank: () => BLANK,
  set: (change) => {
    current = { ...store.get(), ...change };
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(current));
    }
    catch { /* storage full or blocked */ }
    announce();
  },
  subscribe: (fn) => {
    listeners.add(fn);
    return () => void listeners.delete(fn);
  },
};

function newId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

/** Looks up the session behind a plan entry. Returns null on rest days. */
function plannedSession(state, day) {
  if (!day || day.ref === "rest")
    return null;
  const [kind, id] = day.ref.split(":");
  if (kind === "saved")
    return state.saved.find((s) => s.id === id) ?? null;
  return buildSession(id, day.minutes, state.sore);
}

function deleteSaved(id) {
  const state = store.get();
  const plan = Object.fromEntries(Object.entries(state.plan).map(([day, p]) => [day, p.ref === "saved:" + id ? { ...p, ref: "rest" } : p]));
  store.set({ plan, saved: state.saved.filter((s) => s.id !== id) });
}

function saveDraft() {
  const state = store.get();
  const { id, name, items } = state.draft;
  if (!items.length)
    return false;
  const session = { id: id ?? newId(), name: name.trim() || "My session", items };
  const exists = state.saved.some((s) => s.id === session.id);
  store.set({
    saved: exists ? state.saved.map((s) => (s.id === session.id ? session : s)) : [...state.saved, session],
    draft: BLANK.draft,
  });
  return true;
}

/** Everything the Progress page shows, for the last thirty days. */
function summarise(log, areaIds, today = new Date()) {
  const keys = dayRange(-29, 30, today);
  const recent = log.filter((e) => keys.includes(e.day));
  const days = keys.map((day) => {
    const mine = recent.filter((e) => e.day === day);
    return { day, minutes: mine.reduce((s, e) => s + e.minutes, 0), names: mine.map((e) => e.name) };
  });
  const top = days.reduce((a, b) => (b.minutes > a.minutes ? b : a));
  const after = { better: 0, same: 0, worse: 0 };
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
function logPractice(name, done, after) {
  const seconds = sessionSeconds(done);
  if (seconds < 60)
    return;
  const entry = {
    id: newId(), day: dayRange(0, 1)[0], name, minutes: Math.round(seconds / 60), areas: areaMinutes(done), after,
  };
  store.set({ log: [...store.get().log, entry] });
}

