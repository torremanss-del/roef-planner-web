"use client";
import { useState } from "react";
import { areaLabel, AREAS, POSES, type AreaId } from "@/lib/data.ts";
import { dayDate, dayName } from "@/lib/dates.ts";
import { store, summarise, type After, type Summary } from "@/lib/store.ts";
import { useReady, useStore } from "./hooks";
import { Icon } from "./Icon";
import { WaterNumber } from "./WaterNumber";

const AFTER: [After, string][] = [["better", "Better"], ["same", "The same"], ["worse", "Worse"]];

function DaysChart({ data }: { data: Summary }) {
  const [on, setOn] = useState<number | null>(null);
  const top = Math.max(30, Math.ceil((data.best?.minutes ?? 0) / 10) * 10);
  const y = (m: number) => 180 - (m / top) * 150;
  const day = on === null ? null : data.days[on];
  return (
    <div className="chart" onPointerLeave={() => setOn(null)}>
      <p className="readout" aria-hidden="true">
        {day ? `${dayName(day.day)} ${dayDate(day.day)}: ${day.minutes ? day.minutes + " min, " + day.names.join(" and ") : "no practice"}` : "Point at or tap a day for details"}
      </p>
      <svg viewBox="0 0 720 210" role="img" aria-label={`Minutes per day over thirty days. ${data.total} minutes in total.`}>
        {[0, top / 2, top].map((m) => (
          <g key={m}>
            <line className="gridline" x1="34" x2="720" y1={y(m)} y2={y(m)} />
            <text className="tick" x="26" y={y(m) + 4} textAnchor="end">{m}</text>
          </g>
        ))}
        {data.days.map((d, i) => {
          const x = 38 + i * 22.7;
          const h = 180 - y(d.minutes);
          const r = Math.min(4, h);
          const best = d.day === data.best?.day;
          return (
            <g key={d.day} className={"bar-hit" + (on === i ? " on" : "")} onPointerEnter={() => setOn(i)} onPointerDown={() => setOn(i)}>
              <rect x={x - 2} y="20" width="22.7" height="162" fill="transparent" />
              {d.minutes > 0 && <path className={best ? "bar-mark best" : "bar-mark"} d={`M${x} 180v${r - h}q0-${r} ${r}-${r}h${17 - 2 * r}q${r} 0 ${r} ${r}v${h - r}Z`} />}
              {best && <text className="best-label" x={Math.min(680, Math.max(66, x + 8))} y={y(d.minutes) - 8} textAnchor="middle">Best day</text>}
              {(i % 7 === 1 || i === 29) && <text className="tick" x={i === 29 ? 718 : x + 8} y="200" textAnchor={i === 29 ? "end" : "middle"}>{i === 29 ? "Today" : dayDate(d.day)}</text>}
            </g>
          );
        })}
      </svg>
      <details>
        <summary>Show as a table</summary>
        <table>
          <thead><tr><th>Day</th><th>Minutes</th><th>Session</th></tr></thead>
          <tbody>{data.days.filter((d) => d.minutes).map((d) => <tr key={d.day}><td>{dayDate(d.day)}</td><td>{d.minutes}</td><td>{d.names.join(", ")}</td></tr>)}</tbody>
        </table>
      </details>
    </div>
  );
}

export function Progress() {
  const { log, goal } = useStore();
  const ready = useReady();
  if (!ready) return <div className="progress"><h1>Your last thirty days</h1></div>;

  const data = summarise(log, AREAS.map((a) => a.id as AreaId));
  const most = Math.max(1, ...data.areas.map((a) => a.minutes));
  const answers = data.after.better + data.after.same + data.after.worse;
  const least = data.areas[0];
  const fix = POSES.filter((p) => p.helps.includes(least.id)).slice(0, 2).map((p) => p.name.toLowerCase());
  const hasSample = log.some((e) => e.sample);

  return (
    <div className="progress">
      <h1>Your last thirty days</h1>
      {hasSample && (
        <p className="sample">
          This includes made-up sample days so you can see how it looks.
          <button className="link" onClick={() => store.set({ log: log.filter((e) => !e.sample) })}>Remove sample data</button>
        </p>
      )}
      <div className="progress-grid">
        <section className="goal">
          <WaterNumber value={data.total} level={data.total / goal} />
          <h2>{data.total >= goal ? "Goal reached" : `${goal - data.total} minutes to go`}</h2>
          <div className="stepper wide">
            <button onClick={() => store.set({ goal: Math.max(30, goal - 30) })}><Icon name="minus" /><span className="sr">Lower goal</span></button>
            <span>Goal: {goal} min in 30 days</span>
            <button onClick={() => store.set({ goal: Math.min(3000, goal + 30) })}><Icon name="plus" /><span className="sr">Raise goal</span></button>
          </div>
        </section>
        <section className="days">
          <h2>{data.best ? `Your best day was ${dayName(data.best.day)} ${dayDate(data.best.day)}, with ${data.best.minutes} minutes` : "No practice yet"}</h2>
          <DaysChart data={data} />
        </section>
        <section>
          <h2>{data.total ? `Your ${areaLabel(least.id).toLowerCase()} got the least time` : "Time per part of the body"}</h2>
          <p>{data.total ? `Try ${fix.join(" or ")}.` : "Finish a session to see which parts you work and which you miss."}</p>
          <ul className="areas">
            {data.areas.map((a) => (
              <li key={a.id}>
                <span>{areaLabel(a.id)}</span>
                <i><b style={{ width: (a.minutes / most) * 100 + "%" }} /></i>
                <span className="count">{a.minutes} min</span>
              </li>
            ))}
          </ul>
          <p className="note">One pose can work several parts, so these add up to more than your total.</p>
        </section>
        <section>
          <h2>{answers ? `You felt better after ${data.after.better} of ${answers} sessions` : "How you felt afterwards"}</h2>
          <p>{answers ? "From the question at the end of each session." : "Answer the question at the end of a session and it shows up here."}</p>
          {answers > 0 && (
            <>
              <div className="split" aria-hidden="true">
                {AFTER.map(([id]) => data.after[id] > 0 && <i key={id} data-after-kind={id} style={{ flexGrow: data.after[id] }} />)}
              </div>
              <ul className="legend">
                {AFTER.map(([id, label]) => <li key={id}><i data-after-kind={id} />{label}<b>{data.after[id]}</b></li>)}
              </ul>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
