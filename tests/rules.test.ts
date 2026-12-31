import { describe, expect, it } from "vitest";
import { after, act, newGame, step, you, clearAt, runTime, HOW } from "../src/rules/game";
import { campaignAt, dig, newCampaign, nextDay, retry, roomChoices } from "../src/rules/campaign";
import { view } from "../src/rules/view";
import type { Game } from "../src/rules/types";
import { PLAYERS, playAt, playDay } from "./players";

const run = (g: Game, seconds: number, each?: (g: Game) => void) => { for (let i = 0; i < seconds * 60 && !g.over; i++) { step(g); each?.(g); } return g; };
/** A quiet day with one bird of my choice, `t` seconds away. */
function calm(day = 1, eagle?: boolean, t = 5, taught: "well" | "badly" = "well") {
  const g = newGame(campaignAt(3, day, taught));
  g.plan = []; g.snakesAt = [];
  if (eagle !== undefined) g.birds.push({ id: 90, eagle, side: 1, t, aim: you(g).x, guarded: false, whistled: -1, seen: true, took: false, bare: 0, late: 0 });
  return g;
}
const hash = (g: Game) => JSON.stringify(view(g));
const heard = (g: Game, seconds: number, k: string) => { let n = 0; run(g, seconds, (x) => { n += x.events.filter((e) => e.k === k).length; }); return n; };

