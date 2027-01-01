"use client";
import { useRouter } from "next/navigation";
import { FEELINGS, getFeeling, getPose, MINUTES, posePhoto, SORE, type SoreId } from "@/lib/data.ts";
import { dayRange } from "@/lib/dates.ts";
import { buildSession, sessionSeconds } from "@/lib/engine.ts";
import { startSession } from "@/lib/player.ts";
import { plannedSession, store } from "@/lib/store.ts";
import { Breathing } from "./Breathing";
import { useReady, useStore } from "./hooks";
import { Icon } from "./Icon";
import { SessionList } from "./SessionList";
import { WaterNumber } from "./WaterNumber";

export function Today() {
  const state = useStore();
  const ready = useReady();
  const router = useRouter();
  const { feeling, minutes, sore } = state;
  const { cover, reason } = getFeeling(feeling);
  const session = buildSession(feeling, minutes, sore);
  const coverPose = getPose(session.items.some((i) => i.poseId === cover) ? cover : session.items[0].poseId);
  const planned = ready ? plannedSession(state, state.plan[dayRange(0, 1)[0]]) : null;

  const toggleSore = (id: SoreId) =>
    store.set({ sore: sore.includes(id) ? sore.filter((s) => s !== id) : [...sore, id] });

  const edit = () => {
    store.set({ draft: { id: null, name: session.name, items: session.items.map(({ poseId, seconds }) => ({ poseId, seconds })) } });
    router.push("/build/");
  };

  return (
    <div className="today">
      <section className="ask" aria-labelledby="ask-title">
        <h1 id="ask-title">How does your body feel today?</h1>
        <div className="feelings" role="group" aria-labelledby="ask-title">
          {FEELINGS.map((f) => (
            <button key={f.id} className="feeling tone" data-feeling={f.id} aria-pressed={f.id === feeling} onClick={() => store.set({ feeling: f.id })}>
              {f.label}
            </button>
          ))}
        </div>
      </section>

      <div className="stage-grid">
        <section className="stage tone" data-feeling={feeling} aria-labelledby="session-title">
          <div className="figure">
            <WaterNumber value={minutes} level={0.3 + minutes / 60} />
            <img key={coverPose.id} src={posePhoto(coverPose.id, true)} alt={coverPose.name + " pose"} />
          </div>
          <div className="stage-foot">
            <div>
              <h2 id="session-title">{session.name}, {minutes} minutes</h2>
              <p>{reason}</p>
            </div>
            <button className="button start" onClick={() => startSession(session)}><Icon name="play" />Start</button>
          </div>
        </section>

        <aside className="side">
          <fieldset>
            <legend>Minutes</legend>
            <div className="chips">
              {MINUTES.map((m) => (
                <button key={m} className="chip" aria-pressed={m === minutes} onClick={() => store.set({ minutes: m })}>{m}</button>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend>Anything sore?</legend>
            <div className="chips">
              {SORE.map((s) => (
                <button key={s.id} className="chip" aria-pressed={sore.includes(s.id)} onClick={() => toggleSore(s.id)}>{s.label}</button>
              ))}
            </div>
          </fieldset>
          <div className="side-list">
            <h2>Your poses</h2>
            <SessionList items={session.items} />
            <button className="link" onClick={edit}>Change these in Build</button>
          </div>
        </aside>
      </div>

      {planned && (
        <section className="planned">
          <p><b>In your plan today:</b> {planned.name}, {Math.round(sessionSeconds(planned.items) / 60)} minutes</p>
          <button className="button quiet" onClick={() => startSession(planned)}><Icon name="play" />Start this one</button>
        </section>
      )}

      <Breathing />
    </div>
  );
}
