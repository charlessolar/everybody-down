import { DAYS } from "../data/days";
import { join, trekLand } from "./campaign";
import { between, next } from "./rng";
import type { Bird, Campaign, Cat, Game, Post } from "./types";

export const DT = 1 / 60;
export const HEAR = 24;        // how far a whistle carries
export const EYES = 30;        // how far along the ground a lookout sees
export const FEW = 3;          // fewer others than this, and the family is lost
export const SPOTS = 2;        // how many can eat at one place
export const GROUND = 8;       // how far from its lookout a flock looks for food
export const DIG = 5;          // seconds of digging in a new hole
export const CARRY_FROM = 56;  // where the smallest one gives up walking
export const CHATTER = 12;     // how far the call to stand together carries: your own flock, not the one next door
export const TRUST = 3;        // so many lost in one day, and nobody follows you any more

const CALM = 0.6;              // so long after going under you cannot call them up yet: a nervous second tap does nothing
const COMING = 9.5;            // seconds from speck to strike
/** Versions of the two main rules, for measuring them against each other. The game always plays the first ones. */
export const HOW = {
  strike: "scatter" as "scatter" | "quiet",                // after a strike: all hide in fear | the rest eat on
  slow: 0.2,                                               // seconds slower for each false alarm in a row, three at most
  doubt: "grows" as "grows" | "none",                      // false alarms in a row make them slow | they never do
  dig: "all" as "all" | "plain" | "grubs",                  // all grown ones near it dig | only two | two, and the fresh earth has food in it
  guard: "eyes" as "eyes" | "own" | "noflock" | "loud",    // shares what it sees and waits until sure | whistles by the clock | no flock of its own | its voice reaches everybody
  sky: "height" as "height" | "open" | "luck",             // the post decides when a bird is clear | dull: always clear | hidden luck strikes
};

const dist = (a: number, b: number) => Math.abs(a - b);
const alive = (c: Cat) => c.doing !== "gone";
export const above = (c: Cat) => alive(c) && c.doing !== "down";
export const you = (g: Game) => g.cats[0];
const say = (g: Game, k: string, more: object = {}) => { g.events.push({ k, ...more }); };
/** On a high post a bird shows what it is early. On the ground it is nearly too late. */
export const clearAt = (post?: Post) => (HOW.sky === "open" ? COMING : post ? 3 + post.high * 2.2 : 2);
export const postOf = (g: Game, c: Cat) => (c.post >= 0 ? g.posts.find((p) => p.id === c.post) : undefined);

export function newGame(c: Campaign): Game {
  const day = DAYS[c.day - 1], rule = c.hard ? { ...day, need: day.need * 1.1, air: (day.air ?? 0) - 0.45 } : { ...day }; // wild: hungrier, and birds clear up later
  if (c.rooms.includes("echo") && rule.voice) rule.voice += 6;
  if (c.again) rule.air = (rule.air ?? 0) + Math.min(1.5, 0.3 * c.again); // a day that comes again shows its birds a little earlier
  const g: Game = {
    seed: c.seed, luck: Math.imul(c.seed + 77, 374761393) ^ Math.imul(c.day, 668265263) ^ Math.imul(c.again ?? 0, 1274126177), day: c.day, rule, rooms: [...c.rooms],
    step: 0, t: 0, food: 0, need: 0, cats: [], holes: [], posts: [], patches: [], digs: [], birds: [], nextBird: 0,
    birdsLeft: rule.birds, plan: [], snakes: [], rivals: null, gather: null, move: 0, mouthFull: false, carrying: -1, home: false,
    over: false, won: false, killedBy: null, why: "", count: { whistles: 0, wasted: 0, missed: 0, close: 99, caught: 0 }, cost: { hid: 0, scared: 0, strangers: 0, bare: 0, lost: 0 }, last: "", doubt: 0, squeaks: [], downAt: 0, ambush: 0, dustSide: 1, snakesAt: [], calm: false, told: 0, events: [],
  };
  const land = rule.trek ? trekLand(g.luck) : c.land;
  g.posts = land.posts.filter((p) => dist(p.x, 0) <= rule.reach).map((p) => ({ ...p }));
  g.holes = land.holes.filter((x) => dist(x, 0) <= rule.reach).map((x, id) => ({ id, x, snake: false }));
  const rate = { near: 0.7, mid: 1, far: 1.45 };
  land.patches.filter((p) => dist(p.x, 0) <= rule.reach - 1 && rule[p.zone] > 0).forEach((p, id) => {
    const safe = p.zone === "far" && land.holes.some((h) => dist(h, 0) > 8 && dist(h, 0) < 13 && h * p.x > 0);
    const food = rule[p.zone] * between(g, 0.75, 1.3) * (safe ? rule.poor ?? 1 : 1);
    g.patches.push({ id, x: p.x, food, full: food, rate: rate[p.zone] });
  });
  const quick = c.rooms.includes("listening") ? 0.55 : 1;
  g.cats = c.family.map((m) => ({
    id: m.id, name: m.name, role: m.role, x: m.id ? between(g, -3, 3) : 0, face: 1, doing: m.id ? "go" as const : "watch" as const,
    speed: m.speed, react: m.react * quick, wait: 0, called: -1, fear: 0, hole: -1, patch: -1, boss: 0, post: m.id ? -1 : 0,
    saw: structuredClone(m.saw), end: "",
  }));
  g.need = rule.need * g.cats.length * (1 - Math.min(0.6, 0.1 * (c.again ?? 0)));
  if (g.day === 1) { // nobody walks yet, so what grows at the first post has to be enough
    const here = g.patches.filter((p) => dist(p.x, 0) < GROUND), all = here.reduce((n, p) => n + p.food, 0), more = Math.max(1, g.need * 1.25 / all);
    for (const p of here) p.full = p.food *= more;
  }
  if (c.rooms.includes("larder")) g.food = g.need * 0.14;
  // The sky of the day. No three of a kind in a row, so that counting birds teaches nothing.
  let at = rule.trek ? 7 : between(g, 5, 8);
  const bag = Array.from({ length: rule.birds }, (_, i) => i < Math.round(rule.birds * rule.eagles));
  while (bag.length) {
    const eagle = bag.splice(Math.floor(next(g) * bag.length), 1)[0];
    const side = next(g) < 0.5 ? -1 : 1;
    g.plan.push({ at, eagle, side });
    if (rule.pairs && bag.length && next(g) < rule.pairs) { // two at once: the second right behind the first, from the other side
      at += between(g, 1.2, 2.4);
      g.plan.push({ at, eagle: bag.splice(Math.floor(next(g) * bag.length), 1)[0], side: -side });
    }
    at += between(g, rule.gap[0], rule.gap[1]);
  }
  if (rule.dust) { // one eagle strikes while the dust is over the land
    g.dustSide = next(g) < 0.5 ? -1 : 1;
    const hit = rule.dust[0] + rule.dust[1] * between(g, 0.4, 0.7) - COMING, eagle = g.plan.filter((p) => p.eagle).sort((a, b) => dist(a.at, hit) - dist(b.at, hit))[0];
    if (eagle) eagle.at = hit;
    g.plan.sort((a, b) => a.at - b.at);
  }
  if (rule.trek) { // the ambush comes where a hole is near, somewhere between x 64 and 90
    const spots = Array.from({ length: 14 }, (_, i) => 64 + i * 2).filter((x) => { const run = Math.min(...g.holes.map((h) => dist(h.x, x - 2))); return run > 2 && run < 5; });
    g.ambush = spots.length ? spots[Math.floor(next(g) * spots.length)] : 77;
  }
  g.snakesAt = rule.snakes.map((t) => t + between(g, -4, 4));
  return g;
}

