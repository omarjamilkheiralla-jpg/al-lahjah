import { ss, se, wt, clamp, sm, LX, TOTAL } from "./timeline";
import type { FaceKey } from "../full/face";

export type Key = { t: number; x: number; z: number };
/** smooth path through timed keys. moving = true while position changes */
export const pathAt = (keys: Key[], t: number) => {
  if (t <= keys[0].t) return { x: keys[0].x, z: keys[0].z, moving: false, vx: 0 };
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i], b = keys[i + 1];
    if (t >= a.t && t < b.t) { const u = sm((t - a.t) / (b.t - a.t)); const mv = a.x !== b.x || a.z !== b.z; return { x: a.x + (b.x - a.x) * u, z: a.z + (b.z - a.z) * u, moving: mv, vx: (b.x - a.x) }; }
  }
  const l = keys[keys.length - 1]; return { x: l.x, z: l.z, moving: false, vx: 0 };
};
const S = (i: number) => ss(i);
const QZ = [4.8, 8.4, 12.0, 15.6]; // queue slots from the register back
export const SX = 1.8; // customers stand beside the belt, not on it
export const ACT = () => ({
  sam: [
    { t: 0, x: 0.4, z: 40 }, { t: S(1) - 0.8, x: 0.4, z: 36 }, { t: S(1) + 3.2, x: 0.4, z: 17 }, { t: S(2) + 0.2, x: 0.4, z: 17 }, { t: S(2) + 2.4, x: SX + LX[2], z: QZ[1] },
    { t: S(4) + 0.1, x: SX + LX[2], z: QZ[1] }, { t: S(4) + 1.5, x: SX + LX[1], z: QZ[2] },
    { t: S(7) + 0.2, x: SX + LX[1], z: QZ[2] }, { t: S(7) + 1.7, x: SX + LX[2], z: QZ[1] },
    { t: S(11) + 1.2, x: SX + LX[2], z: QZ[1] }, { t: S(12) + 1.0, x: SX + LX[2], z: 0.7 },
  ] as Key[],
  coupon: [{ t: 0, x: SX + LX[2], z: QZ[0] }, { t: S(6) + 0.3, x: SX + LX[2], z: QZ[0] }, { t: S(6) + 2.3, x: 8.5, z: 24 }] as Key[],
  big: [{ t: S(6) + 0.2, x: 9, z: 26 }, { t: S(6) + 1.7, x: SX + LX[2], z: QZ[0] }] as Key[],
  granny: [{ t: 0, x: SX + LX[1], z: QZ[0] }, { t: S(7) + 1.4, x: SX + LX[1], z: QZ[0] }, { t: S(7) + 3.2, x: -9, z: 22 }] as Key[],
  teen: [{ t: 0, x: SX + LX[1], z: QZ[1] }, { t: S(7) + 1.4, x: SX + LX[1], z: QZ[1] }, { t: S(7) + 2.6, x: SX + LX[1], z: QZ[0] }] as Key[],
});
/** belt speed per lane, integrated into a distance table sampled at 30 fps */
const speed = (n: number, t: number) => {
  if (n === 0) return 0.28;
  if (n === 3) return 0.5;
  if (n === 1) return t < S(5) + 0.4 ? 0.9 : t < S(7) + 0.4 ? 0 : 1.7;
  return t < S(3) ? 0.7 : t < S(6) + 0.3 ? 0.04 : t < S(7) ? 2.8 : t < S(11) + 1.0 ? 0.1 : t < S(12) ? 0.1 : 0.9;
};
let tab: number[][] | null = null;
export const beltPos = (n: number, t: number) => {
  if (!tab) { tab = [[], [], [], []]; for (let k = 0; k < 4; k++) { let a = 0; for (let f = 0; f <= Math.ceil(TOTAL * 30) + 30; f++) { tab[k].push(a); a += speed(k, f / 30) / 30; } } }
  const f = Math.max(0, t * 30); const i = Math.min(tab[n].length - 2, Math.floor(f)); return tab[n][i] + (tab[n][i + 1] - tab[n][i]) * (f - i);
};
export const laneSpeed = speed;
const K = (list: [number, string][]): FaceKey[] => list.map(([t, e]) => ({ t, e }));
export const FACES = () => ({
  sam: K([[0, "neutral"], [S(1) + 0.6, "happy"], [S(2) + 0.2, "think"], [S(2) + 1.6, "smug"], [S(3) + 1.3, "deadpan"], [S(3) + 2.8, "annoyed"], [S(4), "annoyed"], [S(4) + 1.2, "hopeful"], [S(5) + 1.0, "worried"], [S(5) + 3.2, "annoyed"], [S(6) + 0.6, "jealous"], [S(6) + 2.6, "shock"], [S(7) + 0.1, "determined"], [S(7) + 1.8, "worried"], [S(8) + 0.5, "neutral"], [S(9) + 0.3, "bored"], [S(10), "think"], [S(11) + 0.8, "embarrassed"], [S(12), "relieved"], [S(12) + 2.4, "deadpan"]]),
  coupon: K([[0, "neutral"], [S(3) - 0.2, "smug"], [S(3) + 1.6, "happy"], [S(5), "grin"], [S(6) + 0.2, "relieved"]]),
  big: K([[0, "neutral"], [S(6) + 1.7, "smug"], [S(7) + 1.0, "grin"]]),
  granny: K([[0, "happy"], [S(5), "worried"], [S(5) + 2.6, "annoyed"], [S(7) + 1.2, "relieved"]]),
  teen: K([[0, "bored"], [S(5) + 1.2, "annoyed"], [S(7) + 1.4, "bored"]]),
  c1: K([[0, "bored"], [S(7), "sleepy"]]),
  c2: K([[0, "neutral"], [S(3) + 2.0, "happy"], [S(5) + 0.5, "shock"], [S(5) + 2.0, "panic"], [S(5) + 3.8, "annoyed"], [S(7) + 1.2, "determined"], [S(7) + 2.6, "happy"]]),
  c3: K([[0, "bored"], [S(3) + 0.6, "annoyed"], [S(3) + 2.6, "sleepy"], [S(6) + 0.5, "grin"], [S(6) + 2.8, "determined"], [S(7) + 1.8, "annoyed"], [S(11) + 1.0, "neutral"], [S(12) + 1.4, "smug"], [S(12) + 2.6, "grin"]]),
  c4: K([[0, "neutral"], [S(8), "bored"]]),
});
export { QZ };
export const stuck = (t: number) => t >= S(5) + 0.4 && t < S(7) + 0.4;
