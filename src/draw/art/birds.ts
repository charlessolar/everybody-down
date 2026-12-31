/** What comes from the sky. 100 units = the span of the wings; the body is at 0,0. */
import { INK, cut, figure, ribbon, seeded, shape, type Ctx, type FigureOptions, type Pt } from "./print";
export type BirdPose = "speck" | "eagle" | "eagleDive" | "eagleRise" | "buzzard";
export interface BirdOptions extends FigureOptions { seed?: number }
const mix = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
/** A wing: an arm bent at the wrist, long hand feathers fanned from the wrist, short ones hung along the arm. */
function wing(c: Ctx, S: Pt, W: Pt, T: Pt, M: Pt, R: Pt, o: { n: number; w: number; ink: string; line: string; arm: number; gap?: number[]; seed: number }): void {
  const r = seeded(o.seed), feather = (a: Pt, b: Pt, w: number) => {
    const d = Math.atan2(b[1] - a[1], b[0] - a[0]), m = mix(a, b, 0.55), p = ribbon([a, m, b], [w, w * 1.05, w * 0.12], 5); c.fillStyle = o.ink; c.fill(p); c.strokeStyle = o.line; c.lineWidth = 0.42; c.stroke(p);
    const s = new Path2D(); for (let i = 0; i < 4; i++) { const q = mix(a, b, 0.42 + i * 0.14); cut(s, q[0] + (r() - 0.5) * w, q[1] + (r() - 0.5) * w, 5, 0.7, d + 0.35, 0.3); } c.fillStyle = o.line; c.fill(s); };
  for (let i = o.n; i >= 0; i--) { const t = i / o.n; feather(mix(W, S, t), mix(M, R, t), o.w * 1.15); }
  for (let i = o.n; i >= 0; i--) { if (o.gap?.includes(i)) continue; const t = i / o.n, e = mix(T, M, t), bow = Math.sin(t * Math.PI) * 0.1; feather(W, [e[0] + (e[0] - W[0]) * bow, e[1] + (e[1] - W[1]) * bow], o.w); }
  c.fillStyle = o.ink; c.fill(ribbon([S, mix(S, W, 0.5), W, mix(W, T, 0.28)], [o.arm, o.arm * 0.95, o.arm * 0.8, o.arm * 0.2]));
  const s = new Path2D(); for (let j = 0; j < 3; j++) for (let i = 0; i < 9; i++) { const q = mix(mix(S, W, (i + 0.5 * (j % 2)) / 9), mix(R, M, i / 9), 0.02 + j * 0.13); cut(s, q[0], q[1], 4.4, 1.3, Math.atan2(R[1] - S[1], R[0] - S[0]), 0.3); } c.fillStyle = o.line; c.fill(s);
}
function claw(c: Ctx, a: Pt, b: Pt, k: number, ink: string): void {
  c.fillStyle = ink; c.fill(ribbon([a, mix(a, b, 0.55), b], [5.2 * k, 3.6 * k, 1.7 * k])); const d = Math.atan2(b[1] - a[1], b[0] - a[0]);
  for (const s of [-0.75, -0.15, 0.5, 2.5]) { const e = d + s, l = (s > 2 ? 5 : 9.5) * k, m: Pt = [b[0] + Math.cos(e) * l * 0.65, b[1] + Math.sin(e) * l * 0.65], q = e - 0.95;
    c.fillStyle = INK.straw; c.fill(ribbon([b, m], [1.5 * k, 1.25 * k], 2)); c.fillStyle = INK.earth; c.fill(ribbon([m, [m[0] + Math.cos(e - 0.2) * 3.2 * k, m[1] + Math.sin(e - 0.2) * 3.2 * k], [m[0] + Math.cos(q) * 6.6 * k, m[1] + Math.sin(q) * 6.6 * k]], [1.3 * k, 0.95 * k, 0.1], 4)); }
}
function eagleHead(c: Ctx, x: number, y: number, a: number, k: number, ink: string, line: string): void {
  c.save(); c.translate(x, y); c.rotate(a); c.scale(k, k);
  c.fillStyle = INK.straw; c.fill(shape([[4, 3.2], [9, 2.8], [11.6, -0.6], [10.8, -4.4], [9.2, -1.6], [4, -2.2]], 4)); c.fillStyle = INK.earth; c.fill(shape([[8.4, 2.6], [11.6, -0.4], [10.8, -4.6], [9.2, -1.4]], 4));
  c.fillStyle = ink; c.fill(shape([[-9, 4], [-2, 5], [4, 4], [6.4, 1.4], [4.6, -2.6], [-2, -5], [-9, -5]])); const s = new Path2D(); for (let i = 0; i < 7; i++) cut(s, -7 + i * 1.3, 2.6 - (i % 3) * 2.8, 4.4, 1, Math.PI + 0.1, 0.3); c.fillStyle = line; c.fill(s);
  c.fillStyle = INK.straw; c.beginPath(); c.arc(3, 1.2, 1.35, 0, 7); c.fill(); c.fillStyle = INK.earth; c.beginPath(); c.arc(3.3, 1.1, 0.65, 0, 7); c.fill(); c.strokeStyle = INK.earth; c.lineWidth = 0.9; c.beginPath(); c.moveTo(0.8, 3); c.lineTo(5.4, 2); c.stroke(); c.restore();
}
export function bird(ctx: Ctx, size: number, pose: BirdPose, o: BirdOptions = {}): void {
  const seed = o.seed ?? 5;
  if (pose === "speck") { figure(ctx, size / 100, [-60, -30, 60, 40], (c) => { c.fillStyle = INK.earth; c.fill(shape([[-50, 6], [-24, 22], [0, 6], [24, 22], [50, 6], [22, 8], [4, -12], [-4, -12], [-22, 8]], 3)); }, { ...o, rim: undefined, light: undefined }); return; }
  const buzz = pose === "buzzard", ink = buzz ? "#5B3350" : INK.indigo, line = buzz ? "#B98A94" : "#9DB4CE", deep = buzz ? INK.earth : "#1E3560";
  figure(ctx, size / 100, [-75, -60, 75, 90], (c) => {
    if (pose === "eagleDive") { // it comes from the upper left and falls to the lower right, feet first
      wing(c, [6, 4], [27, 34], [4, 78], [-6, 50], [-9, 14], { n: 8, w: 2.4, ink: deep, line, arm: 5, seed });
      for (let i = 0; i < 6; i++) { const t = i / 5, e: Pt = [-46 + t * 13, 12 + t * 21]; const p = ribbon([[-15, 7], mix([-15, 7], e, 0.6), e], [2.4, 3.2, 2.2]); c.fillStyle = i % 2 ? deep : ink; c.fill(p); c.strokeStyle = line; c.lineWidth = 0.4; c.stroke(p); }
      claw(c, [6, -6], [31, -24], 1, deep); 
      c.fillStyle = ink; c.fill(ribbon([[-20, 9], [-6, 5], [9, 0], [20, -3]], [5.5, 10, 9.5, 6])); const s = new Path2D(), r = seeded(seed); for (let i = 0; i < 26; i++) { const t = i / 26; cut(s, -16 + t * 34, 3 - t * 8 + (r() - 0.5) * 9, 4.4, 1.4, 2.8, 0.3); } c.fillStyle = line; c.fill(s);
      wing(c, [1, 4], [-9, 39], [-70, 60], [-52, 32], [-21, 9], { n: 9, w: 2.6, ink, line, arm: 5.6, seed: seed + 1 });
      claw(c, [2, -5], [22, -32], 1.12, ink); eagleHead(c, 25, -5.5, -0.42, 0.96, ink, line); return;
    }
    const e = pose === "eagleRise" ? 22 : 0;
    for (let i = 0; i < 6; i++) { const t = i / 5 - 0.5, q: Pt = [t * (buzz ? 22 : 11), buzz ? -17 : -23]; const p = ribbon([[0, -4], q], [2.6, buzz ? 2.4 : 2]); c.fillStyle = deep; c.fill(p); c.strokeStyle = line; c.lineWidth = 0.4; c.stroke(p); }
    for (const d of [-1, 1]) { c.save(); c.scale(d, 1);
      if (buzz) wing(c, [3, 1], [23, 13], [54, 27], [35, -13], [6, -11], { n: 6, w: 2.7, ink, line, arm: 4.6, gap: [3], seed: seed + d }); else wing(c, [3, 1], [21, 15 + e], [55, -3 + e * 1.4], [28, -3 + e * 0.5], [6, -8], { n: 7, w: 1.9, ink, line, arm: 3.6, seed: seed + d }); c.restore(); }
    c.fillStyle = ink; c.fill(ribbon([[0, -9], [0, 0], [0, 7]], [3.4, 5.6, 3.6])); const s = new Path2D(); for (let i = 0; i < 9; i++) cut(s, (i % 3 - 1) * 2.6, 4 - Math.floor(i / 3) * 4, 3.4, 1.1, -1.57, 0.3); c.fillStyle = line; c.fill(s);
    eagleHead(c, 1.4, 8.5, -0.5, buzz ? 0.55 : 0.68, ink, line);
    if (!buzz) { claw(c, [-2.5, -6], [-4, -14], 0.42, ink); claw(c, [2.5, -6], [4.5, -14], 0.42, ink); }
  }, { light: undefined, ...o });
}
