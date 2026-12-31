/** The two sheets. Change LOOK and both are printed again in the other look. */
import { INK, field, flecks, grain, scheme, seeded, thrown, whistleRings, type Ctx, type Cut, type LookName, type Scheme, type TimeName } from "../src/draw/art/print";
import { MEERKAT_POSES, meerkat, type MeerkatKind, type MeerkatOptions, type MeerkatPose } from "../src/draw/art/meerkat";
import { bird, type BirdPose } from "../src/draw/art/birds";
import { snake, type SnakePose } from "../src/draw/art/snake";
import { buried, chamber, deadTree, dunes, figTree, food, ground, holeMouth, rock, sky, sprigs, termiteMound, tunnel } from "../src/draw/art/land";
export const LOOK: { time: TimeName; cut: Cut } = { time: "morning", cut: "fine" };
const W = 1920, H = 1400;
const at = (c: Ctx, x: number, y: number, f: () => void) => { c.save(); c.translate(x, y); f(); c.restore(); };
const say = (c: Ctx, t: string, x: number, y: number, z = 22, a: CanvasTextAlign = "center", ink: string = INK.earth) => { c.font = `${z}px "Londrina Solid"`; c.textAlign = a; c.fillStyle = ink; c.fillText(t, x, y); };
const shelf = (c: Ctx, y: number, s: Scheme, x = 0, w = W) => { c.fillStyle = s.sand; c.fillRect(x, y, w, 12); field(c, x, y + 3, w, 9, 70, 6, seeded(y), s.sandCut, (_x, _y, q) => q < 0.4 ? null : { len: 50 * q, wide: 3, angle: 0 }); };
const press = (c: Ctx) => { grain(c, 0, 0, W, H, 3, INK.chalk, 0.12, 8); grain(c, 0, 0, W, H, 4, INK.earth, 0.05, 12); flecks(c, 0, 0, W, H, 5, INK.chalk, 0.35); };

