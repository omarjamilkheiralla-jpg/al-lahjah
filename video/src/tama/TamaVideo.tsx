import * as THREE from "three";
import React, { useLayoutEffect } from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig, useDelayRender } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { PostFX } from "../hotel/PostFX";
import { loadJapanFonts } from "../japan/fonts";
import { loadModels } from "../japan/models";
import { Char, ShotAge, Bx, Cy, Sp, M, Glow, type V3 } from "../eiffel/kit";
import { facePerf, type FaceKey } from "../full/face";
import { SENT, TOTAL, ss, se, clamp, sm } from "./timeline";
import { Office } from "../lottery/world";
import { Station, Torii, Shrine, Cans, Coins, Graph, Train, PosterWall, PY } from "./world";
import { Cat, type CapKind } from "./cat";
import { ttx } from "./tex";
import timing from "./timing.json";

export const FPS = 30;
export const TAMA_TOTAL = TOTAL;
type Cam = { p: V3; l: V3; fov: number; roll?: number };
const lv = (a: number[], b: number[], k: number) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k] as V3;
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const ez = (u: number) => { const k = clamp(u); return 0.55 * k + 0.45 * sm(k); };
const K = (l: [number, string][]): FaceKey[] => l.map(([t, e]) => ({ t, e }));
const TINT = "#fff6e6";
const OFF = 100; // the company office lives at its own x offset
const CS = 1.0; // cat scale
const T0: V3 = [0, PY + 0.5, 3.4]; // Tama on her stool
const ch = (id: string, look: string, t: number, p: V3, c: V3, seed: number, keys: FaceKey[], extra: Partial<React.ComponentProps<typeof Char>> = {}) =>
  <Char key={id} look={look} t={t} p={p} cam={c} scale={1.12} tint={TINT} seed={seed} face={facePerf(keys, t, seed)} {...extra} />;
/** a walker: stands at `from` until t0, walks (eased) to `to` by t1, then stands */
const walk = (t: number, t0: number, t1: number, from: V3, to: V3) => { const u = sm(clamp((t - t0) / (t1 - t0))); const moving = t > t0 && t < t1; return { p: [from[0] + (to[0] - from[0]) * u, from[1], from[2] + (to[2] - from[2]) * u] as V3, moving, yaw: Math.atan2(to[0] - from[0], to[2] - from[2]) }; };
const walker = (id: string, look: string, t: number, t0: number, t1: number, from: V3, to: V3, c: V3, seed: number, keys: FaceKey[], extra: Partial<React.ComponentProps<typeof Char>> = {}) => { const w = walk(t, t0, t1, from, to); return ch(id, look, t, w.p, c, seed, keys, { pose: w.moving ? "walk" : "idle", gait: 1, amp: 1, ...extra }); };
const phone = <mesh position={[0.02, -0.1, 0.08]} rotation={[0.3, 0, 0]}><boxGeometry args={[0.1, 0.18, 0.02]} /><meshBasicMaterial color="#1a1a22" /></mesh>;
const FANS = ["yui", "aoi", "mio", "kaito", "riku", "sora", "tomo", "kid", "haru", "ayu", "nana", "salary", "noufu"];
const fanRing = (t: number, c: V3, n: number, face: [number, string][], extra: Partial<React.ComponentProps<typeof Char>> = {}, cx = 0, cz = 3.4, r = 2.2) => Array.from({ length: n }, (_, i) => { const a = Math.PI * (0.15 + 0.7 * (i / Math.max(1, n - 1))); const x = cx + Math.cos(a) * r * 1.5 * (i % 2 ? 1 : 0.8); const z = cz + 0.5 + Math.sin(a) * r * 0.8; return ch(`f${i}`, FANS[(i * 5 + 2) % FANS.length], t, [x, PY, Math.min(z, 5.1)], c, 100 + i * 3, K(face.map(([tt, e], k) => [tt + i * 0.13, k % 2 && i % 3 ? "happy" : e] as [number, string])), extra); });

