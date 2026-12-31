/** Meerkats. One rig, bent into every pose. 100 units = a grown one standing; feet at 0,0; it looks to the right. */
import { INK, beads, cut, figure, ribbon, seeded, shape, type Ctx, type FigureOptions, type Pt } from "./print";
export type MeerkatKind = "you" | "adult" | "old" | "pup" | "stranger";
export const MEERKAT_POSES = ["stand", "lookLeft", "whistle", "eat", "runA", "runB", "walkA", "walkB", "carryA", "carryB", "dive", "peek", "together", "digA", "digB", "sleep", "limp"] as const;
export type MeerkatPose = typeof MEERKAT_POSES[number];
export interface MeerkatOptions extends Omit<FigureOptions, "rim" | "rimWide"> { kind?: MeerkatKind; seed?: number; sink?: number; rim?: string | null; rimWide?: number }
type View = "side" | "three" | "front";
interface Rig { spine: Pt[]; girth: number[]; tail: Pt[]; near: Pt[][]; far: Pt[][]; head?: [number, number, number, View]; flip?: boolean; eye?: "shut"; mouth?: number; pup?: Pt; ground?: boolean; heap?: Pt; spray?: boolean; fluff?: number }

const upright: Rig = { spine: [[-3, 13], [-5, 28], [-3, 47], [0, 63], [2, 76]], girth: [10.5, 13, 10.5, 9, 7], tail: [[-9, 15], [-20, 6], [-32, 2.5], [-45, 4]],
  near: [[[-4, 17], [1, 9], [-4, 3], [8, 2]], [[2, 63], [6, 53], [12, 45], [13, 38]]], far: [[[3, 17], [7, 9], [4, 3], [14, 2]], [[6, 63], [12, 55], [17, 48], [18, 41]]], head: [3, 86, 4, "three"] };
const four = (spine: Pt[], girth: number[], tail: Pt[], head: Rig["head"], near: Pt[][], far: Pt[][], more: Partial<Rig> = {}): Rig => ({ spine, girth, tail, head, near, far, ...more });
const walk = (b: boolean, pup: boolean): Rig => four([[-24, 29], [-8, 32], [10, 31], [22, 38], [27, 44]], [10.5, 12, 10.5, 8.5, 7], [[-31, 33], [-44, 38], [-52, 52], [-49, 66], [-55, 76]], [33, 52, pup ? 6 : 0, "side"],
  b ? [[[-23, 25], [-17, 15], [-22, 6], [-14, 1.8]], [[14, 28], [12, 16], [10, 7], [16, 1.8]]] : [[[-24, 25], [-27, 15], [-37, 8], [-34, 2]], [[15, 28], [22, 17], [27, 8], [35, 2.5]]],
  b ? [[[-17, 25], [-20, 14], [-28, 8], [-24, 2]], [[18, 28], [24, 17], [26, 9], [33, 3]]] : [[[-18, 25], [-10, 15], [-13, 6], [-5, 2]], [[18, 28], [15, 16], [8, 8], [7, 2]]], pup ? { pup: [50, 47], mouth: 3 } : {});