export function cast(c: Ctx): void {
  const s = scheme("dry", LOOK.time, LOOK.cut), paper = scheme("dry", "morning"); sky(c, W, H, paper, 3);
  const cat = (x: number, y: number, z: number, p: MeerkatPose, o: MeerkatOptions = {}) => at(c, x, y, () => meerkat(c, z, p, { light: s.light, ...o }));
  say(c, "EVERYBODY DOWN: THE CAST", 40, 48, 38, "left");
  const five: [MeerkatKind, string][] = [["you", "you, the lookout"], ["adult", "a grown one"], ["old", "Oma"], ["pup", "Pim, a pup"], ["stranger", "a stranger"]];
  c.fillStyle = s.mid; c.fillRect(0, 175, W, 190); shelf(c, 365, s);
  five.forEach(([kind, name], i) => { cat(150 + i * 215, 365, 250, "stand", { kind }); say(c, name, 150 + i * 215, 404); });
  cat(1225, 365, 250, "together", { kind: "adult" }); say(c, "stand together", 1225, 404); cat(1455, 365, 250, "carryA", { kind: "you" }); say(c, "you carry Pim", 1455, 404); cat(1745, 365, 250, "eat"); say(c, "head in the sand", 1745, 404);
  shelf(c, 560, s); MEERKAT_POSES.forEach((p, i) => { const x = 62 + i * 112; if (p === "limp") cat(x, 500, 92, p); else cat(x, 560, 92, p); say(c, p, x, 592, 18); });
  say(c, "true size on a 1920 screen (100 px)", 40, 632, 20, "left"); shelf(c, 752, s, 0, 1150); five.forEach(([kind], i) => { cat(70 + i * 105, 752, 100, "stand", { kind }); cat(640 + i * 108, 752, 100, i === 4 ? "runA" : i === 1 ? "eat" : i === 2 ? "runB" : "runA", { kind }); });
  say(c, "smallest size (34 px)", 1190, 632, 20, "left"); shelf(c, 752, s, 1180, 740); five.forEach(([kind], i) => { cat(1215 + i * 45, 752, 34, "stand", { kind }); }); (["eat", "runA", "dive", "together", "carryA", "digA", "peek", "sleep"] as MeerkatPose[]).forEach((p, i) => cat(1470 + i * 56, 752, 34, p, { kind: p === "carryA" ? "you" : "adult" }));
  say(c, "only the outline", 40, 796, 20, "left"); c.fillStyle = INK.earth; c.fillRect(0, 930, W, 3); const k = INK.earth; five.forEach(([kind], i) => cat(75 + i * 105, 930, 104, "stand", { kind, silhouette: k }));
  (["eat", "runA", "runB", "dive", "peek", "together", "digA", "sleep", "carryA", "whistle"] as MeerkatPose[]).forEach((p, i) => cat(610 + i * 133, 930, 104, p, { silhouette: k }));
  const birds: [BirdPose, string, number][] = [["speck", "a speck: which?", 60], ["eagle", "eagle: narrow, bent", 300], ["buzzard", "buzzard: broad, ragged", 300], ["eagleDive", "it strikes", 235]];
  const xs = [90, 330, 690, 1010]; for (const [i, [p, name, z]] of birds.entries()) { const y = p === "eagleDive" ? 1150 : 1090; at(c, xs[i], y, () => bird(c, z, p, { light: s.light, shade: INK.shade, shadeDepth: 1.6 })); say(c, name, xs[i], 1290, 20); }
  birds.forEach(([p, , z], i) => at(c, [1220, 1370, 1590, 1800][i], p === "eagleDive" ? 1100 : 1070, () => bird(c, z * 0.6, p, { silhouette: k })));
  shelf(c, 1250, s, 1160, 760); (["crawlA", "crawlB", "reared"] as SnakePose[]).forEach((p, i) => { at(c, 1255 + i * 180, 1250, () => snake(c, 160, p, { light: s.light, shade: INK.shade, shadeDepth: 1.2 })); }); at(c, 1800, 1250, () => snake(c, 160, "reared", { silhouette: k })); say(c, "the snake crawls, and rears", 1400, 1290, 20);
  at(c, 330, 1390, () => whistleRings(c, 85, INK.earth, { from: Math.PI, to: Math.PI * 2, rings: 4 })); say(c, "a whistle: rings of cuts", 440, 1372, 20, "left"); press(c);
}
function scene(c: Ctx, x: number, y: number, w: number, h: number, s: Scheme, seed: number, sun: [number, number], what: "home" | "trek" = "home"): void {
  c.save(); c.translate(x, y); c.beginPath(); c.rect(0, 0, w, h); c.clip(); const G = h * 0.7;
  sky(c, w, G, s, seed, { x: w * sun[0], y: h * sun[1], r: h * 0.07 }); at(c, 0, G, () => dunes(c, w, h * 0.3, s, "far", seed)); at(c, 0, G, () => dunes(c, w, h * 0.17, s, "mid", seed + 1)); at(c, 0, G, () => dunes(c, w, h * 0.08, s, "near", seed + 2));
  if (what === "trek") at(c, w * 0.8, G, () => figTree(c, h * 0.56, s, 2));
  at(c, 0, G, () => ground(c, w, h - G, s, seed, { slab: h * 0.08, scale: 0.7 })); at(c, 0, 0, () => tunnel(c, [[w * 0.62, G], [w * 0.64, G + h * 0.13], [w * 0.7, h * 0.93]], [9, 8, 9], s, 2)); at(c, w * 0.76, h * 0.97, () => chamber(c, w * 0.24, h * 0.15, s, 2));
  at(c, w * 0.22, G, () => { thrown(c, h * 0.2, h * 0.5, s); deadTree(c, h * 0.3, s, 3); }); at(c, w * 0.44, G, () => food(c, w * 0.16, h * 0.09, s.look === "drought" ? 0.15 : 0.9, s, 4)); if (what === "home") at(c, w * 0.86, G, () => { thrown(c, h * 0.2, h * 0.2, s); termiteMound(c, h * 0.2, s, 2); }); at(c, 0, G, () => sprigs(c, w, h * 0.05, s, seed, 1));
  at(c, w * 0.62, G, () => holeMouth(c, 26, s, 1)); at(c, w * 0.22, G - h * 0.3, () => meerkat(c, h * 0.2, "stand", { kind: "you", light: s.light }));
  for (const [u, p, k] of [[0.4, "eat", "adult"], [0.5, "eat", "old"], [0.56, "stand", "pup"], [0.71, "runA", "adult"]] as [number, MeerkatPose, MeerkatKind][]) at(c, w * u, G, () => { thrown(c, h * 0.1, h * 0.15, s); meerkat(c, h * 0.2, p, { kind: k, light: s.light, face: u > 0.7 ? -1 : 1 }); });
  c.restore(); c.strokeStyle = INK.earth; c.lineWidth = 4; c.strokeRect(x, y, w, h);
}
export function light(c: Ctx): void {
  const s = scheme("dry", LOOK.time, LOOK.cut); c.fillStyle = INK.chalk; c.fillRect(0, 0, W, H); say(c, "COLOUR, LIGHT, MATERIAL", 40, 48, 38, "left");
  ([["sand", "ground, all that is home"], ["earth", "earth, ink, every line"], ["chalk", "sky, paper, your outline"], ["straw", "look here: you, food, sun, claws"], ["indigo", "danger: eagle, snake, mask"]] as const).forEach(([n, use], i) => { const x = 40 + i * 372; c.fillStyle = INK[n]; c.fillRect(x, 70, 350, 92); c.save(); c.beginPath(); c.rect(x, 70, 350, 92); c.clip(); field(c, x + 20, 84, 300, 74, 90, 16, seeded(i + 2), n === "chalk" ? "#C9D3D6" : n === "earth" ? s.earthCut : n === "indigo" ? "#6E8CB4" : n === "straw" ? "#FBEBB4" : s.sandCut, (_x, _y, q) => q < 0.3 ? null : { len: 80 * q, wide: 5 * q, angle: 0.03 }); c.restore(); c.strokeStyle = INK.earth; c.lineWidth = 3; c.strokeRect(x, 70, 350, 92); say(c, `${INK[n]}  ${use}`, x, 188, 19, "left"); });
  (["morning", "noon", "evening"] as TimeName[]).forEach((t, i) => { scene(c, 40 + i * 620, 214, 600, 330, scheme("dry", t, LOOK.cut), 4 + i, [[0.09, 0.3], [0.5, 0.12], [0.92, 0.34]][i] as [number, number]); say(c, ["morning: sun left, long shadows right", "noon: shadows under the feet", "evening: sun right, rose sky, longest shadows"][i], 40 + i * 620, 570, 21, "left"); });
  const tiles: [string, string, (w: number, h: number) => void][] = [
    ["sand on earth", s.earth, (w, h) => ground(c, w, h, s, 8, { slab: h * 0.5, scale: 1.6 })], ["earth, stone, bone, root", s.earth, (w, h) => { field(c, 0, 0, w, h, 90, 24, seeded(3), s.earthCut, (_x, _y, q) => q < 0.4 ? null : { len: 90 * q, wide: 6 * q, angle: 0.05 }); at(c, w * 0.3, h * 0.6, () => buried(c, 60, "stone", s, 2)); at(c, w * 0.72, h * 0.78, () => buried(c, 40, "bone", s, 3)); at(c, w * 0.72, 0, () => buried(c, 150, "root", s, 3)); }],
    ["hollow", s.earth, (w, h) => at(c, w / 2, h * 0.86, () => chamber(c, w * 0.8, h * 0.6, s, 4))], ["fur", s.mid, (w, h) => at(c, w * 0.45, h * 2.25, () => meerkat(c, 460, "stand", { kind: "you", light: s.light, off: 3 }))],
    ["feather", INK.chalk, (w, h) => at(c, w * 0.62, h * 0.75, () => bird(c, 520, "eagleDive", { light: s.light, shade: INK.shade, shadeDepth: 2, off: 3 }))], ["baked mud", s.mid, (w, h) => at(c, w * 0.45, h * 1.25, () => termiteMound(c, 280, s, 4))],
    ["dead wood", INK.chalk, (w, h) => at(c, w * 0.5, h * 1.4, () => deadTree(c, 330, s, 2))], ["rock", s.mid, (w, h) => at(c, w * 0.5, h * 1.02, () => rock(c, 120, s, 2))], ["food: full, half, eaten", s.mid, (w, h) => { for (let i = 0; i < 3; i++) at(c, w * (0.18 + i * 0.32), h, () => food(c, 60, 58, 1 - i * 0.48, s, i)); }]];
  tiles.forEach(([n, bg, f], i) => { const w = 192, h = 210, x = 40 + i * 207; c.save(); c.translate(x, 604); c.beginPath(); c.rect(0, 0, w, h); c.clip(); c.fillStyle = bg; c.fillRect(0, 0, w, h); f(w, h); c.restore(); c.strokeStyle = INK.earth; c.lineWidth = 3; c.strokeRect(x, 604, w, h); say(c, n, x, 840, 20, "left"); });
  (["dry", "green", "drought", "trek"] as LookName[]).forEach((l, i) => { const x = 40 + (i % 2) * 930, y = 868 + Math.floor(i / 2) * 260; scene(c, x, y, 910, 226, scheme(l, "morning", LOOK.cut), 11 + i, [0.07, 0.25], l === "trek" ? "trek" : "home"); say(c, ["dry: the home land", "green: after the rain, with flowers", "drought: bleached and cracked, no food at home", "trek: new land, colder hills, the fig tree at the end"][i], x, y + 249, 20, "left"); });
  press(c);
}
