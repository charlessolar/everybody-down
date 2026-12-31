import * as Phaser from "phaser";
import type { Cat, Event, Game } from "../rules/types";
import { runTime } from "../rules/game";
import { kept } from "../screens/save";
import { session } from "../session";
import { bird, type BirdPose } from "./art/birds";
import { meerkat, type MeerkatKind, type MeerkatPose } from "./art/meerkat";
import { INK, seeded, cut, whistleRings, type Ctx } from "./art/print";
import { snake, type SnakePose } from "./art/snake";
import { Ground } from "./ground";
import { Plates, Pool } from "./plates";

/** How each of them stands in units, from the feet to the top of the head. */
const TALL: Record<MeerkatKind, number> = { you: 3.2, adult: 2.9, old: 2.75, pup: 2.9, stranger: 3 };
interface Mark { x: number; y: number; t: number; life: number; kind: "ring" | "dust" | "word" | "feather" | "taken"; text?: string; role?: MeerkatKind; vx: number; vy: number; size: number }

/** Draws what the rules say, and never tells them anything. */
export class Stage extends Phaser.Scene {
  plates!: Plates; ground!: Ground;
  back!: Pool; cats!: Pool; front!: Pool; ink!: Phaser.GameObjects.Graphics; over!: Phaser.GameObjects.Graphics;
  words: Phaser.GameObjects.Text[] = [];
  cam = 0; u = 0; floor = 0; w = 0; h = 0; shake = 0; still = 0; night = 0; low = 1; clock = 0; punch = 0;
  marks: Mark[] = []; pop = new Map<number, number>(); stood = new Map<number, { x: number; t: number }>(); knew = new Map<number, number>();
  constructor() { super("stage"); }

  create() {
    this.plates = new Plates(this);
    this.ground = new Ground(this, this.plates);
    this.back = new Pool(this, this.plates, 20); this.ink = this.add.graphics().setDepth(18);
    this.cats = new Pool(this, this.plates, 30); this.front = new Pool(this, this.plates, 40); this.over = this.add.graphics().setDepth(50);
    this.size(); this.scale.on("resize", () => this.size());
    session.onStep((g, events) => { for (const e of events) this.event(g, e); });
    session.onStart(() => { this.marks = []; this.pop.clear(); this.stood.clear(); this.knew.clear(); this.still = 0; this.cam = this.aim(); this.ground.day(session.game); });
    this.cam = this.aim(); this.ground.day(session.game);
  }
  /** Wide windows show more land, tall ones come closer. */
  size() {
    this.w = this.scale.width; this.h = this.scale.height;
    const wide = Math.min(1, Math.max(0, (this.w / this.h - 0.55) / 1.15));
    this.u = this.w / (27 + 19 * wide); this.floor = Math.round(this.h * 0.6);
    this.plates.forget(); this.ground.size(this.w, this.h, this.u, this.floor);
    const g = session.game; if (g) this.ground.day(g);
  }
  aim() {
    const g = session.game, me = g.cats[0], home = this.home(g);
    if (session.night) return home.reduce((n, h) => n + h.x, 0) / home.length; // they sleep at home, wherever the day ended
    return me.x + (g.rule.trek ? 5 : 0);
  }
  home(g: Game) { return [...g.holes].sort((p, q) => Math.abs(p.x) - Math.abs(q.x)).slice(0, 2); }
  X = (x: number) => this.w / 2 + (x - this.cam) * this.u;

