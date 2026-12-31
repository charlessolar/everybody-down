import { session } from "../session";
import { sound } from "./index";
/** Gives every event its sound, and the nearest eagle or speck its shadow in the music. */
export function wire() {
  session.onStep((g, events) => { for (const e of events) sound.event(e, Math.max(-1, Math.min(1, ((e.x ?? g.cats[0].x) - g.cats[0].x) / 26))); });
}
export function tension() {
  const birds = session.see().birds.filter((b) => b.look !== "buzzard" && b.hitsIn > 0);
  const near = Math.min(9.5, ...birds.map((b) => b.hitsIn));
  sound.danger(session.running && !session.game.over ? Math.max(0, 1 - near / (birds.some((b) => b.look === "eagle") ? 6 : 9.5)) : 0);
}
