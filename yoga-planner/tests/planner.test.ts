import assert from "node:assert/strict";
import { test } from "node:test";
import { AREAS, FEELINGS, getPose, MINUTES, POSES, SORE } from "../lib/data.ts";
import type { SoreId } from "../lib/data.ts";
import { buildSession, clock, isSafe, sessionSeconds } from "../lib/engine.ts";
import { weekCalendar } from "../lib/calendar.ts";
import { cleanState, sampleLog, summarise } from "../lib/store.ts";
import { createPlayer } from "../lib/player.ts";
import { moveItem } from "../lib/drag.ts";

const soreSets: SoreId[][] = Array.from({ length: 16 }, (_, bits) => SORE.filter((_, i) => bits & (1 << i)).map((s) => s.id));

test("there are 15 complete poses", () => {
  assert.equal(POSES.length, 15);
  assert.equal(new Set(POSES.map((p) => p.id)).size, 15);
  for (const p of POSES) assert.ok(p.steps.length >= 3 && p.care && p.cue && p.helps.length, p.id);
});

test("recipes only use known poses and end in final rest", () => {
  for (const f of FEELINGS) {
    for (const [id] of f.recipe) assert.ok(POSES.some((p) => p.id === id), id);
    assert.equal(f.recipe.at(-1)![0], "savasana");
    assert.ok(f.recipe.some(([id]) => id === f.cover));
  }
});

test("every session is exact, safe and holds no pose too long", () => {
  for (const f of FEELINGS) for (const minutes of MINUTES) for (const sore of soreSets) {
    const { items } = buildSession(f.id, minutes, sore);
    const label = [f.id, minutes, sore.join("+"), items.map((i) => i.poseId + i.seconds).join(" ")].join(" | ");
    assert.equal(sessionSeconds(items), minutes * 60, label);
    assert.ok(items.length >= 3, label);
    assert.equal(items.at(-1)!.poseId, "savasana", label);
    for (const item of items) {
      const pose = getPose(item.poseId);
      assert.ok(isSafe(pose, sore), label);
      assert.ok(item.seconds >= 20 && item.seconds <= pose.max, label);
    }
    if (!sore.length) assert.ok(items.at(-1)!.seconds <= minutes * 60 * 0.4, label);
  }
});

test("swapped poses say what they replaced", () => {
  const { items } = buildSession("tight", 20, ["knee"]);
  assert.ok(items.some((i) => i.insteadOf === "low-lunge"));
});

test("calendar file is valid", () => {
  const session = { id: "x", name: "Hips, back; été", items: buildSession("good", 20).items };
  const ics = weekCalendar([{ day: "2027-01-05", time: "07:30", session }], new Date("2027-01-01T00:00:00Z"));
  const lines = ics.split("\r\n");
  assert.ok(lines.every((l) => Buffer.byteLength(l) <= 75));
  const whole = ics.replace(/\r\n /g, "");
  assert.match(whole, /SUMMARY:Yoga: Hips\\, back\\; été/);
  const at = (key: string) => {
    const v = whole.match(new RegExp(key + ":(\\d{4})(\\d\\d)(\\d\\d)T(\\d\\d)(\\d\\d)(\\d\\d)Z"))!.slice(1);
    return new Date(`${v[0]}-${v[1]}-${v[2]}T${v[3]}:${v[4]}:${v[5]}Z`);
  };
  assert.equal(+at("DTSTART"), +new Date(2027, 0, 5, 7, 30));
  assert.equal(+at("DTEND") - +at("DTSTART"), 20 * 60000);
});

test("summary adds up thirty days and ignores older ones", () => {
  const today = new Date(2027, 2, 15);
  const log = sampleLog(today);
  const all = summarise([...log, { id: "old", day: "2026-01-01", name: "", minutes: 500, areas: {} }], AREAS.map((a) => a.id), today);
  assert.equal(all.days.length, 30);
  assert.equal(all.total, log.reduce((s, e) => s + e.minutes, 0));
  assert.equal(all.best!.minutes, 35);
  assert.ok(all.areas[0].minutes <= all.areas.at(-1)!.minutes);
  assert.equal(all.after.better + all.after.same + all.after.worse, log.length);
});

test("damaged saved data does not break the app", () => {
  const s = cleanState({ log: "no", sore: 4, saved: [{ id: "a", name: "A", items: [{ poseId: "gone", seconds: 9 }] }, null], draft: null });
  assert.deepEqual([s.log, s.sore, s.saved, s.draft.items], [[], [], [], []]);
  assert.equal(s.goal, 400);
});

test("player walks through poses, sides, skips and the end", () => {
  const said: string[] = [];
  const p = createPlayer((t) => said.push(t), () => {});
  p.start({ id: "t", name: "T", items: [{ poseId: "tree", seconds: 60 }, { poseId: "cobra", seconds: 30 }, { poseId: "savasana", seconds: 60 }] });
  p.tick(31);
  assert.ok(said.includes("Slowly change sides."));
  p.tick(39);
  assert.equal(p.get().index, 1);
  assert.equal(p.get().left, 20);
  p.next();
  p.tick(500);
  assert.equal(p.get().status, "paused", "a long gap means the device slept");
  p.toggle();
  p.tick(60);
  assert.equal(p.get().status, "done");
  assert.deepEqual(p.practised().map((i) => i.seconds), [60, 10, 60]);
});

test("small helpers", () => {
  assert.equal(clock(65), "1:05");
  assert.deepEqual(moveItem(["a", "b", "c"], 0, 3), ["b", "c", "a"]);
  assert.deepEqual(moveItem(["a", "b", "c"], 2, 0), ["c", "a", "b"]);
});
