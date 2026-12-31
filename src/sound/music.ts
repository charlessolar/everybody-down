/** Plays one eighth of a scene. The same code runs live and in the measuring page. */
import * as Tone from "tone";
import type { Rig } from "./rig";
import { DRESS, SCALE, TUNE, type Scene } from "./tune";

export const stepTime = (s: Scene) => 30 / DRESS[s].bpm;
export const steps = (s: Scene) => DRESS[s].bars.length * 8;
const hz = (note: string) => Tone.Frequency(note).toFrequency();
/** A note moved up the five-note ladder by `by` rungs. The odd note counts as A. */
function climb(note: string, by: number) {
  const name = note.slice(0, -1), at = SCALE.indexOf(name), i = (at < 0 ? 4 : at) + by;
  return SCALE[((i % 5) + 5) % 5] + (Number(note.slice(-1)) + Math.floor(i / 5));
}
/** A thumb piano: a short wooden pluck with a slightly buzzing tongue. */
function pluck(rig: Rig, t: number, f: number, gain: number, dur = 0.55) {
  rig.tone("music", t, { f, dur, gain, type: "triangle" });
  rig.tone("music", t, { f: f * 5.4, dur: 0.07, gain: gain * 0.22 });
  rig.tone("music", t, { f: f * 1.006, dur: dur * 0.35, gain: gain * 0.12, type: "sawtooth" });
  rig.noise("music", t, { f: 1800, q: 2, dur: 0.02, gain: gain * 0.35, a: 0.001 });
}
const skin = (rig: Rig, t: number, gain: number) => {
  rig.tone("music", t, { f: 150, to: 70, dur: 0.2, gain });
  rig.noise("music", t, { f: 600, band: "lowpass", dur: 0.06, gain: gain * 0.5 });
};

/** `n` counts eighths from the start of the scene. Returns the tune notes it started. */
export function playStep(rig: Rig, scene: Scene, n: number, t: number, danger: number): number {
  const d = DRESS[scene], len = steps(scene);
  if (danger > 0.02 && n % 4 === 0) { // the low pulse: strongest before the last moment, then nearly gone
    const g = 0.5 * danger * (1.08 - danger);
    rig.tone("pulse", t, { f: 72, to: 48, dur: 0.28, gain: g, a: 0.012 });
  }
  if (!d.loop && n >= len) return 0;
  const bar = d.bars[Math.floor((n % len) / 8)]!, i = n % 8, lv = d.level;
  if (scene === "lost" && n >= 11) { // breaks off, and falls by one step
    if (n === 14) pluck(rig, t, hz("D4"), 0.3, 1.2);
    if (n === 17) pluck(rig, t, hz("C4"), 0.3, 2.8);
    return n === 14 || n === 17 ? 1 : 0;
  }
  if (d.drum.includes(i) && danger < 0.5) skin(rig, t, (i ? 0.2 : 0.3) * lv);
  if (d.shaker.includes(i) && danger < 0.3) rig.noise("music", t, { f: 6500, q: 0.8, a: 0.02, dur: 0.09, gain: (i % 2 ? 0.07 : 0.11) * lv, pan: 0.3 });
  if (d.bass && i === 0 && danger < 0.6) pluck(rig, t, hz(["C3", "G2", "A2", "G2"][bar % 4]!), 0.2 * lv, 0.9);
  if (scene === "night" && i === 0 && bar % 2 === 0) rig.noise("music", t, { f: 420, to: 260, q: 0.7, a: 1.4, dur: 3.8, gain: 0.09 });
  if (scene === "drought" && (i === 3 || i === 6)) rig.noise("music", t, { f: 3200, q: 8, dur: 0.02, gain: 0.3, a: 0.001, pan: i === 3 ? -0.5 : 0.5 });
  if ((scene === "won" || scene === "home") && n === len - 8) // the long last note
    for (const [k, note] of ["C3", "G3", "E4", "C5"].entries()) rig.tone("music", t + k * 0.03, { f: hz(note), type: "triangle", dur: scene === "home" ? 4.5 : 2.6, gain: 0.13, a: 0.02 });
  let note = TUNE[bar]![i]!;
  if (note === "-") return 0;
  if (scene === "drought" && (i + bar) % 3 === 1) return 0;          // missing notes
  if (scene === "day" && (bar === 2 || bar === 3)) { if (i % 4) return 0; note = climb(note, -5); } // in parts
  if (scene === "night" && i % 2) return 0;
  if (danger > 0.45 && i % 4) return 0;                             // the tune thins out
  if (danger > 0.8 && i) return 0;
  if (scene === "trek") note = climb(note, Math.floor((n % len) / 8)); // rises bar by bar
  if (d.octave) note = climb(note, d.octave * 5);
  pluck(rig, t, hz(note), 0.34 * lv, scene === "title" || scene === "night" ? 1 : 0.55);
  if (scene === "home" && danger < 0.3) pluck(rig, t + 0.01, hz(climb(note, 5)), 0.12, 0.7); // all voices: the octave too
  if (d.second && i % 2 === 0) pluck(rig, t + 0.02, hz(climb(note, 2)), 0.15 * lv, 0.45);
  return 1;
}
