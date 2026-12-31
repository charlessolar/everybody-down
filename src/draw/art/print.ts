/** The print shop: colours, seeded luck, and the few ways a gouge can touch wood. Everything else is built from these. */
export type Ctx = CanvasRenderingContext2D;
export type Pt = [number, number];
export type Rng = () => number;

/** The five inks, and what they make where one plate is printed over another. No other file invents a colour. */
export const INK = {
  sand: "#DE7F74", earth: "#3D1D3C", chalk: "#E4ECEC", straw: "#F3D77F", indigo: "#2B4A7A",
  fur: "#81404A", furOld: "#8D6470", furStranger: "#54344F", pale: "#F4D3C2", hollow: "#A8565E", shade: "#8189BF", leaf: "#6FA06A", leafDark: "#2F5A55", bone: "#D9C2C0",
} as const;

export type LookName = "dry" | "green" | "drought" | "trek";
export type TimeName = "morning" | "noon" | "evening";
/** cut "fine": thin plates, much paper left. cut "bold": deep wide gouges, big dark masses. */
export type Cut = "fine" | "bold";
export interface Scheme {
  sky: string; skyCut: string; sun: string; far: string; farShade: string; mid: string; midShade: string; near: string; nearShade: string;
  sand: string; sandCut: string; sandShade: string; earth: string; earthCut: string; hollow: string; grass: string; shadow: string;
  light: -1 | 0 | 1; reach: number; cut: Cut; look: LookName;
}
const LOOKS: Record<LookName, Partial<Scheme>> = {
  dry: {},
  green: { far: "#C9D6CF", farShade: "#A9C0B4", mid: "#A9C39C", midShade: "#7FA683", near: "#86AE7C", nearShade: "#5C8A6B", sand: "#C9776B", sandCut: "#E79C8D", grass: INK.leaf },
  drought: { sky: "#EEF0EE", skyCut: "#DCE0E0", far: "#E0D8D6", farShade: "#CFC3C2", mid: "#D6C6C1", midShade: "#BBA6A6", near: "#CDB8B1", nearShade: "#A68E92", sand: "#C9B3AC", sandCut: "#E6D8D2", sandShade: "#A38B8E", earth: "#40303F", earthCut: "#6A5262", hollow: "#94747A", grass: "#9A8488" },
  trek: { sky: "#D5E0E6", skyCut: "#EEF3F2", far: "#B4C2D3", farShade: "#8EA0BC", mid: "#C6A3AB", midShade: "#96788F", near: "#D88E84", nearShade: "#A25F6A", sand: "#D37068", grass: "#8C5A62" },
};
const TIMES: Record<TimeName, Partial<Scheme>> = {
  morning: { light: -1, reach: 1.5 },
  noon: { light: 0, reach: 0.35, skyCut: "#F6F8F6" },
  evening: { light: 1, reach: 2.2, sky: "#EBB9AE", skyCut: "#F6D8CB", far: "#B7A0B4", farShade: "#8F80A2", mid: "#9A6E8B", midShade: "#6D5079", near: "#A85866", nearShade: "#6E3A56", sand: "#D06C66", sandCut: "#F2A595", sandShade: "#8E4258", grass: "#5A2C48" },
};
export function scheme(look: LookName = "dry", time: TimeName = "morning", cut: Cut = "fine"): Scheme {
  const t = TIMES[time], tint = look === "dry" ? t : { light: t.light, reach: t.reach }; // the evening colours belong to the dry land
  return {
    sky: INK.chalk, skyCut: "#F6F8F6", sun: INK.straw, far: "#D9CFD4", farShade: "#BDB6C6", mid: "#E3B4AC", midShade: "#BE8E98", near: "#DD9489", nearShade: "#B0666F",
    sand: INK.sand, sandCut: "#F3AC9F", sandShade: "#B45A60", earth: INK.earth, earthCut: "#6B3A5B", hollow: INK.hollow, grass: "#7A3E4E", shadow: INK.shade,
    light: -1, reach: 1, cut, look, ...LOOKS[look], ...tint,
  } as Scheme;
}

