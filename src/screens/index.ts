/** Everything written on the glass: title, morning, bar, moves, night, won, lost, pause. Plain HTML over the drawing. */
import "@fontsource/londrina-solid/300.css";
import "@fontsource/londrina-solid/400.css";
import "@fontsource/londrina-solid/900.css";
import "./screens.css";
import { DAYS } from "../data/days";
import { press } from "../keys";
import { after, nerve, shy } from "../rules/game";
import { campaignAt, dig, newCampaign, nextDay, retry, roomChoices } from "../rules/campaign";
import type { Campaign } from "../rules/types";
import { session } from "../session";
import { sound } from "../sound";
import { auto } from "./auto";
import { keep, kept } from "./save";

type Screen = "title" | "play" | "morning" | "pause" | "over" | "night" | "end";
const ui = document.getElementById("ui")!;
const el = (cls: string, html = "", tag = "div") => { const e = document.createElement(tag); e.className = cls; e.innerHTML = html; ui.append(e); return e; };
export const ROOMS: Record<string, [string, string]> = {
  larder: ["Larder", "Every day starts with some food in store."],
  listening: ["Listening room", "They all answer your whistle faster."],
  nursery: ["Nursery", "One more pup comes out after the rain."],
  echo: ["Echo room", "A youngster's whistle carries much farther."],
  backdoor: ["Back door", "A second way in, far out on the land."],
};
const MOVES: { key: string; name: string; what: string; from: number; move: "space" | "gather" | "dig" | "guard"; short: string }[] = [
  { key: "SPACE", name: "Whistle", what: "everybody down. Again: come up", from: 1, move: "space", short: "down" },
  { key: "E", name: "Together", what: "stand together against a snake or strangers", from: 4, move: "gather", short: "together" },
  { key: "F", name: "Dig", what: "a new hole beside your post", from: 3, move: "dig", short: "dig" },
  { key: "Q", name: "Keep watch", what: "leave a youngster on this post, or take it back", from: 6, move: "guard", short: "keep watch" },
];
const NEW: Record<number, string> = {
  1: "<b>SPACE</b> whistle, and they all go down. <b>SPACE</b> again, and they come up", 2: "<b>&larr; &rarr;</b> walk. They eat where you stand watch",
  3: "<b>F</b> dig a hole at your post", 4: "<b>E</b> stand together. Three can drive off a snake", 5: "The pups copy when you whistle, and at what",
  6: "<b>Q</b> leave a youngster on watch. It does what it saw you do", 7: "<b>E</b> be more than they are, and they give way",
  8: "The eagles wait above the holes now. Stay down longer", 9: "<b>&rarr;</b> lead them from post to post. Wait for the slow ones",
};

let screen: Screen = "title", card: HTMLElement | null = null, since = 0, own = false;
export const now = () => screen;
const ask = new URLSearchParams(location.search), robot = ask.has("taketurn");

const hud = el("hud", `<div class="sky"><span>sunset</span><svg class="sun" viewBox="-20 -20 40 40"><path d="M0-19 4-10 13-14 10-4 19 0 10 5 14 13 4 10 0 19-5 10-13 14-10 4-19 0-10-5-14-13-4-10Z" fill="#F3D77F" stroke="#3D1D3C" stroke-width="2.4"/></svg></div><div class="bar"><i></i></div><div class="sub"><span></span><span></span></div>`);
const arrows = ([["&larr;", -1], ["&rarr;", 1]] as const).map(([sign, way]) => {
  const b = document.createElement("button"); b.className = "move walk"; b.innerHTML = `<b>${sign}</b><span>walk</span>`; b.tabIndex = -1;
  b.onpointerdown = (e) => { e.preventDefault(); b.setPointerCapture(e.pointerId); if (awake()) session.do("move", way); };
  b.onpointerup = b.onpointercancel = () => session.do("move", 0); return b;
});
const fill = hud.querySelector("i")!, sun = hud.querySelector<HTMLElement>(".sun")!, [left, right] = hud.querySelectorAll<HTMLElement>(".sub span");
/** A touch does its work while the card of the day is still up, and puts it away. */
const awake = () => { if (screen === "morning") show("play", "", ""); return screen === "play"; };
const stop = el("corner", "<i></i><i></i>", "button"); stop.setAttribute("aria-label", "Pause"); stop.onclick = () => { if (playing()) pause(); };
const line = el("advice"), row = el("moves");
const buttons = MOVES.map((m) => {
  const b = document.createElement("button"); b.className = "move"; b.innerHTML = `<b>${m.key}</b><span>${m.short}</span>`;
  b.onpointerdown = (e) => { e.preventDefault(); if (awake()) press(m.move); };
  b.tabIndex = -1; row.append(b); return b;
});
row.prepend(arrows[0]); row.append(arrows[1]);
const put = (e: Element, html: string) => { if ((e as any).kept !== html) { (e as any).kept = html; e.innerHTML = html; } };
const cap = (text: string) => text.replace(/^(SPACE|LEFT|RIGHT|E|F|Q): /, (_, k) => `<b>${k === "LEFT" ? "&larr;" : k === "RIGHT" ? "&rarr;" : k}</b>`);

