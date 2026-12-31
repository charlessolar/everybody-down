import type { Campaign } from "../rules/types";
export interface Settings { music: number; effects: number; text: number; calm: boolean; hard: boolean }
interface Kept { campaign: Campaign | null; night: Campaign | null; settings: Settings; homes: number; best: number }
const KEY = "everybody-down";
const empty = (): Kept => ({ campaign: null, night: null, settings: { music: 0.7, effects: 0.9, text: 1, calm: false, hard: false }, homes: 0, best: 0 });
export const kept: Kept = (() => { try { const k = JSON.parse(localStorage.getItem(KEY) ?? "null"); return k ? { ...empty(), ...k } : empty(); } catch { return empty(); } })();
export const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(kept)); } catch { /* a private window: play on without a save */ } };
