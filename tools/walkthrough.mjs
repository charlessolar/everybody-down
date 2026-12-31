// Plays play.html from disk by real key events, the way the help line says, through all nine days. node tools/walkthrough.mjs FILE_OR_URL [lose]
import { spawn } from "node:child_process";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
const [what, lose] = process.argv.slice(2), url = /^http/.test(what) ? what : pathToFileURL(resolve(what)).href;
const dir = mkdtempSync(join(tmpdir(), "walk-")), port = 9950 + Math.floor(Math.random() * 40), sleep = (s) => new Promise((r) => setTimeout(r, s * 1000));
const chrome = spawn("C:/Program Files/Google/Chrome/Application/chrome.exe", ["--headless=new", `--remote-debugging-port=${port}`, `--user-data-dir=${dir}`, "--window-size=1280,720", "--mute-audio", "--no-first-run", "about:blank"], { stdio: "ignore" });
let page; for (let i = 0; i < 60 && !page; i++) { await sleep(0.15); try { page = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((p) => p.type === "page"); } catch {} }
const ws = new WebSocket(page.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
let id = 0, errors = 0, asked = 0; const open = new Map();
ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id) { open.get(d.id)?.(d); open.delete(d.id); } else if (d.method === "Runtime.exceptionThrown") { errors++; console.log("ERROR", d.params.exceptionDetails.exception?.description); } else if (d.method === "Network.requestWillBeSent" && /^http/.test(d.params.request.url) && !d.params.request.url.startsWith(url)) asked++; };
const send = (method, params = {}) => new Promise((r) => { open.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
const code = { SPACE: ["Space", 32], E: ["KeyE", 69], F: ["KeyF", 70], Q: ["KeyQ", 81], "←": ["ArrowLeft", 37], "→": ["ArrowRight", 39], ESC: ["Escape", 27], 1: ["Digit1", 49] };
const key = (type, k) => send("Input.dispatchKeyEvent", { type, code: code[k][0], key: code[k][0], windowsVirtualKeyCode: code[k][1] });
const tap = async (k) => { await key("keyDown", k); await sleep(0.05); await key("keyUp", k); };
const see = async () => JSON.parse((await send("Runtime.evaluate", { returnByValue: true, expression: `JSON.stringify({card: document.querySelector(".card")?.innerText ?? "", kind: document.querySelector(".card")?.className ?? "", help: document.querySelector(".advice")?.innerText ?? "", now: document.querySelector(".move.now b")?.innerText ?? ""})` })).result.result.value);
await send("Runtime.enable"); await send("Network.enable"); await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
if (!/^http/.test(what)) await send("Network.emulateNetworkConditions", { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 });
await send("Page.navigate", { url }); await sleep(3);
const began = Date.now(), log = (t) => console.log(`${((Date.now() - began) / 1000).toFixed(0)}s ${t}`), pressed = new Set();
let cards = 0, last = "", held = "", at = 0, end = false;
const release = async () => { if (held) { await key("keyUp", held); held = ""; } };
while (!end && Date.now() - began < 1000 * 60 * 22) {
  const s = await see();
  if (s.kind && !s.kind.includes("morning")) {
    await release();
    if (s.card !== last) { last = s.card; log(s.card.replace(/\n+/g, " / ").slice(0, 150)); await sleep(1.6); writeFileSync(`runs/walk-${String(++cards).padStart(2, "0")}-${s.kind.split(" ")[1] || "pause"}.png`, Buffer.from((await send("Page.captureScreenshot", { format: "png" })).result.data, "base64")); }
    if (s.card.startsWith("Home") || (lose && /Try this day/.test(s.card) && ++at > 1)) { end = true; break; }
    await sleep(0.9); await tap(s.card.includes("dig tonight") ? "1" : "SPACE"); await sleep(0.8); last = ""; continue;
  }
  if (lose) { await sleep(0.5); continue; }
  const want = s.now;
  if (want === "→" || want === "←") { if (held !== want) { await release(); await sleep(0.2); await key("keyDown", want); held = want; pressed.add(want); } }
  else { await release(); if (want) { await sleep(0.2); const again = await see(); if (again.now === want) { await tap(want); pressed.add(want); await sleep(want === "Q" || want === "E" ? 1 : 0.5); } } }
  await sleep(0.08);
}
log(`end ${end}, page errors ${errors}, asked the network ${asked} times, keys that worked: ${[...pressed].join(" ")}`);
await send("Browser.close").catch(() => {}); chrome.kill(); await sleep(0.4); try { rmSync(dir, { recursive: true, force: true }); } catch {} process.exit(0);