// ---- What the player can do ----
export type Move = "move" | "whistle" | "clear" | "gather" | "dig" | "guard";
export function act(g: Game, name: Move, x = 0) {
  if (g.over) return;
  const me = you(g);
  if (name === "move") { g.move = Math.sign(Math.abs(x) < 0.3 ? 0 : x); return; }
  if (name === "whistle") {
    if (me.doing === "down" || me.doing === "run") return;
    if (g.mouthFull) { say(g, "muffled", { x: me.x }); return; }
    return whistle(g, me);
  }
  if (name === "clear") {
    if (me.doing !== "down" || g.mouthFull || g.t - g.downAt < CALM) return;
    if (g.home && !g.birds.length) g.calm = true; // the last all clear of the game
    return allClear(g, me);
  }
  if (name === "gather" && g.rule.mob) {
    if (g.mouthFull) { say(g, "muffled", { x: me.x }); return; }
    if (g.gather !== null || !above(me)) return;
    const at = trouble(g, me.x) ?? me.x;
    g.gather = at;
    say(g, "together", { x: me.x });
    for (const c of g.cats) if (c.id && above(c) && c.role !== "pup" && c.doing !== "watch" && dist(c.x, me.x) < CHATTER) { c.doing = "gather"; c.wait = c.react; c.patch = -1; }
    return;
  }
  if (name === "dig" && g.rule.dig) {
    if (me.doing !== "watch" || g.holes.some((h) => dist(h.x, me.x) < 4) || g.digs.length) return;
    g.digs.push({ x: me.x + 1.6, work: 0 });
    say(g, "dig", { x: me.x });
    return;
  }
  if (name === "guard" && g.rule.guard) return guard(g);
}
export const canDig = (g: Game) => !!g.rule.dig && you(g).doing === "watch" && !g.digs.length && !g.holes.some((h) => dist(h.x, you(g).x) < 4);
/** The next youngster who could take this post, or null. */
export function nextGuard(g: Game): Cat | null {
  const me = you(g);
  if (!g.rule.guard || me.doing !== "watch" || me.post < 0) return null;
  if (g.cats.some((c) => c.id && c.post === me.post && c.doing === "watch")) return null;
  return g.cats.find((c) => c.role === "pup" && above(c) && c.doing !== "watch" && c.id !== g.carrying && c.name !== "Pim") ?? null;
}
function guard(g: Game) {
  const me = you(g);
  if (me.doing !== "watch" || me.post < 0) return;
  const there = g.cats.find((c) => c.id && c.post === me.post && c.doing === "watch");
  if (there) { recall(g, there); return; }
  const young = nextGuard(g);
  if (!young) return;
  young.doing = "watch"; young.post = me.post; young.patch = -1; young.boss = 0;
  if (!g.rule.trek && HOW.guard !== "noflock") {
    const flock = g.cats.filter((c) => c.id && above(c) && c.boss === 0 && c.doing !== "watch");
    let stay = 3; // three grown ones stay with you, enough against a snake. The rest eat with the youngster
    flock.forEach((c) => { if (c.role !== "adult" || stay-- <= 0) { c.boss = young.id; if (c.doing === "eat") c.doing = "go"; c.patch = -1; } });
  }
  say(g, "posted", { x: me.x, who: young.name });
}
function recall(g: Game, young: Cat) {
  young.doing = "go"; young.post = -1;
  for (const c of g.cats) if (c.boss === young.id) { c.boss = 0; c.patch = -1; }
  say(g, "recalled", { x: young.x, who: young.name });
}
/** What the lookout would send the family against: the nearest snake or stranger. */
export function trouble(g: Game, x: number): number | null {
  const all = g.snakes.filter((s) => s.doing !== "flee").map((s) => s.x);
  if (g.rivals && (g.rivals.doing === "come" || g.rivals.doing === "eat")) all.push(g.rivals.x);
  const near = all.filter((one) => dist(one, x) < EYES).sort((a, b) => dist(a, x) - dist(b, x))[0];
  return near ?? null;
}