function glass() {
  const s = session.see(), show = screen === "play" || screen === "morning" || screen === "pause";
  hud.style.opacity = show ? "1" : "0"; stop.style.display = playing() ? "" : "none"; row.style.display = show ? "" : "none";
  fill.style.width = `calc(${s.full * 100}% - .4rem)`;
  const len = DAYS[s.day - 1].len;
  sun.style.left = `calc(${Math.min(1, s.time / len)} * (100% - 4.6rem))`; hud.classList.toggle("walk", s.day === 9);
  put(left, s.day === 9 ? "the way" : s.full >= 1 ? "all have eaten" : "food"); put(right, `${s.family + 1} of you`);
  put(line, screen === "play" ? cap(s.advice ?? "") : "");
  arrows.forEach((b, i) => { b.className = `move walk${s.day < 2 ? " off" : ""}${(i ? /^RIGHT:/ : /^LEFT:/).test(s.advice ?? "") ? " now" : ""}`; });
  const key = /^(SPACE|E|F|Q):/.exec(s.advice ?? "")?.[1];
  MOVES.forEach((m, i) => {
    buttons[i].className = `move${s.day < m.from ? " off" : ""}${key === m.key ? " now" : ""}`;
    if (!i) put(buttons[i].lastElementChild!, s.you.doing === "down" ? "come up" : "everybody down");
  });
}

const NIGHT: Record<number, string> = {
  1: "Oma snores the loudest.", 3: "The new hole smells of fresh sand.", 5: "The pups play whistle and hide.",
  7: "It has not rained for weeks.", 8: "There is nothing left here. Tomorrow you walk, all of you.",
};
function show(name: Screen, cls: string, html: string, on: Record<string, () => void> = {}) {
  card?.remove(); card = html ? el(`card ${cls}`, html) : null; screen = name; since = 0;
  for (const [id, f] of Object.entries(on)) card?.querySelector<HTMLElement>(`[data-id="${id}"]`)?.addEventListener("click", () => { void sound.start(); f(); });
}
const seed = () => 1 + Math.floor(Math.random() * 999999); // only which land comes. All luck inside a day comes from it

function title() {
  own = false; session.night = null; session.card = true;
  session.play({ ...newCampaign(seed()), day: 2 });
  sound.scene("title");
  const c = kept.campaign;
  show("title", "title", `<h1>Everybody <span>Down</span></h1><p>They eat with their heads in the sand. You are the lookout.</p>
    <button class="big" data-id="go">${c ? `Go on, day ${c.day}` : "Keep watch"}</button>
    <div class="row"><button class="pick ${kept.settings.hard ? "" : "on"}" data-id="easy">Gentle</button><button class="pick ${kept.settings.hard ? "on" : ""}" data-id="hard">Wild</button>${c ? `<button class="quiet" data-id="new">New land</button>` : ""}</div>`, {
    go: () => (kept.night ? night(kept.night) : morning(kept.campaign ?? fresh())), new: () => morning(fresh()),
    easy: () => { kept.settings.hard = false; keep(); title(); }, hard: () => { kept.settings.hard = true; keep(); title(); },
  });
}
const fresh = (): Campaign => newCampaign(seed());

