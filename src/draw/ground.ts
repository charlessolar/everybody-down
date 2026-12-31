import type * as Phaser from "phaser";
import type { Game, Post } from "../rules/types";
import { chamber, dunes, figTree, food, ground, holeMouth, post, sky, sprigs, tunnel, buried } from "./art/land";
import { cut, scheme, seeded, type Ctx, type LookName, type Scheme, type TimeName } from "./art/print";
import { Pool, type Plates } from "./plates";

/** Depth for a room: the back wall lies in shadow under the roof, and the floor is lit. */
function hollow(c: Ctx, w: number, h: number, s: Scheme) {
  const r = seeded(31), dark = new Path2D(), lit = new Path2D();
  c.save(); c.globalCompositeOperation = "source-atop";
  for (let i = 0; i < 70; i++) { const t = r(), x = (r() - 0.5) * w * 1.05; cut(dark, x, -h * (0.98 - t * t * 0.62), w * (0.05 + r() * 0.09), h * 0.05 * (1.25 - t), 0.04, 0.35); }
  for (let i = 0; i < 26; i++) cut(lit, (r() - 0.5) * w * 0.95, -h * r() * r() * 0.34, w * (0.04 + r() * 0.07), h * 0.026, 0, 0.35);
  c.globalAlpha = 0.5; c.fillStyle = s.earth; c.fill(dark); c.globalAlpha = 0.75; c.fillStyle = s.sand; c.fill(lit); c.restore();
}
const TILE = 30; // units in one piece of the ground, before it repeats
/** The land: sky, three rows of dunes, the slab of sand, the dark earth and what is dug into it. */
export class Ground {
  w = 0; h = 0; u = 1; floor = 0; deep = 6.2; light: -1 | 0 | 1 = -1; dust = 0xf3ac9f;
  private s: Scheme = scheme(); private tag = ""; private back?: Phaser.GameObjects.Image;
  private rows: { layer: "far" | "mid" | "near"; key: string; slow: number; wide: number }[] = [];
  private land: Pool; private dug: Pool; private lip: Pool; private seed = 1; private tiles: string[] = []; private things: string[] = []; private weeds: string[] = []; private opened = new Map<number, number>(); private known = 0;
  constructor(private scene: Phaser.Scene, private plates: Plates) { this.land = new Pool(scene, plates, 5); this.dug = new Pool(scene, plates, 16); this.lip = new Pool(scene, plates, 36); }
  size(w: number, h: number, u: number, floor: number) { this.w = w; this.h = h; this.u = u; this.floor = floor; this.deep = Math.min(6.8, (h - floor) / u - 3); this.tag = ""; }

  /** A new day has its own light. The days walk from morning to evening, and the long walk ends in the evening. */
  day(g: Game) {
    const look = g.rule.look as LookName, time: TimeName = g.day === 9 ? "evening" : g.day % 3 === 1 ? "morning" : g.day % 3 === 2 ? "noon" : "evening";
    const painted: LookName = look === "trek" ? "dry" : look;
    const tag = `${painted}-${time}-${Math.round(this.u * 10)}-${this.w}x${this.h}`;
    if (this.seed !== g.seed) { this.seed = g.seed; this.opened.clear(); }
    this.known = g.holes.length;
    if (tag === this.tag) return;
    this.plates.forget(); this.tag = tag;
    const s = this.s = scheme(painted, time, "bold"), { u, w, floor } = this;
    this.light = s.light; this.dust = parseInt(s.sandCut.slice(1), 16);
    const sun = { x: w * (time === "morning" ? 0.1 : time === "noon" ? 0.9 : 0.5), y: floor * (time === "noon" ? 0.24 : time === "morning" ? 0.42 : 0.62), r: Math.min(w, floor) * (time === "evening" ? 0.24 : 0.1) };
    const up = Math.ceil(this.h * 0.22); // more sky above the picture, for when the land moves down
    const skyKey = this.plates.cut("sky", 1, [0, 0, w + 40, floor + 60 + up], (c) => sky(c, w + 40, floor + 60 + up, s, 3, { ...sun, y: sun.y + up }));
    this.back ??= this.scene.add.image(0, 0, "__DEFAULT").setDepth(0); this.plates.dress(this.back, skyKey).setPosition(-20, -20 - up);
    this.rows = ([["far", 0.1, 11], ["mid", 0.24, 7], ["near", 0.5, 4.2]] as const).map(([layer, slow, tall], i) => {
      const wide = Math.ceil(w * 1.15 + 10), key = this.plates.cut(`dunes-${layer}`, 1, [0, -tall * u * 1.35, wide, 50], (c) => dunes(c, wide, tall * u, s, layer, 11 + i * 7, 44));
      return { layer, key, slow, wide };
    });
    const under = (this.h * 1.24 - floor) / u + 1.5; // at night the picture moves up
    this.tiles = [0].map((i) => this.plates.cut(`ground-${i}`, u, [0, -1.4, TILE + 0.1, under], (c) => ground(c, (TILE + 0.1) * u, under * u, s, 40 + i, { slab: 1.9 * u, scale: u / 33 })));
    this.things = (["stone", "bone", "root"] as const).map((k, i) => this.plates.cut(`buried-${k}`, u, [-2, -2, 2, 2], (c) => buried(c, (k === "bone" ? 1.4 : 2.4) * u, k, s, i + 2)));
    this.weeds = [0, 1, 2].map((i) => this.plates.cut(`sprigs-${i}`, u, [-3, -2.4, 3, 0.3], (c) => { c.translate(-2.5 * u, 0); sprigs(c, 5 * u, 1.7 * u, s, 5 + i, 1); }));
  }
  /** Height of the flat top in units. */
  top(p: Post) { return p.kind === "fig" ? 6.4 : 1.6 + p.high * 4.6; }

