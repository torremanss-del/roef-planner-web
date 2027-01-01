import { BODY_BACK, BODY_FRONT, type BodyShape } from "@/lib/body.ts";
import type { AreaId } from "@/lib/data.ts";

/** Front and back figure. The chips next to it do the same for keyboards. */
export function BodyMap({ area, onPick }: { area: AreaId | null; onPick: (area: AreaId) => void }) {
  const figure = (label: string, shapes: BodyShape[]) => (
    <svg viewBox="0 0 120 262" key={label}>
      {shapes.map((s, i) => {
        const part = { d: s.d, className: s.area ? "part" + (s.area === area ? " on" : "") : "limb", onClick: () => s.area && onPick(s.area) };
        return (
          <g key={i}>
            <path {...part} />
            {s.pair && <path {...part} transform="translate(120 0) scale(-1 1)" />}
          </g>
        );
      })}
    </svg>
  );
  return <div className="body" aria-hidden="true">{figure("front", BODY_FRONT)}{figure("back", BODY_BACK)}</div>;
}
