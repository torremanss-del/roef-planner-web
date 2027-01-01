"use client";
import { useEffect, useRef } from "react";
import { getPose, posePhoto } from "@/lib/data.ts";
import { clock } from "@/lib/engine.ts";
import { player } from "@/lib/player.ts";
import { logPractice, type After } from "@/lib/store.ts";
import { usePlayer, useStore } from "./hooks";
import { Icon } from "./Icon";
import { SoundButtons } from "./SoundButtons";
import { WaterNumber } from "./WaterNumber";

export function toggleFullscreen() {
  if (document.fullscreenElement) void document.exitFullscreen();
  else void document.documentElement.requestFullscreen?.().catch(() => {});
}

function closeWith(after?: After) {
  logPractice(player.get().session!.name, player.practised(), after);
  if (document.fullscreenElement) void document.exitFullscreen();
  player.close();
}

export function Player() {
  const { feeling } = useStore();
  const { session, index, left, status, small } = usePlayer();
  const box = useRef<HTMLDivElement>(null);
  const open = status !== "idle" && !small;

  // Move focus into the player when it opens, and back when it closes.
  useEffect(() => {
    if (!open) return;
    const before = document.activeElement as HTMLElement | null;
    box.current?.focus();
    return () => before?.focus();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const keys = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest("button, select")) return;
      if (e.key === " ") { e.preventDefault(); player.toggle(); }
      if (e.key === "ArrowRight") player.next();
      if (e.key === "ArrowLeft") player.back();
    };
    window.addEventListener("keydown", keys);
    return () => window.removeEventListener("keydown", keys);
  }, [open]);

  if (!session) return null;

  if (status === "done") {
    const minutes = Math.round(player.practised().reduce((s, i) => s + i.seconds, 0) / 60);
    return (
      <div className="player tone finish" data-feeling={feeling} role="dialog" aria-modal="true" aria-label="Practice complete" tabIndex={-1} ref={box}>
        <WaterNumber value={minutes} level={1} />
        <h2>{minutes === 1 ? "1 minute" : minutes + " minutes"} done. How do you feel now?</h2>
        <div className="answers">
          <button className="button" onClick={() => closeWith("better")}>Better</button>
          <button className="button" onClick={() => closeWith("same")}>The same</button>
          <button className="button" onClick={() => closeWith("worse")}>Worse</button>
        </div>
        <button className="link" onClick={() => closeWith()}>Save without answering</button>
      </div>
    );
  }

  const item = session.items[index];
  const pose = getPose(item.poseId);
  const next = session.items[index + 1];
  const running = status === "running";
  const playButton = (
    <button className="round big" onClick={player.toggle}>
      <Icon name={running ? "pause" : "play"} /><span className="sr">{running ? "Pause" : "Continue"}</span>
    </button>
  );

  if (small) {
    return (
      <div className="mini tone" data-feeling={feeling} role="region" aria-label="Session in progress">
        <button className="mini-open" onClick={() => player.shrink(false)}>
          <img src={posePhoto(pose.id)} alt="" />
          <span><b>{pose.name}</b><span className="count">{clock(left)}</span></span>
          <span className="sr">Open session</span>
        </button>
        {playButton}
      </div>
    );
  }

  return (
    <div className="player tone" data-feeling={feeling} role="dialog" aria-modal="true" aria-label={session.name} tabIndex={-1} ref={box}>
      <div className="player-top">
        <button className="round" onClick={() => player.shrink(true)} title="Keep going in the background">
          <Icon name="down" /><span className="sr">Shrink and keep going</span>
        </button>
        <p>{session.name}<span>Pose {index + 1} of {session.items.length}, <span className="count">{clock(left)}</span> left</span></p>
        <div className="tools">
          <SoundButtons tracks />
          <button className="round" onClick={toggleFullscreen} title="Full screen">
            <Icon name="full" /><span className="sr">Full screen</span>
          </button>
        </div>
      </div>
      <div className="figure">
        <WaterNumber value={clock(left)} level={1 - left / item.seconds} />
        <img key={pose.id} src={posePhoto(pose.id, true)} alt={pose.name + " pose"} />
      </div>
      <div className="player-foot">
        <div className="player-text" aria-live="polite">
          <h2>{pose.name}</h2>
          <p>{pose.cue}</p>
        </div>
        <div className="controls">
          <button className="round" onClick={player.back}><Icon name="back" /><span className="sr">Previous pose</span></button>
          {playButton}
          <button className="round" onClick={player.next}><Icon name="next" /><span className="sr">Next pose</span></button>
        </div>
        <p className="player-next">
          {next ? <>Next: {getPose(next.poseId).name}</> : "Last pose"}
          <button className="link" onClick={player.end}>End session</button>
        </p>
      </div>
      <div className="track" aria-hidden="true">
        {session.items.map((it, i) => (
          <i key={i} style={{ flexGrow: it.seconds }}>
            <b style={{ width: (i < index ? 100 : i > index ? 0 : 100 - (left / it.seconds) * 100) + "%" }} />
          </i>
        ))}
      </div>
    </div>
  );
}
