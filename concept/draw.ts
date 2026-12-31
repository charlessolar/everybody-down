/** draw.html?p=key-a | key-b | cast | light : the key pictures and sheets, painted with the game's own drawing functions. */
import "@fontsource/londrina-solid/400.css";
import { INK, scheme, thrown, whistleRings, grain, flecks, type Pt, type Scheme } from "../src/draw/art/print";
import { meerkat, type MeerkatOptions, type MeerkatPose } from "../src/draw/art/meerkat";
import { bird } from "../src/draw/art/birds";
import { buried, chamber, deadTree, dunes, food, ground, holeMouth, sky, sprigs, tunnel } from "../src/draw/art/land";
import { bar } from "../src/draw/art/hud";
import { cast, light } from "./sheets";

const page = new URLSearchParams(location.search).get("p") ?? "key-a", canvas = document.querySelector("canvas")!;
canvas.width = 1920; canvas.height = page === "cast" || page === "light" ? 1400 : 1080;
const c = canvas.getContext("2d")!;
const at = (x: number, y: number, f: () => void) => { c.save(); c.translate(x, y); f(); c.restore(); };
const print = (w: number, h: number, seed: number) => { grain(c, 0, 0, w, h, seed, INK.chalk, 0.13, 8); grain(c, 0, 0, w, h, seed + 1, INK.earth, 0.07, 11); flecks(c, 0, 0, w, h, seed, INK.chalk, 0.4); };

