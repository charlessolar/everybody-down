/** The wires: buses, a limiter at the end, and two kinds of one-shot voice. Works live and inside Tone.Offline. */
import * as Tone from "tone";

export interface Voice {
  f?: number; to?: number; dur: number; gain: number; a?: number; type?: OscillatorType;
  q?: number; band?: BiquadFilterType; pan?: number; hold?: boolean;
}
export type Bus = "music" | "pulse" | "fx" | "top" | "echo";
const MOST = 28; // voices at once on a bus; the oldest stops

export function makeRig() {
  const ctx = Tone.getContext();
  const out = new Tone.Gain(1).toDestination();
  // the last wall: nothing leaves above -1.4 dBFS
  const clip = new Tone.WaveShaper((x) => 0.85 * Math.tanh(x / 0.85), 2048).connect(out);
  const limit = new Tone.Limiter(-4).connect(clip);
  const musicVol = new Tone.Gain(0.8).connect(limit), fxVol = new Tone.Gain(1).connect(limit);
  const duck = new Tone.Gain(1).connect(musicVol), shade = new Tone.Gain(1).connect(duck);
  const under = new Tone.Gain(1).connect(fxVol);
  const echo = new Tone.FeedbackDelay({ delayTime: 0.13, feedback: 0.28, wet: 1 });
  const dull = new Tone.Filter(2800, "lowpass").connect(fxVol);
  echo.connect(dull);
  const echoIn = new Tone.Gain(0.22).connect(echo);
  const buses: Record<Bus, Tone.Gain> = { music: shade, pulse: duck, fx: under, top: fxVol, echo: echoIn };
  const noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const data = noiseBuf.getChannelData(0);
  for (let i = 0, s = 1; i < data.length; i++) { s = (s * 16807) % 2147483647; data[i] = s / 1073741823.5 - 1; }
  type Live = { src: AudioScheduledSourceNode; from: number; end: number };
  const live: Record<Bus, Live[]> = { music: [], pulse: [], fx: [], top: [], echo: [] };

  function play(bus: Bus, t: number, src: AudioScheduledSourceNode, v: Voice, filter?: AudioNode) {
    const g = ctx.createGain(), pan = ctx.createStereoPanner();
    const a = v.a ?? 0.004, end = t + v.dur;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(v.gain, t + a);
    if (v.hold) g.gain.setValueAtTime(v.gain, Math.max(t + a, end - 0.06));
    else g.gain.exponentialRampToValueAtTime(v.gain * 0.05 + 1e-5, Math.max(t + a + 0.001, end - 0.02));
    g.gain.linearRampToValueAtTime(0, end);
    pan.pan.value = Math.max(-1, Math.min(1, v.pan ?? 0)) * 0.8;
    if (filter) { src.connect(filter); filter.connect(g); } else src.connect(g);
    g.connect(pan);
    Tone.connect(pan, buses[bus]);
    const list = live[bus];
    // only voices that sound at the same time count: notes planned for later are no crowd
    const me = { src, from: t, end };
    const same = list.filter((o) => o.from <= t && o.end > t);
    if (same.length >= MOST) { same[0]!.src.stop(t + 0.01); same[0]!.end = t; }
    list.push(me);
    src.onended = () => { const i = list.indexOf(me); if (i >= 0) list.splice(i, 1); pan.disconnect(); };
    src.stop(end + 0.01);
  }
  return {
    ctx, out, musicVol, fxVol, duck, shade, under,
    tone(bus: Bus, t: number, v: Voice) {
      const o = ctx.createOscillator();
      o.type = v.type ?? "sine";
      o.frequency.setValueAtTime(v.f ?? 440, t);
      if (v.to) o.frequency.exponentialRampToValueAtTime(v.to, t + v.dur);
      o.start(t);
      play(bus, t, o, v);
    },
    noise(bus: Bus, t: number, v: Voice) {
      const s = ctx.createBufferSource(), f = ctx.createBiquadFilter();
      s.buffer = noiseBuf; s.loop = true;
      f.type = v.band ?? "bandpass"; f.Q.value = v.q ?? 1;
      f.frequency.setValueAtTime(v.f ?? 1000, t);
      if (v.to) f.frequency.exponentialRampToValueAtTime(v.to, t + v.dur);
      s.start(t, (t * 7.31) % 0.9);
      play(bus, t, s, v, f);
    },
    stop() { for (const list of Object.values(live)) for (const o of list.splice(0)) o.src.stop(); },
  };
}
export type Rig = ReturnType<typeof makeRig>;
