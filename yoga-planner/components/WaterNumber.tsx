import { useId } from "react";

const WAVE = "M-400 0q50-16 100 0t100 0 100 0 100 0 100 0 100 0 100 0 100 0 100 0 100 0 100 0 100 0 100 0 100 0 100 0 100 0V340H-400Z";

/** Giant digits that fill like a glass of water. `level` runs from 0 to 1. */
export function WaterNumber({ value, level }: { value: number | string; level: number }) {
  const id = "water" + useId().replace(/\W/g, "");
  const text = String(value);
  const width = [...text].reduce((w, c) => w + (c === ":" ? 80 : c === "1" ? 130 : 176), 24);
  const fill = Math.min(1, Math.max(0, level));
  const digits = { x: width / 2, y: 214, textAnchor: "middle" as const };
  return (
    <svg className="water" viewBox={`0 0 ${width} 222`} aria-hidden="true">
      <clipPath id={id}>
        <text {...digits}>{text}</text>
      </clipPath>
      <text className="glass" {...digits}>{text}</text>
      <g clipPath={`url(#${id})`}>
        <g className="level" style={{ transform: `translateY(${222 - fill * 222}px)` }}>
          <g className="rise">
            <path className="wave slow" d={WAVE} />
            <path className="wave" d={WAVE} />
          </g>
        </g>
      </g>
    </svg>
  );
}
