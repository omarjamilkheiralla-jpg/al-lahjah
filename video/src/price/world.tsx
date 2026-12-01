import * as THREE from "three";
import React from "react";
import { Bx, Cy, Sp, Glow, Char, M, memo, rnd, type V3 } from "../eiffel/kit";
import { tx } from "../eiffel/tex";
import { tagTex, glyphTex, knitTex, tp } from "./tex";
import { sweaterGeo, knitMat, feed, rbox } from "./garment";
import { ss, se, wt, clamp, sm, pop } from "./timeline";
import { facePerf, type FaceKey } from "../full/face";

export const COLS: [string, string][] = [["#2f6fb8", "#e8c030"], ["#c0402a", "#f2e6d0"], ["#3a8a5a", "#e8e0c8"], ["#8a4aa8", "#f0e0f8"], ["#e8a030", "#ffffff"], ["#30343e", "#c8c8d0"], ["#d86a8a", "#fff0f4"], ["#58a8b8", "#ffffff"]];
const steel = () => M("#b8bec8", null, 0.3, undefined, 1, { metalness: 0.6 });
/** proximity sway: price tags and hangers swing more when the camera is close */
const sway = (cam: V3, p: V3, t: number, k: number) => { const d = Math.hypot(cam[0] - p[0], cam[1] - p[1], cam[2] - p[2]); const a = 0.05 + 0.5 * clamp(1 - d / 5.5); return a * Math.sin(t * 5.5 + k * 1.7) * 0.6 + 0.03 * Math.sin(t * 1.3 + k); };

