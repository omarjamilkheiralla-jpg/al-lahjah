import timing from "./timing.json";
export const SENT = timing.sentences as { text: string; start: number; end: number; words: { w: string; t0: number; t1: number }[]; see: number[] | null }[];
export const TOTAL = timing.total as number;
export const ss = (i: number) => SENT[i].start;
export const se = (i: number) => SENT[i].end;
export const wt = (i: number, w: number) => SENT[i].words[Math.min(w, SENT[i].words.length - 1)].t0;
export { clamp, sm, pop } from "../eiffel/timeline";
export const LX = [-6.3, -2.1, 2.1, 6.3]; // lane x for lanes 1..4
