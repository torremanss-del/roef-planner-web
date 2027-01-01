"use client";
import { TRACKS } from "@/lib/audio.ts";
import { chooseTrack, toggleMusic, toggleVoice } from "@/lib/player.ts";
import { useMusic, useStore } from "./hooks";
import { Icon } from "./Icon";

export function SoundButtons({ tracks = false }: { tracks?: boolean }) {
  const { voice, track } = useStore();
  const music = useMusic();
  return (
    <>
      <button className="round" aria-pressed={music} onClick={toggleMusic} title="Music">
        <Icon name="music" /><span className="sr">Music</span>
      </button>
      <button className="round" aria-pressed={voice} onClick={toggleVoice} title="Voice guide">
        <Icon name="voice" /><span className="sr">Voice guide</span>
      </button>
      {tracks && (
        <select className="select" aria-label="Music track" value={track} onChange={(e) => chooseTrack(Number(e.target.value))}>
          {TRACKS.map((t, i) => <option key={t.name} value={i}>{t.name}</option>)}
        </select>
      )}
    </>
  );
}