const FEAR = -2; // called down by nobody but their own fear
function whistle(g: Game, by: Cat) {
  say(g, "whistle", { x: by.x, who: by.name, n: by.id });
  if (!by.id) {
    g.count.whistles++;
    g.squeaks = g.cats.filter((c) => c.role === "pup" && c.post < 0 && above(c) && dist(c.x, by.x) < 12).map((c, i) => ({ at: g.t + 0.3 + i * 0.13, id: c.id }));
    for (const b of g.birds) if (b.t > 0 && b.whistled < 0 && !b.guarded && seen(g, by, b)) b.whistled = b.t;
  } else for (const b of g.birds) if (b.t > 0 && b.whistled < 0 && seen(g, by, b)) b.guarded = true;
  const far = by.id && HOW.guard !== "loud" ? g.rule.voice ?? HEAR : HEAR; // a small voice reaches its own flock
  if (dist(you(g).x, by.x) < far) g.gather = null;
  for (const c of g.cats) if (c.called === FEAR && dist(c.x, by.x) < far) c.called = by.id;
  for (const c of g.cats) if (above(c) && c.id !== g.carrying && c.doing !== "run" && dist(c.x, by.x) < far) { c.doing = "run"; c.wait = c === by ? 0.1 : c.react + g.doubt * HOW.slow; c.called = by.id; c.patch = -1; c.hole = -1; }
}
function allClear(g: Game, by: Cat) {
  say(g, "clear", { x: by.x, n: by.id });
  for (const c of g.cats) if ((c.doing === "down" || c.doing === "run") && (c.called === by.id || !by.id) && (c.called === by.id || dist(c.x, by.x) < HEAR + 6)) {
    c.doing = c.post >= 0 ? "watch" : "go"; c.called = -1; c.wait = c === by ? 0 : c.react * 0.6; c.patch = -1;
    if (c.post >= 0) c.doing = "go";
  }
}

// ---- One step of the world ----
export function step(g: Game) {
  if (g.over) return;
  g.events = g.events.slice(g.told); // what act() said since the last step stays, so that whoever listens after a step hears it
  g.step++; g.t = g.step * DT;
  spawn(g);
  lookout(g);
  for (const c of g.cats) if (c.id && alive(c)) family(g, c);
  young(g);
  calmDown(g);
  for (const b of [...g.birds]) bird(g, b);
  for (const s of [...g.snakes]) snake(g, s);
  rivals(g);
  end(g);
  g.told = g.events.length;
}

function spawn(g: Game) {
  while (g.squeaks.length && g.squeaks[0].at <= g.t) { const c = g.cats.find((o) => o.id === g.squeaks[0].id); g.squeaks.shift(); if (c && alive(c)) say(g, "squeak", { x: c.x, who: c.name }); }
  if (g.rule.dust && Math.abs(g.t - g.rule.dust[0]) < DT / 2) say(g, "dust", { x: g.dustSide * -g.rule.reach });
  if (g.ambush && g.mouthFull && you(g).x >= g.ambush) {
    const x = you(g).x;
    g.ambush = 0;
    for (const p of g.plan) p.at += 12;
    g.birds.push({ id: g.nextBird++, eagle: true, side: -1, t: 6, aim: x - 2, guarded: false, whistled: -1, seen: false, took: false, bare: 0, late: 0 });
    g.snakes.push({ x: x + 11, to: -1, doing: "crawl", held: 0, time: 0, side: 1, lies: true });
    say(g, "ambush", { x });
  }
  while (g.plan.length && g.plan[0].at <= g.t) {
    const p = g.plan.shift()!;
    const prey = g.cats.filter(above);
    const at = prey[Math.floor(next(g) * prey.length)] ?? you(g);
    g.birds.push({ id: g.nextBird++, eagle: p.eagle, side: p.side, t: COMING, aim: at.x, guarded: false, whistled: -1, seen: false, took: false, bare: 0, late: 0 });
  }
  if (g.snakesAt.some((at) => Math.abs(g.t - at) < DT / 2)) {
    const side = next(g) < 0.5 ? -1 : 1, x = you(g).x + side * 17;
    const to = [...g.holes].sort((a, b) => dist(a.x, you(g).x) - dist(b.x, you(g).x))[0];
    g.snakes.push({ x, to: to?.id ?? 0, doing: "crawl", held: 0, time: 0, side });
    say(g, "snake", { x });
  }
  if (g.rule.rivals && Math.abs(g.t - g.rule.rivals) < DT / 2) {
    const side = Math.abs(you(g).x) > 5 ? Math.sign(you(g).x) : next(g) < 0.5 ? -1 : 1; // they want the ground you are on
    const others = g.cats.filter((c) => c.id && alive(c) && c.role !== "pup").length;
    g.rivals = { x: side * (g.rule.reach + 6), side, many: Math.max(3, others - Math.floor(next(g) * 2)), doing: "come", held: 0, pushed: 0, patch: -1 };
    say(g, "strangers", { x: g.rivals.x });
  }
}

