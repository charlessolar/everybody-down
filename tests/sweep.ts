/** npx vite-node is not needed: node runs this. Prints wins for each day and player. node tests/sweep.ts [seeds] [names] */
import { HOW } from "../src/rules/game";
import { DAYS } from "../src/data/days";
import { PLAYERS, playAt } from "./players";
Object.assign(HOW, JSON.parse(process.env.HOW ?? "{}")); // HOW='{"guard":"own"}' plays another version of a rule
if (process.env.DAY) for (const d of DAYS) Object.assign(d, JSON.parse(process.env.DAY));
const seeds = Number(process.argv[2] ?? 60), names = (process.argv[3] ?? "good,brandnew,lazy,always,never,stay,badly,nodig,nomob,noguard").split(",");
const days = (process.argv[4] ?? "1,2,3,4,5,6,7,8,9").split(",").map(Number);
console.log("player".padEnd(10), days.map((d) => `day${d}`.padStart(12)).join(""));
for (const name of names) {
  const cells = days.map((day) => {
    let won = 0, full = 0, lost = 0; const by: Record<string, number> = {};
    for (let s = 1; s <= seeds; s++) { const g = playAt(s, day, PLAYERS[name]); won += +g.won; full += g.need ? Math.min(1, g.food / g.need) : g.cats[0].x / 102; lost += g.count.caught; if (g.killedBy) by[g.killedBy.slice(0, 3)] = (by[g.killedBy.slice(0, 3)] ?? 0) + 1; }
    return `${Math.round((won / seeds) * 100)}% f${Math.round((full / seeds) * 100)} -${(lost / seeds).toFixed(1)}`;
  });
  console.log(name.padEnd(10), cells.map((c) => c.padStart(14)).join(""));
}
