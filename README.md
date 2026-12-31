# Everybody Down
You are the lookout of a meerkat family in the desert. They eat with their heads in the sand; you watch the sky. One whistle hides them all. Hide them from every bird and they starve; miss one eagle and somebody is gone.

![The best moment](docs/best-moment.png)

Nine days, a quarter of an hour if all goes well. Every new game brings another land and other pups, and the pups copy how *you* keep watch.

## Play
Open `play.html` (or `docs/index.html`) with a double-click. It is one file and works offline.

| Key | |
|---|---|
| SPACE | whistle: everybody down. Again: come up |
| ← → or A D | walk; let go at a post to climb it. The family eats where you stand watch |
| F | dig a new hole at your post (from day 3) |
| E | stand together against a snake or strangers (from day 4) |
| Q | leave a youngster on watch, or take it back (from day 6) |
| ESC | pause, sound, text size, less shaking |

Touch works too: the buttons at the bottom do the same.

## Build
```
npm install
npm run dev      # http://localhost:5186
npm run check    # types, tests, coverage of the rules, build
```
`?day=4&seed=2` opens one day of one land. The rules are in `src/rules` and know nothing about drawing; `DESIGN.md` says what they are, `CODE.md` where everything is.

## Watch TakeTurn play it
```
taketurn-host open
taketurn-host run taketurn/first.py  --level 3 --seed 101142185 --wait --limit 240   # whistles too late
taketurn-host run taketurn/script.py --level 3 --seed 101142185 --wait --limit 240   # one rule changed
taketurn-host soak taketurn/script.py --level 3 --seeds 20 --sessions 4
```
Fonts, packages and their licenses: `docs/CREDITS.md`.