const holeFor = (g: Game, x: number) => g.holes.reduce((a, b) => (dist(b.x, x) < dist(a.x, x) ? b : a));
/** Seconds this one needs to be under the ground, if you whistle now. */
export const runTime = (g: Game, c: Cat) => (above(c) ? (c.id ? c.react + g.doubt * HOW.slow : 0.1) + dist(holeFor(g, c.x).x, c.x) / (c.speed * 1.0) : 0);
const walk = (c: Cat, to: number, speed: number) => {
  const d = to - c.x;
  if (Math.abs(d) > 0.05) c.face = Math.sign(d);
  c.x += Math.sign(d) * Math.min(Math.abs(d), speed * DT);
  return Math.abs(to - c.x) < 0.06;
};
function bolt(g: Game, c: Cat) {
  if (c.wait > 0) { c.wait -= DT; return; }
  if (c.hole < 0) { // you know where the snake is. They run without thinking
    const free = c.id ? [] : g.holes.filter((h) => !h.snake);
    c.hole = (free.length ? free.reduce((a, b) => (dist(b.x, c.x) < dist(a.x, c.x) ? b : a)) : holeFor(g, c.x)).id;
  }
  const hole = g.holes.find((h) => h.id === c.hole)!;
  if (!walk(c, hole.x, c.speed)) return;
  c.doing = "down";
  if (!c.id) g.downAt = g.t;
  say(g, "in", { x: c.x, who: c.name });
  if (hole.snake) {
    const s = g.snakes.find((one) => one.doing === "in" && one.to === hole.id);
    hole.snake = false;
    if (s) { s.doing = "flee"; }
    lose(g, c, "the snake in the hole");
  }
}

function lookout(g: Game) {
  const me = you(g);
  if (me.doing === "run") return bolt(g, me);
  if (me.doing === "down" || !alive(me)) return;
  const limit = (x: number) => Math.max(g.rule.trek ? -4 : -g.rule.reach, Math.min(g.rule.reach, x));
  if (g.move) {
    me.doing = "go"; me.post = -1;
    me.x = limit(me.x + g.move * me.speed * (g.mouthFull ? 0.8 : 1) * DT); me.face = g.move;
  } else if (me.doing === "go") {
    const post = [...g.posts].sort((a, b) => dist(a.x, me.x) - dist(b.x, me.x))[0];
    if (dist(post.x, me.x) < 5.5) { if (walk(me, post.x, me.speed)) { me.doing = "watch"; me.post = post.id; say(g, "climb", { x: me.x }); } }
  }
  if (g.rule.trek && !g.mouthFull && !g.home && me.x > CARRY_FROM && me.x < 96) {
    const pim = g.cats.find((c) => c.name === "Pim" && alive(c));
    const small = pim ? (above(pim) ? pim : undefined) : [...g.cats].reverse().find((c) => c.role === "pup" && above(c) && c.doing !== "watch");
    if (small) { g.mouthFull = true; g.carrying = small.id; small.doing = "go"; small.post = -1; say(g, "carry", { x: me.x, who: small.name }); }
  }
}

