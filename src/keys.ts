import type { Move } from "./rules/game";
import { session } from "./session";
/** Keys and buttons both come through here. SPACE sends them down, and calls them up again. */
export function press(name: Move | "space") {
  if (name !== "space") return session.do(name);
  const doing = session.game.cats[0].doing;
  session.do(doing === "down" || doing === "run" ? "clear" : "whistle");
}
export function listen(allowed: () => boolean) {
  const held = new Set<string>();
  const left = ["ArrowLeft", "KeyA"], right = ["ArrowRight", "KeyD"];
  const steer = () => session.do("move", Number(right.some((k) => held.has(k))) - Number(left.some((k) => held.has(k))));
  addEventListener("keydown", (e) => {
    if (!allowed()) return;
    if (["Space", ...left, ...right].includes(e.code)) e.preventDefault();
    if (e.repeat) return;
    held.add(e.code);
    if (e.code === "Space") press("space");
    else if (e.code === "KeyE") press("gather");
    else if (e.code === "KeyF") press("dig");
    else if (e.code === "KeyQ") press("guard");
    else if ([...left, ...right].includes(e.code)) steer();
  });
  addEventListener("keyup", (e) => { if (held.delete(e.code) && [...left, ...right].includes(e.code)) steer(); });
  addEventListener("blur", () => { if (held.size) { held.clear(); steer(); } });
  session.onStart(() => { if ([...held].some((k) => [...left, ...right].includes(k))) steer(); });
}
