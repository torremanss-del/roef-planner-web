"use client";
import { useEffect, useRef, useState } from "react";
import { areaLabel, AREAS, posePhoto, POSES, SORE, type AreaId, type Pose } from "@/lib/data.ts";
import { holdLabel, isSafe } from "@/lib/engine.ts";
import { store } from "@/lib/store.ts";
import { BodyMap } from "./BodyMap";
import { useStore } from "./hooks";
import { Icon } from "./Icon";

function PoseDialog({ pose, onClose }: { pose: Pose; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [added, setAdded] = useState(false);
  useEffect(() => ref.current?.showModal(), []);

  function add() {
    const { draft } = store.get();
    store.set({ draft: { ...draft, items: [...draft.items, { poseId: pose.id, seconds: pose.hold }] } });
    setAdded(true);
  }

  return (
    <dialog className="sheet" ref={ref} onClose={onClose} onClick={(e) => e.target === ref.current && ref.current.close()} aria-labelledby="pose-title">
      <div className="sheet-body">
        <div className="tile tone" data-feeling={store.get().feeling}><img src={posePhoto(pose.id, true)} alt={pose.name + " pose"} /></div>
        <div>
          <h2 id="pose-title">{pose.name}</h2>
          <p className="note">{pose.sanskrit}</p>
          <ol className="steps">{pose.steps.map((s) => <li key={s}>{s}</li>)}</ol>
          <p className="care"><b>Take care</b>{pose.care}</p>
          <dl className="facts">
            <dt>Hold</dt><dd>{holdLabel(pose.hold)}{pose.sides ? ", both sides together" : ""}</dd>
            <dt>Helps</dt><dd>{pose.helps.map(areaLabel).join(", ")}</dd>
            <dt>Loads</dt><dd>{pose.loads.map((l) => SORE.find((s) => s.id === l)!.label).join(", ") || "None of the parts you can mark as sore"}</dd>
          </dl>
          <button className="button" onClick={add} disabled={added}>
            <Icon name={added ? "check" : "plus"} />{added ? "Added to Build" : "Add to Build"}
          </button>
        </div>
      </div>
      <button className="round sheet-close" onClick={() => ref.current?.close()}><Icon name="close" /><span className="sr">Close</span></button>
    </dialog>
  );
}

export function Poses() {
  const { sore, feeling } = useStore();
  const [area, setArea] = useState<AreaId | null>(null);
  const [open, setOpen] = useState<Pose | null>(null);
  const pick = (id: AreaId) => setArea(area === id ? null : id);
  const shown = POSES.filter((p) => !area || p.helps.includes(area));

  return (
    <div className="poses">
      <section className="poses-side">
        <h1>Where do you want to feel it?</h1>
        <BodyMap area={area} onPick={pick} />
        <div className="chips" role="group" aria-label="Part of the body">
          {AREAS.map((a) => (
            <button key={a.id} className="chip" aria-pressed={a.id === area} onClick={() => pick(a.id)}>{a.label}</button>
          ))}
        </div>
      </section>
      <section aria-live="polite">
        <div className="bar">
          <h2>{area ? `${shown.length} poses for your ${areaLabel(area).toLowerCase()}` : `All ${shown.length} poses`}</h2>
          {area && <button className="link" onClick={() => setArea(null)}>Show all</button>}
        </div>
        <div className="grid">
          {shown.map((p) => (
            <button key={p.id} className="pose" onClick={() => setOpen(p)}>
              <span className="tile tone" data-feeling={feeling}><img src={posePhoto(p.id, true)} alt="" loading="lazy" /></span>
              <b>{p.name}</b>
              <small>{isSafe(p, sore) ? p.helps.slice(0, 2).map(areaLabel).join(", ") : "Loads a sore spot"}</small>
            </button>
          ))}
        </div>
      </section>
      {open && <PoseDialog pose={open} onClose={() => setOpen(null)} />}
    </div>
  );
}