function family(g: Game, c: Cat) {
  if (c.doing === "run") return bolt(g, c);
  if (c.doing === "down") { if (c.id === g.carrying) c.x = you(g).x; return; }
  if (c.id === g.carrying) { c.x = you(g).x + you(g).face * 0.5; c.face = you(g).face; if (you(g).doing === "down") c.doing = "down"; return; }
  if (c.wait > 0) { c.wait -= DT; return; }
  if (c.doing === "dizzy") { c.doing = "go"; return; }
  if (c.doing === "gather") {
    if (g.gather === null) { c.doing = "go"; return; }
    walk(c, g.gather + ((c.id % 5) - 2) * 0.7, c.speed); return;
  }
  if (c.post >= 0) {
    const post = g.posts.find((p) => p.id === c.post)!;
    if (g.rule.trek && (dist(you(g).x, post.x) > HEAR - 1 || g.home || you(g).post === 7)) return recall(g, c);
    c.doing = walk(c, post.x, c.speed) ? "watch" : "go"; return;
  }
  // Digging takes the two nearest who can.
  const dig = g.digs[0];
  if (dig && c.role === "adult") {
    const crew = g.cats.filter((o) => o.role === "adult" && above(o) && o.doing !== "gather" && (HOW.dig !== "all" || dist(o.x, dig.x) < CHATTER)).sort((a, b) => dist(a.x, dig.x) - dist(b.x, dig.x) || a.id - b.id).slice(0, HOW.dig === "all" ? 9 : 2);
    if (crew.includes(c)) {
      c.doing = "dig"; c.patch = -1;
      if (walk(c, dig.x + (crew[0] === c ? -0.6 : 0.6), c.speed)) {
        dig.work += DT;
        if (dig.work >= DIG) { g.digs = []; g.holes.push({ id: Math.max(-1, ...g.holes.map((h) => h.id)) + 1, x: dig.x, snake: false }); say(g, "hole", { x: dig.x }); if (HOW.dig === "grubs") g.patches.push({ id: Math.max(-1, ...g.patches.map((p) => p.id)) + 1, x: dig.x + 2, food: 14, full: 14, rate: 1.2 }); }
      }
      return;
    }
  }
  if (c.doing === "dig") c.doing = "go";
  const boss = g.cats.find((o) => o.id === c.boss && alive(o)) ?? you(g);
  if ((c.role === "pup" && !g.rule.guard) || g.rule.trek) { // at the lookout's feet, where they can see what the lookout does
    const spot = boss.x - (g.rule.trek ? boss.face * (1.2 + (c.id % 7) * 0.6) : -1.1 - (c.id % 5) * 0.8);
    if (dist(c.x, spot) > 0.5) walk(c, spot, c.speed * 0.95);
    c.doing = "go";
    return;
  }
  let patch = g.patches.find((p) => p.id === c.patch);
  if (!patch || patch.food <= 0 || dist(patch.x, boss.x) > GROUND + 1) {
    const free = g.patches.filter((p) => p.food > 0 && dist(p.x, boss.x) <= GROUND && g.cats.filter((o) => o.patch === p.id && alive(o)).length < (g.rule.spots ?? SPOTS)
      && !(g.rivals && g.rivals.doing !== "gone" && dist(g.rivals.x, p.x) < 6));
    patch = free.sort((a, b) => dist(a.x, c.x) / a.rate - dist(b.x, c.x) / b.rate)[0];
    c.patch = patch?.id ?? -1;
  }
  if (!patch) { c.doing = "go"; if (dist(c.x, boss.x) > 3) walk(c, boss.x + ((c.id % 5) - 2), c.speed * 0.8); return; }
  const side = g.cats.some((o) => o.id < c.id && o.patch === patch!.id) ? 0.7 : -0.7;
  if (walk(c, patch.x + side, c.speed * 0.85)) {
    c.doing = "eat"; c.face = -Math.sign(side);
    const bite = Math.min(patch.food, patch.rate * DT * (c.role === "old" ? 0.8 : 1));
    patch.food -= bite; g.food += bite;
  } else c.doing = "go";
}

// ---- The sky ----
/** Youngsters on watch within earshot. What they see, they tell you. */
const eyes = (g: Game, c: Cat) => (c.id || HOW.guard === "own" ? [] : g.cats.filter((o) => o.id && o.post >= 0 && o.doing === "watch" && dist(o.x, c.x) < HEAR));
export const seen = (g: Game, c: Cat, b: Bird) => sees(g, c, b) || eyes(g, c).some((o) => sees(g, o, b));
export const known = (g: Game, c: Cat, b: Bird) => knows(g, c, b) || eyes(g, c).some((o) => knows(g, o, b));
/** When a bird will be clear to you: from your own post, or from a youngster's if that is higher. */
export const clearFor = (g: Game, c: Cat) => (g.rule.air ?? 0) + Math.max(...[c, ...eyes(g, c)].map((o) => clearAt(o.doing === "watch" ? postOf(g, o) : undefined)));
/** The wall of dust, from where to where, or null. */
export function dust(g: Game) {
  if (!g.rule.dust) return null;
  const [start, seconds] = g.rule.dust, part = (g.t - start) / seconds;
  if (part < 0 || part > 1) return null;
  const wide = 30, end = g.rule.reach + wide, mid = g.dustSide * (part * 2 - 1) * end;
  return { from: mid - wide, to: mid + wide };
}
export const inDust = (g: Game, x: number) => { const d = dust(g); return !!d && x > d.from && x < d.to; };
function sees(g: Game, c: Cat, b: Bird) {
  if (b.t > 2 && inDust(g, c.x)) return false;
  if (dist(b.aim, c.x) > EYES) return false;
  return b.t <= (c.doing === "watch" || c.doing === "down" ? COMING : 4.5);
}
function knows(g: Game, c: Cat, b: Bird) {
  return sees(g, c, b) && b.t <= (g.rule.air ?? 0) + (c.doing === "down" ? 3.4 : clearAt(c.doing === "watch" ? postOf(g, c) : undefined));
}
const mean = (list: number[], none: number) => (list.length ? list.reduce((a, b) => a + b, 0) / list.length : none);
/** How a youngster keeps watch: it whistles as early as you did, and at what you whistled at. */
export const nerve = (c: Cat) => mean(c.saw.eagle, 1);
export const shy = (c: Cat) => mean(c.saw.buzzard, 1);

