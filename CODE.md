# CODE
Start: `npm run dev` (port 5186). Check all: `npm run check`. TakeTurn: `taketurn-host open`, `run taketurn/script.py --level 1 --seed 1 --wait`.
- `src/data/days.ts` the nine days as data. `names.ts` names.
- `src/rules/` no drawing in here. `game.ts` one step of the world and the six moves; `view.ts` what a person can read off the screen, and the advice; `campaign.ts` what goes on between days; `rng.ts` luck; `types.ts`.
- `src/session.ts` the one door: keys, drawing, sound, screens and TakeTurn use only this. `session.play(campaign)`, `session.do(move, x?)`, `session.see()`, `session.onStep((game, events) => ...)`, `session.frame(seconds)`, `session.running`.
- `src/draw/stage.ts` the Phaser scene. `src/link/` TakeTurn. `src/keys.ts` keys.
- `tests/players.ts` scripted players without the drawing. `sweep.ts` wins, `tune.ts` food spread, `trace.ts` one day line by line (npx vite-node).
Doors: events (`k`): whistle{x,who,n=cat id} clear bird{x} speck seen; in{who}; miss, strike{who}, lost{who}, left; snake, snakein, fled; strangers, gaveway, outnumbered; dig, hole; climb; posted, recalled{who}; learned{who: eagle|buzzard, n}; together; carry, setdown, muffled, home; won, over.
Drawing: `draw/stage.ts` what moves, `draw/ground.ts` the land and the burrow, `draw/plates.ts` bakes each cut once into a texture and lends sprites, `draw/art/` the cuts themselves (canvas code, no files). Screens: `screens/index.ts` (HTML over the canvas), save in `screens/save.ts`. Sound: `sound/`, wired in `sound/wire.ts`.
Tools: `tools/shot.mjs` pictures with real keys, `tools/walkthrough.mjs FILE` plays the whole game by the help line with real keys. Measuring: `tests/sweep.ts`, `land.ts` (lands nobody can finish), `whole.ts`.
More doors: joined, dust, ambush, squeak.
Trap: `recordTape` calls `start` at once, so everything `start` uses in session.ts is declared above it.