/** a hanging sweater: wire hanger, smooth flowing knit body (shader sway), price tag on a string */
export const Garment: React.FC<{ p: V3; ci: number; k: number; tag?: string | null; cam: V3; t: number; big?: boolean; held?: boolean }> = ({ p, ci, k, tag, cam, t, big, held }) => {
  const [c, c2] = COLS[ci % COLS.length]; const sw = held ? 0 : sway(cam, p, t, k); const km = knitMat(c, c2); feed(km, t, cam);
  return (
    <group position={p} rotation={[0, 0, sw * 0.4]}>
      {!held ? <Cy r={0.011} h={0.14} p={[0, 0.06, 0]} m={steel()} s={5} cast={false} /> : null}
      {[-1, 1].map((sd) => <Cy key={sd} r={0.0075} h={0.3} p={[sd * 0.13, -0.04, 0]} m={steel()} rot={[0, 0, sd * -1.1]} s={4} cast={false} />)}
      <mesh geometry={sweaterGeo()} material={km} position={[0, 0.0, 0]} castShadow />
      {tag ? (
        <group position={[0.2, -0.12, 0.12]} rotation={[sway(cam, p, t, k + 3) * 1.2, 0, sway(cam, p, t, k + 5) * 1.4]}>
          <Cy r={0.004} h={0.24} p={[0, -0.12, 0]} m={M("#e8e0d0", null, 0.9)} s={4} cast={false} />
          <mesh position={[0, -0.24 - (big ? 0.22 : 0.15), 0]}><boxGeometry args={[big ? 0.3 : 0.2, big ? 0.4 : 0.27, 0.01]} /><meshStandardMaterial map={tagTex(tag)} roughness={0.7} emissive="#ffffff" emissiveMap={tagTex(tag)} emissiveIntensity={big ? 0.5 : 0.2} /></mesh>
        </group>) : null}
    </group>
  );
};
/** a rolling clothes rack with 9 sweaters. tags: map index -> text */
const Rack: React.FC<{ p: V3; ry?: number; seed: number; cam: V3; t: number; tags?: Record<number, string>; skip?: number; big?: Record<number, boolean> }> = ({ p, ry = 0, seed, cam, t, tags = {}, skip = -1, big = {} }) => (
  <group position={p} rotation={[0, ry, 0]}>
    {[-1.35, 1.35].map((x) => <Cy key={x} r={0.03} h={1.9} p={[x, 0.95, 0]} m={steel()} s={8} />)}
    <Cy r={0.03} h={2.7} p={[0, 1.9, 0]} m={steel()} rot={[0, 0, Math.PI / 2]} s={8} />
    {[-1.35, 1.35].map((x) => <Bx key={`f${x}`} g={[0.06, 0.06, 1.0]} p={[x, 0.12, 0]} m={steel()} />)}
    {[[-1.35, -0.45], [-1.35, 0.45], [1.35, -0.45], [1.35, 0.45]].map(([x, z], i) => <Cy key={i} r={0.07} h={0.05} p={[x, 0.06, z]} m={M("#1a1a1e", null, 0.6)} rot={[0, 0, Math.PI / 2]} s={10} cast={false} />)}
    {Array.from({ length: 9 }, (_, i) => (i === skip ? null : <Garment key={i} p={[-1.1 + i * 0.275, 1.88, (i % 2) * 0.03]} ci={seed + i * 3} k={seed * 10 + i} tag={tags[i] ?? null} cam={cam} t={t} big={!!big[i]} />))}
  </group>
);
const Table: React.FC<{ p: V3; seed: number; sign?: string }> = ({ p, seed, sign }) => (
  <group position={p}>
    <Bx g={[2.6, 0.08, 1.4]} p={[0, 0.85, 0]} m={M("#7a5a3a", null, 0.6)} />{[[-1.2, -0.6], [1.2, -0.6], [-1.2, 0.6], [1.2, 0.6]].map(([x, z], i) => <Bx key={i} g={[0.08, 0.84, 0.08]} p={[x, 0.42, z]} m={M("#5a3e26", null, 0.7)} />)}
    {[0, 1, 2, 3, 4, 5].map((i) => { const [c, c2] = COLS[(seed + i) % 8]; return <group key={i} position={[-0.95 + (i % 3) * 0.95, 0.89, i < 3 ? -0.3 : 0.32]}>{[0, 1, 2, 3].map((k) => <mesh key={k} geometry={rbox(0.7, 0.13, 0.5, 0.05)} position={[0, 0.07 + k * 0.13, 0]} rotation={[0, (k % 2) * 0.07, 0]} castShadow><meshStandardMaterial map={knitTex(c, c2)} roughness={0.95} /></mesh>)}</group>; })}
    {sign ? <group position={[0, 0.89, 0.62]}><Bx g={[0.5, 0.04, 0.2]} p={[0, 0.02, 0]} m={M("#2a2a30", null, 0.5)} /><mesh position={[0, 0.2, 0]} rotation={[-0.15, 0, 0]}><boxGeometry args={[0.36, 0.34, 0.02]} /><meshStandardMaterial map={tagTex(sign)} emissive="#fff" emissiveMap={tagTex(sign)} emissiveIntensity={0.4} /></mesh></group> : null}
  </group>
);
const Mannequin: React.FC<{ p: V3; c: string }> = ({ p, c }) => (
  <group position={p}><Cy r={0.3} h={0.05} p={[0, 0.03, 0]} m={M("#2a2a30", null, 0.5)} s={16} /><Cy r={0.03} h={1.0} p={[0, 0.55, 0]} m={steel()} s={6} /><mesh position={[0, 1.35, 0]}><cylinderGeometry args={[0.24, 0.17, 0.8, 14]} /><meshStandardMaterial color={c} roughness={0.8} /></mesh><Sp r={0.13} p={[0, 1.9, 0]} m={M("#e8e0d8", null, 0.5)} /><Bx g={[0.7, 0.14, 0.2]} p={[0, 1.7, 0]} m={M(c, null, 0.8)} /></group>
);
const Glyph: React.FC<{ ch: string; col: string; p: V3; s?: number; o?: number }> = ({ ch, col, p, s = 1, o = 1 }) => <mesh position={p} scale={[s, s, 1]}><planeGeometry args={[0.78, 1.17]} /><meshBasicMaterial map={glyphTex(ch, col)} transparent opacity={o} depthWrite={false} /></mesh>;
/** the hero price stand: pedestal + panel; glyph state is driven by the story time */
export const PriceStand: React.FC<{ p: V3; t: number; mode: "tag" | "rounded" }> = ({ p, t, mode }) => {
  const A = ss(0), S5 = ss(5), S9 = ss(9);
  const scanA = clamp((t - (A + 0.1)) / 2.4), scanB = clamp((t - (S5 + 0.1)) / 3.0); const beamU = t < S5 ? scanA : scanB; const scanning = (t < A + 3.0 && t > A) || (t > S5 && t < S5 + 3.8);
  const dim = clamp((t - (t < S5 ? A + 2.4 : S5 + 2.2)) / 0.6) * (t < S9 ? 1 : 0); const cents = mode === "rounded" ? 1 : 1 - 0.55 * dim; const rnd2 = mode === "rounded";
  const chars = rnd2 ? ["$", "3", "0", ".", "0", "0"] : ["$", "2", "9", ".", "9", "9"]; const xs = [-1.45, -0.75, -0.05, 0.5, 0.95, 1.5];
  const pulse = rnd2 ? 1 + 0.22 * Math.max(0, Math.sin(Math.min(1, (t - (S9 + 1.9)) / 0.5) * Math.PI)) : 1;
  return (
    <group position={p}>
      <Bx g={[1.6, 0.18, 1.0]} p={[0, 0.09, 0]} m={M("#23262e", null, 0.4)} /><Cy r={0.08} h={2.2} p={[0, 1.2, -0.05]} m={steel()} s={8} /><Bx g={[3.8, 1.9, 0.14]} p={[0, 2.9, 0]} m={M("#12141a", null, 0.35)} />
      <mesh position={[0, 2.9, 0.075]}><planeGeometry args={[3.6, 1.7]} /><meshBasicMaterial color="#0c1018" /></mesh>
      <group position={[0, 2.9, 0.1]} scale={[pulse, pulse, 1]}>
        {chars.map((ch, i) => { const first = i === 1; const isCent = i >= 4; const col = first ? "#7dffa0" : isCent ? "#ffd86a" : "#b8b8c4"; const s = first ? 1.0 : isCent ? cents : 0.95; return <Glyph key={`${ch}${i}${rnd2}`} ch={ch} col={rnd2 ? "#7dffa0" : col} p={[xs[i], isCent ? -0.12 * (1 - cents) : 0, 0]} s={s} o={isCent && !rnd2 ? 1 - 0.55 * dim : 1} />; })}
      </group>
      {scanning ? <mesh position={[-1.7 + beamU * 3.4, 2.9, 0.14]}><planeGeometry args={[0.08, 1.7]} /><meshBasicMaterial color="#7dffa0" transparent opacity={0.85} blending={THREE.AdditiveBlending} depthWrite={false} /></mesh> : null}
      {t > wt(6, 13) - 0.2 && t < ss(9) ? <mesh position={[1.45, 3.45, 0.22]} rotation={[0, 0, 0.2]} scale={Math.max(0.001, pop((t - (wt(6, 13) - 0.2)) / 0.35)) * 1.1}><planeGeometry args={[1.0, 1.0]} /><meshBasicMaterial map={tp("deal")} transparent /></mesh> : null}
      <Glow p={[0, 2.9, 0.5]} s={6.5} c={rnd2 ? "#7dffa0" : "#ffe8a0"} o={0.28} />
      <Bx g={[3.8, 0.1, 0.18]} p={[0, 3.82, 0]} m={M("#fffbea", null, 0.4, "#fffbea", 1.4)} cast={false} />
    </group>
  );
};
export type Look = { id: string; look: string; keys: FaceKey[]; path: { t: number; x: number; z: number }[]; scale?: number };
const lerpPath = (keys: { t: number; x: number; z: number }[], t: number) => {
  if (t <= keys[0].t) return { x: keys[0].x, z: keys[0].z, mv: false };
  for (let i = 0; i < keys.length - 1; i++) { const a = keys[i], b = keys[i + 1]; if (t >= a.t && t < b.t) { const u = sm((t - a.t) / (b.t - a.t)); return { x: a.x + (b.x - a.x) * u, z: a.z + (b.z - a.z) * u, mv: a.x !== b.x || a.z !== b.z }; } }
  const l = keys[keys.length - 1]; return { x: l.x, z: l.z, mv: false };
};
export { lerpPath };
const sweater = (c = 0) => <group position={[0, -0.12, 0.14]} rotation={[0.25, 0, 0.08]}><mesh geometry={rbox(0.48, 0.36, 0.17, 0.08)}><meshStandardMaterial map={knitTex(COLS[c][0], COLS[c][1])} roughness={0.95} /></mesh><mesh geometry={rbox(0.16, 0.3, 0.15, 0.06)} position={[-0.27, -0.02, 0]}><meshStandardMaterial map={knitTex(COLS[c][0], COLS[c][1])} roughness={0.95} /></mesh></group>;