  // ---- What just happened ----
  event(g: Game, e: Event) {
    const x = e.x ?? 0, puff = (n: number, size: number) => { for (let i = 0; i < n; i++) this.marks.push({ x: x + (i / n - 0.5) * size, y: 0.1, t: 0, life: 0.45 + (i % 3) * 0.12, kind: "dust", vx: (i / n - 0.5) * 7, vy: 3 + (i % 4) * 1.3, size: 0.32 + (i % 3) * 0.12 }); };
    const word = (text: string, y = 5.5) => this.marks.push({ x, y, t: 0, life: 1.5, kind: "word", text, vx: 0, vy: 0.9, size: 1 });
    switch (e.k) {
      case "whistle": {
        const by = g.cats.find((c) => c.id === (e.n ?? 0)); const y = this.height(g, by ?? g.cats[0]) + 2.2;
        this.marks.push({ x, y, t: 0, life: 0.75, kind: "ring", vx: 0, vy: 0, size: e.n ? 13 : 17 }); this.shake = Math.max(this.shake, 0.25); this.punch = 1;
        if (e.n) { word(`${e.who}!`, y + 1.4); this.still = Math.max(this.still, 0.16); }
        break;
      }
      case "in": puff(4, 1.2); break;
      case "miss": puff(14, 5); this.still = Math.max(this.still, 0.14); this.shake = 0.9; break;
      case "strike": { const prey = g.cats.find((c) => c.name === e.who); this.marks.push({ x, y: 1.2, t: 0, life: 2.6, kind: "taken", role: prey?.role ?? "adult", vx: (prey?.id ?? 0) % 2 ? 9 : -9, vy: 5.5, size: 1 }); }
        puff(16, 4); this.still = Math.max(this.still, 0.32); this.shake = 1.2; for (let i = 0; i < 7; i++) this.marks.push({ x, y: 1.5, t: 0, life: 1.3, kind: "feather", vx: (i - 3) * 1.6, vy: 5 + (i % 3), size: 0.5 }); break;
      case "hole": puff(12, 3); this.ground.day(g); break;
      case "climb": puff(2, 0.6); break;
      case "fled": case "gaveway": puff(8, 4); this.shake = 0.4; break;
      case "lost": word(e.who === "You" ? "" : `${e.who} is gone`, 3.4); break;
      case "squeak": this.marks.push({ x, y: 1.6, t: 0, life: 0.4, kind: "ring", vx: 0, vy: 0, size: 3.2 }); break;
      case "joined": word("three of them stay with you", 6); break;
      case "dust": this.shake = 0.5; break;
      case "posted": word(`${e.who} keeps watch`, 7); break;
      case "outnumbered": word("too few", 4); break;
      case "muffled": word("mff!", 4); break;
      case "home": this.ground.day(g); break;
    }
  }
  height(g: Game, c: Cat) { const p = c.post >= 0 && c.doing === "watch" ? g.posts.find((o) => o.id === c.post) : undefined; return p ? this.ground.top(p) : 0; }

  // ---- The picture ----
  update(_: number, ms: number) {
    const dt = Math.min(0.05, ms / 1000), g = session.game, s = session.see(), alive = session.running;
    if (this.still > 0) { this.still -= dt; session.pace = kept.settings.calm ? 1 : 0.06; } else session.pace = 1;
    if (alive) this.clock += dt * session.pace;
    this.cam += (this.aim() - this.cam) * (1 - Math.exp(-dt * 4.5));
    this.shake *= Math.exp(-dt * 7); this.punch *= Math.exp(-dt * 6);
    const calm = kept.settings.calm ? 0 : 1, cam = this.cameras.main;
    cam.setScroll(Math.sin(this.clock * 71) * this.shake * this.u * 0.3 * calm, Math.cos(this.clock * 83) * this.shake * this.u * 0.22 * calm);
    cam.setZoom(1 + this.punch * 0.012 * calm);
    this.ground.draw(g, this.cam, dt);
    this.back.begin(); this.cats.begin(); this.front.begin(); this.ink.clear(); this.over.clear();
    this.night += ((session.night ? 1 : 0) - this.night) * (1 - Math.exp(-dt * 3));
    this.low += ((session.card && !session.night ? 1 : 0) - this.low) * (1 - Math.exp(-dt * 4));
    cam.scrollY += this.night * this.h * 0.2 - this.low * this.h * (g.rule.trek && g.won ? 0.2 : 0.13); // the title stands in the sky, the land moves down
    if (this.night > 0.01) this.sleep(g);
    if (!session.night) { this.sky(g, s); this.beasts(g, s); this.family(g, s); this.wall(s); }
    this.flying(dt);
    this.back.end(); this.cats.end(); this.front.end();
  }

