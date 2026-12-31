import { session } from "../session";
/** Behind the title the game plays itself, by doing what the advice line says. */
let wait = 0;
export function auto(seconds: number) {
  wait -= seconds;
  if (wait > 0) return;
  wait = 0.25;
  const say = session.see().advice ?? "";
  session.do("move", say.startsWith("RIGHT") ? 1 : say.startsWith("LEFT") ? -1 : 0);
  if (say.startsWith("SPACE: call")) session.do("clear");
  else if (say.startsWith("SPACE")) session.do("whistle");
  else if (say.startsWith("E:")) session.do("gather");
  else if (say.startsWith("F:")) session.do("dig");
  else if (say.startsWith("Q:")) session.do("guard");
}
