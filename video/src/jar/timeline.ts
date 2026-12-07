import timing from "./timing.json";
export const SENT = timing.sentences as { text: string; start: number; end: number; words: { w: string; t0: number; t1: number }[]; see: number[] | null }[];
export const TOTAL = timing.total as number;
export const ss = (i: number) => SENT[i].start;
export const se = (i: number) => SENT[i].end;
export { clamp, sm } from "../eiffel/timeline";
/** time of the first word of sentence i that starts with `w` (case/punctuation ignored); falls back to the sentence start */
export const wt = (i: number, w: string) => { const n = (x: string) => x.toLowerCase().replace(/[^a-z0-9]/g, ""); const f = SENT[i].words.find((x) => n(x.w).startsWith(n(w))); return f ? f.t0 : SENT[i].start; };
