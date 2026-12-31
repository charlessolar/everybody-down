/** The nine parts of the game. Everything a day contains is here, so more of it needs no new code. */
export interface Day {
  name: string;
  line: string;
  len: number;          // seconds until the sun is gone
  need: number;         // food per head
  reach: number;        // how far from home the land is open
  birds: number;        // how many come
  eagles: number;       // share of them that are eagles
  gap: [number, number];// seconds between birds
  snakes: number[];     // seconds at which a snake comes
  rivals: number;       // seconds at which the strangers come, 0 for never
  near: number; mid: number; far: number; // how much food lies there
  look: "dry" | "green" | "drought" | "trek";
  poor?: number;        // how much of the far food is left on the side of the old half-way hole (the safe side)
  pairs?: number;       // chance that a second bird comes right behind the first
  air?: number;         // so many seconds earlier a bird is clear: the still air of the first days
  spots?: number;       // how many can eat at one place. With one, a single ground does not feed them all
  voice?: number;       // how far a youngster's whistle carries. Yours carries 24
  dust?: [number, number]; // when a wall of dust crosses the land, and for how many seconds
  patient?: boolean;    // eagles that wait above the holes
  pups?: boolean; dig?: boolean; mob?: boolean; guard?: boolean; trek?: boolean;
}
export const DAYS: Day[] = [
  { name: "First Watch", line: "They eat. You look up.", len: 60, need: 8.5, reach: 13, birds: 6, eagles: 0.45, gap: [7.5, 9.5], snakes: [], rivals: 0, near: 26, mid: 20, far: 0, look: "dry" },
  { name: "The Far Grass", line: "The good food is a long run from home.", len: 62, need: 13, reach: 24, birds: 6, eagles: 0.45, gap: [7.5, 10], snakes: [], rivals: 0, near: 9, mid: 24, far: 40, look: "dry", air: 0.4 },
  { name: "A New Hole", line: "Give them somewhere to go.", len: 68, need: 13, reach: 34, birds: 7, eagles: 0.4, gap: [7, 9.5], snakes: [], rivals: 0, near: 5, mid: 5, far: 56, look: "dry", poor: 0.25, air: 1.4, dig: true },
  { name: "The Snake", line: "It wants the same holes.", len: 68, need: 14, reach: 34, birds: 6, eagles: 0.45, gap: [8, 11], snakes: [12, 38], rivals: 0, near: 7, mid: 18, far: 46, look: "dry", dig: true, mob: true },
  { name: "After the Rain", line: "The pups are out. They watch all you do.", len: 60, need: 10, reach: 34, birds: 6, eagles: 0.45, gap: [7.5, 10.5], snakes: [], rivals: 0, near: 24, mid: 30, far: 40, look: "green", dig: true, mob: true, pups: true },
  { name: "The Young Lookout", line: "Two feeding grounds, and now two pairs of eyes.", len: 70, need: 14, reach: 40, birds: 7, eagles: 0.55, gap: [7, 10.5], snakes: [], rivals: 0, near: 8, mid: 18, far: 46, look: "green", pairs: 0.2, voice: 10, spots: 1, dig: true, mob: true, pups: true, guard: true },
  { name: "Strangers", line: "Another family wants this land.", len: 72, need: 12.5, reach: 40, birds: 7, eagles: 0.45, gap: [7, 10], snakes: [], rivals: 16, near: 6, mid: 18, far: 48, look: "dry", pairs: 0.25, voice: 10, spots: 1, dig: true, mob: true, pups: true, guard: true },
  { name: "No Rain", line: "The last food is far out, and the eagles wait.", len: 72, need: 9.5, reach: 42, birds: 6, eagles: 0.55, gap: [8, 12], snakes: [20], rivals: 0, near: 2, mid: 8, far: 52, look: "drought", pairs: 0.3, voice: 10, spots: 1, dust: [30, 14], patient: true, dig: true, mob: true, pups: true, guard: true },
  { name: "The Long Walk", line: "Bring them all to the green valley.", len: 120, need: 0, reach: 112, birds: 10, eagles: 0.6, gap: [7.5, 10.5], snakes: [11], rivals: 0, near: 0, mid: 0, far: 0, look: "trek", dig: true, mob: true, pups: true, guard: true, trek: true },
];
