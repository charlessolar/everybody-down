/** The snake: a thrown rope with a head. 100 units = its length while it crawls. */
import { INK, beads, cut, figure, ribbon, shape, type Ctx, type FigureOptions, type Pt } from "./print";
export type SnakePose = "crawlA" | "crawlB" | "reared";
export function snake(ctx: Ctx, size: number, pose: SnakePose, o: FigureOptions = {}): void {
  const b = pose === "crawlB" ? -1 : 1, up = pose === "reared";
  const line: Pt[] = up ? [[-52, 2.5], [-38, 5], [-22, 2.5], [-6, 5], [6, 4], [5, 14], [-3, 25], [0, 38], [8, 46]] : [[-52, 2], ...[0, 1, 2, 3, 4, 5].map((i) => [-40 + i * 15, 5 + b * (i % 2 ? 3.2 : -2.6)] as Pt), [46, 5]];
  const w = up ? [0.8, 3.2, 4.6, 5.4, 5.6, 5.4, 5.8, 8.6, 4.6] : [0.8, 2.9, 4.4, 5.2, 5.6, 5.4, 4.4, 4];
  figure(ctx, size / 100, [-60, -4, 66, 62], (c) => {
    const p = ribbon(line, w, 7), q = beads(line, w, 7), s = new Path2D(), l = new Path2D(); c.fillStyle = INK.indigo; c.fill(p); c.save(); c.clip(p);
    q.forEach((d, i) => { const a = Math.atan2(-d.nx, d.ny); if (i % 4 === 1) cut(s, d.x + d.nx * d.w * 0.25, d.y + d.ny * d.w * 0.25, 5.6, d.w * 1.05, a, 0.5); cut(l, d.x - d.nx * d.w * 0.8, d.y - d.ny * d.w * 0.8, 2.6, 0.9, a + 1.4, 0.4); }); c.fillStyle = INK.chalk; c.fill(s); c.fillStyle = "#9DB4CE"; c.fill(l); c.restore();
    const [x, y] = line[line.length - 1]; c.save(); c.translate(x, y); c.rotate(up ? -0.25 : 0); c.strokeStyle = INK.sand; c.lineWidth = 0.8; c.beginPath(); c.moveTo(7, 0); c.lineTo(12, 0.4); c.lineTo(14.5, 2); c.moveTo(12, 0.4); c.lineTo(14.8, -1); c.stroke();
    c.fillStyle = INK.indigo; c.fill(shape([[-3, 2.6], [2, 3.7], [7.4, 1.6], [8, -0.8], [3, -3.1], [-3, -2.6]])); c.fillStyle = INK.chalk; c.beginPath(); c.arc(3.4, 1.2, 0.95, 0, 7); c.fill(); c.fillStyle = INK.earth; c.beginPath(); c.arc(3.7, 1.2, 0.45, 0, 7); c.fill(); c.restore();
  }, { rim: INK.chalk, rimWide: 1.6, ...o });
}