function young(g: Game) {
  for (const c of g.cats) {
    if (!c.id || c.post < 0 || !alive(c)) continue;
    if (c.doing === "watch") {
      for (const b of g.birds) {
        if (b.t <= 0 || !seen(g, c, b) || b.t > nerve(c)) continue;
        const sure = known(g, c, b);
        if (!sure && shy(c) < 0.5 && HOW.guard !== "own") continue; // it learned to wait until it is sure
        if (!sure || b.eagle || shy(c) >= 0.5) { whistle(g, c); break; }
      }
    } else if (c.doing === "down" && c.called === c.id) {
      const bad = g.birds.some((b) => dist(b.aim, c.x) < EYES && (known(g, c, b) ? b.eagle : b.t > -1 && b.t < 6));
      if (!bad) allClear(g, c);
    }
  }
}

/** Who hid in fear comes up alone after a while. And nobody waits for ever on a call that cannot come. */
function calmDown(g: Game) {
  const eagle = g.birds.some((b) => b.eagle);
  for (const c of g.cats) {
    if (c.id && (c.doing === "run" || c.doing === "down")) { if (c.called === FEAR) g.cost.scared += DT; else if (!eagle) g.cost.hid += DT; }
    else if (c.id && c.doing === "go" && c.patch < 0) g.cost.bare += DT;
    if (c.doing !== "down" || c.id === g.carrying) continue;
    const caller = g.cats.find((o) => o.id === c.called);
    const alone = c.called === FEAR || !caller || !alive(caller) || (caller.id > 0 && caller.post < 0) || (g.mouthFull && !caller.id);
    c.fear = alone ? (c.called === FEAR ? c.fear - DT : eagle ? 2 : c.fear - DT) : 2;
    if (c.fear <= 0) { c.doing = "go"; c.called = -1; c.patch = -1; c.wait = 0; }
  }
}

function bird(g: Game, b: Bird) {
  b.t -= DT;
  const me = you(g);
  if (!b.seen && seen(g, me, b)) { b.seen = true; say(g, "bird", { x: b.aim }); }
  const bare = g.cats.filter((c) => above(c) && c.id !== g.carrying && dist(c.x, b.aim) < 16);
  const left = (c: Cat) => (c.id ? dist(holeFor(g, c.x).x, c.x) / c.speed : -1); // it takes one with its head in the sand, and you only when nobody else is out
  const prey = bare.sort((a, c) => left(c) - left(a) || a.id - c.id)[0];
  if (!b.eagle) { if (HOW.sky === "luck" && b.t <= 0 && b.t > -DT && prey && next(g) < 0.5) return strike(g, b, prey);
    if (b.t < -2.5) { learn(g, b); g.birds.splice(g.birds.indexOf(b), 1); } return; }
  if (b.t > 0.5 && prey) b.aim += Math.sign(prey.x - b.aim) * Math.min(dist(prey.x, b.aim), 7 * DT);
  if (b.t <= 0 && b.t > -DT) {
    if (prey && dist(prey.x, b.aim) < 6) return strike(g, b, prey);
    say(g, "miss", { x: b.aim });
    learn(g, b);
  }
  if (b.t < 0) { // it beats its wings above the holes for a while, and takes whoever comes up too soon
    const out = bare.find((c) => dist(c.x, b.aim) < 9);
    b.bare = out ? b.bare + DT : 0;
    if (out && b.bare > 0.5) return strike(g, b, out);
    if (b.t < (g.rule.patient ? -5 : -2)) { say(g, "left", { x: b.aim }); g.birds.splice(g.birds.indexOf(b), 1); }
  }
}
function strike(g: Game, b: Bird, prey: Cat) {
  const early = b.t > -0.1;
  if (early) learn(g, b);
  g.last = !early ? `${prey.name} came up while the eagle was still there.`
    : b.whistled < 0 && !b.guarded ? `Nobody whistled at the eagle. It took ${prey.name}.`
    : b.guarded && b.whistled < 0 ? `The youngster whistled too late for ${prey.name}.`
    : `You whistled ${b.whistled.toFixed(1)} s before the strike. ${prey.name} was too far out.`;
  say(g, "strike", { x: prey.x, who: prey.name });
  g.birds.splice(g.birds.indexOf(b), 1);
  lose(g, prey, "the eagle");
  if (HOW.strike === "quiet") return;
  for (const c of g.cats) if (c.id && c.id !== g.carrying && above(c) && c.doing !== "run" && dist(c.x, prey.x) < HEAR) { c.doing = "run"; c.wait = c.react; c.called = FEAR; c.fear = 4; c.patch = -1; c.hole = -1; }
  g.gather = null;
}
/** The pups at your feet remember what you did about this bird. */
function learn(g: Game, b: Bird) {
  const me = you(g), hid = b.whistled >= 0 || b.guarded;
  if (HOW.doubt === "grows" && hid) g.doubt = b.eagle ? 0 : Math.min(3, g.doubt + 1);
  if (dist(b.aim, me.x) > EYES || !b.seen) return;
  // Hidden already, or by a youngster's call: that is no lesson of yours.
  if (b.eagle && b.whistled < 0 && (b.guarded || !above(me))) return;
  if (b.eagle && b.whistled < 0) g.count.missed++;
  if (!b.eagle && b.whistled >= 0) g.count.wasted++;
  const kids = g.cats.filter((c) => c.role === "pup" && alive(c) && c.post < 0 && dist(c.x, me.x) < 12);
  if (!kids.length || g.mouthFull) return;
  for (const c of kids) {
    const list = b.eagle ? c.saw.eagle : c.saw.buzzard;
    list.push(b.eagle ? Math.max(0, b.whistled) : b.whistled >= 0 ? 1 : 0);
    if (list.length > 4) list.shift();
  }
  say(g, "learned", { x: me.x, who: b.eagle ? "eagle" : "buzzard", n: b.whistled });
}
function lose(g: Game, c: Cat, by: string) {
  c.doing = "gone"; c.end = by; c.post = -1; c.patch = -1;
  for (const o of g.cats) if (o.boss === c.id) { o.boss = 0; o.patch = -1; }
  g.count.caught++;
  g.cost.lost += Math.max(0, g.rule.len - g.t) * 0.7 + 8;
  if (by === "the snake") g.last = `The snake bit ${c.name}. Three together could have driven it off.`;
  if (by === "the snake in the hole") g.last = `${c.name} ran into the hole where the snake waited.`;
  if (c.id === g.carrying) { g.carrying = -1; g.mouthFull = false; }
  say(g, "lost", { x: c.x, who: c.name });
}