function morning(c: Campaign) {
  own = true; session.night = null; session.card = false; c = { ...c, hard: kept.settings.hard };
  kept.campaign = c; kept.night = null; keep();
  session.play(c); day();
}
/** The card of the day. It goes by itself, and the world already runs behind it. */
function day() {
  const d = session.game.rule;
  sound.scene(d.look === "green" ? "rain" : d.look === "drought" ? "drought" : d.look === "trek" ? "trek" : "day");
  show("morning", "morning", `<div class="paper"><h2>${d.name}</h2><p class="keyline">${NEW[session.game.day]}</p><p class="small">${d.line}</p></div>`);
}
function over() {
  const g = session.game, c = session.campaign;
  session.card = true;
  sound.scene(g.won ? (g.rule.trek ? "home" : "won") : "lost");
  if (!g.won) {
    if (own) { kept.campaign = retry(kept.campaign!); keep(); } // another sky, also after leaving
    return show("over", "lost", `<div class="paper"><h2>${g.why}</h2><div class="row"><button class="big" data-id="again">Try this day again</button><button class="quiet" data-id="title">Leave</button></div></div>`, { again: () => morning(own ? kept.campaign! : retry(c)), title });
  }
  const pups = g.cats.filter((o) => o.role === "pup" && o.doing !== "gone" && o.saw.eagle.length);
  const learned = pups[0] ? `<p class="small">${pups[0].name} has learned: whistle at an eagle ${nerve(pups[0]).toFixed(1)} seconds before it is there${shy(pups[0]) >= 0.5 ? ", and at buzzards too" : ", and leave buzzards alone"}.</p>` : "";
  const gone = g.cats.filter((o) => o.doing === "gone").map((o) => o.name);
  const next = after(c, g);
  if (g.rule.trek) {
    if (own) { kept.homes++; kept.best = Math.max(kept.best, next.family.length); kept.campaign = kept.night = null; keep(); }
    const names = next.family.map((m) => m.name).join(", ");
    return show("end", "won", `<div class="paper"><h2>Home</h2><p class="small">${names}.</p>${next.lost.length ? `<p class="small">You remember ${next.lost.join(", ")}.</p>` : `<p class="small">Not one is missing.</p>`}<div class="row"><button class="big" data-id="new">Another land</button><button class="quiet" data-id="title">Leave</button></div></div>`, { new: () => morning(fresh()), title });
  }
  if (own) { kept.night = next; keep(); }
  show("over", "won", `<div class="paper"><h2>All have eaten</h2><p>${gone.length ? `But ${gone.join(" and ")} did not come home.` : "And nobody is missing."}</p>${learned}<button class="big" data-id="on">Sleep</button></div>`, { on: () => night(next) });
}
function night(c: Campaign) {
  const rooms = roomChoices(c);
  sound.scene("night");
  own = true; session.card = false; session.night = c;
  if (!rooms.length) return show("night", "night", `<div class="paper"><h2>Night</h2><p>${NIGHT[c.day] ?? "They sleep. You listen."}</p><button class="big" data-id="on">Morning</button></div>`, { on: () => morning(nextDay(c)) });
  const on: Record<string, () => void> = {};
  rooms.forEach((r) => { on[r] = () => morning(nextDay(dig(c, r))); });
  show("night", "night", `<div class="paper"><h2>What do you dig tonight?</h2><div class="row">${rooms.map((r, i) => `<button class="room" data-id="${r}"><b>${i + 1}</b><strong>${ROOMS[r][0]}</strong>${ROOMS[r][1]}</button>`).join("")}</div></div>`, on);
}
function pause() {
  session.do("move", 0); // the key may be let go while everything stands still
  session.running = false; sound.quiet();
  const s = kept.settings, slide = (id: string, name: string, v: number, min = 0, max = 1) => `<label for="${id}">${name}</label><input id="${id}" type="range" min="${min}" max="${max}" step="0.05" value="${v}">`;
  show("pause", "", `<div class="paper"><h2>Pause</h2><button class="big" data-id="go">Go on</button>
    <div class="keys"><b>&larr; &rarr;</b><span>walk; let go at a post to climb it</span>${MOVES.filter((m) => m.from <= session.game.day).map((m) => `<b>${m.key}</b><span>${m.what}</span>`).join("")}</div>
    <div class="set">${slide("music", "Music", s.music)}${slide("effects", "Sounds", s.effects)}${slide("text", "Text size", s.text, 0.8, 1.4)}<label for="calm">Less shaking</label><input id="calm" type="checkbox" ${s.calm ? "checked" : ""}></div>
    <button class="quiet" data-id="title">Leave to the title</button></div>`, { go: resume, title: () => { session.running = true; title(); } });
  card!.querySelectorAll("input").forEach((i) => i.addEventListener("input", () => { (s as any)[i.id] = i.type === "checkbox" ? i.checked : Number(i.value); apply(); keep(); }));
}
function resume() { show("play", "", ""); session.running = true; const d = session.game.rule; sound.scene(d.look === "green" ? "rain" : d.look === "dry" ? "day" : d.look); }
export function apply() { document.documentElement.style.setProperty("--text", String(kept.settings.text)); sound.volume(kept.settings.music, kept.settings.effects); }

/** Keys belong to the game only while it plays. On a card, SPACE or ENTER takes the first button. */
export const playing = () => screen === "play" || screen === "morning";
export function screens() {
  apply();
  addEventListener("keydown", (e) => {
    if (e.repeat) return;
    if (e.code === "Escape" || e.code === "KeyP") { if (playing()) pause(); else if (screen === "pause") resume(); return; }
    if (screen === "morning") { show("play", "", ""); return; } // and the key does its work as well
    if (screen === "night" && /^Digit[12]$/.test(e.code)) { card?.querySelectorAll<HTMLElement>(".room")[Number(e.code[5]) - 1]?.click(); return; }
    if (!playing() && since > 0.5 && (e.code === "Space" || e.code === "Enter") && !(document.activeElement instanceof HTMLButtonElement || document.activeElement instanceof HTMLInputElement)) { e.preventDefault(); e.stopImmediatePropagation(); card?.querySelector<HTMLElement>(".big")?.click(); }
  }, true);
  session.onStep((g) => { if (g.over && (screen === "play" || screen === "morning")) since = -99, setTimeout(() => { if (session.game === g) over(); }, g.won ? 900 : 1300); });
  session.onStart(() => { if (robot) show("play", "", ""); });
  if (robot) { show("play", "", ""); sound.scene("day"); }
  else if (ask.has("day")) morning(campaignAt(Number(ask.get("seed") ?? 1), Number(ask.get("day")))); // a bookmark, for looking at one day
  else title();
}
export function frame(seconds: number) {
  since += seconds;
  if (screen === "title") { auto(seconds); if (session.game.over) session.play({ ...newCampaign(seed()), day: 2 }); }
  if (screen === "morning" && since > 4.5) show("play", "", "");
  glass();
}
