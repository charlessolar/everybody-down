/** npx vite-node tests/why.ts day player [seeds]: what the lost days say about themselves, and who was lost to what. */
import { PLAYERS, playAt } from "./players";
const by: Record<string, number> = {}, add = (k: string) => { by[k] = (by[k] ?? 0) + 1; };
const names = /\b(Oma|Burr|Moth|Keke|Sooi|Dunn|Plum|Rasp|Hopper|Tikk|Nib|Pim|Fenn|Zuzu)\b/g;
for (let s = 1; s <= Number(process.argv[4] ?? 60); s++) {
  const g = playAt(s, Number(process.argv[2]), PLAYERS[process.argv[3] ?? "good"]);
  if (!g.won) add("LOST " + g.why.replace(names, "N").replace(/\d+\.\d/g, "x"));
  for (const c of g.cats) if (c.end) add(`${c.role} : ${c.end}`);
}
for (const [k, n] of Object.entries(by).sort((a, b) => b[1] - a[1])) console.log(String(n).padStart(4), k);
