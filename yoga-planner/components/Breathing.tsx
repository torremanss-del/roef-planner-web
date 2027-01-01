"use client";
import { useEffect, useRef, useState } from "react";
import { BREATHS } from "@/lib/data.ts";
import { sound } from "@/lib/audio.ts";
import { useStore } from "./hooks";
import { Icon } from "./Icon";

export function Breathing() {
  const { voice } = useStore();
  const [kind, setKind] = useState(0);
  const [running, setRunning] = useState(false);
  const [second, setSecond] = useState(0);
  const [full, setFull] = useState(false);
  const box = useRef<HTMLElement>(null);

  const { steps } = BREATHS[kind];
  const length = steps.reduce((s, [, n]) => s + n, 0);
  let at = second % length;
  let step = 0;
  while (at >= steps[step][1]) at -= steps[step++][1];
  const [label, count] = steps[step];

  useEffect(() => {
    if (!running) return;
    const started = Date.now();
    const timer = setInterval(() => setSecond(Math.floor((Date.now() - started) / 1000)), 200);
    return () => {
      clearInterval(timer);
      sound.hush();
    };
  }, [running]);

  useEffect(() => {
    if (running && voice) sound.speak(label);
  }, [running, voice, label, step]);

  useEffect(() => {
    const sync = () => !document.fullscreenElement && setFull(false);
    const key = (e: KeyboardEvent) => e.key === "Escape" && setFull(false);
    document.addEventListener("fullscreenchange", sync);
    window.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("fullscreenchange", sync);
      window.removeEventListener("keydown", key);
    };
  }, []);

  function toggleFull() {
    if (full && document.fullscreenElement) void document.exitFullscreen();
    // Phones without full screen support still get the page-filling version.
    else if (!full) void box.current?.requestFullscreen?.().catch(() => {});
    setFull(!full);
  }

  // Lungs full after "in" and during the hold that follows it.
  const open = running && (label === "Breathe in" || (label === "Hold" && steps[step - 1]?.[0] === "Breathe in"));

  return (
    <section className={"breath" + (full ? " is-full" : "")} ref={box} aria-labelledby="breath-title">
      <div className="breath-text">
        <h2 id="breath-title">Just breathe</h2>
        <p>No mat, no time? Follow the circle for a few rounds.</p>
        <div className="chips" role="group" aria-label="Breathing rhythm">
          {BREATHS.map((b, i) => (
            <button key={b.id} className="chip" aria-pressed={i === kind} onClick={() => { setKind(i); setSecond(0); setRunning(false); }}>
              {b.label}
            </button>
          ))}
        </div>
        <p className="note">{BREATHS[kind].note}</p>
        <div className="row">
          <button className="button" onClick={() => { setSecond(0); setRunning(!running); }}>
            <Icon name={running ? "pause" : "play"} />{running ? "Stop" : "Start breathing"}
          </button>
          <button className="round" onClick={toggleFull} title="Full screen">
            <Icon name={full ? "close" : "full"} /><span className="sr">{full ? "Leave full screen" : "Full screen"}</span>
          </button>
        </div>
      </div>
      <div className="lung" data-open={open}>
        <i style={{ transitionDuration: (running ? count : 1) + "s" }} />
        <p><b>{running ? label : "Ready"}</b>{running && <span>{count - at}</span>}</p>
        <p className="note">{running ? "Round " + (Math.floor(second / length) + 1) : ""}</p>
      </div>
    </section>
  );
}