function keyA(): void {
  const s = scheme("dry", "morning", "fine"), G = 712, size = 122, M = (x: number, pose: MeerkatPose, o: MeerkatOptions = {}, y = 0) => at(x, G + y, () => { if (!o.sink && pose !== "sleep" && y >= 0 && y < 3) thrown(c, 60, o.kind === "pup" ? 40 : 90, s); meerkat(c, size, pose, { light: s.light, seed: x, ...o }); });
  sky(c, 1920, G, s, 4, { x: 150, y: 330, r: 70 });
  at(0, G, () => dunes(c, 1920, 250, s, "far", 12)); at(0, G, () => dunes(c, 1920, 150, s, "mid", 5)); at(0, G, () => dunes(c, 1920, 62, s, "near", 8));
  at(0, G, () => ground(c, 1920, 1080 - G, s, 3, { slab: 58 }));
  const holes = [180, 445, 1235, 1745];
  burrow(s, G, holes, [[330, 965, 330, 118], [835, 985, 380, 128], [1455, 960, 340, 122]]);
  at(1330, G + 58, () => buried(c, 90, "root", s, 4)); at(1590, G, () => deadTree(c, 300, s, 2));
  at(60, G, () => food(c, 170, 46, 0.8, s, 3)); at(610, G, () => food(c, 110, 40, 0.35, s, 5)); at(1450, G, () => food(c, 190, 50, 0.9, s, 7)); at(1010, G, () => sprigs(c, 160, 26, s, 4, 0.7));
  for (const [i, x] of holes.entries()) at(x, G, () => holeMouth(c, 74, s, i));
  for (const [x, sinks] of [[180, [0.6, 0.85, 0.15]], [445, [0.05, 0.62, 0.8]], [1235, [0.75, 0.55, 0.2]], [1745, [0.1, 0.7, 0.55]]] as [number, number[]][]) sinks.forEach((sink, i) => M(x - 27 + i * 27, "dive", { sink, face: i === 1 ? -1 : 1, kind: i === 1 && x > 1000 ? "pup" : "adult" }));
  M(308, "runA"); M(575, "runB", { face: -1, kind: "old" }); M(1385, "runA", { face: -1 }); M(1880, "runB", { face: -1, kind: "pup" });
  for (const [i, x] of holes.entries()) at(x, G, () => holeMouth(c, 74, s, i, true));
  at(960, G + 8, () => thrown(c, 300, 60, s)); at(935, G, () => meerkat(c, 165, "carryA", { kind: "you", light: -1, seed: 3 }));
  at(1590, G - 300, () => { at2(-34, -100, () => whistleRings(c, 330, INK.earth, { from: 2.4, to: 4.05, rings: 5 })); meerkat(c, size, "whistle", { face: -1, light: -1, seed: 9 }); });
  at(622, 412, () => bird(c, 545, "eagleDive", { light: -1, shadeDepth: 2, shade: INK.shade, off: 2 }));
  print(1920, 1080, 6); at(960, 22, () => bar(c, 470, 0.86, 0.3, "way"));
}
const at2 = at;
function burrow(s: Scheme, G: number, holes: number[], rooms: [number, number, number, number][], k = 1): void {
  holes.forEach((x, i) => { const [rx, ry, rw, rh] = [...rooms].sort((a, b) => Math.abs(a[0] - x) - Math.abs(b[0] - x))[0], dx = rx - x, e: Pt = [rx - Math.sign(dx) * rw * 0.3, ry - rh * 0.5]; tunnel(c, [[x, G - 4], [x + dx * 0.04, G + 70 * k], [x + dx * 0.2, (G + ry) / 2 + 14 * k], e], [27 * k, 23 * k, 24 * k, 30 * k], s, i); });
  for (let i = 1; i < rooms.length; i++) { const a = rooms[i - 1], b = rooms[i]; tunnel(c, [[a[0] + a[2] * 0.3, a[1] - a[3] * 0.45], [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - a[3] * 0.1], [b[0] - b[2] * 0.3, b[1] - b[3] * 0.45]], [24 * k, 21 * k, 24 * k], s, i + 9); }
  rooms.forEach(([x, y, w, h], i) => at(x, y, () => chamber(c, w, h, s, i + 3)));
  const cat = (x: number, y: number, z: number, pose: MeerkatPose, o: MeerkatOptions = {}) => at(x, y, () => meerkat(c, z * k, pose, { light: s.light, seed: x, ...o }));
  const [A, B, C] = rooms; cat(A[0] - 62 * k, A[1] - 4 * k, 86, "stand"); cat(A[0] + 10 * k, A[1] - 3 * k, 86, "stand", { kind: "pup" }); cat(A[0] + 72 * k, A[1] - 4 * k, 86, "runB", { face: -1 });
  if (B) { cat(B[0] - 80 * k, B[1] - 4 * k, 96, "sleep", { kind: "pup" }); cat(B[0] - 20 * k, B[1] - 4 * k, 92, "lookLeft"); cat(B[0] + 40 * k, B[1] - 4 * k, 92, "stand", { kind: "pup" }); cat(B[0] + 96 * k, B[1] - 4 * k, 88, "stand", { face: -1 }); }
  if (C) { cat(C[0] - 60 * k, C[1] - 4 * k, 86, "runA"); cat(C[0] + 50 * k, C[1] - 4 * k, 88, "stand", { face: -1 }); }
}
function keyB(): void {
  const s = scheme("dry", "evening", "bold"), G = 772, size = 258, M = (x: number, pose: MeerkatPose, o: MeerkatOptions = {}, z = size) => at(x, G, () => meerkat(c, z, pose, { light: 1, seed: x, rim: s.sandCut, rimWide: 2.4, shadeDepth: 7, off: 3, ...o }));
  sky(c, 1920, G, s, 9, { x: 1640, y: 330, r: 262 });
  at(0, G, () => dunes(c, 1920, 300, s, "far", 3)); at(0, G, () => dunes(c, 1920, 170, s, "mid", 21)); at(0, G, () => dunes(c, 1920, 74, s, "near", 14));
  at(0, G, () => ground(c, 1920, 1080 - G, s, 5, { slab: 62, scale: 1.7 }));
  burrow(s, G, [215, 1430], [[560, 1046, 540, 165], [1300, 1050, 500, 165]], 1.75);
  at(1690, G, () => deadTree(c, 395, s, 6)); at(1590, G, () => food(c, 130, 84, 0.8, s, 7)); at(30, G, () => food(c, 200, 90, 0.7, s, 2));
  for (const [i, x] of [215, 1430].entries()) at(x, G, () => holeMouth(c, 175, s, i));
  M(272, "dive", { sink: 0.7, face: -1 }); M(152, "dive", { sink: 0.55 }); M(212, "dive", { sink: 0.15 });
  M(1375, "dive", { sink: 0.62 }); M(1432, "dive", { sink: 0.2, face: -1 }); M(1492, "dive", { sink: 0.5, kind: "pup" });
  M(455, "runA", { face: -1 }, 190); M(1870, "runA", { face: -1, kind: "old" }, 205);
  for (const [i, x] of [215, 1430].entries()) at(x, G, () => holeMouth(c, 175, s, i, true));
  at(960, G + 14, () => thrown(c, 560, 150, s));
  at(1690, G - 395, () => { at2(-58, -168, () => whistleRings(c, 430, INK.earth, { from: 2.35, to: 3.75, rings: 5 })); meerkat(c, 205, "whistle", { face: -1, light: 1, seed: 9, rim: s.sandCut, rimWide: 2.4, off: 3 }); });
  at(478, 312, () => bird(c, 930, "eagleDive", { light: 1, shadeDepth: 2.4, shade: INK.shade, off: 4 }));
  at(1040, G, () => meerkat(c, 350, "carryA", { kind: "you", light: 1, seed: 3, off: 3, rimWide: 5 }));
  print(1920, 1080, 16); at(960, 20, () => bar(c, 520, 0.86, 0.86, "way"));
}
await document.fonts.load('30px "Londrina Solid"');
if (page === "key-a") keyA(); else if (page === "key-b") keyB(); else if (page === "cast") cast(c); else light(c);