  /** Cut once for each way they look, so that the sun stays on its side. */
  cat(kind: MeerkatKind, pose: MeerkatPose, left = false) {
    const u = this.u, size = TALL[kind];
    return this.plates.cut(`cat-${kind}-${pose}-${left}`, u, [-3.2, -4.9, 3.2, 1.6], (c) => meerkat(c, size * u, pose, { kind, face: left ? -1 : 1, rim: kind === "you" ? INK.chalk : "#F0BDB0", light: this.ground.light, off: Math.max(1, u * 0.05) }));
  }
  fowl(pose: BirdPose) {
    const u = this.u, size = pose === "speck" ? 2.1 : pose === "buzzard" ? 7.6 : 6.6;
    return this.plates.cut(`bird-${pose}`, u, [-7, -8, 7, 6], (c) => bird(c, size * u, pose, { off: Math.max(1, u * 0.08) }));
  }

  family(g: Game, s: ReturnType<typeof session.see>) {
    const near = s.birds.filter((b) => b.look !== "buzzard" && b.hitsIn > 0).sort((a, b) => a.hitsIn - b.hitsIn)[0];
    const deep = new Map<number, number>();
    for (const c of g.cats) {
      const kind: MeerkatKind = c.role;
      if (c.doing === "gone" || c.id === g.carrying) continue;
      const seenAt = this.stood.get(c.id) ?? { x: c.x, t: 0 }, going = Math.abs(c.x - seenAt.x) > 0.004;
      this.stood.set(c.id, { x: c.x, t: going ? this.clock : seenAt.t });
      const moving = this.clock - (this.stood.get(c.id)!.t) < 0.09, beat = Math.floor(this.clock * (c.doing === "run" ? 13 : 9) + c.id * 0.37) % 2 === 0;
      let pose: MeerkatPose = "stand", y = this.floor, x = this.X(c.x), hop = 0, turn = 0;
      if (c.doing === "down") {
        // Under the ground they huddle in the chamber below their hole, all looking up.
        const n = deep.get(c.hole) ?? 0; deep.set(c.hole, n + 1);
        const born = this.pop.get(c.id) ?? this.clock; this.pop.set(c.id, born);
        const fall = Math.min(1, (this.clock - born) / 0.22), hole = g.holes.find((o) => o.id === c.hole);
        if (c.id === 0) { pose = "peek"; const p = this.cats.put(this.cat(kind, pose), this.X(hole?.x ?? c.x), this.floor); p.setDepth(35); continue; }
        x = this.X((hole?.x ?? c.x) + ((n % 5) - 2) * 1.15); y = this.floor + this.u * (this.ground.deep * fall + (n > 4 ? 0.2 : 0)); pose = fall < 0.7 ? "dive" : (c.id + Math.floor(this.clock * 0.8)) % 3 ? "stand" : "lookLeft";
        const p = this.cats.put(this.cat(kind, pose, n % 2 === 1), x, y); p.setDepth(19).setScale(0.95); continue;
      }
      this.pop.delete(c.id);
      if (c.doing === "eat") pose = Math.sin(this.clock * 1.7 + c.id * 2.1) > 0.86 ? "stand" : "eat";
      else if (c.doing === "dig" && !moving) pose = beat ? "digA" : "digB";
      else if (c.doing === "gather" && !moving) { pose = "together"; hop = beat ? this.u * 0.22 : 0; }
      else if (c.doing === "run") { const quick = c.wait <= 0 && moving; pose = quick ? (beat ? "runA" : "runB") : "stand"; if (quick && Math.abs(c.x - (g.holes.find((o) => o.id === c.hole)?.x ?? 99)) < 0.7) pose = "dive"; }
      else if (c.id === 0 && g.mouthFull) pose = moving ? (beat ? "carryA" : "carryB") : "carryA";
      else if (moving) pose = c.role === "old" || c.id === 0 ? (beat ? "walkA" : "walkB") : (beat ? "runA" : "runB");
      else if (c.doing === "watch") pose = Math.sin(this.clock * 0.9 + c.id) > 0.3 ? "lookLeft" : "stand";
      if (c.id && c.doing !== "eat" && c.doing !== "dig" && c.post < 0) x += (((c.id * 0.618) % 1) - 0.5) * this.u * 1.5; // never one comb of heads
      if (pose === "stand" && c.id && (c.id * 7 + Math.floor(this.clock * 0.6 + c.id * 0.31)) % 4 === 0) pose = "lookLeft";
      y -= this.height(g, c) * this.u + hop;
      if (this.marks.some((m) => m.kind === "ring" && m.t < 0.3 && Math.abs(m.x - c.x) < 0.2)) pose = "whistle";
      if (c.doing === "dizzy") turn = Math.sin(this.clock * 9) * 8;
      const left = near && c.doing === "watch" ? near.x < c.x : c.face < 0;
      const cooked = this.cat(kind, pose, left);
      // the flat blue shadow, thrown away from the sun
      this.ink.fillStyle(0x2b4a7a, 0.34).fillEllipse(x + this.ground.light * -this.u * 0.5, this.floor + this.u * 0.12, this.u * (kind === "pup" ? 1.2 : 2), this.u * 0.3);
      this.cats.put(cooked, x, y).setAngle(turn).setDepth(c.id ? 30 + c.id * 0.01 : 33);
      if (c.id && near && c.doing !== "run") { // this one would not make it any more, or only just
        const slack = near.hitsIn - runTime(g, c);
        if (slack < 2.2) this.sand(x, y - this.u * (TALL[kind] * (kind === "pup" ? 0.56 : 1) + 1.1), Math.max(0, slack / 2.2));
      }
    }
    if (s.rivals) for (let i = 0; i < s.rivals.many; i++) {
      const x = this.X(s.rivals.x + (i - (s.rivals.many - 1) / 2) * 1.35), back = g.rivals?.doing === "back", beat = Math.floor(this.clock * 9 + i * 0.6) % 2 === 0;
      const pose: MeerkatPose = g.gather !== null && s.mob ? "together" : g.rivals?.doing === "eat" ? (i % 3 ? "eat" : "stand") : beat ? "runA" : "runB";
      this.cats.put(this.cat("stranger", pose), x, this.floor - (pose === "together" && beat ? this.u * 0.2 : 0), back ? (g.rivals!.side < 0) : (g.rivals!.x > g.cats[0].x));
    }
  }

