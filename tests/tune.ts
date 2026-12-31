/** npx vite-node tests/tune.ts day [seeds]: food per head each player gathers in a full day, and how often it loses too many. Shows where need belongs. */
import { DAYS } from "../src/data/days";
import { PLAYERS, playAt } from "./players";
const day = Number(process.argv[2]), seeds = Number(process.argv[3] ?? 60), names = (process.argv[4] ?? "good,brandnew,lazy,always,never,stay,badly,nodig,nomob,noguard").split(",");
const now = DAYS[day - 1].need; DAYS[day - 1].need = 1e6;
console.log(`day ${day}, need ${now}`);
for (const name of names) {
  const got: number[] = []; let caught = 0, few = 0;
  for (let s = 1; s <= seeds; s++) { const g = playAt(s, day, PLAYERS[name]); const bad = g.killedBy !== "hungry at sunset"; few += +bad; caught += g.count.caught; got.push(bad ? 0 : g.food / g.cats.length); }
  got.sort((a, b) => a - b);
  const q = (p: number) => got[Math.floor(p * (seeds - 1))].toFixed(0).padStart(4);
  console.log(name.padEnd(9), "10/25/50/75/90%:", q(0.1), q(0.25), q(0.5), q(0.75), q(0.9), " too few", few, " caught", (caught / seeds).toFixed(1));
}
