/** npx vite-node tests/trace.ts day seed player : one line a second, for finding out why. */
import { campaignAt } from "../src/rules/campaign";
import { PLAYERS, playDay } from "./players";
const [day, seed, who] = [Number(process.argv[2]), Number(process.argv[3]), process.argv[4] ?? "good"];
const ev: string[] = [];
const g = playDay(campaignAt(seed, day), PLAYERS[who], (g) => {
  for (const e of g.events) if (!["in"].includes(e.k)) ev.push(e.k + (e.who ? ":" + e.who : ""));
  if (g.step % 120 === 0) { console.log(g.t.toFixed(0).padStart(3), `x${g.cats[0].x.toFixed(0)} ${g.cats[0].doing}`.padEnd(11), `food ${g.food.toFixed(0)}/${g.need.toFixed(0)}`.padEnd(14), g.cats.slice(1).map((c) => c.doing.slice(0, 2)).join(" "), "|", g.birds.map((b) => (b.eagle ? "E" : "b") + b.t.toFixed(1)).join(" "), "|", ev.splice(0).join(",")); }
});
console.log(g.won ? "WON" : "LOST", g.killedBy, g.why, g.t.toFixed(1), JSON.stringify(g.count));
