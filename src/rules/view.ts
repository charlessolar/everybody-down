import { CHATTER, DIG, dust, inDust, EYES, above, canDig, clearFor, known, nerve, nextGuard, runTime, seen, shy, trouble, you } from "./game";
import type { Game } from "./types";

const r2 = (n: number) => Math.round(n * 100) / 100;
/** All a person can read off the screen, and nothing else. The drawing, the advice and the scripts use it. */
function read(g: Game) {
  const me = you(g);
  const others = g.cats.filter((c) => c.id && c.doing !== "gone");
  const near = others.filter((c) => Math.abs(c.x - me.x) < EYES);
  const mine = others.filter((c) => Math.abs(c.x - me.x) < 24 && above(c));
  const far = mine.reduce((most, c) => Math.max(most, runTime(g, c)), runTime(g, me));
  const birds = g.birds.filter((b) => seen(g, me, b)).map((b) => ({
    id: b.id, x: r2(b.aim + b.side * Math.max(0, b.t) * 3.2), z: r2(4 + Math.max(0, b.t) * 1.5), hitsIn: r2(b.t), over: r2(b.aim),
    look: known(g, me, b) ? (b.eagle ? "eagle" : "buzzard") : "speck",
  }));
  const snakes = g.snakes.filter((s) => s.doing !== "flee" && Math.abs(s.x - me.x) < EYES).map((s) => ({ x: r2(s.x), z: 0, inHole: s.doing === "in" }));
  const next = nextGuard(g);
  const guards = g.cats.filter((c) => c.id && c.post >= 0 && c.doing !== "gone").map((c) => ({ name: c.name, x: r2(c.x), z: 0, whistlesAt: r2(nerve(c)), fearsBuzzards: shy(c) >= 0.5 }));
  const s = {
    day: g.day, time: r2(g.t), sun: r2(Math.max(0, g.rule.len - g.t)),
    you: { x: r2(me.x), z: 0, doing: me.doing, post: me.post, mouthFull: g.mouthFull },
    food: r2(g.food), need: r2(g.need), full: r2(g.need ? Math.min(1, g.food / g.need) : Math.max(0, me.x) / 102),
    family: others.length, eating: near.filter((c) => c.doing === "eat").length, up: near.filter(above).length,
    farRun: r2(far), clearAt: r2(clearFor(g, me)),
    cats: near.map((c) => ({ name: c.name, x: r2(c.x), z: 0, doing: c.doing, run: r2(runTime(g, c)) })),
    birds, snakes, trouble: trouble(g, me.x), together: g.gather !== null,
    mob: others.filter((c) => c.doing === "gather").length,
    canGather: others.filter((c) => above(c) && c.role !== "pup" && c.doing !== "watch" && Math.abs(c.x - me.x) < CHATTER).length,
    rivals: g.rivals && g.rivals.doing !== "gone" && Math.abs(g.rivals.x - me.x) < EYES ? { x: r2(g.rivals.x), z: 0, many: g.rivals.many, doing: g.rivals.doing } : null,
    holes: g.holes.map((h) => ({ x: r2(h.x), z: 0 })), posts: g.posts.map((p) => ({ id: p.id, x: r2(p.x), z: 0, high: p.high, kind: p.kind })),
    patches: g.patches.map((p) => ({ x: r2(p.x), z: 0, food: r2(p.food), rate: p.rate })),
    digging: g.digs.length ? r2(g.digs[0].work / DIG) : 0, canDig: canDig(g), nextGuard: next?.name ?? null, guards,
    moving: g.move, over: g.over, won: g.won, killedBy: g.killedBy, why: g.why, wasted: g.count.wasted, lastLoss: g.last, doubt: g.doubt, dust: dust(g), dustIn: g.rule.dust && g.rule.dust[0] > g.t && g.rule.dust[0] - g.t < 9 ? r2(g.rule.dust[0] - g.t) : null, blind: inDust(g, me.x), home: g.home,
  };
  return s;
}
export type View = ReturnType<typeof read> & { advice: string };
export function view(g: Game): View {
  const s = read(g);
  return { ...s, advice: advice(s, g) };
}

