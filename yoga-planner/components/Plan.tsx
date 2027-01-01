"use client";
import { FEELINGS, getFeeling, MINUTES, posePhoto } from "@/lib/data.ts";
import { downloadWeek } from "@/lib/calendar.ts";
import { dayDate, dayName, dayRange } from "@/lib/dates.ts";
import { sessionSeconds } from "@/lib/engine.ts";
import { startSession } from "@/lib/player.ts";
import { plannedSession, store, type PlanDay } from "@/lib/store.ts";
import { useReady, useStore } from "./hooks";
import { Icon } from "./Icon";
import { WaterNumber } from "./WaterNumber";

export function Plan() {
  const state = useStore();
  const ready = useReady();
  const week = (ready ? dayRange(0, 7) : []).map((day) => {
    const plan = state.plan[day] ?? { ref: "rest", minutes: 15, time: "07:30" };
    return { day, plan, session: plannedSession(state, plan) };
  });
  const busy = week.flatMap((d) => (d.session ? [{ day: d.day, time: d.plan.time, session: d.session }] : []));
  const total = Math.round(busy.reduce((s, d) => s + sessionSeconds(d.session.items), 0) / 60);
  const change = (day: string, plan: PlanDay) => store.set({ plan: { ...state.plan, [day]: plan } });

  return (
    <div className="plan">
      <section className="build-top">
        <div>
          <h1>Your next seven days</h1>
          <p>Pick a session for each day, then add the week to your calendar.</p>
          <div className="row">
            <button className="button" disabled={!busy.length} onClick={() => downloadWeek(busy)}>Save week to calendar</button>
            <span className="note">An .ics file for Apple, Google or Outlook</span>
          </div>
        </div>
        <div className="build-total">
          <WaterNumber value={total} level={total / 210} />
          <span>minutes this week</span>
        </div>
      </section>
      <ol className="week">
        {week.map(({ day, plan, session }, i) => {
          const feeling = plan.ref.startsWith("feeling:") ? getFeeling(plan.ref.slice(8)) : null;
          const cover = feeling?.cover ?? session?.items[0].poseId;
          const label = dayName(day);
          return (
            <li key={day} className={"day" + (session ? " tone" : " off")} data-feeling={feeling?.id ?? "good"}>
              <h2>{i === 0 ? "Today" : label}<small>{dayDate(day)}</small></h2>
              <div className="day-photo">
                {cover && session ? <img src={posePhoto(cover, true)} alt="" /> : <span>Rest day</span>}
              </div>
              <select className="select" aria-label={"Session on " + label} value={plan.ref} onChange={(e) => change(day, { ...plan, ref: e.target.value })}>
                <option value="rest">Rest day</option>
                <optgroup label="By feeling">
                  {FEELINGS.map((f) => <option key={f.id} value={"feeling:" + f.id}>{f.title}</option>)}
                </optgroup>
                {state.saved.length > 0 && (
                  <optgroup label="My sessions">
                    {state.saved.map((s) => <option key={s.id} value={"saved:" + s.id}>{s.name}</option>)}
                  </optgroup>
                )}
              </select>
              {session && (
                <div className="day-row">
                  <input className="select" type="time" required aria-label={"Time on " + label} value={plan.time}
                    onChange={(e) => e.target.value && change(day, { ...plan, time: e.target.value })} />
                  {feeling ? (
                    <select className="select" aria-label={"Minutes on " + label} value={plan.minutes} onChange={(e) => change(day, { ...plan, minutes: Number(e.target.value) })}>
                      {MINUTES.map((m) => <option key={m} value={m}>{m} min</option>)}
                    </select>
                  ) : <span>{Math.round(sessionSeconds(session.items) / 60)} min</span>}
                  <button className="round tiny" onClick={() => startSession(session)}><Icon name="play" /><span className="sr">Start the session for {label}</span></button>
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