const RIGS: Record<MeerkatPose, Rig> = {
  stand: upright, lookLeft: { ...upright, flip: true },
  whistle: { ...upright, spine: [[-5, 13], [-6, 28], [-2, 46], [4, 61], [8, 73]], head: [11, 84, 20, "side"], mouth: 9, near: [upright.near[0], [[6, 60], [9, 49], [6, 40], [3, 36]]], far: [upright.far[0], [[10, 60], [16, 51], [13, 43], [9, 39]]], tail: [[-11, 15], [-22, 12], [-33, 22], [-46, 24]] },
  eat: four([[-17, 27], [-4, 29], [9, 20], [18, 6]], [12, 12.5, 10, 7.5], [[-24, 34], [-31, 48], [-28, 64], [-34, 80]], [22, -1, -68, "side"], [[[-18, 23], [-11, 13], [-18, 5], [-8, 2]], [[7, 18], [9, 8], [15, 2]]], [[[-10, 22], [-4, 12], [-10, 4], [-1, 2]], [[12, 16], [17, 9], [24, 3]]], { ground: true, heap: [24, 0] }),
  runA: four([[-26, 25], [-8, 30], [12, 28], [25, 34]], [9.5, 11, 9, 7], [[-33, 29], [-48, 37], [-64, 36], [-80, 44]], [37, 41, 0, "side"], [[[-24, 22], [-35, 15], [-45, 11], [-54, 5]], [[17, 24], [30, 18], [41, 15], [50, 9]]], [[[-22, 21], [-30, 10], [-41, 5], [-49, 2]], [[16, 23], [27, 11], [38, 7], [46, 3]]]),
  runB: four([[-17, 22], [-7, 34], [9, 33], [20, 32]], [10.5, 12, 10, 7], [[-24, 29], [-38, 42], [-53, 43], [-66, 34]], [32, 37, -4, "side"], [[[-15, 21], [-1, 16], [2, 7], [13, 3]], [[14, 25], [9, 14], [-3, 9], [-9, 4]]], [[[-12, 21], [5, 14], [10, 7], [20, 6]], [[17, 25], [15, 13], [4, 7], [-2, 3]]]),
  walkA: walk(false, false), walkB: walk(true, false), carryA: walk(false, true), carryB: walk(true, true),
  dive: { spine: [[-9, 37], [0, 26], [7, 10], [11, -12]], girth: [11, 13, 11, 9], tail: [[-8, 43], [-12, 62], [-4, 80], [-11, 101]], near: [[[-10, 33], [-22, 34], [-28, 42], [-38, 45]]], far: [[[2, 34], [14, 40], [17, 50], [26, 54]]], ground: true },
  peek: { spine: [[0, -14], [1, 3], [3, 15]], girth: [11, 10, 8], tail: [], near: [[[-4, 6], [-9, 6], [-13, 1.5]]], far: [[[9, 6], [14, 6], [18, 1.5]]], head: [4, 25, 2, "three"], ground: true },
  together: { ...upright, spine: [[-4, 14], [-4, 30], [0, 49], [4, 66], [7, 78]], near: [[[-5, 17], [-3, 9], [-10, 3], [1, 2]], [[4, 66], [15, 68], [23, 77], [28, 89]]], far: [[[4, 17], [11, 9], [10, 3], [20, 2]], [[2, 68], [-11, 72], [-17, 83], [-19, 95]]], head: [9, 88, -3, "three"], mouth: 6, tail: [[-10, 16], [-23, 17], [-30, 34], [-25, 54], [-31, 72]], fluff: 1.9 },
  digA: four([[-19, 27], [-6, 30], [8, 25], [16, 21]], [11.5, 12, 10, 8], [[-26, 32], [-38, 30], [-48, 38], [-60, 37]], [26, 20, -32, "side"], [[[-20, 23], [-13, 13], [-20, 5], [-10, 2]], [[12, 20], [22, 15], [32, 8], [35, 3]]], [[[-12, 22], [-6, 12], [-12, 4], [-3, 2]], [[14, 18], [12, 9], [5, 4]]], { heap: [38, 0], spray: true }),
  digB: four([[-19, 29], [-6, 31], [8, 24], [16, 18]], [11.5, 12, 10, 8], [[-26, 35], [-37, 38], [-47, 48], [-59, 49]], [26, 17, -38, "side"], [[[-20, 25], [-13, 14], [-20, 5], [-10, 2]], [[12, 18], [10, 9], [1, 5], [-5, 5]]], [[[-12, 23], [-6, 12], [-12, 4], [-3, 2]], [[14, 17], [24, 12], [34, 5]]], { heap: [38, 0], spray: true }),
  sleep: { spine: [[-20, 10], [-17, 20], [-2, 25], [13, 20], [18, 12]], girth: [9, 12, 13.5, 11, 8], tail: [[-25, 9], [-18, 2.5], [-2, 2], [17, 2.5], [30, 5]], near: [[[-14, 12], [-3, 8], [4, 3]]], far: [], head: [19, 13, -12, "three"], eye: "shut" },
  limp: { spine: [[-18, -20], [-10, -7], [1, -5], [12, -13]], girth: [9.5, 11, 9.5, 7], tail: [[-22, -27], [-29, -40], [-27, -54], [-33, -66]], near: [[[-19, -23], [-16, -35], [-21, -44], [-17, -51]], [[8, -14], [7, -27], [3, -36], [5, -43]]], far: [[[-13, -22], [-9, -33], [-13, -41], [-8, -47]], [[12, -15], [14, -27], [11, -35]]], head: [17, -24, -68, "side"], eye: "shut" },
};
/** An old back bends: everything above the hip leans forward and sinks. */
const stoop = ([x, y]: Pt): Pt => y > 36 ? [x + (y - 36) * 0.42, y - (y - 36) * 0.3] : [x, y];

