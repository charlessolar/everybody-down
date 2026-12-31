/** npx vite-node tests/whole.ts [player] [seeds]: all nine days in one go, a lost day again from its morning, up to 5 tries. */
import { newCampaign, nextDay, roomChoices, dig, retry } from "../src/rules/campaign";
import { after } from "../src/rules/game";
import { PLAYERS, playDay } from "./players";
const who = PLAYERS[process.argv[2] ?? "good"], seeds = Number(process.argv[3] ?? 8);
let sum = 0, done = 0;
for (let seed = 1; seed <= seeds; seed++) {
  let c = newCampaign(seed), total = 0; const row: string[] = [];
  for (let day = 1; day <= 9; day++) {
    let won = false, tries = 0, seconds = 0, g;
    while (!won && tries < 5) { g = playDay(c, who); tries++; seconds += g.t; won = g.won; if (!won) c = retry(c); }
    total += seconds + 12 * tries;
    row.push(`${tries}x ${seconds.toFixed(0)}s ${g!.cats.filter((k) => k.id && k.doing !== "gone").length}${won ? "" : "!"}`);
    if (!won) break;
    c = after(c, g!);
    const rooms = roomChoices(c); if (rooms.length) c = dig(c, rooms[0]);
    if (day < 9) c = nextDay(c); else done++;
  }
  sum += total; console.log(`seed ${seed}`, row.join(" | "), `= ${(total / 60).toFixed(1)} min`);
}
console.log(who.name, "finished", done, "of", seeds, "average minutes", (sum / seeds / 60).toFixed(1));
