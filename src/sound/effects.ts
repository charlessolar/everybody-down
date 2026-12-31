/** Every game event as a sound. The whistle goes past the ducking and is the loudest thing in the game. */
import type { Event } from "../rules/types";
import type { Rig } from "./rig";

export const EFFECTS = ["whistle", "clear", "in", "bird", "strike", "miss", "lost", "left", "snake", "snakein", "fled",
  "strangers", "gaveway", "outnumbered", "dig", "hole", "climb", "posted", "recalled", "learned", "together",
  "carry", "setdown", "muffled", "home", "won", "over"] as const;

export function effect(rig: Rig, e: Event, t: number, pan = 0): void {
  const T = (at: number, f: number, dur: number, gain: number, o: { to?: number; type?: OscillatorType; a?: number } = {}) =>
    rig.tone("fx", t + at, { f, dur, gain, pan, ...o });
  const N = (at: number, f: number, dur: number, gain: number, o: { to?: number; q?: number; band?: BiquadFilterType; a?: number } = {}) =>
    rig.noise("fx", t + at, { f, dur, gain, pan, ...o });
  const dip = (to: number, hold: number) => { // everything else steps back
    for (const g of [rig.duck.gain, rig.under.gain]) {
      if (to === 0.1 && g === rig.under.gain) continue;
      g.cancelScheduledValues(t); g.setTargetAtTime(to, t, 0.015); g.setTargetAtTime(1, t + hold, 0.25);
    }
  };
  switch (e.k) {
    case "whistle": { // two hard rising chirps; a youngster's is a third higher and thinner
      const young = (e.n ?? 0) > 0, up = young ? 1.26 : 1, g = young ? 0.55 : 0.85;
      dip(0.25, 0.45);
      for (const [at, lo, hi] of [[0, 1900, 3000], [0.16, 2200, 3600]] as const) {
        const v = { to: hi * up, dur: at ? 0.19 : 0.11, a: 0.006, pan, hold: true };
        for (const bus of ["top", "echo"] as const) rig.tone(bus, t + at, { ...v, f: lo * up, gain: bus === "top" ? g : g * 0.6 });
        if (!young) rig.tone("top", t + at, { ...v, f: lo * 1.012, to: hi * 1.012, gain: 0.3 });
        rig.noise("top", t + at, { f: lo * up * 1.2, to: hi * up, q: 6, dur: v.dur, gain: young ? 0.1 : 0.3, pan });
      }
      break;
    }
    case "clear": for (let i = 0; i < 6; i++) T(i * 0.075, 1700 * 0.93 ** i, 0.09, 0.13, { to: 1500 * 0.93 ** i }); break;
    case "in": { const p = 1 + (((e.n ?? 0) * 37) % 11) / 30; N(0, 380 * p, 0.09, 0.5, { band: "lowpass", a: 0.002 }); T(0, 130 * p, 0.08, 0.22, { to: 70 }); break; }
    case "bird": T(0, 2650, 0.9, 0.045, { a: 0.3, to: 2500 }); N(0, 5200, 0.9, 0.05, { q: 9, a: 0.35 }); break;
    case "strike": // wings from above, then a dull hit
      dip(0.1, 0.9);
      for (let i = 0; i < 4; i++) rig.noise("top", t + i * 0.09, { f: 2400 - i * 450, to: 500, q: 1.2, dur: 0.12, a: 0.04, gain: 0.3 + i * 0.12, pan });
      rig.tone("top", t + 0.38, { f: 110, to: 42, dur: 0.45, gain: 0.8, pan });
      rig.noise("top", t + 0.38, { f: 300, band: "lowpass", dur: 0.22, gain: 0.6, pan });
      break;
    case "miss": for (let i = 0; i < 3; i++) N(i * 0.06, 2600, 0.05, 0.25, { q: 2 });
      for (let i = 0; i < 4; i++) N(0.25 + i * 0.17, 700, 0.13, 0.28 * 0.7 ** i, { q: 1.5, a: 0.04 }); break;
    case "lost": dip(0.1, 1.6); rig.tone("top", t, { f: 130.8, dur: 1.6, gain: 0.4, type: "triangle", pan }); break;
    case "left": for (let i = 0; i < 4; i++) N(i * 0.16, 900, 0.08, 0.2 * 0.75 ** i, { band: "lowpass" }); break;
    case "snake": N(0, 6000, 0.9, 0.16, { q: 1, a: 0.1, band: "highpass" }); for (let i = 0; i < 14; i++) N(i * 0.045, 2400, 0.022, 0.28, { q: 6, a: 0.001 }); break;
    case "snakein": N(0, 4500, 0.55, 0.16, { to: 700, q: 2, a: 0.05 }); break;
    case "fled": N(0, 1200, 0.6, 0.22, { to: 5500, q: 2, a: 0.03 }); break;
    case "together": for (let i = 0; i < 9; i++) T(i * 0.085, 520 + (i % 3) * 60, 0.06, 0.06 + i * 0.022, { to: 330, type: "square" }); break;
    case "strangers": for (let i = 0; i < 3; i++) T(i * 0.2, 300, 0.14, 0.13, { to: 230, type: "sawtooth" }); break;
    case "gaveway": T(0, 420, 0.18, 0.12, { to: 250, type: "triangle" }); T(0.22, 330, 0.3, 0.09, { to: 180, type: "triangle" });
      for (let i = 0; i < 3; i++) N(0.45 + i * 0.1, 800, 0.06, 0.12, { band: "lowpass" }); break;
    case "outnumbered": T(0, 260, 0.2, 0.18, { to: 300, type: "sawtooth" }); T(0.24, 220, 0.45, 0.18, { to: 150, type: "sawtooth" }); break;
    case "dig": for (let i = 0; i < 4; i++) N(i * 0.11, 1300 + (i % 2) * 500, 0.07, 0.3, { q: 1.2 }); break;
    case "hole": N(0, 500, 0.3, 0.3, { band: "lowpass" }); T(0.05, 196, 0.3, 0.2, { to: 262, type: "triangle" }); break;
    case "climb": T(0, 300, 0.07, 0.18, { to: 420, type: "triangle" }); T(0.09, 420, 0.08, 0.18, { to: 600, type: "triangle" }); break;
    case "posted": T(0, 659, 0.12, 0.2, { type: "triangle" }); T(0.13, 880, 0.25, 0.2, { type: "triangle" }); break;
    case "recalled": T(0, 880, 0.12, 0.2, { type: "triangle" }); T(0.13, 659, 0.25, 0.2, { type: "triangle" }); break;
    case "learned": { const [a, b] = e.who === "buzzard" ? [784, 587] : [784, 1047]; T(0, a, 0.14, 0.17); T(0.16, b, 0.35, 0.17); break; }
    case "carry": T(0, 250, 0.16, 0.22, { to: 500, type: "triangle" }); N(0, 900, 0.1, 0.12); break;
    case "setdown": T(0, 500, 0.16, 0.22, { to: 250, type: "triangle" }); N(0.13, 350, 0.12, 0.3, { band: "lowpass" }); break;
    case "muffled": T(0, 700, 0.11, 0.2, { to: 950, type: "square" }); N(0, 500, 0.13, 0.25, { band: "lowpass" }); break;
    case "home": for (const [i, f] of [523, 659, 784, 1047].entries()) T(i * 0.12, f, 0.6, 0.14, { type: "triangle" }); break;
    case "won": for (const [i, f] of [392, 523, 659].entries()) T(i * 0.14, f, i === 2 ? 0.9 : 0.25, 0.22, { type: "triangle" }); break;
    case "over": T(0, 294, 0.35, 0.22, { type: "triangle" }); T(0.4, 262, 1.3, 0.22, { type: "triangle" }); break;
  }
}