function head(c: Ctx, x: number, y: number, deg: number, view: View, flip: boolean, k: number, kind: MeerkatKind, eye: string, mouth: number, small: boolean): void {
  const fur = kind === "old" ? INK.furOld : kind === "stranger" ? INK.furStranger : INK.fur, dark = kind === "stranger" ? INK.indigo : INK.earth, b = small ? 1.22 : 1;
  c.save(); c.translate(x, y); if (flip) c.scale(-1, 1); c.rotate(deg * Math.PI / 180); c.scale(k, k);
  const drop = (px: number, py: number, w: number, h: number, a: number, col: string) => { c.save(); c.translate(px, py); c.rotate(a); c.fillStyle = col; c.fill(shape([[-w, 0], [-w * 0.45, h * 0.9], [w * 0.5, h * 0.8], [w, -h * 0.1], [w * 0.2, -h], [-w * 0.7, -h * 0.7]], 4)); c.restore(); };
  const look = (px: number, py: number, w: number, h: number, a: number) => {
    drop(px, py, w * b, h * b, a, dark);
    if (eye === "shut") { c.strokeStyle = INK.pale; c.lineWidth = 0.9; c.beginPath(); c.moveTo(px - w * 0.55, py); c.quadraticCurveTo(px, py - h * 0.6, px + w * 0.6, py + 0.3); c.stroke(); }
    else { c.fillStyle = INK.chalk; c.beginPath(); c.arc(px + w * 0.22, py + h * 0.28, small ? 1.35 : 1.25, 0, 7); c.fill(); }
  };
  const jaw = () => { if (!mouth) return; c.fillStyle = INK.pale; c.fill(shape([[3, -5], [11, -5 - mouth * 0.35], [16, -5 - mouth], [12, -8.5 - mouth], [3, -9.5]])); c.fillStyle = INK.earth; c.fill(shape([[6, -4], [18, -2.5], [15.5, -4.5 - mouth * 0.85], [9, -5.5 - mouth * 0.35]], 4)); };
  if (view === "front") {
    drop(-12, 3, 3.4, 4.2, 0.3, dark); drop(12, 3, 3.4, 4.2, -0.3, dark);
    const p = shape([[-12, 1], [-9.5, 9], [0, 12.5], [9.5, 9], [12, 1], [6.5, -7], [0, -11], [-6.5, -7]]); c.fillStyle = kind === "stranger" ? "#C9A6AE" : INK.pale; c.fill(p);
    c.save(); c.clip(p); c.fillStyle = fur; c.fill(shape([[-15, 5], [-7, 7.5], [0, 4], [7, 7.5], [15, 5], [12, 18], [-12, 18]])); c.restore();
    if (kind === "stranger") { c.save(); c.clip(p); c.fillStyle = dark; c.fillRect(-14, -2, 28, 8); c.restore(); }
    look(-5.4, 2, 4.6, 4.2, 0.5); look(5.4, 2, 4.6, 4.2, 2.6); drop(0, -7.4, 2.6, 2, 0, INK.earth); c.restore(); return;
  }
  const side = view === "side"; jaw();
  const p = side ? shape([[-11.5, 1], [-8.5, 9], [0, 12], [7, 9], [12, 4], [19.5, 1], [19.5, -2.6], [11, -6.2], [2, -9], [-7.5, -8]])
    : shape([[-12.5, 0], [-9.5, 9], [0, 12.8], [8.5, 10], [12.3, 3.5], [17, -1.4], [15.6, -5.6], [7, -8.8], [-3, -9.6], [-10, -6.5]]);
  c.fillStyle = kind === "stranger" ? "#C9A6AE" : INK.pale; c.fill(p);
  c.save(); c.clip(p); c.fillStyle = fur; c.fill(side ? shape([[-14, -10], [-5, -7], [-1, 1], [4, 6.5], [11, 5.2], [18, 4], [14, 16], [-14, 16]]) : shape([[-15, -9], [-8, -5], [-5, 3], [-1, 8], [5.5, 6.2], [9, 8], [14, 6], [10, 18], [-15, 18]]));
  if (kind === "stranger") { c.fillStyle = dark; c.fill(shape([[-9, 1], [2, 7.5], [14, 7], [16, 1], [6, -3], [-4, -4]])); } c.restore();
  drop(-7.2, side ? 1.5 : 2.2, 3.2, 4.6, 0.25, dark); c.fillStyle = INK.sand; c.beginPath(); c.arc(-6.8, 1.4, 1.1, 0, 7); c.fill();
  if (side) { look(6, 3.1, 5.2, 4.2, -0.3); drop(19, -0.2, 2.5, 2.2, 0, INK.earth); }
  else { c.save(); c.clip(p); look(10.9, 3.1, 3.4, 4, -0.5); c.restore(); look(1.6, 2.4, 5, 4.7, 0.35); drop(16, -2.6, 2.6, 2.1, -0.3, INK.earth); }
  if (!mouth) { c.strokeStyle = INK.earth; c.lineWidth = 0.8; c.beginPath(); c.moveTo(16, -4.4); c.quadraticCurveTo(12, -5.6, 8.5, -5); c.stroke(); }
  c.restore();
}