/** The one line of help on the screen. It names a key, and taketurn/screen.py does what it says. */
function advice(s: ReturnType<typeof read>, g: Game): string {
  if (s.over) return "";
  const eagle = s.birds.find((b) => b.look === "eagle"), speck = s.birds.find((b) => b.look === "speck" && b.hitsIn > 0);
  if (s.you.doing === "run") return "";
  if (s.you.doing === "down") {
    if (s.you.mouthFull) return "";
    if (eagle) return "Stay down. It is still up there";
    if (speck && speck.hitsIn < 4) return "Stay down until you know what it is";
    return "SPACE: call them up again";
  }
  if (s.you.mouthFull) {
    if (s.guards.some((one) => Math.abs(one.x - s.you.x) < 3) || !s.nextGuard || s.you.doing !== "watch") return onward(s);
    return `Q: ${s.nextGuard} keeps watch here`;
  }
  if (eagle && eagle.hitsIn > 0) return s.day < 3 ? "SPACE: eagle! Whistle before their time runs out" : "SPACE: eagle! Whistle now";
  // Too far out to wait and see: if it is an eagle, knowing it comes too late.
  if (speck && s.farRun + 0.35 > s.clearAt && speck.hitsIn < s.farRun + 0.9) return "SPACE: too far out to wait and see";
  if (g.rule.mob && !s.together && s.trouble !== null && Math.abs(s.trouble - s.you.x) < 20 && !eagle) {
    if (s.snakes.length && s.canGather >= 3) return "E: stand together against the snake";
    if (s.rivals && s.canGather >= s.rivals.many) return "E: stand together, you are more";
  }
  if (s.day === 8 && (s.dust || s.dustIn !== null) && !s.guards.length) return s.nextGuard ? "Q: dust is coming, leave a youngster here" : "SPACE: nobody sees in the dust, hide them";
  if (speck && speck.hitsIn < s.farRun + 3) return "Wait. Eagle or buzzard?";
  if (s.together) return "Hold on. SPACE if an eagle comes";
  const next = newThing(s, g);
  if (!/^(LEFT|RIGHT)/.test(next) && s.day < 5 && !speck && s.birds.some((b) => b.look === "buzzard" && b.hitsIn > 0)) return "Only a buzzard. Let them eat";
  return next;
}

/** On the long walk: go on, or wait for a bird to pass and for the slowest. */
function onward(s: ReturnType<typeof read>): string {
  if (s.you.post === 7) return "";
  if (s.you.doing !== "watch") return s.posts.some((p) => p.x > s.you.x && p.x - s.you.x < 4) ? "" : "RIGHT: walk on to the next post";
  if (s.birds.some((b) => b.look !== "buzzard" && b.hitsIn > 0 && b.hitsIn < 6.6)) return "Wait here until that bird has passed";
  if (s.cats.some((c) => c.x < s.you.x - 7 && c.doing !== "watch")) return "Wait. The slow ones are still behind";
  return "RIGHT: walk on to the next post";
}
/** What is new today, said while the sky is quiet. */
function newThing(s: ReturnType<typeof read>, g: Game): string {
  if (!s.up) return ""; // they hide in fear
  const here = s.patches.filter((f) => Math.abs(f.x - s.you.x) < 8).reduce((n, f) => n + f.food, 0);
  const way = (x: number) => (x > s.you.x ? "RIGHT" : "LEFT");
  if (g.rule.trek) return s.you.doing === "watch" && s.nextGuard && s.you.x > 40 ? `Q: ${s.nextGuard} keeps watch here` : onward(s);
  if (s.you.doing === "watch" && s.canDig && s.farRun > 3 && here > 24 && s.sun > 22) return "F: dig a hole here, home is far";
  if (s.you.doing === "watch" && s.nextGuard && !s.guards.length && !s.rivals && here > 24) return `Q: ${s.nextGuard} keeps watch here`;
  if (s.birds.some((b) => b.look !== "buzzard" && b.hitsIn > 0 && b.hitsIn < 6)) return "";
  if (g.day === 1) return "";
  // One place, and the same one until I am there: the nearer I come, the better it looks.
  const going = s.you.doing === "go", shared = s.guards.some((o) => Math.abs(o.x - s.you.x) < 3);
  const free = s.posts.filter((p) => s.guards.every((o) => Math.abs(o.x - p.x) > 3 && Math.abs(o.x - p.x) < 21));
  const best = free.map((p) => ({ x: p.x, good: worth(s, p.x) - Math.abs(p.x - s.you.x) * 0.5 })).sort((a, b) => b.good - a.good)[0];
  if (!best || Math.abs(best.x - s.you.x) < 3.5) return "";
  if (!going && !shared && (worth(s, s.you.x) > LEAN || best.good < worth(s, s.you.x) + 6)) return "";
  return `${way(best.x)}: better food at the next post`;
}
const LEAN = 14; // less than this around me, and it is time to look elsewhere
/** What the family can still get around a post: only the best places count, for two eat at each. */
function worth(s: ReturnType<typeof read>, x: number): number {
  const run = Math.min(...s.holes.map((h) => Math.abs(h.x - x))), taken = s.rivals && Math.abs(s.rivals.x - x) < 10 ? 40 : 0;
  return s.patches.filter((f) => Math.abs(f.x - x) < 8 && f.food > 2).map((f) => Math.min(f.food, 22) * f.rate).sort((a, b) => b - a).slice(0, 3).reduce((n, f) => n + f, 0) - run * 1.6 - taken;
}