describe("the whistle", () => {
  it("a whistle in time saves everybody", () => { const g = calm(1, true); act(g, "whistle"); run(g, 6); expect(g.count.caught).toBe(0); });
  it("no whistle costs one of the family", () => { const g = run(calm(1, true), 6); expect(g.count.caught).toBe(1); expect(g.last).toMatch(/Nobody whistled/); });
  it("a buzzard takes nobody", () => { expect(run(calm(1, false), 9).count.caught).toBe(0); });
  it("after a strike they hide in fear, and come up alone", () => {
    const g = run(calm(1, true), 7); expect(g.cats.slice(1).some((c) => c.doing === "down")).toBe(true);
    run(g, 12); expect(g.cats.slice(1).some((c) => c.doing === "down")).toBe(false);
  });
  it("a nervous second tap does not call them up", () => {
    const g = calm(1); act(g, "whistle"); while (you(g).doing !== "down") step(g);
    act(g, "clear"); expect(you(g).doing).toBe("down"); run(g, 0.7); act(g, "clear"); expect(you(g).doing).not.toBe("down");
  });
  it("a high post shows a bird earlier", () => { expect(clearAt({ id: 0, x: 0, high: 1, kind: "tree" })).toBeGreaterThan(clearAt({ id: 0, x: 0, high: 0.35, kind: "mound" })); });
});
describe("doubt", () => {
  const alarm = (eagle: boolean, doubt: number) => { const g = calm(1, eagle, 3); g.doubt = doubt; act(g, "whistle"); run(g, 6); return g; };
  it("each false alarm makes them slower, and farRun shows it", () => {
    const g = alarm(false, 0); expect(view(g).doubt).toBe(1);
    const a = calm(1), b = calm(1); b.doubt = 3; expect(runTime(b, b.cats[1])).toBeCloseTo(runTime(a, a.cats[1]) + 0.6);
  });
  it("never more than three", () => expect(alarm(false, 3).doubt).toBe(3));
  it("a real eagle wins their trust back", () => expect(alarm(true, 3).doubt).toBe(0));
  it("a buzzard I let pass changes nothing", () => { const g = run(calm(1, false, 3), 6); expect(g.doubt).toBe(0); });
});
describe("snake, digging, strangers", () => {
  const snake = () => { const g = calm(4); g.snakes.push({ x: 7, to: g.holes[1].id, doing: "crawl", held: 0, time: 0, side: 1 }); return g; };
  it("standing together drives the snake off", () => { const g = snake(); act(g, "gather"); expect(heard(g, 8, "fled")).toBe(1); expect(g.count.caught).toBe(0); });
  it("on day 1 nobody knows how to stand together", () => { const g = calm(1); act(g, "gather"); expect(g.gather).toBeNull(); });
  it("a snake left alone takes somebody", () => { const g = snake(); act(g, "whistle"); run(g, 14); expect(g.count.caught).toBeGreaterThan(0); });
  it("the family digs a hole at my post, and it stays tomorrow", () => {
    const g = calm(3); act(g, "move", 1); run(g, 4); act(g, "move", 0); run(g, 3);
    g.holes = g.holes.filter((h) => Math.abs(h.x - you(g).x) > 6); const n = g.holes.length;
    act(g, "dig"); run(g, 14); expect(g.holes.length).toBe(n + 1);
    expect(after(campaignAt(3, 3), g).land.holes.length).toBeGreaterThan(3);
  });
  it("no digging beside a hole", () => { const g = calm(3); act(g, "dig"); expect(g.digs.length).toBe(0); });
  const meet = (many: number) => { const g = calm(7); g.rivals = { x: 5, side: 1, many, doing: "eat", held: 0, pushed: 0, patch: -1 }; act(g, "gather"); return g; };
  it("strangers give way when we are as many", () => expect(heard(meet(5), 6, "gaveway")).toBe(1));
  it("strangers stay when we are fewer", () => { const g = meet(6); expect(heard(g, 6, "outnumbered")).toBe(1); });
  it("strangers who gave way twice stay with us", () => {
    const g = meet(3); g.rivals!.pushed = 1; expect(heard(g, 6, "joined")).toBe(1); g.over = g.won = true;
    expect(nextDay(after(campaignAt(7, 7), g)).family.filter((m) => m.id >= 40).length).toBe(3);
  });
  it("strangers who gave way once do not", () => { const g = meet(3); run(g, 4); g.won = true; expect(after(campaignAt(7, 7), g).family.some((m) => m.id >= 40)).toBe(false); });
});
describe("youngsters", () => {
  const post = (taught: "well" | "badly", eagle: boolean) => { const g = calm(6, eagle, 8, taught); act(g, "guard"); return g; };
  const calls = (g: Game) => { let at = -1; run(g, 9, (x) => { if (x.events.some((e) => e.k === "whistle" && e.n)) at = x.birds[0]?.t ?? -1; }); return at; };
  it("taught well, it whistles in time", () => expect(calls(post("well", true))).toBeGreaterThan(2.5));
  it("taught badly, it whistles too late", () => expect(calls(post("badly", true))).toBeLessThan(1));
  it("taught well, it lets a buzzard pass", () => expect(calls(post("well", false))).toBe(-1));
  it("a bird the youngster called is not my missed lesson", () => { const g = post("well", true); run(g, 9); expect(g.count.missed).toBe(0); });
  it("pups squeak after my whistle, and only then", () => { const g = calm(5); expect(heard(g, 2, "squeak")).toBe(0); act(g, "whistle"); expect(heard(g, 2, "squeak")).toBeGreaterThan(0); });
});
describe("dust", () => {
  it("inside the wall I see a bird only at the last moment, a youngster outside sees it", () => {
    const g = calm(8, true, 9); g.t = 37; g.step = 37 * 60; expect(view(g).blind).toBe(true); expect(view(g).birds.length).toBe(0);
    const pup = g.cats.find((c) => c.name === "Tikk")!; pup.x = 22; pup.post = 3; pup.doing = "watch"; g.dustSide = 1; g.t = 35.5;
    const d = view(g).dust!; if (d.to < 22 && d.from < 0) expect(view(g).birds.length).toBe(1);
  });
  it("no dust on other days", () => { const g = calm(7); g.t = 37; expect(view(g).dust).toBeNull(); });
});
describe("the long walk", () => {
  const seeds = Array.from({ length: 20 }, (_, i) => i + 1);
  const ambush = (seed: number, taught: string) => { let from = -1, lost = 0; playAt(seed, 9, { ...PLAYERS.good, name: taught }, (g) => { if (g.events.some((e) => e.k === "ambush")) from = g.t; if (from >= 0 && g.t < from + 9) lost += g.events.filter((e) => e.k === "lost").length; }); return from < 0 ? -1 : lost; };
  it("the ambush: youngsters taught well save all, taught badly somebody is lost", () => {
    const well = seeds.map((s) => ambush(s, "good")).filter((n) => n >= 0), badly = seeds.map((s) => ambush(s, "badly")).filter((n) => n >= 0);
    console.log("ambush, share with nobody lost: well", well.filter((n) => !n).length, "of", well.length, "badly", badly.filter((n) => !n).length, "of", badly.length);
    expect(well.length).toBeGreaterThan(14);
    expect(well.filter((n) => !n).length / well.length).toBeGreaterThan(0.7);
    expect(badly.filter((n) => n > 0).length / badly.length).toBeGreaterThan(0.5);
  });
  it("the last scene always plays before the end: eagle, whistle, all clear", () => {
    for (const s of seeds) { let k = ""; const g = playAt(s, 9, PLAYERS.good, (x) => { for (const e of x.events) if (e.k === "home" || (k && (e.k === "whistle" || e.k === "clear" || e.k === "won"))) k += e.k + " "; }); if (g.won) expect(k).toMatch(/^home .*whistle .*clear won $/); }
  });
});
describe("days, saves, seeds", () => {
  it("a good watch wins the first day, and a family left alone all day goes hungry or worse", () => {
    expect(playAt(2, 1, PLAYERS.good).won).toBe(true);
    const lost = playAt(2, 3, PLAYERS.never); expect(lost.won).toBe(false); expect(lost.why.length).toBeGreaterThan(20);
  });
  it("starting again gives the same morning", () => { const c = campaignAt(5, 6); const a = newGame(c), h = hash(a); run(a, 20); expect(hash(newGame(c))).toBe(h); });
  it("a saved family plays the same day", () => { const c = campaignAt(5, 7), d = JSON.parse(JSON.stringify(c)); expect(hash(playDay(d, PLAYERS.good))).toBe(hash(playDay(c, PLAYERS.good))); });
  it("the keys of one seed fail on others", () => {
    const keys: [number, string, number?][] = []; const say = PLAYERS.good;
    const g = playDay(campaignAt(4, 3), { ...say, plan: (s, m) => { const asks = say.plan(s, m); for (const [n, x] of asks) keys.push([Math.round(s.time * 60) + 12, n, x]); return asks; } });
    expect(g.won).toBe(true);
    const again = (seed: number) => { const h = newGame(campaignAt(seed, 3)); let i = 0; while (!h.over) { while (i < keys.length && keys[i][0] <= h.step) { act(h, keys[i][1] as any, keys[i][2]); i++; } step(h); } return h.won; };
    expect(again(4)).toBe(true);
    expect([11, 12, 13, 14, 15, 16, 17, 18].filter(again).length).toBeLessThan(4);
  });
  it("two rooms to choose after days 2, 4 and 6, none on other nights, no nursery late", () => {
    for (let s = 1; s < 30; s++) for (let d = 1; d <= 9; d++) {
      const c = { ...newCampaign(s), day: d }, r = roomChoices(c);
      expect(new Set(r).size).toBe([2, 4, 6].includes(d) ? 2 : 0); if (d > 4) expect(r).not.toContain("nursery");
    }
  });
  it("the back door is a hole far out", () => { const c = newCampaign(3), n = dig(c, "backdoor"); expect(n.land.holes.length).toBe(c.land.holes.length + 1); expect(Math.abs(n.land.holes.at(-1)!)).toBeGreaterThan(20); expect(dig(n, "backdoor")).toBe(n); });
});
describe("found in review", () => {
  it("the pup in my mouth stays there while I run from a youngster's whistle", () => {
    let bad = 0;
    for (let s = 1; s <= 60; s++) playAt(s, 9, PLAYERS.good, (g) => { const c = g.cats.find((o) => o.id === g.carrying); if (c && Math.abs(c.x - you(g).x) > 1) bad++; if (g.events.some((e) => e.k === "setdown") && ["run", "down"].includes(you(g).doing)) bad++; });
    expect(bad).toBe(0);
  });
  it("my all clear reaches everybody I sent down, however far they ran", () => {
    const g = newGame(campaignAt(55, 9)); g.plan = []; g.snakesAt = []; act(g, "whistle"); run(g, 6); for (const c of g.cats) if (c.id) c.x -= 60;
    act(g, "clear"); run(g, 1); expect(g.cats.every((c) => c.doing !== "down")).toBe(true);
  });
  it("nobody sits in a hole for long under an empty sky, not even I with a full mouth", () => {
    let worst = 0;
    for (let s = 1; s <= 60; s++) { let since = 0; playAt(s, 9, PLAYERS.good, (g) => { if (you(g).doing !== "down" || g.birds.some((b) => b.t < 5)) since = g.t; worst = Math.max(worst, g.t - since); }); }
    expect(worst).toBeLessThan(5);
  });
  it("whoever only follows the line on the screen gets there", () => {
    for (const day of [2, 5, 8]) { let won = 0; for (let n = 1; n <= 30; n++) won += +playAt(n, day, PLAYERS.line).won; expect(won, `day ${day}`).toBeGreaterThan(22); }
  });
  it("the first day can be won in every land", () => {
    let won = 0; for (let s = 1; s <= 200; s++) { const g = newGame(newCampaign(s * 4999)); won += +(g.patches.filter((p) => Math.abs(p.x) < 8).reduce((n, p) => n + p.food, 0) > g.need); }
    expect(won).toBe(200);
  });
  it("every night with a choice has two rooms, whatever was dug before", () => {
    for (let s = 1; s < 60; s++) for (const pick of [0, 1]) { let c = newCampaign(s); while (c.day < 9) { const r = roomChoices(c); if ([2, 4, 6].includes(c.day)) expect(r.length).toBe(2); c = nextDay(r.length ? dig(c, r[pick]) : c); } expect(c.rooms.length).toBe(3); }
  });
  it("the echo room lets a youngster's whistle carry farther", () => { const c = campaignAt(3, 6), far = newGame({ ...c, rooms: ["echo"] }).rule.voice!; expect(far).toBeGreaterThan(newGame(c).rule.voice!); });
});
describe("no dead end", () => {
  it("a lost day comes again with another sky and a little less hunger, the first try does not", () => {
    const c = campaignAt(3, 4), a = newGame(c), b = newGame(retry(c)); expect(b.plan).not.toEqual(a.plan); expect(b.need).toBeLessThan(a.need); expect(newGame(nextDay(retry(c))).need).toBe(newGame(nextDay(c)).need);
  });
  it("a family of one finds others overnight, a big one does not", () => {
    const c = newCampaign(2); c.family = c.family.slice(0, 2); expect(nextDay(c).family.length).toBe(5);
    expect(nextDay(newCampaign(2)).family.length).toBe(6);
  });
});
describe("proof of the genre", () => {
  const strikeAfter = (delay: number) => { const g = calm(1, true, 8); run(g, delay); act(g, "whistle"); run(g, 9 - delay); return g; };
  it("same sky, only the whistle later: more is lost, and never less", () => {
    const lost = [2, 5, 7.6].map((d) => strikeAfter(d).count.caught); expect(lost[0]).toBe(0); expect(lost[2]).toBe(1); expect([...lost].sort()).toEqual(lost);
  });
  it("one input, a slower Oma: she needs exactly that much longer", () => { const g = calm(1), a = runTime(g, g.cats[1]) - g.cats[1].react; g.cats[1].speed /= 2; expect(runTime(g, g.cats[1]) - g.cats[1].react).toBeCloseTo(a * 2); });
  it("an extreme: nobody ever whistles, and the day is lost", () => expect([1, 2, 3, 4].filter((s) => playAt(s, 4, PLAYERS.never).won).length).toBe(0));
  it("the game plays the first version of every rule", () => expect(HOW).toEqual({ strike: "scatter", slow: 0.2, doubt: "grows", dig: "all", guard: "eyes", sky: "height" }));
});
