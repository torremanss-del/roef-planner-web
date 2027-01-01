"use client";
import { useRef, useState, type PointerEvent } from "react";
import { getPose, posePhoto, POSES } from "@/lib/data.ts";
import { moveItem, startDrag } from "@/lib/drag.ts";
import { clock, holdLabel, isSafe, sessionSeconds, type SessionItem } from "@/lib/engine.ts";
import { startSession } from "@/lib/player.ts";
import { BLANK, deleteSaved, saveDraft, store } from "@/lib/store.ts";
import { useStore } from "./hooks";
import { Icon } from "./Icon";
import { WaterNumber } from "./WaterNumber";

/** On touch screens only the grip starts a drag, so the page can still scroll. */
const canDrag = (e: PointerEvent) =>
  (e.target as HTMLElement).closest(".grip") !== null ||
  (e.pointerType === "mouse" && !(e.target as HTMLElement).closest("button, input"));

export function Build() {
  const { draft, saved, sore } = useStore();
  const row = useRef<HTMLOListElement>(null);
  const [message, setMessage] = useState("");
  const { items } = draft;
  const total = sessionSeconds(items);

  const setItems = (next: SessionItem[]) => store.set({ draft: { ...store.get().draft, items: next } });
  const insert = (poseId: string, at: number) => {
    const list = [...store.get().draft.items];
    list.splice(at, 0, { poseId, seconds: getPose(poseId).hold });
    setItems(list);
    setMessage(getPose(poseId).name + " added");
  };
  const drag = (e: PointerEvent<HTMLElement>, onDrop: (index: number) => void) => {
    if (canDrag(e) && row.current) startDrag(e.nativeEvent, { card: e.currentTarget, row: row.current, onDrop });
  };
  const change = (i: number, by: number) =>
    setItems(items.map((it, n) => (n === i ? { ...it, seconds: Math.min(900, Math.max(15, it.seconds + by)) } : it)));

  return (
    <div className="build">
      <section className="build-top">
        <div>
          <h1>Build your own session</h1>
          <p>Drag poses into the row, or tap the plus. Set how long you hold each one.</p>
        </div>
        <div className="build-total">
          <WaterNumber value={Math.round(total / 60)} level={total / 1800} />
          <span>{total ? clock(total) + " min" : "minutes"}</span>
        </div>
      </section>

      <ol className="row-drop" ref={row} aria-label="Your session">
        {!items.length && <li className="empty">Drop your first pose here</li>}
        {items.map((item, i) => {
          const pose = getPose(item.poseId);
          return (
            <li key={i} className="slot" data-item onPointerDown={(e) => drag(e, (to) => setItems(moveItem(store.get().draft.items, i, to)))}>
              <img src={posePhoto(pose.id)} alt="" draggable={false} />
              <span className="grip"><Icon name="grip" /></span>
              <button className="round tiny remove" onClick={() => setItems(items.filter((_, n) => n !== i))}>
                <Icon name="close" /><span className="sr">Remove {pose.name}</span>
              </button>
              <b>{pose.name}</b>
              {!isSafe(pose, sore) && <small className="warn">Loads a sore spot</small>}
              <div className="stepper">
                <button onClick={() => change(i, -15)}><Icon name="minus" /><span className="sr">Shorter {pose.name}</span></button>
                <span className="count">{holdLabel(item.seconds)}</span>
                <button onClick={() => change(i, 15)}><Icon name="plus" /><span className="sr">Longer {pose.name}</span></button>
              </div>
              <div className="stepper">
                <button disabled={i === 0} onClick={() => setItems(moveItem(items, i, i - 1))}><Icon name="left" /><span className="sr">Move {pose.name} earlier</span></button>
                <button disabled={i === items.length - 1} onClick={() => setItems(moveItem(items, i, i + 2))}><Icon name="right" /><span className="sr">Move {pose.name} later</span></button>
              </div>
            </li>
          );
        })}
      </ol>

      <form className="save" onSubmit={(e) => { e.preventDefault(); if (saveDraft()) setMessage("Session saved"); }}>
        <label htmlFor="session-name" className="sr">Session name</label>
        <input id="session-name" className="input" placeholder="Name your session" maxLength={60} value={draft.name}
          onChange={(e) => store.set({ draft: { ...draft, name: e.target.value } })} />
        <button className="button" disabled={!items.length}>{draft.id ? "Save changes" : "Save session"}</button>
        <button type="button" className="button quiet" disabled={!items.length}
          onClick={() => startSession({ id: "draft", name: draft.name || "My session", items })}><Icon name="play" />Start</button>
        {items.length > 0 && <button type="button" className="link" onClick={() => store.set({ draft: BLANK.draft })}>Clear</button>}
        <span role="status" className="note">{message}</span>
      </form>

      {saved.length > 0 && (
        <section>
          <h2>Saved sessions</h2>
          <ul className="saved">
            {saved.map((s) => (
              <li key={s.id}>
                <div className="stack">{s.items.slice(0, 4).map((it, i) => <img key={i} src={posePhoto(it.poseId)} alt="" />)}</div>
                <div><b>{s.name}</b><small>{s.items.length} poses, {clock(sessionSeconds(s.items))} min</small></div>
                <button className="round" onClick={() => startSession(s)}><Icon name="play" /><span className="sr">Start {s.name}</span></button>
                <button className="link" onClick={() => { store.set({ draft: { ...s } }); window.scrollTo({ top: 0 }); }}>Edit</button>
                <button className="link" onClick={() => confirm(`Delete "${s.name}"?`) && deleteSaved(s.id)}>Delete</button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section>
        <h2>Poses</h2>
        <div className="library">
          {POSES.map((p) => (
            <div key={p.id} className="lib" onPointerDown={(e) => drag(e, (to) => insert(p.id, to))}>
              <img src={posePhoto(p.id)} alt="" draggable={false} loading="lazy" />
              <span className="grip"><Icon name="grip" /></span>
              <span><b>{p.name}</b><small className={isSafe(p, sore) ? "" : "warn"}>{isSafe(p, sore) ? holdLabel(p.hold) : "Loads a sore spot"}</small></span>
              <button className="round tiny" onClick={() => insert(p.id, store.get().draft.items.length)}><Icon name="plus" /><span className="sr">Add {p.name}</span></button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
