/** The land, above and below the line. y points down as on the canvas; 0,0 is the foot of the thing on the ground line. */
import { INK, beads, cut, field, figure, poly, ribbon, seeded, shape, type Ctx, type Pt, type Scheme } from "./print";

/** The empty sky: paper, with wide flat cuts where the gouge cleared the block, bending round the sun. */
export function sky(c: Ctx, w: number, h: number, s: Scheme, seed: number, sun?: { x: number; y: number; r: number }): void {
  const r = seeded(seed), bold = s.cut === "bold"; c.fillStyle = s.sky; c.fillRect(0, 0, w, h);
  field(c, 0, 0, w, h, bold ? 150 : 210, bold ? 21 : 27, r, s.skyCut, (x, y, q) => {
    if (q < 0.18) return null; let angle = Math.sin(x * 0.0016 + y * 0.002) * 0.07; const len = (bold ? 170 : 150) * (0.5 + q);
    if (sun) { const dx = x - sun.x, dy = y - sun.y, d = Math.hypot(dx, dy); if (d < sun.r * 1.12) return null; if (bold && d < sun.r * 3.4) return { len: sun.r * 0.55 * (0.6 + q), wide: 9, angle: Math.atan2(dy, dx) }; angle += 0; }
    return { len, wide: (bold ? 8 : 5) * (0.5 + q), angle }; });
  if (sun) { c.fillStyle = s.sun; c.beginPath(); for (let i = 0; i <= 90; i++) { const a = i / 90 * Math.PI * 2, q = sun.r * (1 + (r() - 0.5) * 0.012); c.lineTo(sun.x + Math.cos(a) * q, sun.y + Math.sin(a) * q); } c.fill();
    c.save(); c.beginPath(); c.arc(sun.x, sun.y, sun.r * 0.97, 0, 7); c.clip(); field(c, sun.x - sun.r, sun.y - sun.r, sun.r * 2, sun.r * 2, sun.r * 0.5, sun.r * 0.13, r, "#FBEBB4", (_x, _y, q) => q < 0.35 ? null : { len: sun.r * 0.5 * (0.5 + q), wide: sun.r * 0.03, angle: 0 }); c.restore(); }
}
/** One layer of long dunes, base at y = 0 and filled down to `deep`. Each has a lit back and a steep shaded side with one curling crest. */
export function dunes(c: Ctx, w: number, h: number, s: Scheme, layer: "far" | "mid" | "near", seed: number, deep = 40): void {
  const r = seeded(seed), lit = s[layer], shade = s[`${layer}Shade` as "farShade"], side = s.light || -1, n = Math.max(2, Math.round(w / (h * 5.2))), step = w / n;
  c.fillStyle = lit; c.fillRect(0, -h * 0.16, w, deep + h * 0.16);
  const humps = Array.from({ length: n + 2 }, (_, i) => ({ x: (i - 0.5) * step + (r() - 0.5) * step * 0.5, t: h * (0.45 + r() * 0.55), l: step * (0.75 + r() * 0.35) })).sort((a, b) => b.t - a.t);
  for (const d of humps) {
    const X = (u: number) => d.x + u * d.l * -side, top: Pt = [X(0.12), -d.t];
    const back: Pt[] = [[X(-1.1), 0], [X(-0.7), -d.t * 0.16], [X(-0.3), -d.t * 0.62], [X(-0.02), -d.t * 0.97], top], slip: Pt[] = [top, [X(0.26), -d.t * 0.8], [X(0.44), -d.t * 0.42], [X(0.72), -d.t * 0.13], [X(1.1), 0]];
    const crest: Pt[] = [top, [X(0.05), -d.t * 0.76], [X(0.16), -d.t * 0.5], [X(0.02), -d.t * 0.24], [X(0.1), 0]];
    const line = (p: Pt[]): Pt[] => beads(p, [1], 7).map((b) => [b.x, b.y]);
    const hill = poly([...line(back), ...line(slip), [X(1.1), deep], [X(-1.1), deep]]); c.fillStyle = lit; c.fill(hill);
    c.save(); c.clip(hill); c.fillStyle = shade; c.fill(poly([...line(crest).reverse(), ...line(slip), [X(1.1), deep], [X(0.1), deep]]));
    const many = layer === "far" ? 5 : 8; // cuts lie along the fall of the sand: long on the lit back, short bites eating into the shade along the crest
    const marks = new Path2D(); for (let i = 0; i < many; i++) for (let j = 0; j < 5; j++) { const u = -0.85 + (j + r() * 0.8) * 0.18, v = (i + 0.7 + r() * 0.5) / many, y = -d.t * (0.16 + 0.84 * Math.exp(-((u + 0.02) ** 2) * 6)) * (1 - v); cut(marks, X(u), y, d.l * 0.17 * (0.6 + r() * 0.8), h * 0.02 + 1, side * Math.atan(d.t / d.l * 0.9 * (1 - v))); }
    c.fillStyle = shade; c.globalAlpha = 0.6; c.fill(marks); c.globalAlpha = 1;
    const bites = new Path2D(), k = line(crest); for (let i = 1; i < k.length - 1; i += 1) { const l = d.l * 0.13 * (0.6 + r() * 0.7); cut(bites, k[i][0] - side * l * 0.36, k[i][1] + l * 0.12, l, h * 0.022 + 1.2, side > 0 ? Math.PI - 0.32 : 0.32, 0.15); } c.fillStyle = lit; c.fill(bites); c.restore();
  }
}
/** The cut open ground: a slab of sand on dark earth, with stones, bones and roots. The line on top is flat, because feet stand on it. */
export function ground(c: Ctx, w: number, deep: number, s: Scheme, seed: number, o: { slab?: number; avoid?: (x: number, y: number) => boolean; scale?: number } = {}): void {
  const r = seeded(seed), k = o.scale ?? 1, slab = o.slab ?? deep * 0.17, under = (x: number) => slab * (1 + Math.sin(x * 0.006 / k + seed) * 0.2 + Math.sin(x * 0.021 / k) * 0.09), free = o.avoid ?? (() => false), bold = s.cut === "bold";
  c.fillStyle = s.earth; c.fillRect(0, 0, w, deep);
  const edge: Pt[] = []; for (let x = -10; x <= w + 20; x += 16 * k) edge.push([x, under(x) + (r() - 0.5) * 5 * k]);
  // earth: broken level layers, cuts longer and fewer with depth
  field(c, 0, slab * 1.35, w, deep, 74 * k, 17 * k, r, s.earthCut, (x, y, q) => q < 0.3 + 0.4 * (y / deep) || free(x, y) ? null : { len: (24 + 60 * q) * k, wide: (bold ? 4 : 2.6) * k * (0.5 + q), angle: Math.sin(x * 0.004 / k + y * 0.01 / k) * 0.16 });
  for (let i = 0; i < w * deep / (70000 * k * k); i++) { const x = r() * w, y = slab * 1.7 + r() * (deep - slab * 1.9); if (free(x, y) || free(x + 24 * k, y) || free(x - 24 * k, y)) continue; c.save(); c.translate(x, y); buried(c, (18 + r() * 24) * k, r() < 0.72 ? "stone" : "bone", s, i + seed); c.restore(); }
  c.fillStyle = s.sand; c.fill(poly([[-10, 0], ...edge.map((p) => p).reverse().reverse(), [w + 20, 0]]));
  c.save(); c.beginPath(); c.moveTo(-10, 0); edge.forEach((p) => c.lineTo(p[0], p[1])); c.lineTo(w + 20, 0); c.clip();
  field(c, 0, slab * 0.2, w, slab * 1.2, 64 * k, 12 * k, r, s.sandCut, (x, _y, q) => q < 0.45 ? null : { len: (18 + 44 * q) * k, wide: 3 * k * (0.4 + q), angle: Math.sin(x * 0.01 / k) * 0.12 });
  field(c, 0, slab * 0.5, w, slab * 0.8, 40 * k, 11 * k, r, s.sandShade, (x, y, q) => y < under(x) * 0.62 || q < 0.35 ? null : { len: (16 + 26 * q) * k, wide: 4 * k * q, angle: 0.06 }); c.restore();
  const teeth = new Path2D(); for (const p of edge) if (r() < 0.75) cut(teeth, p[0], p[1] + 2 * k, (20 + r() * 46) * k, (4 + r() * 5) * k, 0.08 + r() * 0.3, 0.45); c.fillStyle = s.sand; c.fill(teeth);
  if (s.look === "drought") { const p = new Path2D(); for (let x = r() * 60 * k; x < w; x += (50 + r() * 90) * k) { let a = x, b = 0; for (let i = 0; i < 3; i++) { const l = slab * (0.35 + r() * 0.3), t = 1.2 + r() * 0.8; cut(p, a + Math.cos(t) * l / 2, b + Math.sin(t) * l / 2, l * 1.25, (6 - i * 1.6) * k, t, 0.2); a += Math.cos(t) * l; b += Math.sin(t) * l; } } c.fillStyle = s.earth; c.fill(p); }
  const lip = new Path2D(); for (let x = 0; x < w; x += (30 + r() * 60) * k) cut(lip, x, 2.2 * k, (60 + r() * 70) * k, 4 * k, 0, 0.5); c.fillStyle = s.sandCut; c.fill(lip);
}
/** Things in the earth. Centre at 0,0. */
export function buried(c: Ctx, size: number, kind: "stone" | "bone" | "root", s: Scheme, seed = 1): void {
  const r = seeded(seed + 40); c.save();
  if (kind === "stone") { const n = 7, p = shape(Array.from({ length: n }, (_, i) => { const a = i / n * 6.28; return [Math.cos(a) * size * (0.75 + r() * 0.3), Math.sin(a) * size * (0.42 + r() * 0.2)] as Pt; }), 2); c.fillStyle = s.earthCut; c.fill(p); c.clip(p); const m = new Path2D(); for (let i = 0; i < 4; i++) cut(m, (r() - 0.6) * size * 0.4, (-0.32 + i * 0.13) * size, size * (0.9 - i * 0.16), size * 0.07, -0.12, 0.4); c.fillStyle = s.sandShade; c.fill(m); }
  if (kind === "bone") { c.rotate(r() * 2 - 1); c.fillStyle = INK.bone; c.fill(ribbon([[-size * 0.7, 0], [0, size * 0.08], [size * 0.7, 0]], [size * 0.1, size * 0.07, size * 0.1])); for (const e of [-1, 1]) for (const v of [-1, 1]) { c.beginPath(); c.arc(e * size * 0.74, v * size * 0.1, size * 0.13, 0, 7); c.fill(); } }
  if (kind === "root") { c.fillStyle = s.sandShade; const go = (x: number, y: number, a: number, l: number, w: number, d: number): void => { const e: Pt = [x + Math.cos(a) * l, y + Math.sin(a) * l]; c.fill(ribbon([[x, y], [x + Math.cos(a + 0.35) * l * 0.5, y + Math.sin(a + 0.35) * l * 0.5], e], [w, w * 0.75, w * 0.4])); if (d) for (const q of [-0.5, 0.45]) go(e[0], e[1], a + q * (0.7 + r() * 0.6), l * 0.7, w * 0.42, d - 1); }; go(0, 0, 1.57 + (r() - 0.5) * 0.5, size * 0.45, size * 0.06, 3); }
  c.restore();
}
/** A hollow in the earth: a passage through points, or a chamber when it is short and fat. Cuts stand round it like rays. */
export function tunnel(c: Ctx, pts: Pt[], widths: number[], s: Scheme, seed = 1): void {
  const r = seeded(seed + 90), b = beads(pts, widths, 6), rays = new Path2D(), k = Math.max(...widths);
  b.forEach((q, i) => { if (q.y < k * 0.6) return; for (const e of [-1, 1]) { const l = k * (0.32 + r() * 0.34), o = q.w + l * 0.62 + 3; cut(rays, q.x + q.nx * o * e, q.y + q.ny * o * e, l, k * 0.075 + 1, Math.atan2(q.ny * e, q.nx * e) + (r() - 0.5) * 0.3, 0.25); if (i === b.length - 1) for (let j = -2; j <= 2; j++) { const a = Math.atan2(-q.nx, q.ny) + j * 0.32; cut(rays, q.x + Math.cos(a) * (q.w + l), q.y + Math.sin(a) * (q.w + l), l, k * 0.075 + 1, a, 0.25); } } });
  c.fillStyle = s.earthCut; c.fill(rays); c.fillStyle = s.hollow; c.fill(ribbon(pts, widths, 6));
}
export function chamber(c: Ctx, w: number, h: number, s: Scheme, seed = 1): void {
  const p: Pt[] = [[-w * 0.36, -h * 0.42], [-w * 0.12, -h * 0.5], [w * 0.14, -h * 0.5], [w * 0.36, -h * 0.42]]; tunnel(c, p, [h * 0.4, h * 0.52, h * 0.5, h * 0.38], s, seed);
  const r = seeded(seed), m = new Path2D(), roof = new Path2D(); for (let i = 0; i < 9; i++) cut(m, (r() - 0.5) * w * 0.75, h * (-0.02 - r() * 0.1), w * 0.12, h * 0.035, 0.05, 0.4); for (let i = 0; i < 9; i++) { const u = (i / 8 - 0.5) * 0.7 + (r() - 0.5) * 0.04; cut(roof, u * w, -h * (0.97 - u * u * 0.6), h * (0.14 + r() * 0.14), h * 0.06, 1.57 + u * 0.9, 0.2); } c.fillStyle = s.sand; c.fill(m); c.fillStyle = s.earth; c.fill(roof);
}
/** The mouth of a hole on the ground line: a dark drop between two heaps of thrown sand. `size` is the width of the opening. */
export function holeMouth(c: Ctx, size: number, s: Scheme, seed = 1, front = false): void {
  const r = seeded(seed + 7), k = size;
  if (!front) { c.fillStyle = s.earth; c.fill(shape([[-k * 0.62, -k * 0.05], [0, -k * 0.13], [k * 0.62, -k * 0.05], [k * 0.4, k * 0.26], [0, k * 0.42], [-k * 0.4, k * 0.26]])); }
  for (const e of [-1, 1]) { const p = shape([[e * k * 0.42, k * 0.06], [e * k * 0.56, -k * 0.13], [e * k * 0.8, -k * 0.27], [e * k * 1.1, -k * 0.15], [e * k * 1.5, k * 0.05], [e * k, k * 0.12]]); c.fillStyle = s.sand; c.fill(p); const m = new Path2D(), d = new Path2D(); for (let i = 0; i < 5; i++) cut(e === (s.light || -1) ? m : d, e * k * (0.62 + r() * 0.55), -k * (0.02 + r() * 0.14), k * 0.24, k * 0.045, e * (0.4 + r() * 0.2), 0.3); c.fillStyle = s.sandCut; c.fill(m); c.fillStyle = s.sandShade; c.fill(d); }
}
/** Good ground to eat on. left 1 = untouched, 0 = eaten. The straw heads are the food; they go first. */
export function food(c: Ctx, w: number, h: number, left: number, s: Scheme, seed = 1): void {
  const r = seeded(seed + 21), n = Math.round(w / h * 11), blades = new Path2D(), light = new Path2D(), heads = new Path2D();
  for (let i = 0; i < n; i++) { const u = (i + r()) / n - 0.5, x = u * w, eaten = r() > left, t = h * (eaten ? 0.16 + r() * 0.12 : 0.5 + r() * 0.5) * (1 - u * u * 1.6), a = -1.57 + u * 0.9 + (r() - 0.5) * 0.5; cut(r() < 0.7 ? blades : light, x + Math.cos(a) * t / 2, Math.sin(a) * t / 2, t, h * 0.085, a, 0.3);
    if (!eaten && r() < 0.75) for (let j = 0; j < 3; j++) cut(heads, x + Math.cos(a) * t * (0.8 + j * 0.13), Math.sin(a) * t * (0.8 + j * 0.13), h * 0.2, h * 0.1, a + (j - 1) * 0.7, 0.4); }
  c.fillStyle = s.grass; c.fill(blades); c.fillStyle = s.nearShade; c.fill(light); c.fillStyle = INK.straw; c.fill(heads);
}
/** Flowers after the rain, or a dry stalk or two: small things that say how the land is. */
export function sprigs(c: Ctx, w: number, h: number, s: Scheme, seed: number, many = 1): void {
  const r = seeded(seed), stem = new Path2D(), a = new Path2D(), b = new Path2D(), green = s.look === "green";
  for (let i = 0; i < w / h / 1.6 * many * (green ? 2.4 : 1); i++) { const x = r() * w, t = h * (0.3 + r() * 0.7); for (let j = 0; j < (green ? 4 : 3); j++) { const q = -1.57 + (j - 1.2) * 0.42 + (r() - 0.5) * 0.2; cut(stem, x + Math.cos(q) * t * 0.4, Math.sin(q) * t * 0.4, t * (0.6 + r() * 0.35), h * 0.09, q, 0.3); } if (green && r() < 0.7) for (let j = 0; j < 5; j++) { const q = j / 5 * 6.28; cut(r() < 0.5 ? a : b, x + Math.cos(q) * h * 0.13, -t + Math.sin(q) * h * 0.13, h * 0.26, h * 0.14, q, 0.6); } }
  c.fillStyle = s.grass; c.fill(stem); c.fillStyle = INK.chalk; c.fill(a); c.fillStyle = INK.sand; c.fill(b);
}
export type PostKind = "mound" | "tree" | "rock";
/** Something to stand on. Its flat top is exactly at 0,-h. */
export function post(c: Ctx, h: number, kind: PostKind, s: Scheme, seed = 1): void { (kind === "mound" ? termiteMound : kind === "tree" ? deadTree : rock)(c, h, s, seed); }
const block = (c: Ctx, h: number, s: Scheme, draw: (c: Ctx) => void): void => figure(c, 1, [-h * 1.1 - 30, -8, h * 1.1 + 30, h * 1.5 + 12], (d) => { d.scale(1, -1); draw(d); }, { light: s.light, shade: s.shadow, shadeDepth: Math.max(4, h * 0.05), off: 2 });
/** A finger of baked mud, leaning a little, with side chimneys: never a cone. */
export function termiteMound(c: Ctx, h: number, s: Scheme, seed = 1): void {
  block(c, h, s, (d) => { const r = seeded(seed + 3), w = Math.max(h * 0.17, 15), part = (x: number, t: number, q: number, lean: number) => {
    const pts: Pt[] = [[x, 6], [x + lean * 0.2, -t * 0.35], [x + lean * 0.9, -t * 0.7], [x + lean, -t + q * 0.42]], ws = [q * 1.75, q * 1.2, q * 0.86, q * 0.42], p = ribbon(pts, ws, 4); d.fillStyle = s.sandShade; d.fill(p); d.save(); d.clip(p);
    const m = new Path2D(), n = new Path2D(); beads(pts, ws, 7).forEach((b) => { for (let j = 0; j < 4; j++) { const u = (r() - 0.5) * 1.8; cut(j % 3 ? m : n, b.x + b.nx * b.w * u, b.y + b.ny * b.w * u, q * (0.7 + r() * 0.6), q * 0.12 + 1, Math.atan2(-b.nx, b.ny) + (r() - 0.5) * 0.3 + u * 0.12, 0.3); } }); d.fillStyle = s.sand; d.fill(m); d.fillStyle = s.earth; d.globalAlpha = 0.6; d.fill(n); d.globalAlpha = 1; d.restore(); };
    part(w * 1.25, h * 0.5, w * 0.62, w * 0.5); part(-w * 1.2, h * 0.36, w * 0.6, -w * 0.3); part(-w * 0.1, h, w, w * 0.12);
    const k = new Path2D(); for (const [x, y] of [[-0.3, 0.3], [0.35, 0.52], [-0.12, 0.7], [1.3, 0.2]]) cut(k, x * w, -y * h, w * 0.5, w * 0.24, 1.5, 0.4); d.fillStyle = s.earth; d.fill(k); });
}
export function deadTree(c: Ctx, h: number, s: Scheme, seed = 1): void {
  block(c, h, s, (d) => { const r = seeded(seed + 5), w = Math.max(5, h * 0.052), ink = s.look === "drought" ? "#6B5560" : "#5B2F45", limb = (p: Pt[], ws: number[]) => { const q = ribbon(p, ws, 4); d.fillStyle = ink; d.fill(q); d.save(); d.clip(q); const m = new Path2D(); beads(p, ws, 6).forEach((b, i) => { if (i % 2) cut(m, b.x + b.nx * b.w * (r() - 0.5) * 1.4, b.y + b.ny * b.w * (r() - 0.5) * 1.4, b.w * 3.4, b.w * 0.3 + 0.6, Math.atan2(-b.nx, b.ny), 0.3); }); d.fillStyle = s.nearShade; d.fill(m); d.restore(); };
    const twig = (x: number, y: number, a: number, l: number, q: number, n: number): void => { const b = a + (r() - 0.5) * 0.5, m: Pt = [x + Math.cos(b) * l * 0.5, y + Math.sin(b) * l * 0.5], e: Pt = [m[0] + Math.cos(a) * l * 0.5, m[1] + Math.sin(a) * l * 0.5]; limb([[x, y], m, e], [q, q * 0.7, q * 0.25]); if (n) { twig(m[0], m[1], a - 0.75, l * 0.6, q * 0.5, n - 1); twig(e[0], e[1], a + 0.5, l * 0.5, q * 0.28, n - 1); } };
    for (const e of [-1, 1]) limb([[0, -h * 0.1], [e * w * 2, -2], [e * w * 4, 4]], [w * 1.1, w * 0.6, w * 0.2]);
    twig(w * 0.4, -h * 0.5, -0.5, h * 0.55, w * 0.75, 2); twig(-w * 0.2, -h * 0.63, -2.65, h * 0.42, w * 0.62, 2); twig(-w * 0.2, -h * 0.34, -2.75, h * 0.2, w * 0.4, 1);
    limb([[0, 8], [-w * 0.8, -h * 0.3], [w * 0.7, -h * 0.62], [0, -h * 0.9], [0, -h + w * 0.7]], [w * 2, w * 1.35, w * 1.15, w * 0.95, w * 0.95]); d.fillStyle = ink; d.fillRect(-w, -h, w * 2, w * 0.8); });
}
export function rock(c: Ctx, h: number, s: Scheme, seed = 1): void {
  block(c, h, s, (d) => { const r = seeded(seed + 9), w = Math.max(h * 1.1, 34), slab = (p: Pt[], ink: string, a: number) => { const q = poly(p); d.fillStyle = ink; d.fill(q); d.save(); d.clip(q); const xs = p.map((e) => e[0]), ys = p.map((e) => e[1]), x = Math.min(...xs), y = Math.min(...ys), H = Math.max(...ys) - y, g = Math.max(5, H * 0.16); field(d, x, y, Math.max(...xs) - x, H, g * 3, g, r, s.nearShade, (_x, _y, k) => k < 0.35 ? null : { len: g * (2 + k * 2), wide: g * 0.22, angle: a }); d.restore(); };
    slab([[-w * 0.95, 6], [-w * 0.86, -h * 0.36], [-w * 0.42, -h * 0.55], [-w * 0.1, -h * 0.5], [w * 0.05, 6]], "#74506A", 0.35);
    slab([[-w * 0.44, 6], [-w * 0.4, -h * 0.72], [-w * 0.27, -h], [w * 0.34, -h], [w * 0.52, -h * 0.66], [w * 0.66, 6]], "#8A6078", 1.1); slab([[w * 0.3, 6], [w * 0.42, -h * 0.4], [w * 0.8, -h * 0.34], [w * 0.98, 6]], "#74506A", 0.2);
    d.fillStyle = "#A9839A"; d.fill(poly([[-w * 0.27, -h], [w * 0.34, -h], [w * 0.2, -h * 0.84], [-w * 0.1, -h * 0.8], [-w * 0.34, -h * 0.86]])); d.fill(poly([[-w * 0.86, -h * 0.36], [-w * 0.44, -h * 0.55], [-w * 0.42, -h * 0.4], [-w * 0.7, -h * 0.28]])); // the tops catch the light
    const m = new Path2D(); for (const [x, y, l, a] of [[0.16, 0.55, 0.62, 1.75], [0.05, 0.3, 0.3, 0.7], [-0.62, 0.2, 0.3, 1.9], [0.72, 0.18, 0.26, 1.3]]) cut(m, x * w, -y * h, l * h, h * 0.045, a, 0.3); d.fillStyle = INK.earth; d.fill(m); });
}
/** The end of the way: a huge fig. Leaves are drops hung in clumps, roots run down like curtains. */
export function figTree(c: Ctx, h: number, s: Scheme, seed = 1): void {
  figure(c, 1, [-h * 0.85, -8, h * 0.85, h * 1.08], (d) => { d.scale(1, -1); const r = seeded(seed + 13), bark = "#5B2F45", limb = (p: Pt[], ws: number[]) => { d.fillStyle = bark; d.fill(ribbon(p, ws, 5)); const m = new Path2D(); beads(p, ws, 5).forEach((b) => cut(m, b.x + b.nx * b.w * (r() - 0.5), b.y + b.ny * b.w * (r() - 0.5), h * 0.06, h * 0.006 + 0.5, Math.atan2(-b.nx, b.ny), 0.3)); d.fillStyle = s.nearShade; d.fill(m); };
    const clump = (x: number, y: number, q: number, ink: string, hi: string) => { d.fillStyle = ink; d.fill(shape(Array.from({ length: 11 }, (_, i) => { const a = i / 11 * 6.28, l = q * (0.86 + r() * 0.24); return [x + Math.cos(a) * l * 1.35, y + Math.sin(a) * l * 0.72] as Pt; }), 3)); const e = new Path2D(), m = new Path2D(); for (let i = 0; i < 26; i++) { const a = r() * 6.28, l = q * (0.82 + r() * 0.24); cut(e, x + Math.cos(a) * l * 1.35, y + Math.sin(a) * l * 0.72, h * 0.05, h * 0.024, Math.atan2(Math.sin(a) + 0.5, Math.cos(a)), 0.4); } for (let i = 0; i < 34; i++) { const a = r() * 6.28, l = q * Math.sqrt(r()) * 0.85, u = Math.cos(a) * l * 1.35, v = Math.sin(a) * l * 0.72; if (v > q * 0.35 || u * -s.light < -q * 0.8) continue; cut(m, x + u, y + v, h * 0.04, h * 0.016, 0.6 + u / q * 0.5, 0.4); } d.fill(e); d.fillStyle = hi; d.fill(m); };
    for (const [x, y, q] of [[-0.42, 0.6, 0.2], [0.45, 0.62, 0.2], [0, 0.72, 0.25]]) clump(x * h, -y * h, q * h, INK.leafDark, "#44776A");
    for (let i = 0; i < 9; i++) { const x = (r() - 0.5) * h * 0.85; limb([[x, -h * 0.5], [x + (r() - 0.5) * 12, -h * 0.25], [x * 0.92, 5]], [h * 0.006, h * 0.005, h * 0.008]); }
    limb([[0, -h * 0.25], [-h * 0.16, -h * 0.42], [-h * 0.38, -h * 0.55]], [h * 0.05, h * 0.035, h * 0.016]); limb([[0, -h * 0.25], [h * 0.17, -h * 0.4], [h * 0.4, -h * 0.55]], [h * 0.05, h * 0.035, h * 0.016]);
    for (const e of [-1, -0.45, 0.5, 1.05]) limb([[e * h * 0.02, -h * 0.4], [e * h * 0.05, -h * 0.16], [e * h * 0.17, 6]], [h * 0.05, h * 0.045, h * 0.018]);
    for (const [x, y, q] of [[-0.55, 0.7, 0.14], [0.56, 0.72, 0.14], [-0.28, 0.8, 0.17], [0.28, 0.82, 0.17], [0, 0.88, 0.17], [-0.1, 0.66, 0.13], [0.24, 0.64, 0.11]]) clump(x * h, -y * h, q * h, INK.leaf, "#A5C98F");
    const f = new Path2D(); for (let i = 0; i < 22; i++) { const x = (r() - 0.5) * h * 1.1, y = -h * (0.6 + r() * 0.26); cut(f, x, y, h * 0.028, h * 0.022, 1.57, 0.6); } d.fillStyle = INK.straw; d.fill(f); }, { light: s.light, shade: s.shadow, shadeDepth: h * 0.03, off: 2 });
}
