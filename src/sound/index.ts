/** All the sound of the game, made in code. Every call is safe before start() and in a page without audio. */
import * as Tone from "tone";
import type { Event } from "../rules/types";
import { effect } from "./effects";
import { playStep, stepTime } from "./music";
import { makeRig, type Rig } from "./rig";
import { DRESS, type Scene } from "./tune";

let rig: Rig | null = null;
let now: Scene | null = null, n = 0, next = 0, level = 0, muted = false;
let music = 0.8, fx = 1;
const lastAt: Record<string, number> = {};
const at = () => rig!.ctx.currentTime;

function plan() { // a timer plans the notes of the next tenth of a second in audio time
  if (!rig || !now || rig.ctx.state !== "running") return;
  if (next < at()) next = at() + 0.05;
  while (next < at() + 0.12) { playStep(rig, now, n++, next, level); next += stepTime(now); }
}
function levels() {
  if (!rig) return;
  const t = at();
  rig.musicVol.gain.setTargetAtTime(music, t, 0.05);
  rig.fxVol.gain.setTargetAtTime(fx, t, 0.05);
  rig.out.gain.setTargetAtTime(muted ? 0 : 1, t, 0.02);
}
/** The music steps back as a bird comes near: down to 0.2 of itself at 1. */
export const shadeGain = (l: number) => 1 - 0.8 * l;

export const sound = {
  async start(): Promise<void> {
    try {
      if (typeof window === "undefined" || typeof AudioContext === "undefined") return;
      await Tone.start();
      if (rig) return;
      rig = makeRig();
      levels();
      setInterval(plan, 25);
      document.addEventListener("visibilitychange", () => {
        const raw = Tone.getContext().rawContext as AudioContext;
        void (document.hidden ? raw.suspend() : raw.resume());
      });
    } catch { rig = null; }
  },
  scene(name: Scene) {
    if (now === name || !(name in DRESS)) return;
    now = name; n = 0; next = 0; level = 0;
    if (rig) { rig.shade.gain.cancelScheduledValues(at()); rig.shade.gain.setTargetAtTime(1, at(), 0.1); }
  },
  danger(l: number) {
    const v = Math.max(0, Math.min(1, l || 0));
    if (v === level || (Math.abs(v - level) < 0.01 && v > 0 && v < 1)) return;
    const falling = v < level;
    level = v;
    rig?.shade.gain.setTargetAtTime(shadeGain(v), at(), falling ? 0.35 : 0.04);
  },
  event(e: Event, pan = 0) {
    if (!rig || muted) return;
    let t = at() + 0.01;
    const last = lastAt[e.k] ?? -1;
    if (e.k === "in") t = Math.max(t, last + 0.065); // ten in a row make a run
    else if (t - last < 0.05) return;                  // the same thing twice at once is one sound
    if (t - at() > 1) return;
    lastAt[e.k] = t;
    effect(rig, e, t, pan);
  },
  volume(m: number, e: number) { music = Math.max(0, Math.min(1, m)); fx = Math.max(0, Math.min(1, e)); levels(); },
  mute(on: boolean) { muted = on; levels(); },
  quiet() { now = null; level = 0; rig?.stop(); },
};