// ---- The ground ----
function snake(g: Game, s: Game["snakes"][number]) {
  s.time += DT;
  const mob = g.cats.filter((c) => c.doing === "gather" && dist(c.x, s.x) < 3 && c.wait <= 0).length;
  const go = () => { s.doing = "flee"; s.time = 0; if (g.gather !== null) g.gather = null; say(g, "fled", { x: s.x }); };
  if (s.lies) { // the ambush: it lies across the way, and goes when the shadow has passed
    const by = g.cats.find((c) => c.id && above(c) && c.doing !== "run" && c.post < 0 && c.id !== g.carrying && dist(c.x, s.x) < 0.9);
    if (by) { s.lies = false; lose(g, by, "the snake"); return go(); }
    if (s.time > 10) { s.lies = false; go(); }
    return;
  }
  if (s.doing === "flee") { s.x += s.side * 6 * DT; if (s.time > 4) g.snakes.splice(g.snakes.indexOf(s), 1); return; }
  if (mob >= 3) { s.held = Math.max(0, s.held) + DT; if (s.held > 1.6) { for (const h of g.holes) if (h.id === s.to) h.snake = false; return go(); } }
  if (s.doing === "in") { if (s.time > 14) { for (const h of g.holes) if (h.id === s.to) h.snake = false; s.doing = "flee"; s.time = 0; } return; }
  if (s.held < 0) { s.held = Math.min(0, s.held + DT); return; } // it swallows, and then goes on
  if (mob) return; // it rears up, and stays where it is
  const hole = g.holes.find((h) => h.id === s.to) ?? g.holes[0];
  s.x += Math.sign(hole.x - s.x) * 1.7 * DT;
  const bitten = g.cats.find((c) => c.id && above(c) && c.doing !== "watch" && c.doing !== "run" && c.id !== g.carrying && dist(c.x, s.x) < 0.9);
  if (bitten) { lose(g, bitten, "the snake"); s.held = -3; return; }
  if (dist(hole.x, s.x) < 0.2) {
    s.doing = "in"; s.time = 0; hole.snake = true; say(g, "snakein", { x: hole.x });
    const here = g.cats.filter((c) => c.doing === "down" && dist(c.x, hole.x) < 0.5), inside = here.find((c) => c.id && c.id !== g.carrying);
    if (!inside && here.length) { here[0].doing = "go"; say(g, "drivenout", { x: hole.x }); } // you smell it, and jump out
    if (inside) { hole.snake = false; lose(g, inside, "the snake in the hole"); go(); }
  }
}
function rivals(g: Game) {
  const r = g.rivals;
  if (!r || r.doing === "gone") return;
  if (r.doing === "back") {
    r.x += r.side * 5 * DT; r.held += DT;
    if (r.held > 3) { if (r.pushed >= 2 || !g.patches.some((p) => p.food > 0)) r.doing = "gone"; else { r.doing = "come"; r.held = 0; r.patch = -1; } }
    return;
  }
  const mob = g.cats.filter((c) => c.doing === "gather" && dist(c.x, r.x) < 4 && c.wait <= 0).length;
  if (mob) {
    r.held += DT;
    if (r.held > 2.2) {
      g.gather = null; r.held = 0;
      if (mob >= r.many) { r.doing = "back"; r.pushed++; say(g, "gaveway", { x: r.x }); if (r.pushed === 2) say(g, "joined", { x: r.x, n: 3 }); }
      else { say(g, "outnumbered", { x: r.x, n: r.many - mob }); for (const c of g.cats) if (c.doing === "gather") { c.doing = "dizzy"; c.wait = 3; } }
    }
    return;
  }
  let patch = g.patches.find((p) => p.id === r.patch && p.food > 0);
  if (!patch) { patch = g.patches.filter((p) => p.food > 0).sort((a, b) => b.food - a.food + 30 * r.side * (Math.sign(b.x) - Math.sign(a.x)))[0]; r.patch = patch?.id ?? -1; }
  if (!patch) { r.doing = "back"; r.held = 0; return; }
  if (dist(patch.x, r.x) > 0.3) { r.doing = "come"; r.x += Math.sign(patch.x - r.x) * 3 * DT; }
  else { r.doing = "eat"; const eat = Math.min(patch.food, r.many * 0.8 * DT); patch.food -= eat; g.cost.strangers += eat; }
}

