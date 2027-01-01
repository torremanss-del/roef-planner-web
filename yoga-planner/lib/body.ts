// Shapes for the tappable body map. `pair` shapes are mirrored left to right.
import type { AreaId } from "./data.ts";

export interface BodyShape {
  area: AreaId | null;
  d: string;
  pair?: boolean;
}

const HEAD = "M60 6c9 0 14 7 14 16s-6 17-14 17-14-8-14-17S51 6 60 6Z";
const ARM = "M30 76c6 0 9 4 8 10l-4 32-6 36c-1 7-9 7-10 0l1-34 3-34c0-6 3-10 8-10Z";
const NECK = "M53 40h14v9l7 5H46l7-5Z";
const SHOULDER = "M45 56l-5 18H24c0-11 8-17 21-18Z";
const FOOT = "M45 244h11l1 9c0 4-15 4-15 0Z";

export const BODY_FRONT: BodyShape[] = [
  { area: null, d: HEAD },
  { area: null, d: ARM, pair: true },
  { area: null, d: FOOT, pair: true },
  { area: "neck", d: NECK },
  { area: "shoulders", d: SHOULDER, pair: true },
  { area: "chest", d: "M47 56h26l6 24-2 10H43l-2-10Z" },
  { area: "core", d: "M43 92h34l-1 28H44Z" },
  { area: "hips", d: "M44 122h32l5 20-17 8h-8l-17-8Z" },
  { area: "thighs", d: "M39 145l18 7-2 42H43c-4-16-6-34-4-49Z", pair: true },
  { area: "calves", d: "M43 197h12l1 20-2 25h-8c-4-15-5-30-3-45Z", pair: true },
];

export const BODY_BACK: BodyShape[] = [
  { area: null, d: HEAD },
  { area: null, d: ARM, pair: true },
  { area: null, d: FOOT, pair: true },
  { area: "neck", d: NECK },
  { area: "shoulders", d: SHOULDER, pair: true },
  { area: "back", d: "M47 56h26l6 24-3 40H44l-3-40Z" },
  { area: "hips", d: "M44 122h32l5 20-17 8h-8l-17-8Z" },
  { area: "hamstrings", d: "M39 145l18 7-2 42H43c-4-16-6-34-4-49Z", pair: true },
  { area: "calves", d: "M43 197h12l1 20-2 25h-8c-4-15-5-30-3-45Z", pair: true },
];