export const MiaPath = () => { const s = (i: number) => ss(i); return [{ t: 0, x: 6.4, z: 39.6 }, { t: s(1) - 0.2, x: 6.4, z: 39.6 }, { t: s(1) + 3.6, x: 0.5, z: 11 }, { t: s(2) + 1.8, x: 0, z: -1.5 }, { t: s(4) + 0.3, x: 0, z: -1.5 }, { t: s(4) + 1.4, x: -2.6, z: -2.9 }, { t: s(4) + 3.0, x: -1.4, z: 4.5 }, { t: s(9) - 0.2, x: -1.4, z: 4.5 }, { t: s(9) + 0.7, x: 2.4, z: 6.8 }, { t: s(10) + 0.3, x: 2.4, z: 6.8 }, { t: s(10) + 2.9, x: -14.4, z: -10.6 }]; };
export const miaFaces = (): FaceKey[] => { const s = (i: number) => ss(i); return [{ t: 0, e: "neutral" }, { t: s(1) + 0.4, e: "happy" }, { t: s(2) + 0.8, e: "hopeful" }, { t: s(2) + 3.8, e: "think" }, { t: s(3) + 0.3, e: "nervous" }, { t: s(3) + 2.6, e: "hopeful" }, { t: s(4) + 0.6, e: "grin" }, { t: s(4) + 3.2, e: "smug" }, { t: s(5) + 0.4, e: "think" }, { t: s(6) + 0.2, e: "shock" }, { t: s(7) + 0.2, e: "think" }, { t: s(8) + 0.4, e: "worried" }, { t: s(9) + 1.2, e: "determined" }, { t: s(9) + 2.2, e: "grin" }, { t: s(10) + 1.0, e: "smug" }, { t: s(10) + 3.4, e: "laugh" }]; };

