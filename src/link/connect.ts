import { session } from "../session";
import type { Move } from "../rules/game";
const go = (name: Move) => () => session.do(name);
/** What TakeTurn sees and may do. It sleeps unless the address has ?taketurn=1. */
export async function connect() {
  const { connectTakeTurn } = await import("./taketurn-endpoint.js");
  (connectTakeTurn as (game: object) => void)({
    name: "Everybody Down", version: "1", staysAwake: true,
    state: session.tape.state,
    about: {
      food: { about: "What the family has eaten today. The day is won when it reaches need", show: true },
      family: { about: "How many are left besides you. Below 3 the family is lost", low: 3, show: true },
      full: { about: "0 to 1, how close the day is to won: food, or the way walked on day 9", show: true },
      sun: { about: "Seconds until sunset. The day is lost if they are hungry then", losses: false },
      farRun: "Seconds the farthest of them needs to be under the ground, if you whistle now",
      clearAt: "On this post a bird shows what it is when hitsIn falls below this",
      "birds.0.look": "speck, eagle or buzzard. Only eagles strike. A speck is still too far to tell",
      "birds.0.hitsIn": "Seconds until it is over them. The shadow on the sand shows it",
      trouble: "x of a snake or of strangers in sight, or null",
      advice: "The line of help on the screen, word for word",
      moving: "The way the lookout is told to walk: -1, 0 or 1",
    },
    actions: {
      move: { about: "Walk the lookout. x below 0 is left, above 0 is right. Holds until changed. Let go near a post to climb it", args: { x: "number" }, run: (a: { x: number }) => session.do("move", Math.sign(Math.abs(a.x) < 0.3 ? 0 : a.x)) },
      whistle: { about: "Everybody down the holes", run: go("whistle") },
      clear: { about: "Call them up again", run: go("clear") },
      gather: { about: "Stand together against a snake or strangers. From day 4", run: go("gather") },
      dig: { about: "A new hole beside your post. From day 3", run: go("dig") },
      guard: { about: "Leave a youngster on this post as a lookout, or take it back. From day 6", run: go("guard") },
    },
    tools: session.tape.tools,
  });
}
