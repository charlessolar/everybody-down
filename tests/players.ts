/** Scripted players that see only what view() shares. They play the rules without the drawing. */
import { campaignAt } from "../src/rules/campaign";
import { act, newGame, step } from "../src/rules/game";
import { view, type View } from "../src/rules/view";
import type { Campaign, Game } from "../src/rules/types";

export type Ask = [string, number?];
export interface Player { name: string; late: number; miss: number; plan(s: View, m: Record<string, any>): Ask[] }
type How = { sky: "read" | "always" | "never" | "timer" | "near"; walk: boolean; dig: boolean; mob: boolean; guard: boolean; margin?: number };

const near = (a: number, b: number) => Math.abs(a - b);
const HEAR = 24; // the whistle, as the screen shows it
/** Where to stand: the food that is left within reach, against the run to a hole. */
function bestPost(s: View, taken: number[]) {
  const worth = (p: View["posts"][number]) => {
    const food = s.patches.filter((f) => near(f.x, p.x) < 8 && f.food > 2).sort((a, b) => b.rate - a.rate).slice(0, 3).reduce((n, f) => n + Math.min(f.food, 22) * f.rate, 0);
    const run = Math.min(...s.holes.map((h) => near(h.x, p.x)));
    return food - run * 1.6 + p.high * 6 - near(p.x, s.you.x) * 0.5 - (s.rivals && near(s.rivals.x, p.x) < 10 ? 40 : 0);
  };
  // A youngster I cannot hear, and who cannot hear me, is no help.
  const heard = s.posts.filter((p) => s.guards.every((g) => near(g.x, p.x) < HEAR - 3));
  return heard.filter((p) => !taken.includes(p.id)).sort((a, b) => worth(b) - worth(a))[0];
}
export function planner(how: How) {
  return (s: View, m: Record<string, any>): Ask[] => {
    const out: Ask[] = [];
    const eagle = s.birds.find((b) => b.look === "eagle"), over = (b: View["birds"][number]) => b.hitsIn > 0;
    const speck = s.birds.filter((b) => b.look === "speck" && over(b)).sort((a, b) => a.hitsIn - b.hitsIn)[0];
    if (s.you.doing === "down") {
      if (s.you.mouthFull) return [];
      if (how.sky === "timer") { m.down ??= s.time; if (s.time - m.down < 4) return []; m.down = undefined; m.last = s.time; return [["clear"]]; }
      const wait = (s.blind && how.sky === "read") || eagle || (speck && speck.hitsIn < (how.sky === "read" ? 4.5 : 7) && how.sky !== "never");
      return wait ? [] : [["clear"]];
    }
    if (s.you.doing === "run") return [];
    const hide: Ask[] = [["move", 0], ["whistle"]], must = s.farRun + 0.45 + (how.margin ?? 0), hits = eagle && over(eagle) ? eagle.hitsIn : 99;
    if (!s.you.mouthFull) {
      // In the dust a youngster outside it sees for you. With nobody there, keep them down.
      if (how.sky === "read" && (s.blind || (s.dust && Math.min(Math.abs(s.dust.from - s.you.x), Math.abs(s.dust.to - s.you.x)) < 5)) && !s.guards.some((g) => s.dust && (g.x < s.dust.from || g.x > s.dust.to) && near(g.x, s.you.x) < HEAR)) return hide;
      if (how.sky === "read" && (hits < must + 1.2 || (speck && must > s.clearAt && speck.hitsIn < must + 0.25))) return hide;
      if (how.sky === "always" && s.birds.some((b) => b.hitsIn < 7 && b.hitsIn > 0)) return hide;
      if (how.sky === "near" && s.birds.some((b) => b.hitsIn < 4 && b.hitsIn > 0)) return hide;
      if (how.sky === "timer" && s.time - (m.last ?? 0) > 9) return hide;
    }
    if (s.day === 9) return trek(s, m, how);
    const soon = s.birds.some((b) => b.look !== "buzzard" && over(b) && b.hitsIn < must + 2.2);
    if (how.mob && s.trouble !== null && !s.together && s.canGather >= (s.rivals ? s.rivals.many : 3) && !soon && !s.birds.some((b) => b.look === "eagle")) return [["gather"]];
    const here = s.patches.filter((f) => near(f.x, s.you.x) < 8).reduce((n, f) => n + f.food, 0); // the ground here is eaten bare
    if (how.walk) {
      const danger = s.birds.some((b) => b.hitsIn > 0 && b.look !== "buzzard" && b.hitsIn < (s.guards.some((g) => near(g.x, s.you.x) < 4) ? 1 : 6));
      const heads = s.cats.filter((c) => c.name !== "Tikk" && c.name !== "Nib" && c.name !== "Pim" && c.name !== "Fenn").length;
      const fetch = how.mob && s.rivals && s.guards.length && s.canGather < s.rivals.many && heads >= s.rivals.many ? s.guards[0] : null; // too few of us: call the youngster's flock in
      if (fetch) m.to = s.posts.find((p) => near(p.x, fetch.x) < 2)?.id;
      else if (m.to === undefined || (s.guards.some((g) => near(g.x, s.you.x) < 2) && s.you.doing === "watch" && s.posts.find((p) => p.id === m.to)?.id === s.you.post) || (s.time - (m.at ?? 0) > 6 && here < 6 && !s.together)) { m.to = bestPost(s, s.guards.map((g) => s.posts.find((p) => near(p.x, g.x) < 2)?.id ?? -1))?.id; m.at = s.time; }
      const to = s.posts.find((p) => p.id === m.to);
      if (to && s.you.post !== to.id) { if (s.you.post >= 0 && danger) return [["move", 0]]; return [["move", near(to.x, s.you.x) < 4 ? 0 : Math.sign(to.x - s.you.x)]]; }
      if (fetch && s.you.doing === "watch") { m.asked ??= s.time; if (s.time - m.asked > 1) { m.asked = undefined; return [["guard"]]; } return [["move", 0]]; }
    }
    out.push(["move", 0]);
    if (how.guard && s.nextGuard && !s.guards.length && !s.rivals && s.time - (m.posted ?? -9) > 2) { m.posted = s.time; out.push(["guard"]); m.to = undefined; }
    if (how.dig && s.canDig && s.sun > 22 && Math.min(...s.holes.map((h) => near(h.x, s.you.x))) > 9 && here > 24) out.push(["dig"]);
    return out;
  };
}
function trek(s: View, m: Record<string, any>, how: How): Ask[] {
  if (s.you.doing === "watch") {
    if (how.mob && s.snakes.length && s.canGather >= 3 && !s.together && !s.you.mouthFull) return [["gather"]];
    if (s.you.post === 7) return [["move", 0]];
    const ask: Ask[] = [["move", 0]];
    if (how.guard && s.nextGuard && s.you.x > 40 && !s.guards.some((g) => near(g.x, s.you.x) < 3) && s.time - (m.posted ?? -9) > 2) { m.posted = s.time; ask.push(["guard"]); }
    if (m.post !== s.you.post) { m.post = s.you.post; m.since = s.time; }
    const next = s.posts.find((p) => p.x > s.you.x + 1.5)!;
    const legs = (next.x - s.you.x) / 4 + 1.5; // Oma's pace
    const danger = s.birds.some((b) => b.hitsIn > 0 && b.look !== "buzzard" && b.hitsIn < legs + 1.5);
    const behind = s.cats.some((c) => c.x < s.you.x - 7 && c.doing !== "watch");
    if (danger || behind || s.together || s.time - m.since < 1) return ask;
    m.from = s.you.x;
    return [["move", 1]];
  }
  if (how.mob && !s.you.mouthFull && s.snakes.some((k) => near(k.x, s.you.x) < 13) && (s.together || s.canGather >= 3)) return s.together ? [["move", 0]] : [["move", 0], ["gather"]];
  const next = s.posts.find((p) => p.x > (m.from ?? s.you.x) + 1.5);
  return [["move", next && next.x - s.you.x > 3 ? 1 : 0]];
}
const all = { walk: true, dig: true, mob: true, guard: true };
const one = (name: string, how: How, late = 0.2, miss = 0): Player => ({ name, late, miss, plan: planner(how) });
export const PLAYERS: Record<string, Player> = {
  good: one("good", { sky: "read", ...all }),
  brandnew: one("brandnew", { sky: "read", ...all, margin: 0.1 }, 0.8, 0.15), // whistles early to be safe, does the new thing when the screen names it, late and with gaps
  lazy: one("lazy", { sky: "always", walk: false, dig: false, mob: false, guard: false }, 0.4),
  always: one("always", { sky: "always", ...all }),
  never: one("never", { sky: "never", ...all }),
  nodig: one("nodig", { sky: "read", ...all, dig: false }),
  nomob: one("nomob", { sky: "read", ...all, mob: false }),
  noguard: one("noguard", { sky: "read", ...all, guard: false }),
  stay: one("stay", { sky: "read", ...all, walk: false }),
  badly: one("badly", { sky: "read", ...all }), // the same good player with youngsters it taught badly
  advice: { name: "advice", late: 0.25, miss: 0, plan: (s, m) => { // does what the line on the screen says, else plays like good
    const word = s.advice.split(":")[0], doing: Record<string, Ask[]> = { SPACE: [[s.you.doing === "down" ? "clear" : "whistle"]], E: [["gather"]], F: [["dig"]], Q: [["guard"]], LEFT: [["move", -1]], RIGHT: [["move", 1]] };
    return s.advice.includes(":") && doing[word] ? doing[word] : planner({ sky: "read", ...all })(s, m);
  } },
  line: { name: "line", late: 0.3, miss: 0, plan: (s) => { // knows nothing but the line on the screen: when it is silent, it stands still
    const word = s.advice.split(":")[0], doing: Record<string, Ask[]> = { SPACE: [["move", 0], [s.you.doing === "down" ? "clear" : "whistle"]], E: [["move", 0], ["gather"]], F: [["move", 0], ["dig"]], Q: [["move", 0], ["guard"]], LEFT: [["move", -1]], RIGHT: [["move", 1]] };
    return s.advice.includes(":") && doing[word] ? doing[word] : [["move", 0]];
  } },
  timer: one("timer", { sky: "timer", ...all }), // shortcuts: a whistle every 9 seconds, or at any bird closer than 4
  near4: one("near4", { sky: "near", ...all }),
};

/** Looks 12 times a second, and acts `late` seconds after it saw. What it misses, it misses for one second. */
export function playDay(c: Campaign, who: Player, watch?: (g: Game) => void): Game {
  const g = newGame(c), m: Record<string, any> = {};
  const queue: { at: number; asks: Ask[] }[] = [];
  let dice = c.seed * 7919 + c.day, blind = 0;
  while (!g.over) {
    if (g.step % 5 === 0) {
      dice = (Math.imul(dice, 1103515245) + 12345) >>> 0;
      if (g.step % 60 === 0) blind = (dice >>> 8) / 2 ** 24 < who.miss ? g.step + 60 : 0;
      if (g.step >= blind) queue.push({ at: g.step + Math.round(who.late * 60), asks: who.plan(view(g), m) });
    }
    while (queue.length && queue[0].at <= g.step) for (const [name, x] of queue.shift()!.asks) act(g, name as any, x);
    step(g);
    watch?.(g);
  }
  return g;
}
export const playAt = (seed: number, day: number, who: Player, watch?: (g: Game) => void) => playDay({ ...campaignAt(seed, day, who.name === "badly" ? "badly" : "well"), hard: !!process.env.WILD }, who, watch);
