/** What stands on the screen itself: cut like everything else, always top centre. */
import { INK, cut, poly, scheme, seeded, type Ctx } from "./print";
import { figTree } from "./land";
/** Centre of the top edge at 0,0. full = food eaten or way walked, day = how far the sun has gone, 0..1. */
export function bar(c: Ctx, w: number, full: number, day: number, kind: "food" | "way"): void {
  const h = w * 0.052, r = seeded(8), y = w * 0.115, x0 = -w / 2; const back = poly([[x0 - h * 0.5, y + h * 0.45], [x0, y - 2], [0, y - 4], [-x0, y - 1], [-x0 + h * 0.5, y + h * 0.5], [-x0, y + h + 2], [0, y + h + 4], [x0, y + h + 1]]); c.strokeStyle = INK.chalk; c.lineWidth = 7; c.lineJoin = "miter"; c.stroke(back); c.fillStyle = INK.earth; c.fill(back);
  const p = new Path2D(), e = new Path2D(), n = 34; for (let i = 0; i < n; i++) { const u = (i + 0.5) / n; cut(u < full ? p : e, x0 + u * w, y + h / 2, h * (u < full ? 0.74 : 0.34), w / n * (u < full ? 0.95 : 0.4), 1.72 + (r() - 0.5) * 0.12, 0.5); } c.fillStyle = INK.straw; c.fill(p); c.fillStyle = "#8D6470"; c.fill(e);
  const a = Math.PI * (1 - day), R = w * 0.42, sx = Math.cos(a) * R, sy = y - h * 0.5 - Math.sin(a) * w * 0.062, d = new Path2D(); for (let i = 0; i <= 26; i++) { const q = Math.PI * i / 26; cut(d, Math.cos(q) * R, y - h * 0.5 - Math.sin(q) * w * 0.062, w * 0.014, w * 0.004, Math.atan2(-Math.cos(q) * 0.15, -Math.sin(q)), 0.5); } c.fillStyle = INK.earth; c.fill(d);
  const ray = new Path2D(); for (let i = 0; i < 12; i++) { const q = i / 12 * 6.28; cut(ray, sx + Math.cos(q) * w * 0.038, sy + Math.sin(q) * w * 0.038, w * 0.017, w * 0.007, q, 0.3); } c.fill(ray); c.beginPath(); c.arc(sx, sy, w * 0.027, 0, 7); c.fill(); c.fillStyle = INK.straw; c.beginPath(); c.arc(sx, sy, w * 0.021, 0, 7); c.fill();
  if (kind === "way") { c.save(); c.translate(-x0 + h * 1.6, y + h + 2); figTree(c, h * 2.3, scheme()); c.restore(); }
}
