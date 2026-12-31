/** The game's one tune, as data: 8 bars of 8 eighths. C pentatonic with one odd note, the flat seventh (Bb). "-" is a rest. */
export const TUNE: string[][] = [
  "E4 - G4 A4 - G4 E4 -", "D4 - E4 G4 - - - -", "E4 - G4 A4 - Bb4 A4 G4", "E4 - D4 - - - - -",
  "E4 - G4 A4 - G4 E4 -", "D4 - E4 G4 - A4 - C5", "Bb4 - A4 G4 - E4 D4 -", "C4 - - - - - - -",
].map((bar) => bar.split(" "));
/** The ladder the tune lives on, for second voices and for the walk that climbs. */
export const SCALE = ["C", "D", "E", "G", "A"];
export type Scene = "title" | "day" | "night" | "rain" | "drought" | "trek" | "won" | "lost" | "home";
export interface Dress {
  bpm: number; loop: boolean; level: number; bars: number[]; octave: number;
  drum: number[]; shaker: number[]; bass: boolean; second: boolean;
}
const all = [0, 1, 2, 3, 4, 5, 6, 7];
const d = (p: Partial<Dress>): Dress => ({ bpm: 100, loop: true, level: 1, bars: all, octave: 0, drum: [], shaker: [], bass: false, second: false, ...p });
export const DRESS: Record<Scene, Dress> = {
  title: d({ bpm: 60, level: 0.9 }),
  day: d({ bpm: 108, drum: [0, 3, 4], shaker: [0, 1, 2, 3, 4, 5, 6, 7], bass: true }),
  night: d({ bpm: 56, level: 0.6, octave: -1, drum: [0], bass: true }),
  rain: d({ bpm: 112, octave: 1, drum: [0, 4], shaker: [1, 3, 5, 7], bass: true, second: true }),
  drought: d({ bpm: 84, level: 0.85 }),
  trek: d({ bpm: 96, drum: [0, 2, 4, 6], shaker: [2, 6] }),
  won: d({ bpm: 100, loop: false, bars: [6, 7], drum: [0, 4], bass: true, second: true }),
  lost: d({ bpm: 52, loop: false, bars: [0, 1] }),
  home: d({ bpm: 80, loop: false, drum: [0, 3, 4], shaker: [0, 2, 4, 6], bass: true, second: true }),
};
