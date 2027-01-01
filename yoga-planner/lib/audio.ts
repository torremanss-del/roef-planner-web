// Music, chimes and the voice guide. The music is generated in the browser
// with the Web Audio API, so there are no audio files to license.

export const TRACKS = [
  { name: "Still water", chords: [[146.83, 220, 293.66, 369.99], [123.47, 185, 293.66, 369.99], [98, 196, 293.66, 392], [110, 220, 277.18, 440]], bells: [587.33, 739.99, 880, 1108.73], wash: 500 },
  { name: "Warm earth", chords: [[130.81, 196, 261.63, 329.63], [110, 164.81, 261.63, 329.63], [87.31, 174.61, 261.63, 349.23], [98, 196, 246.94, 392]], bells: [523.25, 659.25, 783.99, 987.77], wash: 260 },
  { name: "Night air", chords: [[110, 164.81, 246.94, 329.63], [87.31, 174.61, 261.63, 329.63], [130.81, 196, 246.94, 329.63], [98, 146.83, 246.94, 293.66]], bells: [493.88, 659.25, 739.99, 987.77], wash: 800 },
];

const BAR = 8;
const LOOP = BAR * 4;
const TAIL = 6;
const MUSIC_LEVEL = 0.5;

let ctx: AudioContext | null = null;
let musicGain: GainNode | null = null;
let source: AudioBufferSourceNode | null = null;
let wanted = false;
let request = 0;
const loops = new Map<number, Promise<AudioBuffer>>();
const audioListeners = new Set<() => void>();

function audioContext(): AudioContext {
  if (!ctx) {
    ctx = new AudioContext();
    musicGain = ctx.createGain();
    musicGain.gain.value = 0;
    musicGain.connect(ctx.destination);
  }
  if (ctx.state !== "running") void ctx.resume();
  return ctx;
}

/** Renders one loop, then folds its fading tail back onto the start so it repeats without a gap. */
async function renderLoop(index: number): Promise<AudioBuffer> {
  const track = TRACKS[index];
  const rate = 32000;
  const off = new OfflineAudioContext(2, (LOOP + TAIL) * rate, rate);
  const tone = off.createBiquadFilter();
  tone.type = "lowpass";
  tone.frequency.value = 1100;
  tone.connect(off.destination);

  track.chords.forEach((chord, bar) => {
    const at = bar * BAR;
    chord.forEach((freq, voice) => {
      for (const detune of [-5, 5]) {
        const osc = off.createOscillator();
        const gain = off.createGain();
        const pan = off.createStereoPanner();
        osc.type = voice === 0 ? "sine" : "triangle";
        osc.frequency.value = freq;
        osc.detune.value = detune;
        pan.pan.value = detune / 9;
        const level = voice === 0 ? 0.09 : 0.032;
        gain.gain.setValueAtTime(0, at);
        gain.gain.linearRampToValueAtTime(level, at + 3);
        gain.gain.setValueAtTime(level, at + BAR - 2);
        gain.gain.linearRampToValueAtTime(0, at + BAR + 3);
        osc.connect(gain).connect(pan).connect(tone);
        osc.start(at);
        osc.stop(at + BAR + 3.1);
      }
    });
    for (const [beat, step] of [[1.5, bar], [5, bar + 2]]) {
      const osc = off.createOscillator();
      const gain = off.createGain();
      osc.frequency.value = track.bells[step % track.bells.length];
      gain.gain.setValueAtTime(0, at + beat);
      gain.gain.linearRampToValueAtTime(0.035, at + beat + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + beat + 4);
      osc.connect(gain).connect(off.destination);
      osc.start(at + beat);
      osc.stop(at + beat + 4.1);
    }
  });

  const long = await off.startRendering();
  const buffer = new AudioBuffer({ numberOfChannels: 2, length: LOOP * rate, sampleRate: rate });
  for (let ch = 0; ch < 2; ch++) {
    const from = long.getChannelData(ch);
    const to = buffer.getChannelData(ch);
    to.set(from.subarray(0, LOOP * rate));
    for (let i = 0; i < TAIL * rate; i++) to[i] += from[LOOP * rate + i];
    addWash(to, track.wash, rate);
  }
  return buffer;
}

/** Soft filtered noise that swells twice per loop, like slow waves. */
function addWash(data: Float32Array, cutoff: number, rate: number) {
  const k = 1 - Math.exp((-2 * Math.PI * cutoff) / rate);
  const fade = rate; // blend the last second into the first
  const noise = new Float32Array(data.length + fade);
  let low = 0;
  for (let i = 0; i < noise.length; i++) {
    low += k * (Math.random() * 2 - 1 - low);
    noise[i] = low;
  }
  for (let i = 0; i < data.length; i++) {
    const mix = i < fade ? i / fade : 1;
    const value = noise[i] * mix + (i < fade ? noise[data.length + i] * (1 - mix) : 0);
    const swell = 0.5 - 0.5 * Math.cos((i / data.length) * Math.PI * 4);
    data[i] += value * (0.03 + 0.09 * swell);
  }
}

function fadeMusic(level: number, seconds: number) {
  if (!ctx || !musicGain) return;
  musicGain.gain.cancelScheduledValues(ctx.currentTime);
  musicGain.gain.setTargetAtTime(level, ctx.currentTime, seconds / 3);
}

export const sound = {
  playing: (): boolean => wanted,
  subscribe: (fn: () => void) => {
    audioListeners.add(fn);
    return () => void audioListeners.delete(fn);
  },
  /** Must be called from a click or tap: browsers block sound otherwise. */
  async play(index: number) {
    const mine = ++request;
    wanted = true;
    audioListeners.forEach((fn) => fn());
    const audio = audioContext();
    if (!loops.has(index)) loops.set(index, renderLoop(index));
    const buffer = await loops.get(index)!;
    if (mine !== request || !wanted) return; // stopped or changed while rendering
    source?.stop();
    source = audio.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.connect(musicGain!);
    source.start();
    fadeMusic(MUSIC_LEVEL, 2);
  },
  stop() {
    request++;
    wanted = false;
    audioListeners.forEach((fn) => fn());
    fadeMusic(0, 0.8);
    const old = source;
    source = null;
    if (old && ctx) old.stop(ctx.currentTime + 1.5);
  },
  chime(pitch = 1) {
    const audio = audioContext();
    for (const [ratio, level, length] of [[1, 0.16, 3], [2.01, 0.05, 2], [3.02, 0.02, 1.2]]) {
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      const now = audio.currentTime;
      osc.frequency.value = 440 * pitch * ratio;
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(level, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + length);
      osc.connect(gain).connect(audio.destination);
      osc.start(now);
      osc.stop(now + length);
    }
  },
  speak(text: string) {
    if (!("speechSynthesis" in window)) return;
    speechSynthesis.cancel();
    const line = new SpeechSynthesisUtterance(text);
    const voices = speechSynthesis.getVoices().filter((v) => v.lang.startsWith("en"));
    line.voice = voices.find((v) => /natural|samantha|serena|google uk english female|sonia|aria/i.test(v.name)) ?? voices[0] ?? null;
    line.lang = line.voice?.lang ?? "en-GB";
    line.rate = 0.86;
    line.pitch = 0.95;
    const lift = () => wanted && fadeMusic(MUSIC_LEVEL, 1.5);
    line.onstart = () => wanted && fadeMusic(MUSIC_LEVEL * 0.45, 0.4);
    line.onend = lift;
    line.onerror = lift;
    speechSynthesis.speak(line);
  },
  hush() {
    if ("speechSynthesis" in window) speechSynthesis.cancel();
  },
};
