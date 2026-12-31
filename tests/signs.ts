/** npx vite-node tests/signs.ts [day] [seeds]: is the choice real? At each bird that is near and unclear or an eagle, copy the game,
 *  whistle in one copy and wait 3 s in the other, play both on as `good`, and compare how the day ends (family left, then food). */
import { act, newGame, step } from "../src/rules/game";
import { campaignAt } from "../src/rules/campaign";
import { view } from "../src/rules/view";
import type { Game } from "../src/rules/types";
import { HOW } from "../src/rules/game";
import { PLAYERS } from "./players";
Object.assign(HOW, JSON.parse(process.env.HOW ?? "{}"));
const day = Number(process.argv[2] ?? 3), seeds = Number(process.argv[3] ?? 8);
const drive = (g: Game, m: Record<string, any>, until = Infinity) => { while (!g.over && g.t < until) { if (g.step % 5 === 0) for (const [n, x] of PLAYERS.good.plan(view(g), m)) act(g, n as any, x); step(g); } return g; };
const worth = (g: Game) => (g.won ? 100 : 0) + g.cats.filter((c) => c.doing !== "gone").length * 10 + Math.min(1, g.food / (g.need || 1)) * 20;
let hide = 0, wait = 0, same = 0;
for (let seed = 1; seed <= seeds; seed++) {
  const g = newGame(campaignAt(seed, day)), m = {}; const done = new Set<number>();
  while (!g.over) {
    drive(g, m, g.t + 0.1);
    const s = view(g), b = s.birds.find((o) => !done.has(o.id) && o.hitsIn > 0 && o.hitsIn < Math.max(s.farRun + 1, s.clearAt));
    if (!b || !["watch", "go"].includes(s.you.doing)) continue;
    done.add(b.id);
    const a = structuredClone(g), c = structuredClone(g);
    act(a, "whistle"); drive(a, structuredClone(m));
    for (let i = 0; i < 180 && !c.over; i++) step(c);
    drive(c, structuredClone(m));
    const d = worth(a) - worth(c);
    if (Math.abs(d) < 1) same++; else if (d > 0) hide++; else wait++;
  }
}
console.log(`day ${day}: moments ${hide + wait + same}, better to hide ${hide}, better to wait ${wait}, the same ${same}`);