function body(c: Ctx, pose: MeerkatPose, kind: MeerkatKind, seed: number, small: boolean, sink = 0): void {
  const g = pose === "dive" && sink > 0.45 ? { ...RIGS.dive, near: [], far: [] } : RIGS[pose], old = kind === "old", pup = kind === "pup", rng = seeded(seed + 11), bend = (p: Pt[]) => old && !g.ground ? p.map(stoop) : p;
  const fur = old ? INK.furOld : kind === "stranger" ? INK.furStranger : INK.fur, dark = "#5A2A40", fat = pup ? 1.22 : old ? 0.94 : 1, thick = small ? 1.18 : 1;
  const leg = (p: Pt[], hind: boolean, col: string) => { c.fillStyle = col; c.fill(ribbon(bend(p), (hind ? [8, 5.6, 3.3, 2.5] : [5, 3.7, 3, 2.3]).map((w) => w * thick * (pup ? 1.15 : 1)))); const q = bend(p), a = q[q.length - 1], b = q[q.length - 2], s = new Path2D(); for (let i = -1; i < 2; i++) cut(s, a[0] + i * 1.1, a[1] - 0.6, 5.5, 1.5, Math.atan2(a[1] - b[1], a[0] - b[0]) + i * 0.3, 0.4); c.fillStyle = INK.earth; c.fill(s); };
  let tail = g.tail;
  if (tail.length && kind === "stranger" && !["sleep", "limp", "dive", "peek"].includes(pose)) { const [x, y] = tail[0]; tail = [[x + 3, y - 1], [x - 5, y + 9], [x - 6, y + 34], [x - 6, y + 66]]; }
  if (tail.length) {
    const f = g.fluff ?? 1, w = (kind === "stranger" ? [4, 3.4, 3, 1.8] : [5, 3.7 * f, 3 * f, 2.2 * f, 1.4]).map((v) => v * thick), b = beads(tail, w, 6);
    c.fillStyle = fur; c.fill(ribbon(tail, w, 6)); const tip = b.filter((q) => q.t > 0.72); c.fillStyle = INK.earth; c.fill(ribbon(tip.map((q) => [q.x, q.y] as Pt), tip.map((q) => q.w * 1.12), 1));
    if (f > 1) { const s = new Path2D(); for (const q of b) for (const e of [-1, 1]) cut(s, q.x + q.nx * q.w * e, q.y + q.ny * q.w * e, 9, 2.4, Math.atan2(q.ny * e, q.nx * e) + e * 0.5, 0.3); c.fillStyle = fur; c.fill(s); }
    if (!small) { const s = new Path2D(); b.forEach((q, i) => { if (i % 3 === 1 && q.t < 0.7) cut(s, q.x + q.nx * q.w * 0.35, q.y + q.ny * q.w * 0.35, 6, 1.1, Math.atan2(q.nx, -q.ny) + Math.PI, 0.3); }); c.fillStyle = INK.sand; c.fill(s); }
  }
  g.far.forEach((p, i) => leg(p, i === 0 && !!g.head || pose === "dive", dark));
  const spine = bend(g.spine), girth = g.girth.map((w) => w * fat * (small ? 1.06 : 1)), trunk = ribbon(spine, girth, 6), b = beads(spine, girth, 9);
  c.fillStyle = fur; c.fill(trunk); c.save(); c.clip(trunk);
  // The pale front; on the lookout it is the straw blaze, wide enough to find in a crowd.
  const you = kind === "you", four = !["stand", "lookLeft", "whistle", "together", "peek"].includes(pose), off = you ? (four ? 0.72 : 0.42) : 0.78, wide = you ? 0.8 : 0.62;
  c.fillStyle = pose === "dive" ? fur : you ? INK.straw : kind === "stranger" ? "#A98795" : INK.pale; // from behind, in a dive, there is only fur
  c.fill(ribbon(b.map((q) => [q.x - q.nx * q.w * off, q.y - q.ny * q.w * off] as Pt), b.map((q) => q.w * wide * (0.45 + 0.75 * Math.sin(Math.PI * Math.min(1, q.t * (you ? 0.85 : 0.9) + 0.1)))), 1));
  // Bars across the back, as the animal really has them, and thin light cuts that run with the form.
  const bars = new Path2D(), hair = new Path2D(), step = small ? 9 : 4;
  b.forEach((q, i) => { const across = Math.atan2(-q.ny, -q.nx), along = Math.atan2(-q.nx, q.ny);
    if (i % step === 2 && q.t < 0.74) cut(bars, q.x + q.nx * q.w * 0.42, q.y + q.ny * q.w * 0.42, q.w * 1.25, small ? 3.4 : 2.7, across + 0.18, 0.25);
    if (!small && i % 2 === 0) { const e = 0.86 - rng() * 0.5; cut(hair, q.x + q.nx * q.w * e, q.y + q.ny * q.w * e, 5 + rng() * 4, 1.15, along + (rng() - 0.5) * 0.2, 0.35); const f = -0.35 - rng() * 0.2; if (i % 4 === 0) cut(hair, q.x + q.nx * q.w * f, q.y + q.ny * q.w * f, 5, 1, along, 0.35); } });
  c.fillStyle = kind === "stranger" ? "#2F1B33" : dark; c.fill(bars); c.fillStyle = old ? INK.bone : INK.sand; c.fill(hair); c.restore();
  if (g.spray) { const s = new Path2D(); for (let i = 0; i < 16; i++) { const a = 2.45 + rng() * 0.6, r = 22 + rng() * 38; cut(s, -6 + Math.cos(a) * r, 4 + Math.sin(a) * r * 0.9, 4 + rng() * 4, 2.2, a, 0.5); } c.fillStyle = INK.sand; c.fill(s); }
  g.near.forEach((p, i) => leg(p, i === 0 && !!g.head && pose !== "peek" || pose === "dive", fur));
  if (g.pup) { const [x, y] = g.pup; // Pim: held by the scruff, all paws in the air
    c.fillStyle = dark; c.fill(ribbon([[x + 4, y - 26], [x + 11, y - 29], [x + 13, y - 24]], [2.6, 2, 1.4])); c.fillStyle = INK.fur; c.fill(ribbon([[x - 1, y - 24], [x - 7, y - 32], [x - 4, y - 40]], [2, 1.7, 1]));
    c.fillStyle = INK.fur; const t: Pt[] = [[x - 1, y + 1], [x + 1, y - 9], [x + 2, y - 20], [x + 1, y - 26]]; c.fill(ribbon(t, [4.5, 6.8, 7.8, 5.2])); c.fillStyle = INK.pale; c.fill(ribbon([[x + 5, y - 8], [x + 6, y - 17], [x + 4, y - 24]], [2.2, 4, 2.5]));
    c.fillStyle = INK.fur; c.fill(ribbon([[x + 4, y - 9], [x + 10, y - 13], [x + 13, y - 9]], [2.6, 2.1, 1.5])); c.fill(ribbon([[x + 2, y - 24], [x + 6, y - 31], [x + 11, y - 31]], [3.2, 2.4, 1.5]));
    head(c, x + 7, y + 1, -10, "three", false, 0.8, "pup", "", 0, small); }
  if (g.head) { const [hx0, hy0, a, v] = g.head, [hx, hy] = old ? (g.ground ? [hx0, hy0] : stoop([hx0, hy0])) : [hx0, hy0], k = (pup ? 1.5 : 1) * (small ? 1.16 : 1.06);
    if (old && pose !== "eat") { const s = new Path2D(), n = spine[spine.length - 1]; for (let i = 0; i < 15; i++) { const q = i / 15 * 6.28; cut(s, n[0] + Math.cos(q) * 8, n[1] + 1 + Math.sin(q) * 6.5, 15, 5, q, 0.35); } c.fillStyle = INK.chalk; c.fill(s); }
    head(c, hx, hy + (pup ? 5 : 0), a - (old ? 9 : 0), v, !!g.flip, k, kind, g.eye ?? "", g.mouth ?? 0, small); }
  if (g.heap) { const [x] = g.heap; c.fillStyle = INK.sand; c.fill(shape([[x - 17, -3], [x - 9, 4.5], [x, 8], [x + 9, 4], [x + 17, -3]])); }
}
/** Draws a meerkat with its feet at 0,0. `size` is the height in px of a grown one standing. */
export function meerkat(ctx: Ctx, size: number, pose: MeerkatPose, o: MeerkatOptions = {}): void {
  const kind = o.kind ?? "adult", k = size / 100 * (kind === "pup" ? 0.56 : kind === "old" ? 0.95 : 1), g = RIGS[pose], small = size * Math.hypot(ctx.getTransform().a, ctx.getTransform().b) < 62, sink = (o.sink ?? 0) * 60;
  const rim = o.rim === null ? undefined : o.rim ?? (kind === "you" ? INK.chalk : undefined);
  figure(ctx, k, [-90, g.ground ? 0 : -74, 90, 118], (c) => { if (g.ground) { c.beginPath(); c.rect(-200, 0, 400, 300); c.clip(); } c.translate(0, -sink); body(c, pose, kind, o.seed ?? 1, small, o.sink); },
    { light: -1 as const, shade: INK.shade, shadeDepth: 4.5, off: Math.max(0.5, size / 110), rimWide: Math.max(1.2, size / 60), ...o, rim });
}
