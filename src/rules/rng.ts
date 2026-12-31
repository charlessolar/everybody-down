/** All luck comes from here. The state is one number, so it can be saved with the game. */
export const next = (g: { luck: number }): number => {
  g.luck = (g.luck + 0x6d2b79f5) | 0;
  let t = Math.imul(g.luck ^ (g.luck >>> 15), 1 | g.luck);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
export const between = (g: { luck: number }, a: number, b: number) => a + (b - a) * next(g);
export const pick = <T,>(g: { luck: number }, items: T[]): T => items[Math.floor(next(g) * items.length)];
