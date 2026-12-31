// Drives the game in a headless Chrome with real key events. node tools/shot.mjs URL WxH step step ...
// steps: 2.5 (wait seconds)  key:Space  down:ArrowRight  up:ArrowRight  pic:runs/a.png  js:code (prints the result)  click:x,y
import { spawn } from "node:child_process";
import { mkdtempSync, writeFileSync, mkdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
const [url, size, ...steps] = process.argv.slice(2), [w, h] = size.split("x").map(Number);
const dir = mkdtempSync(join(tmpdir(), "shot-")), port = 9300 + Math.floor(Math.random() * 600);
const chrome = spawn(process.env.CHROME ?? "C:/Program Files/Google/Chrome/Application/chrome.exe", ["--headless=new", `--remote-debugging-port=${port}`, `--user-data-dir=${dir}`, `--window-size=${w},${h}`, "--mute-audio", "--autoplay-policy=no-user-gesture-required", "--no-first-run", "about:blank"], { stdio: "ignore" });
const sleep = (s) => new Promise((r) => setTimeout(r, s * 1000));
let page;
for (let i = 0; i < 60 && !page; i++) { await sleep(0.15); try { page = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((p) => p.type === "page"); } catch {} }
const ws = new WebSocket(page.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
let id = 0; const open = new Map();
ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id) { open.get(d.id)?.(d); open.delete(d.id); } else if (d.method === "Runtime.exceptionThrown") console.log("ERROR", d.params.exceptionDetails.exception?.description ?? d.params.exceptionDetails.text); else if (d.method === "Runtime.consoleAPICalled" && d.params.type === "error") console.log("console.error", d.params.args.map((a) => a.value ?? a.description).join(" ")); };
const send = (method, params = {}) => new Promise((r) => { open.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
const VK = { Space: 32, Enter: 13, Escape: 27, ArrowLeft: 37, ArrowRight: 39 };
const key = (type, code) => send("Input.dispatchKeyEvent", { type, code, key: code === "Space" ? " " : code.replace(/^(Key|Digit)/, "").toLowerCase(), windowsVirtualKeyCode: VK[code] ?? code.at(-1).charCodeAt(0) });
await send("Runtime.enable"); await send("Page.enable");
await send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: false });
await send("Page.navigate", { url });
for (let i = 0; i < 200; i++) { await sleep(0.1); const r = await send("Runtime.evaluate", { expression: "!!document.querySelector('.hud') && !!document.querySelector('canvas')", returnByValue: true }); if (r.result?.result?.value) break; } // the steps count from the moment the game stands
for (const s of steps) {
  const [name, ...rest] = s.split(":"), arg = rest.join(":");
  if (!isNaN(Number(s))) await sleep(Number(s));
  else if (name === "key") { await key("keyDown", arg); await sleep(0.06); await key("keyUp", arg); }
  else if (name === "down") await key("keyDown", arg);
  else if (name === "up") await key("keyUp", arg);
  else if (name === "click") { const [x, y] = arg.split(",").map(Number); for (const type of ["mousePressed", "mouseReleased"]) await send("Input.dispatchMouseEvent", { type, x, y, button: "left", clickCount: 1 }); }
  else if (name === "js") { const r = await send("Runtime.evaluate", { expression: arg, returnByValue: true, awaitPromise: true }); console.log(JSON.stringify(r.result?.result?.value ?? r.result?.exceptionDetails?.exception?.description)); }
  else if (name === "pic") { const r = await send("Page.captureScreenshot", { format: "png" }); mkdirSync(dirname(arg), { recursive: true }); writeFileSync(arg, Buffer.from(r.result.data, "base64")); }
}
await send("Browser.close").catch(() => {}); chrome.kill(); await sleep(0.4);
try { rmSync(dir, { recursive: true, force: true }); } catch {}
process.exit(0);
