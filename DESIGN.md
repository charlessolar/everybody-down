# Everybody Down, as it plays

A life simulation. I am the lookout of a meerkat family in the desert. They eat with their heads in the sand. My whistle sends them all underground before the eagle strikes.

- **Goal of a day:** the food bar is full before the sun is gone. **Goal of the game:** bring the family, slow old Oma and small Pim too, to the green valley.
- **Kind:** life sim / systems sim ("one place through a hard time"). Things called to people who need them: food calls the family, holes call the frightened. I never steer them. I choose where to stand and when to call.
- **The choice:** a bird is a speck first. An eagle strikes, a buzzard only looks. Wait until I am sure, or whistle now? It depends on how far the last one has to run (`farRun`) and how early my post shows a bird (`clearAt`). Rich food lies far from the holes, thin food beside them.
- **Its cost:** every whistle costs the family its meal while they run, hide and walk back. Every late whistle costs one of the family.
- **One thing of its own:** the pups at my feet copy me. Later they stand guard, and whistle exactly as early as I did, and at what I whistled at.

## Moves
| Key | Move | Jobs |
|---|---|---|
| Left/Right or A/D | walk; let go near a post to climb it | the flock eats around my post; high posts show birds early; on the ground I see almost nothing |
| SPACE | whistle: everybody down. Again: all clear | eagles; breaks up a stand too |
| E | stand together (day 4) | drives off a snake (3 needed), makes strangers give way (as many as they are) |
| F | dig a hole at my post (day 3) | two adults stop eating for it |
| Q | leave a youngster on this post, or take it back (day 6) | second pair of eyes, half the family eats there |
Two together: E holds the family in the open, so SPACE has to break it when an eagle comes. F first, then stay. Q, then walk.

## Rules and numbers (src/rules, src/data/days.ts)
- The world is a line. 1 unit is about a meter. A whistle carries 24, a lookout sees 30, a flock eats within 8 of its lookout, 2 at a place.
- A bird takes 9.5 s from speck to strike. It shows what it is at 3 s + 2.2 x height of the post, 2 s on the ground (earlier on days 2 and 3, see `air` in days.ts). 6 or 7 birds a day, 40 to 55% eagles: enough buzzards that hiding from everything starves the family.
- The eagle takes one who eats before it takes the lookout, the farthest from a hole first. After a miss it hangs above the holes 2 s (5 s on day 8) and takes who comes up.
- A snake crawls to the nearest hole. What it meets it bites; in the hole it waits for the first one in.
- After a strike all hide 4 s in fear. Each false alarm in a row makes them 0.2 s slower (three at most), until a real eagle came.
- Everybody comes up when the one who sent them down calls, however far they ran. The pup in my mouth stays there.
- Day 1 always has 1.25 times the food it needs, because nobody can walk yet. A lost day comes again with another sky 10% less hunger (60% at most) and birds that show themselves earlier.
- Day 8: a wall of dust blinds whoever stands in it. Day 7: strangers who give way twice leave three of theirs with us. Day 9: once, with my mouth full, a snake lies ahead and an eagle comes from behind.
- Wild: 10% hungrier, birds clear up 0.45 s later.
- Three lost in one day: nobody trusts the lookout, the day is lost. Fewer than 3 others left: the family is lost. The lookout caught: lost. Hungry at sunset: lost.
- The family, the land, dug holes, what the pups saw and the rooms go on to the next day (`Campaign`, also the save).

## The whole game, in the order I meet it (about 13 minutes of play, 15 to 20 with nights and lost days)
| Day | New | What I decide | Leaves behind |
|---|---|---|---|
| 1 First Watch | whistle, all clear | eagle or buzzard? | the habit |
| 2 The Far Grass | walk, posts | rich and far, or thin and near? | |
| 3 A New Hole | dig | spend two eaters on safety now? | holes that stay |
| 4 The Snake | stand together | hold them in the open while the sky is open? | |
| 5 After the Rain (calm, green) | pups at my feet | what do I teach them? | what the pups know |
| 6 The Young Lookout | post a youngster | which ground can I leave to them? | |
| 7 Strangers | counting heads | call the guard's flock in, or give up the ground? | |
| 8 No Rain (grey) | patient eagles, no food at home | all of it at once | who is left |
| 9 The Long Walk | the way itself; then Pim in my mouth: I cannot whistle | whom do I leave watching while I cross? | the ending |
Nights: the burrow cut open, asleep. After days 2, 4 and 6 I choose one of two rooms to dig: larder (start with some food), listening room (all react faster), nursery (one more pup, before day 5), back door (a hole at the far post), echo room (late: a youngster's whistle carries farther).
Ending: Pim set down, one last eagle, my whistle, and then my last move: the all clear, and they come up one by one into the green evening.
Best moment: my mouth is full, an eagle dives behind me, and the youngster I raised whistles first.
Why again: another seed is another land, sky and family; and pups taught otherwise.

## How deep each side goes
- World: one stretch of home land, walked daily; green after rain (day 5), grey in drought (day 8). They eat, dig, nap without me; my holes stay.
- Who: Oma, old, slow, always last. Pim, the smallest. Tikk, the first I raise. Stake: all of them home.
- Earn: rooms at night, holes, trained lookouts.
- Cast by outline: upright meerkat, stooped Oma with a pale ruff, pups half size with big heads, eagle (narrow bent wings), buzzard (broad ragged wings), snake (a thrown rope), strangers (dark-masked, tails up).
- Music: one tune (see ART/sound), on thumb-piano-like plucks: bare on the title, walking in play, broken and low under a shadow, two endings.

## Look: 2D woodblock print
- Five colors: rose brick sand `#DE7F74`, plum earth `#3D1D3C`, cool chalk sky `#E4ECEC`, straw `#F3D77F`, indigo shadow `#2B4A7A`. Rain day adds a wet leaf green `#6FA06A`; drought bleaches sand toward `#C9B3AC`.
- One light: a low hard sun, from the left in the morning, from the right at evening. Shadows are flat indigo, printed slightly off register.
- One shape family: drops and lozenges cut with a gouge; cut marks follow the form.
- Camera: from the side, still, follows the lookout; ground line at 60% of the height, the burrow cut open below. About 46 units wide, 27 on a phone held upright. Cards push the land down, night pushes it up.
- Type: Londrina Solid. Motion: hold, snap, settle. Meerkats pop between poses, birds glide.
- Sound: made in code; dry, close, wooden. The whistle is the loudest thing in the game.