type Shot = { id: string; at: number; off?: number; cam: (u: number, t: number) => Cam; render: (t: number, c: V3) => React.ReactNode };
const tc = ss(4) + 2.9; // the cap lands on Tama's head
const capOf = (t: number): CapKind => (t < ss(5) ? (t > tc + 0.6 ? "master" : "none") : t < ss(7) + 2.1 ? "master" : t < ss(7) + 4.2 ? "super" : "exec");
const tama = (t: number, ry = 0, face: "open" | "happy" = "open", cap?: CapKind, tag = false, p: V3 = T0, scale = CS) => <Cat t={t} p={p} ry={ry} scale={scale} seed={1} cap={cap ?? capOf(t)} face={face} tag={tag} />;
const stool = <Bx g={[0.95, 0.5, 0.75]} p={[0, PY + 0.25, 3.4]} m={M("#ffffff", ttx("wood", 1, 1), 0.8)} />;
const SHOTS: Shot[] = [
  { id: "estab", at: 0, cam: (u) => ({ p: lv([-34, 20, 34], [-12, 7, 16], ez(u)), l: [0, PY + 0.6, 3.5], fov: mix(48, 44, u) }),
    render: (t, c) => <><Station />{stool}{tama(t, 0, "open", "master", true)}{walker("a", "yui", t, 0, 6, [-9, PY, 2.4], [-3, PY, 2.4], c, 5, K([[0, "happy"]]))}{walker("b", "kaito", t, 0, 6, [9, PY, 2.6], [3, PY, 2.6], c, 6, K([[0, "happy"]]))}</> },
  { id: "tamaCU", at: 2.4, cam: (u) => ({ p: lv([0.9, PY + 1.2, 5.0], [0.5, PY + 1.25, 4.3], ez(u)), l: [0, PY + 1.15, 3.4], fov: mix(34, 30, u), roll: 0.04 * (1 - u) }),
    render: (t) => <><Station />{stool}{tama(t, 0, "happy", "master", true)}</> },
  { id: "name", at: ss(1), cam: (u) => ({ p: lv([-2.8, PY + 1.3, 5.0], [-1.4, PY + 1.25, 4.6], ez(u)), l: [0, PY + 1.15, 3.4], fov: 34 }),
    render: (t) => <><Station />{stool}{tama(t, 0.5, "open", "master", true)}</> },
  { id: "sign", at: ss(1) + 2.2, cam: (u) => ({ p: lv([3.6, 3.0, 0.2], [2.4, 3.0, 0.6], ez(u)), l: [0.4, 3.1, 6.0], fov: 50 }),
    render: (t) => <><Station />{stool}{tama(t, 0, "open", "master", true)}</> },
  { id: "window", at: ss(2), cam: (u) => ({ p: lv([-4.6, PY + 1.6, 0.6], [-3.8, PY + 1.6, 1.4], ez(u)), l: [-2.6, PY + 1.5, 6.0], fov: 48 }),
    render: (t, c) => <><Station staffed={false} />{ch("s1", "conductor", t, walk(t, ss(2) + 0.6, ss(2) + 3.6, [-3.1, PY, 5.0], [-15, PY, 3.2]).p, c, 21, K([[0, "sad"]]), { pose: "walk", handR: <mesh position={[0, -0.1, 0.08]}><boxGeometry args={[0.3, 0.24, 0.24]} /><meshStandardMaterial color="#b8884a" /></mesh> })}{ch("s2", "master", t, walk(t, ss(2) + 0.9, ss(2) + 3.9, [-2.2, PY, 5.0], [-15.8, PY, 3.6]).p, c, 22, K([[0, "worried"]]), { pose: "walk" })}</> },
  { id: "leave", at: ss(2) + 3.4, cam: (u) => ({ p: lv([-3.5, PY + 1.2, 1.9], [-6, PY + 1.2, 2.2], ez(u)), l: [-14, PY + 1.3, 3.4], fov: 44 }),
    render: (t, c) => <><Station staffed={false} />{ch("s1", "conductor", t, walk(t, ss(2) + 0.6, ss(2) + 6.6, [-3.1, PY, 5.0], [-26, PY, 3.2]).p, c, 21, K([[0, "sad"]]), { pose: "walk" })}{ch("s2", "master", t, walk(t, ss(2) + 0.9, ss(2) + 6.9, [-2.2, PY, 5.0], [-27, PY, 3.6]).p, c, 22, K([[0, "worried"]]), { pose: "walk" })}</> },
  { id: "beg", at: ss(3), off: OFF, cam: (u) => ({ p: lv([-3.2, 1.5, 2.6], [-1.6, 1.45, 1.6], ez(u)), l: [0, 1.1, -1.2], fov: 50 }),
    render: (t, c) => <><Office />{ch("w", "obaa", t, [-0.6, 0, -0.2], c, 31, K([[0, "worried"], [ss(3) + 2.0, "sad"]]), { lean: 0.22, pose: "hold", emph: 0.6 })}{ch("p", "pres", t, [0.4, 0, -2.9], c, 32, K([[0, "deadpan"], [ss(3) + 2.8, "think"]]))}{[[-1.3, 0.5, 1], [-0.7, 1.0, 2], [0.15, 0.7, 3]].map(([x, z, s], i) => <Cat key={i} t={t} p={[x, 0, z]} ry={0.3 * i} scale={0.9} seed={s} face={i === 1 ? "happy" : "open"} />)}</> },
  { id: "pres", at: ss(3) + 3.2, off: OFF, cam: (u) => ({ p: lv([0.8, 1.9, -0.4], [0.6, 1.85, -1.0], ez(u)), l: [0.4, 1.95, -2.9], fov: 34 }),
    render: (t, c) => <><Office />{ch("p", "pres", t, [0.4, 0, -2.9], c, 32, K([[0, "think"], [ss(3) + 4.4, "smile"]]), { emph: 0.3 })}{ch("w", "obaa", t, [-1.4, 0, -0.6], c, 31, K([[0, "hopeful"]]), { lean: 0.2, pose: "hold" })}</> },
  { id: "ceremony", at: ss(4), cam: (u) => ({ p: lv([-6, PY + 1.9, -1.5], [-3, PY + 1.6, -0.2], ez(u)), l: [0, PY + 1.0, 3.6], fov: 50 }),
    render: (t, c) => <><Station /><mesh position={[0, PY + 2.7, 4.96]} rotation={[0, Math.PI, 0]}><planeGeometry args={[5.4, 1.35]} /><meshBasicMaterial map={ttx("banner")} /></mesh>{[-2.8, 2.8].map((x) => <Cy key={x} r={0.06} h={3.2} p={[x, PY + 1.6, 5.0]} m={M("#6a4a30", null, 0.8)} s={8} />)}{stool}{tama(t, 0, "open", "none", false)}{ch("pr", "pres", t, [1.4, PY, 3.0], c, 41, K([[0, "proud"], [ss(4) + 2.0, "smile"]]), { pose: "hold" })}{fanRing(t, c, 7, [[0, "happy"], [ss(4) + 2.4, "grin"]], { pose: "cheer", power: 0.5 })}<mesh position={[-4.2, PY + 1.3, 2.4]} rotation={[0, Math.PI, 0]}><planeGeometry args={[1.0, 1.25]} /><meshBasicMaterial map={ttx("cal2007")} /></mesh><Cy r={0.04} h={1.3} p={[-4.2, PY + 0.65, 2.35]} m={M("#6a4a30", null, 0.8)} s={6} /></> },
  { id: "cap", at: ss(4) + 2.3, cam: (u) => ({ p: lv([0.6, PY + 1.4, 5.2], [0.3, PY + 1.2, 4.6], ez(u)), l: [0.4, PY + 1.2, 3.4], fov: 36 }),
    render: (t, c) => { const u = ez((t - tc) / 0.6); const from: V3 = [1.0, PY + 1.15, 3.1], to: V3 = [0, PY + 1.45, 3.45]; const pos = lv(from, to, u); pos[1] += Math.sin(Math.PI * clamp((t - tc) / 0.6)) * 0.35;
      return <><Station />{stool}{tama(t, 0, "open", "none", false)}{ch("pr", "pres", t, [1.5, PY, 3.0], c, 41, K([[0, "proud"]]), { pose: "hold" })}{t < tc + 0.6 ? <group position={pos}><Cy r={0.19} h={0.12} p={[0, 0.06, 0]} m={M("#22305a", null, 0.6)} s={20} /><Cy r={0.2} h={0.04} p={[0, 0, 0]} m={M("#f2c53d", null, 0.4)} s={20} /></group> : null}{t > tc + 0.5 ? <Glow p={[0, PY + 1.9, 3.5]} s={1.8} c="#fff0b0" o={0.5 * (1 - clamp((t - tc - 0.5) / 0.8))} /> : null}</>; } },
  { id: "greet", at: ss(5), cam: (u) => ({ p: lv([2.4, PY + 1.3, 5.0], [1.6, PY + 1.3, 4.5], ez(u)), l: [0, PY + 1.2, 3.4], fov: 42 }),
    render: (t, c) => <><Station />{stool}{tama(t, 0.3, "happy", "master", true)}{["yui", "salary", "kid"].map((lk, i) => walker(`g${i}`, lk, t, ss(5) + i * 0.9, ss(5) + 3.5 + i * 0.9, [9 - i * 1.2, PY, 2.3], [-9, PY, 2.3], c, 51 + i, K([[0, "happy"], [ss(5) + 1.5 + i, "smile"]])))}</> },
  { id: "pay", at: ss(5) + 2.6, cam: (u) => ({ p: lv([0.3, PY + 2.8, 4.6], [0.3, PY + 2.0, 4.3], ez(u)), l: [0.5, PY + 0.8, 3.5], fov: 44, roll: -0.04 }),
    render: (t) => <><Station />{stool}{tama(t, 0, "happy", "master", true)}<Bx g={[0.8, 0.3, 0.55]} p={[1.15, PY + 0.15, 3.6]} m={M("#b8884a", null, 0.8)} /><Cans p={[1.15, PY + 0.3, 3.6]} n={12} /></> },
  { id: "crowd", at: ss(6), cam: (u) => ({ p: lv([-9, PY + 3.2, -2.5], [-5, PY + 2.4, -1.0], ez(u)), l: [0, PY + 1.0, 3.6], fov: 52 }),
    render: (t, c) => <><Station />{stool}{tama(t, 0, "happy", "master", true)}{Array.from({ length: 8 }, (_, i) => { const side = i % 2 ? 1 : -1; return walker(`c${i}`, FANS[(i * 3) % FANS.length], t, ss(6) + i * 0.35, ss(6) + 2.8 + i * 0.35, [side * 26, PY, 2.4 + (i % 3) * 0.6], [side * (1.4 + (i >> 1) * 0.9), PY, 4.2 + (i % 2) * 0.5], c, 60 + i, K([[0, "happy"], [ss(6) + 3 + i * 0.1, "grin"]]), { handR: i % 3 === 0 ? phone : undefined }); })}</> },
  { id: "graph", at: ss(6) + 2.0, cam: (u) => ({ p: lv([-3.6, PY + 1.5, 5.5], [-3.9, PY + 1.6, 5.0], ez(u)), l: [-4, PY + 1.3, 2.4], fov: 56 }),
    render: (t) => <><Station /><Graph p={[-4, PY, 2.4]} t={t} t0={ss(6) + 2.3} /><mesh position={[-4, PY + 2.45, 2.4]}><planeGeometry args={[1.8, 0.9]} /><meshBasicMaterial map={ttx("plus17")} /></mesh>{stool}{tama(t, -0.4, "happy", "master", true, [-1.6, PY, 3.4])}</> },
  { id: "promoA", at: ss(7), cam: (u) => ({ p: lv([-1.2, PY + 1.4, 5.3], [-0.6, PY + 1.4, 4.8], ez(u)), l: [0, PY + 1.3, 3.4], fov: 40 }),
    render: (t) => <><Station /><mesh position={[0, PY + 2.4, 5.94]} rotation={[0, Math.PI, 0]}><planeGeometry args={[3.0, 1.0]} /><meshBasicMaterial map={ttx("sup")} /></mesh>{stool}{tama(t, 0, "happy", "super", true)}</> },
  { id: "promoB", at: ss(7) + 2.1, cam: (u) => ({ p: lv([1.4, PY + 1.4, 5.2], [0.7, PY + 1.4, 4.7], ez(u)), l: [0, PY + 1.35, 3.4], fov: 40 }),
    render: (t, c) => <><Station /><mesh position={[0, PY + 2.4, 5.94]} rotation={[0, Math.PI, 0]}><planeGeometry args={[3.0, 1.0]} /><meshBasicMaterial map={ttx("exe")} /></mesh>{stool}{tama(t, 0, "open", "exec", true)}{ch("e1", "salary", t, [-1.4, PY, 4.3], c, 71, K([[0, "proud"]]), { pose: "salute" })}</> },
  { id: "promoC", at: ss(7) + 4.2, cam: (u) => ({ p: lv([0, PY + 1.2, 5.8], [0, PY + 1.6, 5.0], ez(u)), l: [0, PY + 1.4, 3.4], fov: mix(48, 40, u) }),
    render: (t, c) => <><Station /><mesh position={[0, PY + 2.4, 5.94]} rotation={[0, Math.PI, 0]}><planeGeometry args={[3.0, 1.0]} /><meshBasicMaterial map={ttx("hon")} /></mesh>{stool}{tama(t, 0, "happy", "exec", true)}{fanRing(t, c, 6, [[0, "grin"]], { pose: "cheer", power: 0.6 })}{[-2, -0.8, 0.8, 2].map((x, i) => <Glow key={i} p={[x, PY + 3, 4.6]} s={1.2 + 0.4 * Math.sin(t * 6 + i)} c={["#ffd84a", "#ff7aa8", "#7ae0ff", "#9aff9a"][i]} o={0.5} />)}</> },
  { id: "funeral", at: ss(8), cam: (u) => ({ p: lv([-6, PY + 5.5, -3.0], [-3.5, PY + 2.2, 0.3], ez(u)), l: [0.2, PY + 1.0, 3.6], fov: 50 }),
    render: (t, c) => <><Station />
      <mesh position={[0, PY + 2.6, 4.96]} rotation={[0, Math.PI, 0]}><planeGeometry args={[4.6, 1.5]} /><meshBasicMaterial map={ttx("funeral")} /></mesh>{[-2.4, 2.4].map((x) => <Cy key={x} r={0.06} h={3.2} p={[x, PY + 1.6, 5.0]} m={M("#6a4a30", null, 0.8)} s={8} />)}
      <Bx g={[2.0, 0.7, 1.0]} p={[0, PY + 0.35, 3.4]} m={M("#f6f1e4", null, 0.7)} /><Cat t={t} p={[0, PY + 0.7, 3.4]} scale={0.8} seed={1} cap="master" face="happy" tag />
      {[-0.7, 0.7].map((x) => <group key={x} position={[x, PY + 0.7, 3.2]}><Cy r={0.05} h={0.22} p={[0, 0.11, 0]} m={M("#f6f1e4", null, 0.6)} s={8} /><Sp r={0.04} p={[0, 0.26, 0]} m={M("#ffd070", null, 0.3, "#ffd070", 2)} /><Glow p={[0, 0.26, 0]} s={0.8} c="#ffd070" o={0.6} /></group>)}
      {Array.from({ length: 14 }, (_, i) => <Sp key={i} r={0.1} p={[-1.2 + (i % 7) * 0.4, PY + 0.1 + (i > 6 ? 0.1 : 0), 2.5 + (i > 6 ? 0.25 : 0)]} m={M(i % 3 ? "#ffffff" : "#ffe070", null, 0.7)} />)}
      {["blackA", "blackB", "blackC", "blackA", "blackB", "blackC", "blackB", "blackA", "blackC", "blackB"].map((lk, i) => { const a = Math.PI * (0.1 + 0.8 * (i / 9)); return ch(`m${i}`, lk, t, [Math.cos(a) * 3.4, PY, Math.min(3.6 + Math.sin(a) * 1.7, 5.1)], c, 80 + i, K([[0, "sad"], [ss(8) + 2 + i * 0.15, i % 2 ? "worried" : "sad"]]), { lean: 0.12 }); })}</> },
  { id: "shrine", at: ss(8) + 3.0, cam: (u) => ({ p: lv([14, PY + 1.4, 0.0], [14, PY + 1.5, 2.2], ez(u)), l: [14, 1.6, 8.5], fov: 56 }),
    render: (t, c) => <><Station sunset={1} /><Torii p={[14, 0, 6.0]} s={1.2} /><Shrine p={[14, 0, 9.0]} />{[0, 1, 2, 3].map((i) => ch(`b${i}`, ["haru", "kid", "obaa", "kaito"][i], t, [12.4 + i * 1.0, 0, 7.2 + (i % 2) * 0.4], c, 90 + i, K([[0, "relieved"], [ss(8) + 4, "smile"]]), { lean: 0.1 }))}<Cat t={t} p={[14, 0.3, 7.4]} scale={0.8} seed={1} cap="master" face="happy" tag shadow /><Glow p={[14, 2.2, 8.0]} s={7} c="#ffd890" o={0.35} /></> },
  { id: "train", at: ss(9), cam: (u) => ({ p: lv([-30, 1.6, -9], [-20, 1.8, -8], ez(u)), l: [-5, 1.6, 0.2], fov: mix(40, 44, u) }),
    render: (t) => { const x = -70 + 70 * sm(clamp((t - (ss(9) - 1.0)) / 4.8)); return <><Station sunset={1} /><Train x={x} />{stool}{tama(t, 0, "happy", "master", true)}</>; } },
  { id: "doors", at: ss(9) + 3.2, cam: (u) => ({ p: lv([6.5, PY + 1.5, 5.2], [4.8, PY + 1.5, 5.0], ez(u)), l: [2, PY + 1.2, 2.2], fov: 50 }),
    render: (t, c) => <><Station sunset={1} /><Train x={0} />{stool}{tama(t, 0, "happy", "master", true)}{[3.4, 9, -3.4, -9, 3.4, -3.4].map((dx, i) => walker(`p${i}`, FANS[(i * 4 + 1) % FANS.length], t, ss(9) + 3.4 + i * 0.5, ss(9) + 6.0 + i * 0.5, [dx, PY, 0.9], [dx * 0.35 + (i % 2 ? 0.8 : -0.8), PY, 4.4], c, 110 + i, K([[0, "grin"], [ss(9) + 5, "happy"]]), { handR: phone }))}</> },
  { id: "yen", at: ss(10), cam: (u) => ({ p: lv([2.6, PY + 1.0, 5.6], [1.8, PY + 1.3, 5.0], ez(u)), l: [0.2, PY + 0.7, 3.8], fov: 42 }),
    render: (t) => <><Station sunset={1} />{stool}{tama(t, 0, "happy", "master", true)}<Coins p={[-0.6, PY, 4.4]} n={70} t={t} t0={ss(10) + 0.2} /><Coins p={[0.9, PY, 4.5]} n={42} t={t} t0={ss(10) + 1.4} /></> },
  { id: "office", at: ss(11), off: OFF, cam: (u) => ({ p: [mix(-3.4, 3, ez(u)), 1.7, 3.6], l: [0, 1.4, -2.8], fov: 48 }),
    render: (t, c) => <><Office /><PosterWall p={[-2.0, 0, -4.8]} t={t} />{ch("p", "pres", t, [0.4, 0, -2.9], c, 32, K([[0, "proud"], [ss(11) + 4, "smug"]]), { pose: "point", emph: 0.2 })}<Cat t={t} p={[1.4, 0.88, -1.9]} scale={0.8} seed={1} cap="master" face="happy" tag /></> },
  { id: "fame", at: ss(11) + 3.6, cam: (u) => ({ p: lv([-4, PY + 1.6, 0.6], [-6, PY + 1.7, 1.6], ez(u)), l: [-9, PY + 1.8, 5.8], fov: 50 }),
    render: (t, c) => <><Station /><group position={[-9, PY, 5.8]} rotation={[0, Math.PI, 0]}><PosterWall p={[0, 0, 0]} t={t} /></group>{fanRing(t, c, 8, [[0, "grin"]], { handR: phone, pose: "idle" }, -8, 2.6, 2.0)}</> },
  { id: "fame2", at: ss(11) + 6.0, cam: (u) => ({ p: lv([8, PY + 2.0, -1.0], [3, PY + 1.6, -0.4], ez(u)), l: [-1, PY + 1.2, 3.8], fov: 54 }),
    render: (t, c) => <><Station sunset={1} />{stool}{tama(t, 0, "happy", "master", true)}{fanRing(t, c, 11, [[0, "grin"]], { pose: "cheer", power: 0.5 }, 0, 3.4, 2.6)}{[0, 1, 2, 3, 4].map((i) => (Math.sin(t * 8 + i * 2.1) > 0.9 ? <Glow key={i} p={[-3 + i * 1.5, PY + 2.2, 3.6]} s={1.6} c="#ffffff" o={0.8} /> : null))}</> },
  { id: "five", at: ss(12), cam: (u) => ({ p: lv([-5, PY + 1.2, -0.2], [-2.5, PY + 1.1, 0.8], ez(u)), l: [0, PY + 0.9, 3.4], fov: 46 }),
    render: (t) => <><Station sunset={1} />{[-2.6, -1.3, 0, 1.3, 2.6].map((x, i) => <Cat key={i} t={t} p={[x, PY, 3.4 + (i % 2) * 0.25]} scale={1.05} seed={i + 1} ry={(i - 2) * -0.15} cap={i === 2 ? "master" : "none"} face={i % 2 ? "happy" : "open"} tag={i === 2} />)}</> },
  { id: "end", at: ss(12) + 2.9, cam: (u) => ({ p: lv([0.5, PY + 1.25, 5.2], [0.2, PY + 1.2, 4.4], ez(u)), l: [0, PY + 1.15, 3.4], fov: mix(34, 30, u) }),
    render: (t) => <><Station sunset={1} />{stool}{tama(t, 0, "happy", "master", true)}</> },
];
const shotIdx = (t: number) => { let k = 0; for (let i = 0; i < SHOTS.length; i++) if (t >= SHOTS[i].at) k = i; return k; };
const Rig: React.FC<{ p: number[]; l: number[]; fov: number; roll: number }> = ({ p, l, fov, roll }) => {
  const c = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  useLayoutEffect(() => { c.fov = fov; c.near = 0.1; c.far = 900; c.updateProjectionMatrix(); c.position.set(p[0], p[1], p[2]); c.up.set(0, 1, 0); c.lookAt(l[0], l[1], l[2]); c.rotateZ(roll); c.updateMatrixWorld(); });
  return null;
};
const chunks = SENT.flatMap((s) => { const out: { t0: number; t1: number; words: { w: string; t0: number }[] }[] = []; let cur: { w: string; t0: number; t1: number }[] = [];
  s.words.forEach((w, i) => { cur.push(w); const end = /[.,!?]$/.test(w.w) || cur.length >= 3 || i === s.words.length - 1; if (end) { out.push({ t0: cur[0].t0, t1: w.t1, words: cur.map((c) => ({ w: c.w, t0: c.t0 })) }); cur = []; } }); return out; });
