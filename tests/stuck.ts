/** npx vite-node tests/stuck.ts player from to: whole games from fresh lands, five tries a day. Which days stop somebody? */
import { dig, newCampaign, nextDay, retry, roomChoices } from "../src/rules/campaign";
import { after } from "../src/rules/game";
import { PLAYERS, playDay } from "./players";
const who = PLAYERS[process.argv[2] ?? "advice"], from = Number(process.argv[3] ?? 1), to = Number(process.argv[4] ?? 40), stop: Record<number, number> = {}, tries: Record<number, number> = {}; let done = 0;
for (let s = from; s <= to; s++) {
  let c = newCampaign(s * 4999), why = "";
  for (; c.day <= 9;) {
    let g = playDay(c, who), t = 1; const row = [g.food / (g.need || 1)];
    while (!g.won && t < 5) { c = retry(c); g = playDay(c, who); t++; row.push(g.food / (g.need || 1)); }
    tries[c.day] = (tries[c.day] ?? 0) + t;
    if (!g.won) { stop[c.day] = (stop[c.day] ?? 0) + 1; why = `day ${c.day} ${row.map((n) => n.toFixed(2)).join(" ")} ${g.why}`; break; }
    if (c.day === 9) { done++; break; }
    c = after(c, g); const r = roomChoices(c); if (r.length) c = dig(c, r[0]); c = nextDay(c);
  }
  if (why && s < from + 12) console.log(s, why);
}
console.log(who.name, `finished ${done} of ${to - from + 1}, stopped at day`, stop, "tries", tries);