// ---- How it ends ----
function end(g: Game) {
  const others = g.cats.filter((c) => c.id && alive(c)).length;
  const finish = (won: boolean, by: string | null, why: string) => { g.over = true; g.won = won; g.killedBy = by; g.why = why; say(g, won ? "won" : "over"); };
  if (!alive(you(g))) return finish(false, "the lookout was caught", `${cap(you(g).end)} took the lookout. You were too far from a hole.`);
  if (others < FEW) return finish(false, "too few left", `Too few are left. ${g.last}`);
  if (g.count.caught >= TRUST) return finish(false, "nobody trusts the lookout", `Three lost in one day. ${g.last}`);
  if (g.rule.trek) return walkHome(g, others, finish);
  if (g.food >= g.need && !g.plan.length && !g.birds.length) return finish(true, null, "Everybody has eaten.");
  if (g.t >= g.rule.len) {
    if (g.food >= g.need) return finish(true, null, "Everybody has eaten.");
    finish(false, "hungry at sunset", hungry(g));
  }
}
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
/** The mistake that cost most food, in plain words. */
function hungry(g: Game) {
  const c = g.cost, out = Math.max(...g.holes.map((h) => dist(h.x, you(g).x)));
  const all: [number, string][] = [
    [c.lost, `The ones you lost could not eat. ${g.last}`],
    [c.hid, g.count.wasted ? `${g.count.wasted} times they hid from a harmless buzzard.` : "They stayed under the ground too long."],
    [c.scared, "After the strike nobody dared to come up."],
    [c.strangers, "The strangers ate your food."],
    [c.bare, out < 14 ? "The food near home was too thin." : "Too many stood around with nothing to eat."],
  ];
  return `Hungry at sunset. ${all.sort((a, b) => b[0] - a[0])[0][1]}`;
}
function walkHome(g: Game, others: number, finish: (won: boolean, by: string | null, why: string) => void) {
  const me = you(g);
  if (g.mouthFull && me.x > 97.5 && above(me) && me.doing !== "run") { g.mouthFull = false; const small = g.cats.find((c) => c.id === g.carrying); if (small) small.doing = "go"; g.carrying = -1; say(g, "setdown", { x: me.x }); }
  const lastEagle = () => g.birds.push({ id: g.nextBird++, eagle: true, side: -1, t: COMING, aim: me.x, guarded: false, whistled: -1, seen: true, took: false, bare: 0, late: 0 });
  const all = g.cats.filter((c) => c.id && alive(c)).every((c) => c.x > 90);
  if (!g.home && me.post === 7 && all) { // everybody is here, Oma too
    g.home = true; g.plan = []; g.birds = []; g.snakes = []; for (const h of g.holes) h.snake = false;
    lastEagle();
    say(g, "home", { x: me.x });
  }
  if (g.home) {
    if (!g.birds.length && above(me) && !g.calm) lastEagle(); // it comes again until your whistle has hidden them
    if (g.calm && g.cats.every((c) => !alive(c) || (above(c) && c.doing !== "run"))) return finish(true, null, `${others} of you came home.`);
    return;
  }
  if (g.t >= g.rule.len) finish(false, "night on the open sand", g.count.wasted > 2 ? `Night on the open sand. ${g.count.wasted} times you hid from a harmless buzzard.` : g.last ? `Night on the open sand. ${g.last}` : "Night on the open sand. You waited too long between the posts.");
}

/** The family after a day, for the next one. */
export function after(c: Campaign, g: Game): Campaign {
  const n = structuredClone(c);
  for (const cat of g.cats) if (!alive(cat) && cat.id) n.lost.push(cat.name);
  n.family = n.family.filter((m) => g.cats.some((o) => o.id === m.id && alive(o)));
  if (g.rivals && g.rivals.pushed >= 2 && g.won) join(n);
  for (const m of n.family) if (g.cats.some((o) => o.id === m.id)) m.saw = structuredClone(g.cats.find((o) => o.id === m.id)!.saw);
  if (!g.rule.trek) for (const h of g.holes) if (!n.land.holes.some((x) => dist(x, h.x) < 0.5)) n.land.holes.push(h.x);
  return n;
}