const Captions: React.FC<{ t: number }> = ({ t }) => {
  let ci = -1; for (let i = 0; i < chunks.length; i++) if (chunks[i].t0 <= t + 0.02) ci = i;
  if (ci < 0) return null; const c = chunks[ci]; const nxt = chunks[ci + 1]; const hold = c.t1 + 0.28; if (t > hold && !(nxt && nxt.t0 - c.t1 < 0.1)) return null;
  const cur = c.words.reduce((a, w, i) => (w.t0 <= t + 0.02 ? i : a), 0);
  return (
    <div style={{ position: "absolute", left: 40, right: 40, bottom: 330, textAlign: "center", fontFamily: "'Lilita One', sans-serif", fontSize: 88, lineHeight: 1.05, color: "#fff", WebkitTextStroke: "11px #1a1014", paintOrder: "stroke fill", textShadow: "0 8px 0 rgba(0,0,0,.4)" }}>
      {c.words.map((w, i) => <span key={i} style={{ display: "inline-block", marginRight: 20, color: i === cur ? "#ffd84a" : "#fff", transform: i === cur ? `scale(${1 + 0.1 * Math.max(0, 1 - (t - w.t0) / 0.18)})` : "none" }}>{w.w.replace(/[“”"]/g, "")}</span>)}
    </div>
  );
};
const Flash: React.FC<{ t: number }> = ({ t }) => {
  for (let i = 1; i < SHOTS.length; i++) { const B = SHOTS[i].at; if (Math.abs(t - B) < 0.14) return <AbsoluteFill style={{ background: `rgba(255,240,210,${0.5 * (1 - Math.abs(t - B) / 0.14)})` }} />; }
  return null;
};
const sfx = (name: string, at: number, vol = 0.6, dir = "tama") => <Sequence key={`${name}${at}`} from={Math.max(0, Math.round(at * FPS))} layout="none"><Audio src={staticFile(`${dir}/sfx_${name}.wav`)} volume={vol} /></Sequence>;
const BED = 0.14;
const duck = (f: number) => { const t = f / FPS; for (const s of SENT) if (t > s.start - 0.25 && t < s.end + 0.35) return BED * 0.5; return BED; };

export const TamaVideo: React.FC = () => {
  const f = useCurrentFrame(); const { width, height } = useVideoConfig(); const t = f / FPS;
  const [ok, setOk] = React.useState(false); const { delayRender, continueRender } = useDelayRender();
  React.useEffect(() => { const h = delayRender("fonts+models"); Promise.all([loadJapanFonts(), loadModels()]).then(() => { setOk(true); continueRender(h); }); }, [delayRender, continueRender]);
  if (!ok) return <AbsoluteFill style={{ background: "#120c0a" }} />;
  const si = shotIdx(t); const S = SHOTS[si]; const d = (SHOTS[si + 1]?.at ?? TOTAL) - S.at; const s = t - S.at; const u = clamp(s / d);
  const ox = S.off ?? 0; const cam = S.cam(u, t);
  const jit = (a: number) => Math.sin(t * 0.9 + a) * 0.012 + Math.sin(t * 2.3 + a * 2) * 0.005;
  const p: V3 = [cam.p[0] + ox + jit(0), cam.p[1] + jit(1), cam.p[2] + jit(2)]; const l: V3 = [cam.l[0] + ox, cam.l[1] + jit(3) * 0.5, cam.l[2]];
  const focus = new THREE.Vector3(...p).distanceTo(new THREE.Vector3(...l)); const local: V3 = [p[0] - ox, p[1], p[2]];
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <ThreeCanvas style={{ filter: "contrast(1.1) saturate(1.1)" }} width={width} height={height} flat shadows camera={{ fov: cam.fov, position: p }} gl={{ antialias: true }}>
        <Rig p={p} l={l} fov={cam.fov} roll={(cam.roll ?? 0) + Math.sin(t * 0.6) * 0.004} />
        <ShotAge.Provider value={s}><group position={[ox, 0, 0]} key={S.id}>{S.render(t, local)}</group></ShotAge.Provider>
        <PostFX focus={Math.min(focus, 40)} range={Math.max(4.5, focus * 0.95)} bokeh={1.1} frame={f} grain={0.18} sat={0.3} contrast={0.16} />
      </ThreeCanvas>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 42%, rgba(0,0,0,0) 52%, rgba(8,5,6,.38) 100%)" }} />
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(255,200,120,0.06), rgba(90,120,200,0.06))", mixBlendMode: "soft-light" }} />
      <Captions t={t} /><Flash t={t} />
      {!(timing as any).estimate ? <Audio src={staticFile("tama/narration.wav")} volume={1} /> : null}
      <Audio src={staticFile("tama/bed.wav")} volume={duck} />
      {[0, 12, 24, 36, 48, 60].map((a) => <Sequence key={a} from={a * FPS} layout="none"><Audio src={staticFile("japan/sfx_wind.wav")} volume={0.12} /></Sequence>)}
      {SHOTS.slice(1).map((x) => sfx("whoosh", x.at - 0.12, 0.28))}
      {sfx("click", tc, 0.6)}{sfx("chime", tc + 0.5, 0.45)}{sfx("cha", ss(10) + 0.3, 0.45)}{sfx("sigh", ss(8) + 0.3, 0.35)}{sfx("tick", ss(6) + 2.4, 0.4)}
      {sfx("horn", ss(9) - 1.2, 0.35, "japan")}{sfx("pass", ss(9) - 1.0, 0.35, "japan")}{sfx("brake", ss(9) + 1.4, 0.4, "japan")}{sfx("door", ss(9) + 3.3, 0.4, "japan")}{sfx("bell", ss(9) - 1.4, 0.25, "japan")}
      {sfx("tading", TOTAL - 2.4, 0.8)}
    </AbsoluteFill>
  );
};
/** vertical cover, NO text: Tama with her cap on the platform. Render: npx remotion still src/index.ts TamaThumb out\tama_thumb.png */
export const TamaThumb: React.FC = () => {
  const { width, height } = useVideoConfig(); const t = 3;
  const [ok, setOk] = React.useState(false); const { delayRender, continueRender } = useDelayRender();
  React.useEffect(() => { const h = delayRender("fonts+models"); Promise.all([loadJapanFonts(), loadModels()]).then(() => { setOk(true); continueRender(h); }); }, [delayRender, continueRender]);
  if (!ok) return <AbsoluteFill style={{ background: "#120c0a" }} />;
  const p: V3 = [0.9, PY + 1.25, 5.0]; const l: V3 = [0, PY + 1.15, 3.4];
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <ThreeCanvas width={width} height={height} flat shadows camera={{ fov: 36, position: p }} gl={{ antialias: true }}>
        <Rig p={p} l={l} fov={36} roll={0.03} />
        <Station sunset={1} />{stool}{tama(t, 0, "happy", "master", true)}<Glow p={[0, PY + 1.4, 3.8]} s={3} c="#ffe2a0" o={0.35} />
        <PostFX focus={1.9} range={2.6} bokeh={2.4} frame={0} grain={0.16} sat={0.3} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
