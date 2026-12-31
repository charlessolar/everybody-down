/** npx vite-node tests/land.ts day [seeds]: which lands can a good player not finish within five tries, and why? */
import { campaignAt, retry } from "../src/rules/campaign";
import { newGame } from "../src/rules/game";
import { PLAYERS, playDay } from "./players";
const day = Number(process.argv[2] ?? 3), seeds = Number(process.argv[3] ?? 150); let stuck = 0;
for (let s = 1; s <= seeds; s++) {
  let c = campaignAt(s, day), won = false, why = ""; for (let t = 0; t < 5 && !won; t++) { const g = playDay(c, PLAYERS.good); won = g.won; why += ` ${(g.food / g.need).toFixed(2)}`; if (!won) c = retry(c); }
  if (!won) { stuck++; const g = newGame(c); if (stuck < 6) console.log(s, why, "| holes", g.holes.map((h) => h.x.toFixed(0)).sort((a, b) => +a - +b).join(" "), "| posts", g.posts.map((p) => p.x.toFixed(0)).join(" "), "| food", g.patches.map((p) => `${p.x.toFixed(0)}:${p.food.toFixed(0)}`).join(" ")); }
}
console.log(`day ${day}: ${stuck} of ${seeds} lands stuck`);
