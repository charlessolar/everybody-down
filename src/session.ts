/** The one door between the rules and everything around them: keys, drawing, sound, screens and TakeTurn. */
import { recordTape } from "./link/taketurn-helpers.js";
import { campaignAt } from "./rules/campaign";
import { DT, act, newGame, step, type Move } from "./rules/game";
import type { Campaign, Event, Game } from "./rules/types";
import { view, type View } from "./rules/view";

type Listener = (g: Game, events: Event[]) => void;
const listeners: Listener[] = [];
const fresh: (() => void)[] = [];
let game: Game = newGame(campaignAt(1, 1));
let from: Campaign = campaignAt(1, 1);
let given: Campaign | null = null; // a person's own campaign. A tape starts from the seed and the day instead
let setting = false; // a person's day is being set up
let running = false, due = 0, ended = false;

const tape = recordTape({
  version: "1",
  levels: true,
  start: (seed: number, level: number) => { from = given ?? campaignAt(seed, level); given = null; game = newGame(from); running = true; if (!setting) tell(true); },
  input: (name: string, ...args: unknown[]) => act(game, name as Move, Number(args[0] ?? 0)),
  step: () => { step(game); tell(); },
  state: () => view(game),
});
function tell(isNew = false) {
  if (isNew) { ended = false; for (const f of fresh) f(); return; }
  if (ended) return; // a day that is over does not move, so its last events must not come again
  ended = game.over;
  for (const l of listeners) l(game, game.events);
}

export const session = {
  get game() { return game; },
  get campaign() { return from; },
  get running() { return running; },
  set running(on: boolean) { running = on; due = 0; },
  /** A person's day: their own family, land and seed. */
  play(c: Campaign) { given = c; setting = true; tape.tools.reset.run({ seed: c.seed, level: c.day }); setting = false; due = 0; tell(true); }, // told after the reset, which empties the keys
  do(name: Move, x?: number) { if (running) x === undefined ? tape.act(name) : tape.act(name, x); },
  see: (): View => view(game),
  onStep(l: Listener) { listeners.push(l); },
  onStart(f: () => void) { fresh.push(f); },
  /** Call once a frame. Fixed steps, however fast the screen is. */
  frame(seconds: number) {
    if (!running) return;
    due = Math.min(due + seconds * session.pace, DT * 8);
    while (due >= DT) { due -= DT; tape.tick(); }
  },
  /** The family asleep, while the night screen is up. */
  /** A card stands in the sky: the land moves down to make room. */
  card: false,
  night: null as Campaign | null,
  /** Under 1 the world holds its breath: for the biggest moments. The steps stay the same, they only come slower. */
  pace: 1,
  tape,
};
