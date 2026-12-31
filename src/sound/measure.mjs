// node src/sound/measure.mjs: own Vite on 5192, headless Chrome, writes MEASURED.md, stops both.
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createServer } from "vite";
const server = await createServer({ server: { port: 5192, strictPort: true }, logLevel: "error" });
await server.listen();
const dir = mkdtempSync(join(tmpdir(), "snd-"));
const chrome = spawn(process.env.CHROME ?? "C:/Program Files/Google/Chrome/Application/chrome.exe",
  ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${dir}`, "--no-first-run", "--autoplay-policy=no-user-gesture-required", "about:blank"]);
try {
  const port = await new Promise((ok, no) => {
    chrome.stderr.on("data", (d) => { const m = String(d).match(/ws:\/\/127\.0\.0\.1:(\d+)/); if (m) ok(m[1]); });
    setTimeout(() => no(new Error("no chrome")), 15000);
  });
  const page = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find((p) => p.type === "page");
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((ok) => (ws.onopen = ok));
  let id = 0;
  const waiting = new Map();
  ws.onmessage = (m) => { const d = JSON.parse(m.data); waiting.get(d.id)?.(d.result); };
  const send = (method, params) => new Promise((ok) => { waiting.set(++id, ok); ws.send(JSON.stringify({ id, method, params })); });
  await send("Page.navigate", { url: "http://localhost:5192/concept/sound.html" });
  let text = "";
  for (let i = 0; i < 120 && !text; i++) {
    await new Promise((ok) => setTimeout(ok, 500));
    text = (await send("Runtime.evaluate", { expression: "window.result || ''", returnByValue: true })).result.value;
  }
  console.log(text || "no result");
  if (text && !text.startsWith("ERROR"))
    writeFileSync(new URL("./MEASURED.md", import.meta.url), `# Sound, measured\n\nRendered with Tone.Offline in headless Chrome (\`node src/sound/measure.mjs\`). **No ears have checked any of it.**\nNotes/s counts the tune's notes as scheduled. RMS is over the sounding part.\n\n${text}`);
  ws.close();
} finally {
  chrome.kill();
  await server.close();
  try { rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch {}
}