export function seeded(seed: number): Rng {
  let a = (seed * 2654435761) >>> 0 || 1;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export interface Bead { x: number; y: number; nx: number; ny: number; w: number; t: number }
const cr = (a: number, b: number, c: number, d: number, t: number) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
/** Walk along a bent line: place, left-hand normal and half width at each step. Few steps leave knife facets. */
export function beads(pts: Pt[], widths: number[], n = 5): Bead[] {
  const out: Bead[] = [], P = (i: number) => pts[Math.max(0, Math.min(pts.length - 1, i))], W = (i: number) => widths[Math.max(0, Math.min(widths.length - 1, i))], m = pts.length - 1;
  for (let i = 0; i < m; i++) for (let j = 0; j < n + (i === m - 1 ? 1 : 0); j++) {
    const t = j / n;
    out.push({ x: cr(P(i - 1)[0], P(i)[0], P(i + 1)[0], P(i + 2)[0], t), y: cr(P(i - 1)[1], P(i)[1], P(i + 1)[1], P(i + 2)[1], t), nx: 0, ny: 0, w: Math.max(0.05, cr(W(i - 1), W(i), W(i + 1), W(i + 2), t)), t: (i + t) / m });
  }
  out.forEach((b, i) => { const p = out[Math.max(0, i - 1)], q = out[Math.min(out.length - 1, i + 1)], dx = q.x - p.x, dy = q.y - p.y, l = Math.hypot(dx, dy) || 1; b.nx = -dy / l; b.ny = dx / l; });
  return out;
}
/** A limb, tail, root, branch or whole trunk of a body: one bent line that swells and tapers. */
export function ribbon(pts: Pt[], widths: number[], n = 5): Path2D {
  const b = beads(pts, widths, n), p = new Path2D(), e = b[b.length - 1], s = b[0];
  b.forEach((q, i) => i ? p.lineTo(q.x + q.nx * q.w, q.y + q.ny * q.w) : p.moveTo(q.x + q.nx * q.w, q.y + q.ny * q.w));
  const ea = Math.atan2(e.ny, e.nx); p.arc(e.x, e.y, e.w, ea, ea - Math.PI, true);
  for (let i = b.length - 1; i >= 0; i--) p.lineTo(b[i].x - b[i].nx * b[i].w, b[i].y - b[i].ny * b[i].w);
  const sa = Math.atan2(-s.ny, -s.nx); p.arc(s.x, s.y, s.w, sa, sa - Math.PI, true); p.closePath();
  return p;
}
/** A closed outline through points, cut in short straight facets. */
export function shape(pts: Pt[], n = 6): Path2D {
  const p = new Path2D(), m = pts.length, P = (i: number) => pts[(i + m) % m];
  for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) { const t = j / n, x = cr(P(i - 1)[0], P(i)[0], P(i + 1)[0], P(i + 2)[0], t), y = cr(P(i - 1)[1], P(i)[1], P(i + 1)[1], P(i + 2)[1], t); i || j ? p.lineTo(x, y) : p.moveTo(x, y); }
  p.closePath(); return p;
}
export function poly(pts: Pt[]): Path2D { const p = new Path2D(); pts.forEach((q, i) => i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1])); p.closePath(); return p; }
/** One touch of the gouge: a lozenge with a full belly near its start and a long thin way out. */
export function cut(p: Path2D, x: number, y: number, len: number, wide: number, angle: number, belly = 0.38): void {
  const c = Math.cos(angle), s = Math.sin(angle), l = len / 2, b = -l + len * belly, T = (u: number, v: number): Pt => [x + u * c - v * s, y + u * s + v * c];
  const a = T(-l, 0), u = T(b, wide / 2), e = T(l, 0), d = T(b, -wide / 2);
  p.moveTo(a[0], a[1]); p.lineTo(u[0], u[1]); p.lineTo(e[0], e[1]); p.lineTo(d[0], d[1]); p.closePath();
}
export interface Touch { len: number; wide: number; angle: number }
/** A field of cuts on a shaken grid. `at` says how the wood is cut in each place, or null where it stays whole. */
export function field(c: Ctx, x: number, y: number, w: number, h: number, gapX: number, gapY: number, rng: Rng, color: string, at: (x: number, y: number, r: number) => Touch | null): void {
  const p = new Path2D(); let odd = 0;
  for (let v = y; v < y + h; v += gapY, odd++) for (let u = x + (odd % 2) * gapX * 0.5; u < x + w; u += gapX) {
    const a = u + (rng() - 0.5) * gapX * 0.7, b = v + (rng() - 0.5) * gapY * 0.6, t = at(a, b, rng()); if (t) cut(p, a, b, t.len, t.wide, t.angle);
  }
  c.fillStyle = color; c.fill(p);
}
const sheet = (w: number, h: number): Ctx => { const e = document.createElement("canvas"); e.width = Math.max(1, Math.ceil(w)); e.height = Math.max(1, Math.ceil(h)); return e.getContext("2d")!; };
const dye = (src: Ctx, color: string): Ctx => { const d = sheet(src.canvas.width, src.canvas.height); d.drawImage(src.canvas, 0, 0); d.globalCompositeOperation = "source-in"; d.fillStyle = color; d.fillRect(0, 0, d.canvas.width, d.canvas.height); return d; };

