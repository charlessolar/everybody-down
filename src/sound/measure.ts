/** Renders every scene and effect offline and measures it. Run by measure.mjs through concept/sound.html. */
import * as Tone from "tone";
import { EFFECTS, effect } from "./effects";
import { shadeGain, sound } from "./index";
import { playStep, stepTime, steps } from "./music";
import { makeRig } from "./rig";
import { DRESS, type Scene } from "./tune";

const RATE = 44100, db = (x: number) => (20 * Math.log10(x + 1e-9)).toFixed(1);
function fft(re: Float64Array, im: Float64Array) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) { [re[i], re[j]] = [re[j]!, re[i]!]; [im[i], im[j]] = [im[j]!, im[i]!]; }
  }
  for (let len = 2; len <= n; len <<= 1) for (let i = 0; i < n; i += len) for (let k = 0; k < len / 2; k++) {
    const c = Math.cos((-2 * Math.PI * k) / len), s = Math.sin((-2 * Math.PI * k) / len), a = i + k, b = a + len / 2;
    const x = re[b]! * c - im[b]! * s, y = re[b]! * s + im[b]! * c;
    re[b] = re[a]! - x; im[b] = im[a]! - y; re[a] = re[a]! + x; im[a] = im[a]! + y;
  }
}
async function render(seconds: number, fill: (rig: ReturnType<typeof makeRig>) => void) {
  const buf = await Tone.Offline(() => fill(makeRig()), seconds, 2, RATE);
  const l = buf.getChannelData(0), r = buf.getChannelData(1);
  let peak = 0, first = -1, last = 0;
  for (let i = 0; i < l.length; i++) {
    const v = Math.max(Math.abs(l[i]!), Math.abs(r[i]!));
    peak = Math.max(peak, v);
    if (v > 0.003) { if (first < 0) first = i; last = i; }
  }
  let sum = 0;
  for (let i = Math.max(0, first); i <= last; i++) sum += (l[i]! ** 2 + r[i]! ** 2) / 2;
  const rms = Math.sqrt(sum / Math.max(1, last - first + 1));
  // spectrum: centre of all, and the loudest 46 ms between 1.5 and 5 kHz
  const N = 2048, re = new Float64Array(N), im = new Float64Array(N);
  let top = 0, num = 0, den = 0;
  for (let at = 0; at + N <= l.length; at += N / 2) {
    for (let i = 0; i < N; i++) { re[i] = ((l[at + i]! + r[at + i]!) / 2) * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / N)); im[i] = 0; }
    fft(re, im);
    let band = 0;
    for (let k = 1; k < N / 2; k++) {
      const f = (k * RATE) / N, p = re[k]! ** 2 + im[k]! ** 2;
      num += f * p; den += p;
      if (f >= 1500 && f <= 5000) band += p;
    }
    top = Math.max(top, Math.sqrt((2 * band) / (N * N * 0.375)));
  }
  return { peak, rms, length: first < 0 ? 0 : (last - first) / RATE, band: top, centre: den ? num / den : 0 };
}
async function scene(name: Scene, danger: number) {
  const d = DRESS[name], dt = stepTime(name), count = d.loop ? steps(name) : steps(name) + 2;
  const seconds = count * dt + (d.loop ? 0 : 4);
  let notes = 0;
  const m = await render(seconds, (rig) => {
    notes = 0;
    rig.shade.gain.value = shadeGain(danger);
    for (let n = 0; n < count; n++) notes += playStep(rig, name, n, 0.02 + n * dt, danger);
  });
  return { ...m, rate: notes / m.length };
}
/** The real door, in a live context: nothing may throw, before start() or after. */
async function smoke(): Promise<string> {
  const all = () => {
    sound.scene("day"); sound.volume(0.7, 1); sound.mute(false);
    for (const k of EFFECTS) sound.event({ k, n: 1 }, -0.5);
    for (let i = 0; i <= 60; i++) sound.danger(i / 60);
    sound.danger(0);
  };
  all(); sound.quiet();
  await sound.start();
  sound.scene("title"); all();
  await new Promise((ok) => setTimeout(ok, 800));
  const state = Tone.getContext().state;
  sound.quiet();
  return `Live smoke (every call before and after start()): no error, context ${state}.`;
}
async function run() {
  const live = await smoke();
  const rows: string[] = [], fails: string[] = [];
  const check = (ok: boolean, what: string) => { if (!ok) fails.push(what); };
  rows.push("| scene | peak dBFS | RMS dB | length s | tune notes/s | centre Hz | danger 1: RMS dB | drop dB |", "|---|---|---|---|---|---|---|---|");
  const seen: [string, number, number][] = [];
  for (const name of Object.keys(DRESS) as Scene[]) {
    const m = await scene(name, 0), x = await scene(name, 1), drop = 20 * Math.log10(m.rms / (x.rms + 1e-9));
    rows.push(`| ${name} | ${db(m.peak)} | ${db(m.rms)} | ${m.length.toFixed(1)} | ${m.rate.toFixed(2)} | ${m.centre.toFixed(0)} | ${db(x.rms)} | ${drop.toFixed(1)} |`);
    check(m.peak < 0.891 && x.peak < 0.891, `${name} peak`); check(m.rms > 0.005, `${name} silent`); check(drop >= 8, `${name} danger drop`);
    for (const [other, r, c] of seen) check(Math.abs(m.rate / r - 1) > 0.08 || Math.abs(m.centre / c - 1) > 0.08, `${name} too like ${other}`);
    seen.push([name, m.rate, m.centre]);
  }
  rows.push("", "| effect | peak dBFS | RMS dB | length s | loudest 1.5-5 kHz dB | centre Hz |", "|---|---|---|---|---|---|");
  let whistle = 0;
  for (const k of [...EFFECTS, "whistle (young)", "learned (buzzard)"]) {
    const e = k === "whistle (young)" ? { k: "whistle", n: 3 } : k === "learned (buzzard)" ? { k: "learned", who: "buzzard" } : { k, n: 0, who: "eagle" };
    const m = await render(2.6, (rig) => effect(rig, e, 0.02));
    rows.push(`| ${k} | ${db(m.peak)} | ${db(m.rms)} | ${m.length.toFixed(2)} | ${db(m.band)} | ${m.centre.toFixed(0)} |`);
    check(m.peak < 0.891, `${k} peak`); check(m.length > 0.04 && m.rms > 0.003, `${k} silent`);
    if (k === "whistle") whistle = m.band;
    else check(m.band < whistle, `${k} louder than the whistle at 1.5-5 kHz`);
  }
  const crowd = await render(3, (rig) => { for (const [i, k] of EFFECTS.entries()) effect(rig, { k, n: i }, 0.02); for (let n = 0; n < 12; n++) playStep(rig, "home", n, 0.02 + n * 0.2, 0); });
  rows.push("", `All ${EFFECTS.length} effects and music at once: peak ${db(crowd.peak)} dBFS.`);
  check(crowd.peak < 0.891, "crowd peak");
  const text = rows.join("\n") + `\n\n${live}\nChecks failed: ${fails.length ? fails.join("; ") : "none"}.\n`;
  document.getElementById("out")!.textContent = text;
  (window as unknown as { result: string }).result = text;
}
run().catch((err) => { (window as unknown as { result: string }).result = "ERROR " + (err?.stack ?? err); });
