// Turns "how do you feel" into a session. Pure functions, no browser needed.
import { getFeeling, getPose, POSES } from "./data.ts";
import type { AreaId, FeelingId, Pose, SoreId } from "./data.ts";

export interface SessionItem {
  poseId: string;
  seconds: number;
  /** The pose this one replaced because of a sore spot. */
  insteadOf?: string;
}

export interface Session {
  id: string;
  name: string;
  items: SessionItem[];
}

const POSE_COUNT: Record<number, number> = { 5: 4, 10: 6, 15: 8, 20: 9, 30: 12 };

export function isSafe(pose: Pose, sore: SoreId[]): boolean {
  return !pose.loads.some((part) => sore.includes(part));
}

/** The closest pose that helps similar areas and loads nothing that is sore. */
export function findSwap(pose: Pose, sore: SoreId[], taken: string[]): Pose | null {
  let best: Pose | null = null;
  let bestScore = -1;
  for (const other of POSES) {
    if (taken.includes(other.id) || !isSafe(other, sore)) continue;
    const shared = other.helps.filter((a) => pose.helps.includes(a)).length;
    const score = shared * 2 + (other.kind === pose.kind ? 1 : 0);
    if (score > bestScore) {
      best = other;
      bestScore = score;
    }
  }
  return best;
}

export function sessionSeconds(items: SessionItem[]): number {
  return items.reduce((sum, item) => sum + item.seconds, 0);
}

/** Shares `total` seconds over the poses, respecting each pose's longest hold. */
function shareTime(items: SessionItem[], total: number): SessionItem[] {
  const active = items.filter((i) => getPose(i.poseId).kind === "active");
  const rest = items.filter((i) => getPose(i.poseId).kind === "rest");
  const longest = (list: SessionItem[]) => list.reduce((s, i) => s + getPose(i.poseId).max, 0);

  // When sore spots leave few poses, go round the active ones again
  // rather than asking for very long holds.
  let list = items;
  for (let round = 1; round < 3 && active.length && longest(list) - 3600 < total * 0.7; round++) {
    const lead = active.map((i) => ({ ...i }));
    const at = list.findIndex((i) => i === rest[rest.length - 1]);
    list = [...list.slice(0, at), ...lead, ...list.slice(at)];
  }

  const scale = total / list.reduce((s, i) => s + getPose(i.poseId).hold, 0);
  const timed = list.map((item) => {
    const pose = getPose(item.poseId);
    const ideal = Math.min(pose.max, Math.max(20, pose.hold * scale));
    return { ...item, seconds: Math.round(ideal / 10) * 10 };
  });
  // The last pose is always final rest, which takes up the difference.
  timed[timed.length - 1].seconds += total - sessionSeconds(timed);
  return timed;
}

export function buildSession(feelingId: FeelingId, minutes: number, sore: SoreId[] = []): Session {
  const feeling = getFeeling(feelingId);
  const count = POSE_COUNT[minutes] ?? 8;
  const kept = [...feeling.recipe].sort((a, b) => a[1] - b[1]).slice(0, count).map((r) => r[0]);
  const chosen = feeling.recipe.map((r) => r[0]).filter((id) => kept.includes(id));

  const taken = [...chosen];
  const items: SessionItem[] = [];
  for (const id of chosen) {
    const pose = getPose(id);
    if (isSafe(pose, sore)) {
      items.push({ poseId: id, seconds: 0 });
      continue;
    }
    const swap = findSwap(pose, sore, taken);
    if (!swap) continue;
    taken.push(swap.id);
    items.push({ poseId: swap.id, seconds: 0, insteadOf: id });
  }
  return { id: "feeling:" + feelingId, name: feeling.title, items: shareTime(items, minutes * 60) };
}

/** Minutes given to each part of the body. */
export function areaMinutes(items: SessionItem[]): Partial<Record<AreaId, number>> {
  const out: Partial<Record<AreaId, number>> = {};
  for (const item of items) {
    for (const area of getPose(item.poseId).helps) {
      out[area] = (out[area] ?? 0) + item.seconds / 60;
    }
  }
  return out;
}

export function clock(seconds: number): string {
  const s = Math.max(0, Math.ceil(seconds));
  return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
}

export function holdLabel(seconds: number): string {
  if (seconds < 60) return seconds + " sec";
  return seconds % 60 ? clock(seconds) + " min" : seconds / 60 + " min";
}