export interface FigureOptions {
  face?: 1 | -1; angle?: number;
  silhouette?: string;                 // the whole figure in one ink
  rim?: string; rimWide?: number;      // a line of paper left round the figure, in px
  light?: -1 | 0 | 1; shade?: string; shadeDepth?: number; // which side the sun is on; the shadow plate falls on the other
  off?: number;                        // how far the shadow plate sits out of register, in px
}
/** Cut one figure on its own block (y points up, feet at 0,0), then print it: rim, colours, shadow plate off register. */
export function figure(ctx: Ctx, k: number, box: [number, number, number, number], draw: (c: Ctx) => void, o: FigureOptions = {}): void {
  const m = ctx.getTransform(), z = Math.hypot(m.a, m.b) || 1, r = k * z, pad = 8 * z, face = o.face ?? 1, [x0, y0, x1, y1] = box;
  const c = sheet((x1 - x0) * r + pad * 2, (y1 - y0) * r + pad * 2), W = c.canvas.width, H = c.canvas.height;
  c.setTransform(r * face, 0, 0, -r, pad + (face > 0 ? -x0 : x1) * r, pad + y1 * r); c.lineJoin = "round"; c.lineCap = "round"; draw(c);
  const put = (s: Ctx, dx = 0, dy = 0) => ctx.drawImage(s.canvas, (face > 0 ? x0 : -x1) * k - pad / z + dx, -y1 * k - pad / z + dy, W / z, H / z);
  ctx.save(); if (o.angle) ctx.rotate(o.angle);
  if (o.silhouette) { put(dye(c, o.silhouette)); ctx.restore(); return; }
  if (o.rim) { const d = dye(c, o.rim), n = o.rimWide ?? 2; for (let i = 0; i < 16; i++) put(d, Math.cos(i * Math.PI / 8) * n, Math.sin(i * Math.PI / 8) * n); }
  put(c);
  if (o.light !== undefined && o.shade) {
    const s = dye(c, o.shade), d = (o.shadeDepth ?? 5) * r; s.setTransform(1, 0, 0, 1, 0, 0); s.globalCompositeOperation = "destination-out"; s.drawImage(c.canvas, o.light * d, -d * (o.light ? 0.45 : 1));
    ctx.globalCompositeOperation = "multiply"; ctx.globalAlpha *= 0.92; put(s, -(o.light || 1) * (o.off ?? 1.2), o.off ?? 1.2);
  }
  ctx.restore();
}
/** Long wavering lines of the plank, with a few knots. Print it last, over everything that is flat. */
export function grain(c: Ctx, x: number, y: number, w: number, h: number, seed: number, color: string, alpha: number, gap = 7): void {
  const r = seeded(seed), knots = Array.from({ length: Math.max(1, Math.round(w * h / 260000)) }, () => [x + r() * w, y + r() * h, 14 + r() * 26] as const);
  c.save(); c.globalAlpha *= alpha; c.strokeStyle = color; const ph = r() * 9;
  for (let v = y - 20; v < y + h + 20; v += gap * (0.5 + r())) {
    c.lineWidth = 0.6 + r() * 1.5; c.beginPath(); let on = false; const from = x + (r() < 0.4 ? r() * w * 0.7 : -10), to = from + w * (0.25 + r());
    for (let u = from; u < Math.min(to, x + w + 12); u += 8) {
      let q = v + Math.sin(u * 0.004 + ph + v * 0.01) * 7 + Math.sin(u * 0.013 + v * 0.05) * 1.6;
      for (const [kx, ky, kr] of knots) { const dx = (u - kx) / (kr * 3.2), dy = q - ky; q += dy / (Math.abs(dy) + 9) * kr * Math.exp(-dx * dx) * Math.exp(-Math.abs(dy) / (kr * 1.6)); }
      on ? c.lineTo(u, q) : c.moveTo(u, q); on = true;
    }
    c.stroke();
  }
  c.restore();
}
/** Places the ink did not reach: small torn flecks, thicker in clouds. */
export function flecks(c: Ctx, x: number, y: number, w: number, h: number, seed: number, color: string, alpha: number, many = 1): void {
  const r = seeded(seed), p = new Path2D(), n = w * h / 900 * many;
  for (let i = 0; i < n; i++) { const u = x + r() * w, v = y + r() * h; if (Math.sin(u * 0.011 + seed) + Math.sin(v * 0.017 + u * 0.004) < r() * 2.4 - 0.8) continue; cut(p, u, v, 1.5 + r() * 4, 0.8 + r() * 1.6, r() * 0.5 - 0.25); }
  c.save(); c.globalAlpha *= alpha; c.fillStyle = color; c.fill(p); c.restore();
}
/** The flat shadow a thing throws on the ground: one indigo drop, pointing away from the sun, off register. */
export function thrown(c: Ctx, wide: number, tall: number, s: Scheme): void {
  const p = new Path2D(), l = wide * 0.7 + tall * 0.55 * s.reach, x = -s.light * l * 0.36, y = Math.min(wide * 0.05, 9), t = Math.min(wide * 0.11, 17);
  p.moveTo(x - l / 2, y); p.quadraticCurveTo(x - l * 0.1 * (s.light || 1), y - t, x + l / 2, y); p.quadraticCurveTo(x - l * 0.1 * (s.light || 1), y + t, x - l / 2, y);
  c.save(); c.globalCompositeOperation = "multiply"; c.fillStyle = s.shadow; c.fill(p); c.restore();
}
/** Rings of cut marks bursting from a point: a whistle. `grow` 0..1 is its age. */
export function whistleRings(c: Ctx, size: number, color: string, o: { grow?: number; from?: number; to?: number; rings?: number; seed?: number } = {}): void {
  const r = seeded(o.seed ?? 3), p = new Path2D(), g = o.grow ?? 1, a0 = o.from ?? 0, a1 = o.to ?? Math.PI * 2, rings = o.rings ?? 4;
  for (let i = 0; i < rings; i++) { // each ring is a broken line of cuts lying along it, longer and thicker further out; five short rays leave the mouth
    const R = size * (0.2 + 0.8 * (i + 0.5) / rings) * g, n = Math.max(4, Math.round((a1 - a0) * (1.7 + i * 0.5))), arc = R * (a1 - a0) / n;
    for (let j = 0; j < n; j++) { const a = a0 + (a1 - a0) * (j + 0.5) / n, l = arc * (0.72 + r() * 0.14), w = size * (0.022 + 0.008 * i);
      const e = l / R / 2, at = (q: number, d: number): Pt => [Math.cos(a + q) * (R + d), Math.sin(a + q) * (R + d)], [s, u, t, v] = [at(-e, 0), at(0, w * 0.5 + R * e * e), at(e, 0), at(0, -w * 0.5 + R * e * e)];
      p.moveTo(s[0], s[1]); p.quadraticCurveTo(u[0], u[1], t[0], t[1]); p.quadraticCurveTo(v[0], v[1], s[0], s[1]); }
  }
  for (let j = 0; j < 5; j++) { const a = a0 + (a1 - a0) * (j + 0.5) / 5; cut(p, Math.cos(a) * size * 0.12 * g, Math.sin(a) * size * 0.12 * g, size * 0.13, size * 0.028, a, 0.3); }
  c.fillStyle = color; c.fill(p);
}
