import type { Day } from "../data/days";
export type Doing = "go" | "eat" | "run" | "down" | "gather" | "dig" | "watch" | "dizzy" | "gone";
export interface Cat {
  id: number; name: string; role: "you" | "adult" | "old" | "pup";
  x: number; face: number; doing: Doing; speed: number; react: number;
  wait: number;           // seconds until it answers the last call
  called: number;         // who sent it down: a cat's id, -1 nobody, -2 its own fear
  fear: number;           // seconds it still hides from what it saw
  hole: number; patch: number;
  boss: number;           // whose flock it eats with: 0 is you, or a young lookout's id
  post: number;           // the post it stands on, or -1
  saw: { eagle: number[]; buzzard: number[] }; // what it learned from you
  end: string;            // what took it, or ""
}
export interface Hole { id: number; x: number; snake: boolean }
export interface Post { id: number; x: number; high: number; kind: string }
export interface Patch { id: number; x: number; food: number; full: number; rate: number }
export interface Bird {
  id: number; eagle: boolean; side: number; t: number; aim: number; whistled: number; guarded: boolean; seen: boolean;
  took: boolean; bare: number; late: number;
}
export interface Snake { x: number; to: number; doing: "crawl" | "in" | "flee"; held: number; time: number; side: number; lies?: boolean }
export interface Rivals { x: number; side: number; many: number; doing: "come" | "eat" | "back" | "gone"; held: number; pushed: number; patch: number }
export interface Event { k: string; x?: number; who?: string; n?: number }
export interface Land { posts: Post[]; patches: { x: number; zone: "near" | "mid" | "far" }[]; holes: number[] }
export interface Member { id: number; name: string; role: Cat["role"]; speed: number; react: number; saw: Cat["saw"] }
/** What goes on from one day to the next. This is also the save. */
export interface Campaign { seed: number; day: number; family: Member[]; land: Land; rooms: string[]; lost: string[]; again?: number; hard?: boolean }
export interface Game {
  seed: number; luck: number; day: number; rule: Day; rooms: string[];
  step: number; t: number; food: number; need: number;
  cats: Cat[]; holes: Hole[]; posts: Post[]; patches: Patch[]; digs: { x: number; work: number }[];
  birds: Bird[]; nextBird: number; birdsLeft: number; plan: { at: number; eagle: boolean; side: number }[];
  snakes: Snake[]; rivals: Rivals | null; gather: number | null; // where they stand together
  move: number; mouthFull: boolean; carrying: number; home: boolean; // home: the last eagle over the new holes
  over: boolean; won: boolean; killedBy: string | null; why: string;
  count: { whistles: number; wasted: number; missed: number; close: number; caught: number };
  cost: { hid: number; scared: number; strangers: number; bare: number; lost: number }; // what kept them from eating, in seconds or bites
  last: string; doubt: number; squeaks: { at: number; id: number }[]; downAt: number; ambush: number; dustSide: number; // doubt: false alarms in a row, 0 to 3; ambush: where it waits, 0 when it is over
  snakesAt: number[]; calm: boolean; // how the last one was lost; calm: the last all clear was given
  events: Event[]; told: number;
}
