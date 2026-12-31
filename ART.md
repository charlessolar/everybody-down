# ART: how to draw for Everybody Down
A 2D woodblock print with the ground cut open. Measure every new part against `concept/key-a.png`. `concept/key-b.png` is the evening, close up: use its light on dry evenings and its size for menus and the ending.
All drawing code is in `src/draw/art/`, and every colour comes from `INK` or `scheme(look, time, cut)` in `print.ts`.

## The material
It is made of: ink on a carved plank. It can: print flat areas, leave paper white, slip out of register, show grain. It cannot: blur, glow, fade, or shade smoothly.
- **Line:** there is no drawn outline. A shape ends where its colour ends, in short knife facets. The only lines are cuts.
- **Marks:** one mark, `cut()`: a lozenge, fullest near its start, thin at the end. On a body it runs along the form (hair) or straight across it (back bars). On sand it lies level, on dunes it follows the fall, round a hollow it stands out like rays. Two sizes per surface at most. Leave a third of every surface whole.
- **Shadow:** one flat plate, `INK.shade` (thinned indigo) multiplied, on the side away from the sun, 1 to 3 px out of register. On the ground a single long flat drop (`thrown`), pointing away from the sun.
- **Grain and flecks:** `grain()` and `flecks()` once over finished flat areas, from a saved seed. Never drawn anew in a frame.

## Colours and what each is kept for
| Ink | Only for |
|---|---|
| sand `#DE7F74` | the ground and what is thrown up from it |
| earth `#3D1D3C` | under the ground, eye patches, tail tips, signs, whistle rings |
| chalk `#E4ECEC` | sky, the glint in an eye, Oma's ruff, the outline of the lookout |
| straw `#F3D77F` | "look here": the lookout's front, food, sun, the filled bar, and the eye, beak and feet of a bird |
| indigo `#2B4A7A` | danger: eagle, snake, a stranger's mask. Nothing friendly is solid indigo |
Mixed inks: fur `#81404A`, pale fur `#F4D3C2`, hollow `#A8565E`. The buzzard is plum, because it is harmless. Leaf green belongs to the rain day and the fig tree. Drought takes the colour out of the land, never out of the family.
Never put straw on straw: keep a bird's feet and beak clear of the sun, or they vanish. The sun stands on the side the light comes from.
Values: sky lightest, hills light, bodies dark with pale faces, earth darkest. The eagle is the largest dark thing in the sky.

## Sizes (1 unit is about 1 m, 58 units across, 33 px a unit at 1920)
Grown one standing 3 units (100 px), so larger than the gray version. Oma 0.95 of that and bent, pups 0.56 with a head 1.5 times as big. The lookout may be drawn 1.3 times as large. Eagle span 9 passing, 16 in the strike; buzzard span 9; speck 1.5. Hole opening 2.2, tunnel 1.5 wide, chamber 10 by 3.6. Posts end exactly at their height; feet stand on y = 0. Below 62 px `meerkat()` leaves out fine cuts by itself.

## Known by outline
Upright with a tail as third leg: meerkat. Bent, with a ragged neck: Oma. Big head: pup. Tail straight up: stranger. Rump and tail up: eating. Only a tail: gone into the hole (`dive`, `sink` 0 to 1). Bent M wings, narrow: eagle. Broad, with split fingers: buzzard. Until it can be told, both use the same `speck`.
The lookout and a grown one share an outline: the straw front and the chalk line tell them apart, so nothing else in the family gets either.

## In the game
Bake each pose once with `textures.createCanvas`, at the size it is shown, for each scheme that needs it; then only place, flip and move sprites. Two poses make a run (hold about 90 ms each). Flip with `face`, not with setFlipX, or the sun jumps to the other side. Land layers are wide textures that slide at 0.2, 0.45 and 0.75 of the camera. Never call these functions each frame.

## Never
Smooth colour runs, glow, blur, soft shadows, even outlines. Pyramids, camels, cacti, orange sunsets. Cream, mustard and dark red together. Text or signs in the top left or bottom left corner. A second straw thing beside the lookout that is not food.

## Which sheet for what
| Part | Works from |
|---|---|
| Meerkats, strangers, birds, snake, whistle | `concept/sheet-1-cast.png`, `meerkat.ts` `birds.ts` `snake.ts` |
| Land, burrow, posts, food, days 5, 8 and 9, time of day | `concept/sheet-2-color-light-material.png`, `land.ts` |
| Whole screen, bar and sun, effects | `concept/key-a.png`, `hud.ts` |
| Title, nights, ending | `concept/key-b.png` |
To see all again: `npx vite --port 5191`, then `/concept/draw.html?p=key-a`, `key-b`, `cast` or `light`. `LOOK` in `concept/sheets.ts` prints both sheets in the other look.