const CAR_COLS = ["#c0402a", "#2f6fb8", "#e8c030", "#3a8a5a", "#f2f2ee", "#30343e", "#8a4aa8", "#d86a2a", "#58a8b8", "#a0a4ac"];
const CarModel: React.FC<{ p: V3; c: string; ry?: number }> = ({ p, c, ry = 0 }) => (
  <group position={p} rotation={[0, ry, 0]}>
    <mesh geometry={rbox(2.0, 0.8, 4.4, 0.25)} position={[0, 0.78, 0]} castShadow><meshStandardMaterial color={c} roughness={0.25} metalness={0.35} /></mesh>
    <mesh geometry={rbox(1.8, 0.7, 2.3, 0.3)} position={[0, 1.4, -0.1]} castShadow><meshStandardMaterial color="#9ab8cc" roughness={0.1} metalness={0.5} /></mesh>
    {[[-1.0, 1.4], [1.0, 1.4], [-1.0, -1.4], [1.0, -1.4]].map(([x, z], i) => <Cy key={i} r={0.4} h={0.3} p={[x, 0.4, z]} m={M("#16161a", null, 0.7)} rot={[0, 0, Math.PI / 2]} s={14} cast={false} />)}
    {[-0.7, 0.7].map((x) => <Bx key={x} g={[0.4, 0.2, 0.06]} p={[x, 0.85, 2.22]} m={M("#fff6d0", null, 0.3, "#fff0c0", 1.2)} cast={false} />)}
    {[-0.7, 0.7].map((x) => <Bx key={x} g={[0.4, 0.18, 0.06]} p={[x, 0.85, -2.22]} m={M("#c02a20", null, 0.3, "#c02a20", 0.6)} cast={false} />)}
  </group>
);
const Tree: React.FC<{ p: V3; s?: number }> = ({ p, s = 1 }) => (
  <group position={p} scale={s}><Cy r={0.22} rb={0.32} h={3.6} p={[0, 1.8, 0]} m={M("#4a3a2a", null, 0.9)} s={8} />{[[0, 4.4, 0, 1.9], [1.1, 3.9, 0.4, 1.3], [-1.1, 4.0, -0.3, 1.3], [0.2, 5.3, 0.3, 1.2]].map(([x, y, z, r], i) => <Sp key={i} r={r as number} p={[x as number, y as number, z as number]} m={M(["#4a9a3a", "#5aaa46", "#3e8a30", "#6ab850"][i], null, 0.85)} />)}</group>
);
/** the mall outside: front facade with neighbouring shops, sidewalk with planters and benches, a big parking lot full of cars, street, trees, lamps, far city, sky */
const Exterior = React.memo(() => {
  const r = rnd(12); const cars: React.ReactNode[] = [];
  for (let row = 0; row < 3; row++) for (let i = 0; i < 17; i++) { if (r() < 0.28) continue; const x = -52 + i * 6.5; const z = 36 + row * 14; cars.push(<CarModel key={`${row}${i}`} p={[x, 0, z + (r() - 0.5) * 0.5]} c={CAR_COLS[Math.floor(r() * CAR_COLS.length)]} ry={row % 2 ? Math.PI : 0} />); }
  const lines: React.ReactNode[] = []; for (let row = 0; row < 3; row++) for (let i = 0; i <= 18; i++) lines.push(<Bx key={`${row}${i}`} g={[0.14, 0.02, 5.4]} p={[-55.2 + i * 6.5, 0.02, 36 + row * 14]} m={M("#f4f4ea", null, 0.8)} cast={false} />);
  const shops = [["shopA", -26], ["shopB", -42], ["shopC", -58], ["shopD", 26], ["shopE", 42], ["shopC", 58]] as const;
  const bld: React.ReactNode[] = []; for (let i = 0; i < 16; i++) { const x = -90 + i * 12; const h = 14 + ((i * 37) % 17); bld.push(<mesh key={i} position={[x, h / 2, 118 + (i % 3) * 6]}><boxGeometry args={[11, h, 9]} /><meshStandardMaterial map={tx(["facade", "facade2", "facade3"][i % 3])} roughness={0.9} emissive="#ffe0b0" emissiveMap={tx(["facade", "facade2", "facade3"][i % 3])} emissiveIntensity={0.28} /></mesh>); }
  return (
    <group>
      <mesh position={[0, 0, 40]}><sphereGeometry args={[400, 32, 24]} /><meshBasicMaterial map={tp("sky")} side={THREE.BackSide} fog={false} depthWrite={false} /></mesh>
      <Glow p={[40, 60, 160]} s={120} c="#fff2c0" o={0.5} />
      <Bx g={[160, 0.2, 7]} p={[0, -0.1, 24.5]} m={M("#c8c2b4", null, 0.9)} />
      <Bx g={[160, 0.2, 80]} p={[0, -0.1, 68]} m={M("#ffffff", tp("asphalt", 24, 8), 0.9)} />
      <Bx g={[160, 0.2, 40]} p={[0, -0.1, 130]} m={M("#4e5058", null, 0.9)} />
      {Array.from({ length: 12 }, (_, i) => <Bx key={i} g={[4, 0.02, 0.3]} p={[-70 + i * 13, 0.03, 110]} m={M("#f2c53d", null, 0.8)} cast={false} />)}
      {/* facade of the mall around the store door */}
      {[-1, 1].map((sd) => <Bx key={sd} g={[66, 12, 0.5]} p={[sd * 37, 6, 20.45]} m={M("#ffffff", tp("mallWall", 10, 1), 0.7, "#c8bca8", 0.15)} />)}
      <Bx g={[8, 7.8, 0.5]} p={[0, 8.1, 20.45]} m={M("#ffffff", tp("mallWall", 2, 1), 0.7)} />
      {[-4.3, 4.3].map((x) => <Bx key={x} g={[0.5, 4.3, 0.7]} p={[x, 2.15, 20.6]} m={M("#2a2d38", null, 0.4)} />)}
      <Bx g={[9.4, 0.5, 4]} p={[0, 4.5, 22]} m={M("#2a2d38", null, 0.5)} />
      <mesh position={[0, 6.8, 20.75]}><planeGeometry args={[7.6, 1.9]} /><meshStandardMaterial map={tp("brand")} emissive="#fff" emissiveMap={tp("brand")} emissiveIntensity={0.7} /></mesh>
      {shops.map(([n, x], i) => <group key={`${n}${x}`}><mesh position={[x, 6.4, 20.75]}><planeGeometry args={[9, 2.5]} /><meshStandardMaterial map={tp(n)} emissive="#fff" emissiveMap={tp(n)} emissiveIntensity={0.6} /></mesh><Bx g={[9.6, 4.6, 0.3]} p={[x, 2.4, 20.8]} m={M("#bcd8ec", null, 0.1, "#ffe8c0", 0.55)} cast={false} /><Bx g={[10, 0.5, 2.2]} p={[x, 4.9, 21.6]} m={M(["#a8322e", "#2f6fb8", "#2c6a4a"][i % 3], null, 0.7)} cast={false} /></group>)}
      {Array.from({ length: 8 }, (_, i) => <Bx key={i} g={[0.5, 11.6, 0.6]} p={[-70 + i * 20, 5.8, 20.7]} m={M("#a89e8c", null, 0.8)} />)}
      {/* sidewalk dressing */}
      {[-14, 14, -34, 34, -48, 48].map((x, i) => <group key={x} position={[x, 0, 23.4]}><Bx g={[3.2, 0.7, 1.6]} p={[0, 0.35, 0]} m={M("#8a8478", null, 0.8)} />{[0, 1, 2, 3, 4].map((k) => <Sp key={k} r={0.5} p={[-1.1 + k * 0.55, 1.0 + (k % 2) * 0.2, 0]} m={M(i % 2 ? "#3a9a4a" : "#2a8a52", null, 0.85)} />)}</group>)}
      {[-8, 8, -24, 24].map((x) => <group key={x} position={[x, 0, 24.4]}><Bx g={[2.6, 0.12, 0.8]} p={[0, 0.5, 0]} m={M("#8a5a2a", null, 0.7)} /><Bx g={[2.6, 0.7, 0.1]} p={[0, 0.9, -0.35]} m={M("#8a5a2a", null, 0.7)} />{[-1.1, 1.1].map((dx) => <Bx key={dx} g={[0.1, 0.5, 0.7]} p={[dx, 0.25, 0]} m={M("#2a2d38", null, 0.5)} />)}</group>)}
      {[-18, -6, 6, 18].map((x) => <Cy key={x} r={0.12} h={1.0} p={[x, 0.5, 26]} m={M("#f2c53d", null, 0.6)} s={8} />)}
      {lines}{cars}
      {[-44, -22, 0, 22, 44].map((x, i) => <group key={x} position={[x + 3.2, 0, 43]}><Bx g={[2.6, 0.5, 2.6]} p={[0, 0.25, 0]} m={M("#8a8478", null, 0.8)} /><Tree p={[0, 0.4, 0]} s={0.9 + (i % 3) * 0.1} /></group>)}
      {[-56, -28, 0, 28, 56].map((x) => <group key={x} position={[x, 0, 29]}><Cy r={0.1} rb={0.16} h={7} p={[0, 3.5, 0]} m={M("#2a2d34", null, 0.5)} s={8} /><Bx g={[1.6, 0.14, 0.14]} p={[0.7, 7, 0]} m={M("#2a2d34", null, 0.5)} /><Bx g={[0.7, 0.16, 0.4]} p={[1.4, 6.9, 0]} m={M("#fff6d0", null, 0.3, "#fff0c0", 1.4)} cast={false} /><Glow p={[1.4, 6.8, 0]} s={4} c="#fff0c0" o={0.3} /></group>)}
      {bld}
      <mesh position={[-60, 0, 150]} scale={[70, 18, 30]}><sphereGeometry args={[1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color="#5a8a4a" roughness={1} /></mesh>
      <mesh position={[70, 0, 160]} scale={[80, 24, 30]}><sphereGeometry args={[1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color="#4a7a44" roughness={1} /></mesh>
    </group>
  );
});
/** everything that fills the store so no corner is empty */
const Decor = React.memo(() => (
  <group>
    {/* left wall: accessories and shoes */}
    {[-12, 0, 12].map((z, i) => <group key={z} position={[-22.3, 0, z]} rotation={[0, Math.PI / 2, 0]}><Bx g={[7, 4.6, 0.8]} p={[0, 2.3, 0]} m={M("#6a5238", null, 0.7)} />{[0, 1, 2].map((r) => [0, 1, 2, 3].map((c) => i === 1 ? <group key={`${r}${c}`} position={[-2.4 + c * 1.6, 0.6 + r * 1.3, 0.5]}><Cy r={0.32} h={0.1} p={[0, 0.05, 0]} m={M(["#c0402a", "#2f6fb8", "#e8c030", "#30343e"][(r + c) % 4], null, 0.8)} s={16} /><Cy r={0.2} h={0.32} p={[0, 0.26, 0]} m={M(["#c0402a", "#2f6fb8", "#e8c030", "#30343e"][(r + c) % 4], null, 0.8)} s={16} /></group> : <mesh key={`${r}${c}`} geometry={rbox(1.4, 0.55, 0.55, 0.1)} position={[-2.4 + c * 1.6, 0.6 + r * 1.3, 0.5]} castShadow><meshStandardMaterial map={knitTex(COLS[(i * 4 + r + c) % 8][0], COLS[(i * 4 + r + c) % 8][1])} roughness={0.95} /></mesh>))}</group>)}
    {/* centre round tables with scarves and bags */}
    {[[-14, 14.5], [14, 15.5], [0, 14]].map(([x, z], i) => <group key={i} position={[x, 0, z]}><Cy r={1.2} h={0.1} p={[0, 0.9, 0]} m={M("#7a5a3a", null, 0.6)} s={24} /><Cy r={0.12} h={0.9} p={[0, 0.45, 0]} m={M("#5a3e26", null, 0.7)} s={8} />{[0, 1, 2, 3, 4].map((k) => <mesh key={k} position={[Math.cos(k * 1.26) * 0.55, 1.05, Math.sin(k * 1.26) * 0.55]} rotation={[Math.PI / 2, 0, k]}><torusGeometry args={[0.22, 0.1, 8, 16]} /><meshStandardMaterial color={COLS[(k + i * 2) % 8][0]} roughness={0.9} /></mesh>)}</group>)}
    {/* rugs, benches, mirrors, plants */}
    {[[-3.6, -2.2, "#8a2a3a"], [3.6, -2.2, "#2a5a8a"], [0, 5.4, "#3a6a4a"], [-15, -9, "#8a5a2a"]].map(([x, z, c], i) => <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[x as number, 0.02, z as number]}><planeGeometry args={[i === 2 ? 5 : 7, i === 2 ? 4 : 4.6]} /><meshStandardMaterial color={c as string} roughness={1} /></mesh>)}
    {[[-17, -2], [17, -4]].map(([x, z], i) => <group key={i} position={[x, 0, z]}><Bx g={[2.2, 0.12, 0.8]} p={[0, 0.5, 0]} m={M("#8a5a2a", null, 0.7)} />{[-0.9, 0.9].map((dx) => <Bx key={dx} g={[0.1, 0.5, 0.7]} p={[dx, 0.25, 0]} m={M("#2a2d38", null, 0.5)} />)}</group>)}
    {[-6, 6, -20].map((x, i) => <group key={x} position={[x, 0, -18.4]}><Bx g={[1.6, 3.2, 0.12]} p={[0, 1.7, 0]} m={M("#6a5238", null, 0.6)} /><mesh position={[0, 1.7, 0.08]}><planeGeometry args={[1.4, 3.0]} /><meshStandardMaterial color="#cfe0ee" roughness={0.04} metalness={0.9} /></mesh></group>)}
    {[[-21, -17], [21, 16], [-21, 16], [21, -17]].map(([x, z], i) => <group key={i} position={[x, 0, z]}><Cy r={0.5} rb={0.42} h={0.9} p={[0, 0.45, 0]} m={M("#9a5a3a", null, 0.7)} s={14} />{[0, 1, 2, 3, 4, 5, 6].map((k) => <Sp key={k} r={0.5} p={[Math.cos(k * 0.9) * 0.4, 1.5 + (k % 3) * 0.45, Math.sin(k * 0.9) * 0.4]} m={M("#3a8a3a", null, 0.8)} />)}</group>)}
    {/* behind and beside the cash desk */}
    <group position={[-8, 0, -12.5]}><Bx g={[4, 1.0, 1.4]} p={[0, 0.5, 0]} m={M("#6a5238", null, 0.6)} />{[0, 1, 2].map((k) => <mesh key={k} geometry={rbox(0.9, 0.5, 0.8, 0.1)} position={[-1.3 + k * 1.3, 1.3, 0]}><meshStandardMaterial map={knitTex(COLS[k + 2][0], COLS[k + 2][1])} roughness={0.95} /></mesh>)}</group>
    {[[-20, -12.5], [-12.5, -9], [-17.6, -9.8]].map(([x, z], i) => <group key={i} position={[x, 0, z]}><Bx g={[0.5, 0.5, 0.4]} p={[0, 0.25, 0]} m={M(["#c0402a", "#2f6fb8", "#e8c030"][i], null, 0.6)} /><Bx g={[0.3, 0.02, 0.02]} p={[0, 0.55, 0]} m={M("#2a2a30", null, 0.6)} cast={false} /></group>)}
    <group position={[-21.4, 0, -12.5]}><Bx g={[0.3, 4.2, 5.6]} p={[0, 2.1, 0]} m={M("#6a5238", null, 0.7)} />{[0, 1, 2].map((r) => [0, 1, 2, 3].map((c) => <mesh key={`${r}${c}`} geometry={rbox(0.5, 0.5, 1.0, 0.08)} position={[0.5, 0.7 + r * 1.2, -2 + c * 1.3]}><meshStandardMaterial map={knitTex(COLS[(r + c) % 8][0], COLS[(r + c) % 8][1])} roughness={0.95} /></mesh>))}</group>
    {[-18, -8, 8, 18].map((x) => <group key={x} position={[x, 7.4, -8]}><Cy r={0.012} h={1.2} p={[0, 0.6, 0]} m={steel()} s={4} cast={false} /><mesh position={[0, 0, 0]}><coneGeometry args={[0.6, 0.45, 20, 1, true]} /><meshStandardMaterial color="#e8c860" side={THREE.DoubleSide} emissive="#e8c860" emissiveIntensity={0.4} roughness={0.5} /></mesh><Glow p={[0, -0.3, 0]} s={3} c="#ffe2a0" o={0.35} /></group>)}
  </group>
));

export const PriceWorld: React.FC<{ t: number; cam: V3; priceMode?: "tag" | "rounded"; showMall?: boolean }> = ({ t, cam, priceMode = "tag" }) => {
  const tint = "#fff2e0"; const mp = lerpPath(MiaPath(), t); const holding = t > ss(4) + 1.9;
  const crowdT = clamp((t - ss(7)) / 2.0); const sBack = t < ss(1) + 3.8;
  return (
    <group>
      <fog attach="fog" args={["#ece4d4", 70, 260]} /><color attach="background" args={["#bcd8f0"]} />
      <Exterior /><Decor />
      {/* store shell */}
      <Bx g={[46, 0.2, 40]} p={[0, -0.1, 0]} m={M("#ffffff", tp("wood", 8, 7), 0.3, "#a08868", 0.2)} />
      <Bx g={[46, 8.4, 0.4]} p={[0, 4.2, -19]} m={M("#ffffff", tp("wall", 8, 1), 0.9, "#d8c8a8", 0.16)} />
      <Bx g={[0.4, 8.4, 40]} p={[-23, 4.2, 0]} m={M("#ffffff", tp("wall", 8, 1), 0.9, "#d8c8a8", 0.16)} /><Bx g={[0.4, 8.4, 40]} p={[23, 4.2, 0]} m={M("#ffffff", tp("wall", 8, 1), 0.9, "#d8c8a8", 0.16)} />
      {[-13.5, 13.5].map((x) => <Bx key={x} g={[19, 8.4, 0.4]} p={[x, 4.2, 20]} m={M("#ffffff", tp("wall", 8, 1), 0.9, "#d8c8a8", 0.16)} />)}
      <Bx g={[8, 4.2, 0.4]} p={[0, 6.3, 20]} m={M("#ffffff", tp("wall", 3, 1), 0.9)} />
      <Bx g={[46, 0.3, 40]} p={[0, 8.5, 0]} m={M("#f4f0e8", null, 0.9)} cast={false} />
      {Array.from({ length: 4 }, (_, i) => Array.from({ length: 3 }, (_, j) => <group key={`${i}${j}`} position={[-15 + i * 10, 8.2, -12 + j * 12]}><Bx g={[0.5, 0.3, 4]} p={[0, 0, 0]} m={M("#2a2a30", null, 0.5)} /><Bx g={[0.3, 0.14, 0.3]} p={[0, -0.2, -1.2]} m={M("#fffbea", null, 0.3, "#fffbea", 1.1)} cast={false} /><Bx g={[0.3, 0.14, 0.3]} p={[0, -0.2, 1.2]} m={M("#fffbea", null, 0.3, "#fffbea", 1.1)} cast={false} /><Glow p={[0, -0.6, 0]} s={5} c="#fff2d0" o={0.07} /></group>))}
      {/* back wall shelving with folded sweaters, brand, sale banners */}
      {[-15, -7, 7, 15].map((x, i) => <group key={x} position={[x, 0, -18.5]}><Bx g={[6, 4.4, 0.8]} p={[0, 2.2, 0]} m={M("#6a5238", null, 0.7)} />{[0, 1, 2, 3].map((r) => [0, 1, 2, 3].map((c) => { const [cc, c2] = COLS[(i + r * 3 + c) % 8]; return <mesh key={`${r}${c}`} geometry={rbox(1.2, 0.52, 0.5, 0.09)} position={[-2.2 + c * 1.45, 0.65 + r * 1.0, 0.45]} castShadow><meshStandardMaterial map={knitTex(cc, c2)} roughness={0.95} /></mesh>; }))}</group>)}
      <mesh position={[0, 5.9, -18.7]}><planeGeometry args={[7, 3.4]} /><meshStandardMaterial map={tp("sale")} emissive="#fff" emissiveMap={tp("sale")} emissiveIntensity={0.5} /></mesh>
      {/* the movie poster on the right wall, in a frame with a light above */}
      <group position={[22.6, 3.9, 4]} rotation={[0, -Math.PI / 2, 0]}><Bx g={[4.5, 6.6, 0.16]} p={[0, 0, 0]} m={M("#14121a", null, 0.4)} /><mesh position={[0, 0, 0.09]}><planeGeometry args={[4.2, 6.3]} /><meshStandardMaterial map={tp("poster")} roughness={0.5} emissive="#fff" emissiveMap={tp("poster")} emissiveIntensity={0.4} /></mesh><Bx g={[3.6, 0.1, 0.5]} p={[0, 3.55, 0.3]} m={M("#14121a", null, 0.4)} /><Glow p={[0, 3.2, 0.6]} s={4} c="#ffe8b0" o={0.22} /></group>
      {[-8, 8].map((x) => <group key={x} position={[x, 6.4, 6]}>{[-1.4, 1.4].map((dx) => <Cy key={dx} r={0.02} h={2.1} p={[dx, 1.05, 0]} m={steel()} s={5} cast={false} />)}<mesh position={[0, 0, 0]}><boxGeometry args={[3.6, 1.3, 0.1]} /><meshStandardMaterial map={tp("sale")} emissive="#fff" emissiveMap={tp("sale")} emissiveIntensity={0.5} /></mesh></group>)}
      {/* fitting rooms + cash desk with bags */}
      <group position={[20, 0, -10]}><mesh position={[0, 4.4, 0]}><planeGeometry args={[6.4, 1.5]} /><meshStandardMaterial map={tp("fit")} emissive="#fff" emissiveMap={tp("fit")} emissiveIntensity={0.6} /></mesh>{[0, 1, 2].map((i) => <group key={i} position={[-2 + i * 2, 0, 0]}><Bx g={[1.8, 3.6, 0.12]} p={[0, 1.8, -1]} m={M(["#c0402a", "#3a8a5a", "#2f6fb8"][i], null, 0.9)} /><Bx g={[0.1, 3.6, 1.4]} p={[-0.95, 1.8, -0.3]} m={M("#d8cfc0", null, 0.7)} /></group>)}</group>
      <group position={[-15, 0, -12.5]}><Bx g={[5.4, 1.1, 1.6]} p={[0, 0.55, 0]} m={M("#2a2d38", null, 0.4)} /><Bx g={[5.6, 0.1, 1.8]} p={[0, 1.15, 0]} m={M("#c8a05a", null, 0.4)} /><Bx g={[0.7, 0.55, 0.5]} p={[-1.4, 1.5, 0.1]} m={M("#1a1a22", null, 0.4)} /><mesh position={[-1.4, 1.65, 0.38]} rotation={[-0.2, 0, 0]}><planeGeometry args={[0.6, 0.34]} /><meshBasicMaterial color="#58f0d0" /></mesh>{[0, 1, 2].map((k) => <mesh key={k} geometry={rbox(0.45, 0.6, 0.25, 0.04)} position={[1.2 + k * 0.5, 1.5, 0.1]}><meshStandardMaterial color={["#c0402a", "#e8c030", "#2f6fb8"][k]} roughness={0.7} /></mesh>)}</group>
      <Char look="kyle" t={t} p={[-15, 0, -14.4]} cam={cam} scale={1.05} tint={tint} seed={61} face={facePerf([{ t: 0, e: "bored" }, { t: ss(10) + 2.6, e: "happy" }, { t: ss(10) + 3.6, e: "smug" }], t, 61)} />
      {/* racks, tables, mannequins */}
      <Rack p={[-3.6, 0, -4.6]} seed={0} cam={cam} t={t} tags={{ 8: "$29.99", 3: "$29.99", 5: "$29.99" }} big={{ 8: true }} skip={holding ? 8 : -1} />
      <Rack p={[3.6, 0, -4.6]} seed={2} cam={cam} t={t} tags={{ 0: "$30.00", 4: "$30.00", 6: "$30.00" }} big={{ 0: true }} />
      <Rack p={[-14, 0, 2]} ry={Math.PI / 2} seed={4} cam={cam} t={t} tags={{ 2: "$19.99", 6: "$49.99" }} /><Rack p={[14, 0, 3]} ry={Math.PI / 2} seed={5} cam={cam} t={t} tags={{ 1: "$39.99", 5: "$24.99" }} />
      <Rack p={[-10, 0, -9]} seed={6} cam={cam} t={t} tags={{ 4: "$34.99" }} /><Rack p={[10, 0, -9]} seed={7} cam={cam} t={t} tags={{ 3: "$59.99" }} />
      <Rack p={[-18.5, 0, 8]} ry={Math.PI / 2} seed={1} cam={cam} t={t} tags={{ 3: "$44.99" }} /><Rack p={[18.5, 0, 9]} ry={Math.PI / 2} seed={3} cam={cam} t={t} tags={{ 6: "$27.99" }} />
      <Table p={[-8, 0, 8]} seed={1} sign="$14.99" /><Table p={[8, 0, 9]} seed={3} sign="$17.99" /><Table p={[-17, 0, 10]} seed={5} sign="$9.99" /><Table p={[17, 0, 12]} seed={6} sign="$12.99" />
      {[-3, 0, 3].map((x, i) => <Mannequin key={i} p={[x * 2.4 - 8, 0, 17]} c={["#c0402a", "#3a8a5a", "#2f6fb8"][i]} />)}{[-3, 0, 3].map((x, i) => <Mannequin key={`r${i}`} p={[x * 2.4 + 8, 0, 17]} c={["#8a4aa8", "#e8a030", "#58a8b8"][i]} />)}
      <PriceStand p={[0, 0, 5.4]} t={t} mode={priceMode} />
      {/* experiment tables for "three real field experiments" */}
      {[-6, 0, 6].map((x, i) => <group key={x} position={[x, 0, -11.5]}><Bx g={[3.6, 0.1, 1.8]} p={[0, 0.9, 0]} m={M("#7a5a3a", null, 0.6)} />{[[-1.6, -0.7], [1.6, -0.7], [-1.6, 0.7], [1.6, 0.7]].map(([a, b], k) => <Bx key={k} g={[0.08, 0.9, 0.08]} p={[a, 0.45, b]} m={M("#5a3e26", null, 0.7)} />)}{[-0.9, 0.9].map((dx, k) => <group key={k} position={[dx, 0.95, 0]}><Garment p={[0, 0.7, 0]} ci={i * 2 + k} k={i * 2 + k + 40} tag={k === 0 ? "$29.99" : "$30.00"} cam={cam} t={t} /></group>)}</group>)}
      {[-1, 0, 1].map((x, i) => [0, 1, 2, 3, 4, 5].map((k) => { const side = k % 3 === 0 ? 1 : 0; const lookC = ["dealer", "pia", "max", "ben", "lena", "raj"][k]; const gx = x * 6 + (side ? -0.9 : 0.9) + (k - 3) * 0.2; const vis = crowdT * (side ? 1 : 0.55); const zz = -9.9 + (k % 3) * 0.55; return vis > 0.2 + (k % 3) * 0.2 ? <Char key={`${i}${k}`} look={lookC} t={t} p={[gx, 0, zz]} cam={cam} scale={0.95} tint={tint} seed={80 + i * 6 + k} pose="idle" face={facePerf([{ t: 0, e: side ? "happy" : "bored" }], t, 80 + i * 6 + k)} /> : null; }))}
      {/* Mia (starts at her car in the parking lot) */}
      {sBack ? <CarModel p={[3.6, 0, 40.5]} c="#e8c030" ry={Math.PI} /> : null}
      <Char look="zoe" t={t} p={[mp.x, 0, mp.z]} cam={cam} scale={1.02} tint={tint} seed={5} pose={mp.mv ? "walk" : holding ? "hold" : "idle"} gait={1.15} amp={1.15} face={facePerf(miaFaces(), t, 5)} handR={holding ? sweater(0) : undefined} />
      {/* shoppers wandering, and people in the parking lot */}
      {[["ned", -17, 4, 0], ["gus", 13, -2, 1], ["ivy", -6, 11, 2], ["raj", 7, 12, 3], ["lena", -20, -4, 4], ["max", 20, 6, 5]].map(([look, x, z, k], i) => <Char key={i} look={look as string} t={t} p={[(x as number) + Math.sin(t * 0.3 + (k as number)) * 0.6, 0, z as number]} cam={cam} scale={1} tint={tint} seed={90 + i} pose="idle" face={facePerf([{ t: 0, e: ["think", "neutral", "happy", "bored", "smile", "neutral"][i] }], t, 90 + i)} />)}
      {[["pia", 30, 30, 0.35], ["ben", -26, 31, 0.28], ["ivy", -8, 29, 0.31], ["gus", 16, 29, 0.25]].map(([look, x, z, sp], i) => { const zz = (z as number) + ((t * (sp as number) + i * 3) % 8) * 0; const xx = (x as number) + Math.sin(t * (sp as number) + i) * 6; return <Char key={`o${i}`} look={look as string} t={t} p={[xx, 0, zz]} cam={cam} scale={1} tint={tint} seed={110 + i} pose="walk" gait={0.8} amp={0.9} face={facePerf([{ t: 0, e: "neutral" }], t, 110 + i)} />; })}
      <hemisphereLight args={["#fff8ee", "#c8b898", 1.25]} />
      <directionalLight color="#fff0d0" intensity={1.9} position={[24, 34, 42]} castShadow shadow-mapSize-width={2048} shadow-mapSize-height={2048} shadow-camera-left={-34} shadow-camera-right={34} shadow-camera-top={34} shadow-camera-bottom={-26} shadow-camera-near={1} shadow-camera-far={120} shadow-bias={-0.0022} shadow-normalBias={0.05} />
      {[-14, 0, 14].map((x) => [-10, 6].map((z) => <pointLight key={`${x}${z}`} color="#ffe2b8" intensity={34} distance={24} decay={1.5} position={[x, 7, z]} />))}
      <pointLight color="#cfe6ff" intensity={60} distance={22} decay={1.5} position={[0, 5, 17]} /><pointLight color="#ffc890" intensity={50} distance={16} decay={1.6} position={[0, 3.6, 7]} /><pointLight color="#ffd8a8" intensity={46} distance={18} decay={1.5} position={[-15, 4, -9]} />
    </group>
  );
};
