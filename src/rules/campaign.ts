import { DAYS } from "../data/days";
import { ADULTS, PUPS, STRANGERS } from "../data/names";
import { between, next, pick } from "./rng";
import type { Campaign, Land, Member } from "./types";

const none = () => ({ eagle: [] as number[], buzzard: [] as number[] });

function homeLand(g: { luck: number }): Land {
  const kinds = ["mound", "tree", "rock"];
  const high = { mound: 0.35, tree: 1, rock: 0.6 } as Record<string, number>;
  const spots = [0, 13, -13, 27, -27, 39, -39];
  const posts = spots.map((x, id) => {
    const kind = id === 0 ? "mound" : pick(g, kinds);
    return { id, x: id ? x + between(g, -2, 2) : 0, high: high[kind], kind };
  });
  const patches: Land["patches"] = [];
  for (const [zone, places] of [["near", [-6.5, 6.5]], ["mid", [-16.5, -10, 10, 16.5]], ["far", [-42, -36, -30.5, -23.5, 23.5, 30.5, 36, 42]]] as const)
    for (const x of places) patches.push({ x: x + between(g, -1.3, 1.3), zone });
  const holes = [-3, 3.5].map((x) => x + between(g, -0.8, 0.8));
  holes.push((next(g) < 0.5 ? -1 : 1) * between(g, 9.5, 12)); // an old one half way out, on one side only: that side is the safer way
  return { posts, patches, holes };
}

/** The land of the long walk: posts on the way, too few holes, and the green valley at x 102. */
export function trekLand(luck: number): Land {
  const g = { luck };
  const posts = [{ id: 0, x: 0, high: 0.35, kind: "mound" }];
  const holes = [-2.5];
  let bare = false;
  for (let i = 1; i <= 6; i++) {
    const kind = pick(g, ["mound", "tree", "rock"]);
    const x = i * 14.2 + between(g, -1.8, 1.8);
    posts.push({ id: i, x, high: kind === "tree" ? 1 : kind === "rock" ? 0.6 : 0.35, kind });
    if (next(g) < 0.55 || bare) { bare = false; holes.push(x + (next(g) < 0.5 ? -1 : 1) * between(g, 3, 6)); } else bare = true; // never two posts in a row without a hole
  }
  posts.push({ id: 7, x: 102, high: 1, kind: "fig" });
  holes.push(98, 101, 105);
  return { posts, patches: [], holes };
}

export function newCampaign(seed: number): Campaign {
  const g = { luck: Math.imul(seed, 2654435761) | 0 };
  const names = [...ADULTS];
  const take = () => names.splice(Math.floor(next(g) * names.length), 1)[0];
  const family: Member[] = [{ id: 0, name: "You", role: "you", speed: 6.4, react: 0, saw: none() }];
  family.push({ id: 1, name: "Oma", role: "old", speed: 4.3, react: 0.5, saw: none() });
  for (let id = 2; id < 6; id++) family.push({ id, name: take(), role: "adult", speed: between(g, 5.4, 6.2), react: between(g, 0.2, 0.5), saw: none() });
  return { seed, day: 1, family, land: homeLand(g), rooms: [], lost: [] };
}

/** Between two days: the ones who are left go on, and on the fifth morning the pups come out. */
export function nextDay(c: Campaign): Campaign {
  const n: Campaign = structuredClone(c);
  n.day++; delete n.again;
  // No save is a dead end: with fewer than four others left, lone ones join them overnight.
  const names = ADULTS.filter((name) => !n.family.some((m) => m.name === name) && !n.lost.includes(name));
  for (let id = 60 + n.day * 5; n.family.length < 5 && names.length; id++) n.family.push({ id, name: names.shift()!, role: "adult", speed: 5.7, react: 0.4, saw: none() });
  if (n.day === 5) {
    const many = 3 + (n.rooms.includes("nursery") ? 1 : 0);
    for (let i = 0; i < many; i++) n.family.push({ id: 20 + i, name: PUPS[i], role: "pup", speed: 4.6 - (i === 2 ? 0.7 : 0), react: 0.4, saw: none() });
  } else if (n.day > 5) for (const one of n.family) if (one.role === "pup") one.speed = Math.min(5.6, one.speed + 0.35);
  return n;
}

/** Strangers who gave way twice: three of them stay with the family. */
export function join(c: Campaign) {
  if (c.family.some((m) => m.id >= 40)) return;
  STRANGERS.forEach((name, i) => c.family.push({ id: 40 + i, name, role: "adult", speed: 5.6 + i * 0.2, react: 0.4, saw: none() }));
}

/** A start in the middle of the game, for tests and bookmarks. taught: how well the lookout has shown the pups. */
export function campaignAt(seed: number, day: number, taught: "well" | "badly" = "well"): Campaign {
  let c = newCampaign(seed);
  while (c.day < Math.min(day, DAYS.length)) c = nextDay(c);
  if (day >= 6) for (const pup of c.family) if (pup.role === "pup")
    pup.saw = taught === "well" ? { eagle: [3.8, 4.2], buzzard: [0, 0] } : { eagle: [0.6, 0], buzzard: [1, 1] };
  if (day >= 8) join(c);
  if (day >= 4) c.land.holes.push(c.land.posts[3].x + 1.5);
  return c;
}

/** What a night can add to the burrow. */
export const ROOMS = ["larder", "listening", "nursery", "backdoor", "echo"];
/** The night after days 2, 4 and 6 (c.day is still the day that ended): two different rooms to choose from, else none. */
export function roomChoices(c: Campaign): string[] {
  if (![2, 4, 6].includes(c.day)) return [];
  const g = { luck: Math.imul(c.seed + 13, 2654435761) ^ Math.imul(c.day, 374761393) };
  const free = ROOMS.filter((r) => !c.rooms.includes(r) && (r !== "nursery" || c.day < 5) && (r !== "echo" || c.day > 5)); // each only while it still helps
  const take = () => free.splice(Math.floor(next(g) * free.length), 1)[0];
  return [take(), take()].filter(Boolean);
}
/** Dig one room. The back door is a hole at a far post, on the side that has none yet. */
export function dig(c: Campaign, room: string): Campaign {
  if (!ROOMS.includes(room) || c.rooms.includes(room)) return c;
  const n = structuredClone(c);
  n.rooms.push(room);
  if (room === "backdoor") {
    const far = n.land.posts.filter((p) => Math.abs(p.x) > 20 && !n.land.holes.some((h) => Math.abs(h - p.x) < 5));
    const post = far.sort((a, b) => Math.abs(a.x) - Math.abs(b.x))[0];
    if (post) n.land.holes.push(post.x + 1.5);
  }
  return n;
}
/** The same morning again after a lost day: another sky, and each time a little less hunger (6 in 100, at most 30). */
export const retry = (c: Campaign): Campaign => ({ ...structuredClone(c), again: (c.again ?? 0) + 1 });