  /** Its time is running out: a drop that empties. When it is empty, a whistle comes too late for this one. */
  sand(x: number, y: number, left: number) {
    const r = this.u * (left > 0 ? 0.62 : 0.72), late = left <= 0; this.over.fillStyle(late ? 0x2b4a7a : 0x3d1d3c, 1).fillPoints(diamond(x, y, r * 1.25), true);
    if (late) { this.over.lineStyle(r * 0.26, 0xe4ecec, 1).lineBetween(x - r * 0.26, y - r * 0.32, x + r * 0.26, y + r * 0.2).lineBetween(x + r * 0.26, y - r * 0.32, x - r * 0.26, y + r * 0.2); return; }
    this.over.fillStyle(0xf3d77f, 1); const top = y - r + 2 * r * (1 - left), half = (yy: number) => r * 0.62 * Math.max(0, 1 - Math.abs(yy - y) / r);
    this.over.fillPoints(top < y ? [V(x - half(top), top), V(x + half(top), top), V(x + r * 0.62, y), V(x, y + r), V(x - r * 0.62, y)] : [V(x - half(top), top), V(x + half(top), top), V(x, y + r)], true);
  }
  sky(g: Game, s: ReturnType<typeof session.see>) {
    const lift = Math.min(1.6, (this.floor * 0.84) / this.u / 18);
    for (const b of s.birds) {
      const real = g.birds.find((o) => o.id === b.id)!; const known = b.look !== "speck";
      if (known && !this.knew.has(b.id)) { this.knew.set(b.id, this.clock); if (b.look === "buzzard" && g.day < 6) this.marks.push({ x: this.cam, y: this.floor / this.u * 0.6, t: 0, life: 1.7, kind: "word", text: "only a buzzard", vx: 0, vy: 0.3, size: 1 }); }
      const flash = known ? Math.max(0, 1 - (this.clock - this.knew.get(b.id)!) / 0.35) : 0;
      const rim = this.u * 1.6; let x = Math.max(rim, Math.min(this.w - rim, this.X(b.x))), y = this.floor - b.z * lift * this.u, pose: BirdPose = "speck", scale = 0.5 + 0.55 * Math.max(0, 1 - b.hitsIn / 9.5), turn = Math.sin(this.clock * 2.3 + b.id) * 5;
      if (b.look === "buzzard") { pose = "buzzard"; const t = this.clock * 0.9 + b.id; x += Math.sin(t) * this.u * 3; y = this.floor - (11 + Math.cos(t) * 1.2 + Math.max(0, -b.hitsIn) * 3) * lift * this.u; scale = 0.9; turn = Math.sin(t) * 9; }
      else if (b.look === "eagle") {
        if (b.hitsIn > 1.5) { pose = "eagle"; scale = 0.62 + 0.2 * (1 - b.hitsIn / 5); }
        else if (b.hitsIn > -0.12) { pose = "eagleDive"; const t = Math.max(0, b.hitsIn) / 1.5; x = this.X(b.over + real.side * (t * 7 + 0.6)); y = this.floor - this.u * (1.6 + t * t * 14 * lift); scale = 1.7 - t * 0.55; turn = 0; }
        else { pose = "eagleRise"; const t = -b.hitsIn; x = this.X(b.over + Math.sin(t * 2.6) * 2.4); y = this.floor - this.u * (3.2 + Math.min(4, t * 3) + Math.sin(this.clock * 6) * 0.35); scale = 1.25; }
      }
      this.front.put(this.fowl(pose), x, y, pose === "eagleDive" || pose === "eagle" || pose === "eagleRise" ? real.side > 0 : false).setScale(scale * (1 + flash * 0.5)).setAngle(turn).setDepth(pose === "eagleDive" || pose === "eagleRise" ? 45 : 12);
      if (pose === "buzzard") continue;
      // Its shadow on the sand: wide and faint while it is far, hard and small when it comes.
      const t = Math.max(0, b.hitsIn) / 9.5, half = this.u * (1.7 + t * 6.5), cx = this.X(b.over), cy = this.floor + this.u * 0.28;
      this.ink.fillStyle(0x2b4a7a, 0.85 - t * 0.5).fillPoints(wings(cx, cy, half, this.u * (0.42 + t * 0.2)), true);
    }
  }
  beasts(g: Game, s: ReturnType<typeof session.see>) {
    if (g.rule.trek) { // the next post on the way
      const me = g.cats[0], next = g.posts.filter((p) => p.x > me.x + 1.5).sort((a, b) => a.x - b.x)[0];
      if (next) { const x = Math.min(this.w - this.u * 1.5, this.X(next.x)), y = this.floor - (this.ground.top(next) + 1.3 + 0.3 * Math.sin(this.clock * 5)) * this.u, r = this.u * 0.75; this.over.fillStyle(0x3d1d3c, 1).fillPoints([V(x - r * 1.25, y - r * 0.75), V(x + r * 1.25, y - r * 0.75), V(x, y + r * 1.35)], true).fillStyle(0xf3d77f, 1).fillPoints([V(x - r * 0.78, y - r * 0.48), V(x + r * 0.78, y - r * 0.48), V(x, y + r * 0.85)], true); }
    }
    for (const k of g.snakes) {
      if (k.doing === "in") { const x = this.X(k.x); this.over.fillStyle(0x2b4a7a, 1).fillPoints(diamond(x, this.floor - this.u * 0.35, this.u * (0.34 + 0.05 * Math.sin(this.clock * 8))), true); continue; }
      const mob = s.mob && Math.abs((g.gather ?? 99) - k.x) < 4, pose: SnakePose = mob ? "reared" : Math.floor(this.clock * 5) % 2 ? "crawlA" : "crawlB";
      const key = this.plates.cut(`snake-${pose}`, this.u, [-4.3, -4.6, 4.7, 1], (c) => snake(c, 6.4 * this.u, pose, { off: this.u * 0.05 }));
      const goal = g.holes.find((o) => o.id === k.to)?.x ?? 0;
      if (k.doing !== "flee") { // where it is, also when it is still beside the picture
        const rim = this.u * 2.2, x = Math.max(rim, Math.min(this.w - rim, this.X(k.x))), beat = 1 + 0.12 * Math.sin(this.clock * 9), y = this.floor - this.u * (Math.abs(x - this.X(k.x)) > 1 ? 1.6 : 2.7);
        this.over.fillStyle(0x2b4a7a, 1).fillPoints(diamond(x, y, this.u * 0.95 * beat), true).fillStyle(0xe4ecec, 1).fillPoints([V(x - this.u * 0.11, y - this.u * 0.5), V(x + this.u * 0.11, y - this.u * 0.5), V(x + this.u * 0.05, y + this.u * 0.12), V(x - this.u * 0.05, y + this.u * 0.12)], true).fillCircle(x, y + this.u * 0.32, this.u * 0.09);
      }
      this.cats.put(key, this.X(k.x), this.floor + this.u * 0.1, k.doing === "flee" ? k.side < 0 : goal < k.x).setDepth(34);
    }
  }
  /** The wall of dust: inside it the lookout is blind. */
  wall(s: ReturnType<typeof session.see>) {
    if (!s.dust) return;
    const u = this.u, high = Math.ceil(this.floor / u) + 1, key = this.plates.cut("dust", u, [0, -high, 32, 1.6], (c) => dustWall(c, 32 * u, high * u, 1.6 * u, u));
    this.front.put(key, this.X(s.dust.from - 1) + Math.sin(this.clock * 3) * u * 0.3, this.floor).setDepth(42).setAlpha(0.94).setScale((s.dust.to - s.dust.from + 2) / 32, 1);
  }
  /** Night: the ground moves up, and they sleep in the rooms they dug. */
  sleep(g: Game) {
    const u = this.u, a = this.night, top = -this.h * 0.1;
    this.over.fillStyle(0x24284f, 0.86 * a).fillRect(-40, top, this.w + 80, this.floor - top);
    this.over.fillStyle(0xe4ecec, a); for (let i = 0; i < 70; i++) { const x = (i * 9301 + 49297) % 9973 / 9973 * this.w, y = (i * 7919 + 1013) % 6037 / 6037 * this.floor * 0.9; this.over.fillPoints(diamond(x, y, u * (0.07 + 0.05 * Math.abs(Math.sin(this.clock * 1.3 + i)))), true); }
    if (!session.night) return;
    const home = this.home(g), all = session.night.family;
    all.forEach((m, i) => {
      const hole = home[i % home.length], n = Math.floor(i / home.length), x = this.X(hole.x + ((n % 4) - 1.5) * 1.55), y = this.floor + (this.ground.deep - Math.floor(n / 4) * 0.45) * u + Math.sin(this.clock * 1.6 + i) * u * 0.03;
      const up = m.id === 0; this.cats.put(this.cat(m.role, up ? "lookLeft" : "sleep"), x, y, i % 3 === 1).setDepth(19 + (4 - Math.floor(n / 4)) * 0.01).setScale(up ? 0.85 : 0.95);
    });
  }
  flying(dt: number) {
    let n = 0;
    for (const m of this.marks) {
      m.t += dt * (this.still > 0 ? 0.35 : 1); const p = m.t / m.life; if (p >= 1) continue;
      m.x += m.vx * dt * (1 - p); m.y = Math.max(0, m.y + m.vy * dt); if (m.kind === "dust") m.vy -= 16 * dt; if (m.kind === "feather") m.vy = Math.max(-1.6, m.vy - 9 * dt);
      const x = this.X(m.x), y = this.floor - m.y * this.u;
      if (m.kind === "ring") {
        const step = Math.min(5, Math.floor(p * 6)), key = this.plates.cut(`ring-${step}`, this.u, [-18, -18, 18, 18], (c, u) => whistleRings(c, 30 * u, INK.earth, { grow: (step + 1) / 6 }));
        this.front.put(key, x, y).setScale(m.size / 17).setAlpha(1 - p * p).setDepth(44);
      } else if (m.kind === "taken") { // the eagle carries it away
        const left = m.vx < 0; this.front.put(this.cat(m.role!, "limp"), x, y + this.u * 1.6, left).setDepth(46);
        this.front.put(this.fowl("eagleRise"), x, y - this.u * 1.6, left).setDepth(47).setScale(1.3, 1.3 * (0.86 + 0.14 * Math.sin(m.t * 17)));
      } else if (m.kind === "word") {
        const t = this.words[n] ??= this.add.text(0, 0, "", { fontFamily: "Londrina Solid", color: INK.earth, stroke: INK.chalk }).setOrigin(0.5).setDepth(60); n++;
        t.setVisible(true).setText(m.text ?? "").setFontSize(Math.round(this.u * 1.35)).setStroke(INK.chalk, this.u * 0.3).setPosition(x, y).setScale(1 + 0.5 * Math.max(0, 1 - m.t / 0.12)).setAlpha(Math.min(1, (1 - p) * 3));
      } else if (m.kind === "feather") this.over.fillStyle(0x81404a, 1 - p).fillPoints(diamond(x + Math.sin(m.t * 9 + m.vx) * this.u * 0.5, y, this.u * m.size * 0.6), true);
      else this.over.fillStyle(this.ground.dust, 1 - p * 0.6).fillPoints(diamond(x, y, this.u * m.size * (1 - p * 0.5)), true);
    }
    for (let i = n; i < this.words.length; i++) this.words[i].setVisible(false);
    this.marks = this.marks.filter((m) => m.t < m.life);
  }
}
/** A standing wave of sand, billowing at its top and front, cut in rows. */
function dustWall(c: Ctx, w: number, h: number, deep: number, u: number) {
  const r = seeded(9), edge = (y: number) => u * (1.2 + Math.sin(y / u * 0.9) * 0.7 + Math.sin(y / u * 2.3) * 0.35);
  const body = new Path2D(); body.moveTo(edge(-h), -h); body.lineTo(w - edge(-h + 3), -h);
  for (let y = -h; y <= deep; y += u * 0.5) body.lineTo(w - edge(y + 3 * u), y);
  for (let y = deep; y >= -h; y -= u * 0.5) body.lineTo(edge(y), y);
  body.closePath(); c.fillStyle = "#C98A80"; c.fill(body); c.save(); c.clip(body);
  for (const [ink, many, size] of [["#A8616A", 150, 3.4], ["#E3AFA3", 190, 2.6], ["#F0CDBF", 70, 1.8]] as const) { const p = new Path2D(); for (let i = 0; i < many; i++) { const x = r() * w, y = -h + r() * (h + deep), curl = Math.sin(y / u * 0.5 + x / u * 0.3); cut(p, x, y, u * size * (0.6 + r()), u * 0.26 * (0.5 + r()), curl * 0.7, 0.4); } c.fillStyle = ink; c.fill(p); }
  c.restore();
}
const V = (x: number, y: number) => new Phaser.Math.Vector2(x, y);
/** The one shape of the game: a lozenge cut with a gouge. */
const diamond = (x: number, y: number, r: number) => [V(x, y - r), V(x + r * 0.62, y - r * 0.05), V(x + r * 0.08, y + r), V(x - r * 0.62, y + r * 0.08)];
const wings = (x: number, y: number, a: number, b: number) => [V(x - a, y), V(x - a * 0.55, y - b * 0.7), V(x - a * 0.12, y - b * 0.25), V(x, y - b * 0.8), V(x + a * 0.12, y - b * 0.25), V(x + a * 0.55, y - b * 0.7), V(x + a, y), V(x + a * 0.5, y + b * 0.1), V(x + a * 0.1, y + b), V(x - a * 0.1, y + b), V(x - a * 0.5, y + b * 0.1)];
