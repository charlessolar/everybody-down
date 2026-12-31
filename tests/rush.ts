/** Does running right without a stop win the long walk? npx vite-node tests/rush.ts */
import { campaignAt } from "../src/rules/campaign";
import { act, newGame, step } from "../src/rules/game";
let won = 0, left = 0; const n = 60;
for (let s = 1; s <= n; s++) { const g = newGame(campaignAt(s, 9)); while (!g.over) { const me = g.cats[0]; if (me.doing === "down") act(g, "clear"); else if (g.home && g.birds.some((b) => b.t > 0 && b.t < 2.5)) act(g, "whistle"); act(g, "move", me.x < 101.8 ? 1 : 0); step(g); } won += +g.won; left += g.cats.filter((c) => c.doing !== "gone").length; }
console.log(`rush wins ${won} of ${n}, ${(left / n).toFixed(1)} left`);