  draw(g: Game, cam: number, dt: number) {
    if (this.known !== g.holes.length) this.known = g.holes.length;
    const { u, w, floor, s } = this, X = (x: number) => w / 2 + (x - cam) * u;
    this.land.begin(); this.dug.begin(); this.lip.begin();
    this.rows.forEach((r, i) => {
      const step = r.wide * 2, off = ((-cam * u * r.slow) % step + step) % step; // every second piece is mirrored, so that the seams fit
      for (let k = -2; k < 3; k++) { const x = off + k * r.wide; if (x < w && x + r.wide > 0) { const one = this.land.put(r.key, 0, floor + 6, k % 2 !== 0); one.setOrigin(0, one.originY).setPosition(x, floor + 6).setDepth(1 + i); } }
    });
    const first = Math.floor((cam - w / u / 2) / TILE);
    for (let i = first; i * TILE < cam + w / u / 2; i++) { const one = this.land.put(this.tiles[0], 0, floor, i % 2 !== 0); one.setOrigin(0, one.originY).setPosition(X(i * TILE), floor).setDepth(8); }
    for (let i = first * 3; i * 8 < cam + w / u / 2; i++) { const n = (Math.imul(i, 2654435761) >>> 7) % 97; if (n % 3 === 0) this.land.put(this.things[n % 13 === 0 ? 1 : n % 2 ? 2 : 0], X(i * 8 + (n % 5)), floor + u * (3.4 + (n % 6))).setDepth(9); if (n % 2 === 0) this.land.put(this.weeds[n % 3], X(i * 8 + 3 + (n % 4)), floor + 2).setDepth(14); }
    this.burrow(g, X, dt);
    for (const p of g.patches) {
      const left = Math.ceil((p.food / p.full) * 5) / 5, rich = p.rate > 1.2 ? 1.5 : p.rate > 0.8 ? 1.1 : 0.7;
      const key = this.plates.cut(`food-${rich}-${left}-${p.id % 3}`, u, [-3, -4, 3, 0.4], (c) => food(c, (3 + rich) * u, (1.3 + rich * 0.9) * u, left, s, 3 + (p.id % 3)));
      this.land.put(key, X(p.x), floor + 2).setDepth(p.id % 2 ? 15 : 24);
    }
    for (const p of g.posts) {
      const h = this.top(p), key = this.plates.cut(`post-${p.kind}-${p.high}-${p.id % 3}`, u, p.kind === "fig" ? [-14, -17, 14, 1.5] : [-7, -h - 4, 7, 1], (c) => (p.kind === "fig" ? figTree(c, 15 * u, s, 4) : post(c, h * u, p.kind as "mound" | "tree" | "rock", s, 2 + (p.id % 3))));
      this.land.put(key, X(p.x), floor + 1).setDepth(17);
    }
    if (g.rule.trek && cam > 60) for (let i = 0; i < 22; i++) { // the green valley
      const wet = scheme("green", "morning", "bold"), x = 86 + i * 1.7, k = i % 3;
      this.land.put(k ? this.plates.cut(`wet-${k}`, u, [-3, -4, 3, 0.4], (c) => food(c, 4.4 * u, 2.2 * u, 1, wet, 3 + k)) : this.plates.cut("wet-sprigs", u, [-3, -2.4, 3, 0.3], (c) => { c.translate(-2.5 * u, 0); sprigs(c, 5 * u, 1.9 * u, wet, 8, 2); }), X(x), floor + 2).setDepth(i % 2 ? 15 : 25);
    }
    this.land.end(); this.dug.end(); this.lip.end();
  }

  /** Each hole goes down to a chamber of its own, and neighbors are joined. New ones open slowly. */
  private burrow(g: Game, X: (x: number) => number, dt: number) {
    const { u, floor, s, deep } = this, holes = [...g.holes].sort((a, b) => a.x - b.x);
    for (const h of holes) {
      const was = this.opened.get(h.id), grow = was === undefined ? (g.t < 0.2 ? 1 : 0.05) : Math.min(1, was + dt * 1.6); this.opened.set(h.id, grow);
      const shaft = this.plates.cut(`shaft-${h.id % 3}`, u, [-3, -0.2, 3, deep + 0.6], (c) => tunnel(c, [[0, 0], [(h.id % 3 - 1) * 0.5 * u, deep * 0.45 * u], [0, (deep - 1.2) * u]], [0.75 * u, 0.72 * u, 0.9 * u], s, h.id + 1));
      const room = this.plates.cut("room", u, [-4.6, -4.6, 4.6, 1.2], (c) => { chamber(c, 6.6 * u, 3.3 * u, s, 5); hollow(c, 6.6 * u, 3.3 * u, s); });
      const mouth = this.plates.cut("mouth", u, [-3, -1.6, 3, 1.6], (c) => holeMouth(c, 1.7 * u, s, 3)), front = this.plates.cut("mouth-front", u, [-3, -1.6, 3, 1.6], (c) => holeMouth(c, 1.7 * u, s, 3, true));
      this.dug.put(shaft, X(h.x), floor + u * 0.3).setDepth(10).setScale(1, grow);
      this.dug.put(room, X(h.x), floor + deep * u).setDepth(11).setScale(grow);
      this.dug.put(mouth, X(h.x), floor).setDepth(16); this.lip.put(front, X(h.x), floor);
    }
    for (let i = 1; i < holes.length; i++) {
      const a = holes[i - 1], b = holes[i], gap = b.x - a.x; if (gap > 16 || gap < 3) continue;
      const wide = Math.round(gap), key = this.plates.cut(`way-${wide}`, u, [-wide / 2 - 1, -1.4, wide / 2 + 1, 1.8], (c) => tunnel(c, [[-wide / 2 * u, 0], [0, 0.7 * u], [wide / 2 * u, 0]], [0.62 * u, 0.5 * u, 0.62 * u], s, wide));
      this.dug.put(key, X((a.x + b.x) / 2), floor + (deep - 0.9) * u).setDepth(10);
    }
    const at = Math.max(4.4, deep + 3.1); // the rooms dug at night lie below the first ones
    g.rooms.forEach((r, i) => {
      const x = [-4.6, 4.6, 0][i] ?? 0, key = this.plates.cut(`extra-${r}`, u, [-3.4, -4.4, 3.4, 1.4], (c) => { tunnel(c, [[0, -1.5 * u], [0, -4.2 * u]], [0.6 * u, 0.6 * u], s, i + 3); chamber(c, 4.4 * u, 2 * u, s, 9 + i); if (r === "larder") food(c, 3.4 * u, 1.3 * u, 1, s, 5); if (r === "echo") for (let q = 1; q < 5; q++) { c.strokeStyle = s.sand; c.lineWidth = u * 0.1; c.beginPath(); c.arc(-1.2 * u, -0.9 * u, q * 0.42 * u, -0.8, 0.8); c.stroke(); }
        if (r === "nursery") sprigs(c, 3 * u, 0.5 * u, scheme("green"), 4, 2); });
      this.dug.put(key, X(x), floor + at * u).setDepth(9.5);
    });
    for (const d of g.digs) { const key = this.plates.cut("mouth", u, [-3, -1.6, 3, 1.6], (c) => holeMouth(c, 1.7 * u, s, 3)); this.dug.put(key, X(d.x), floor).setDepth(16).setScale(0.3 + 0.14 * Math.min(5, d.work)); }
  }
}
