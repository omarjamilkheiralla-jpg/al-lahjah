import * as THREE from "three";
import React from "react";
import { Bx, Cy, Sp, Glow, Char, M, memo, rnd, type V3 } from "../eiffel/kit";
import { tx } from "../eiffel/tex";
import { tagTex, glyphTex, knitTex, tp } from "./tex";
import { ss, se, wt, clamp, sm, pop } from "./timeline";
import { facePerf, type FaceKey } from "../full/face";

export const COLS: [string, string][] = [["#2f6fb8", "#e8c030"], ["#c0402a", "#f2e6d0"], ["#3a8a5a", "#e8e0c8"], ["#8a4aa8", "#f0e0f8"], ["#e8a030", "#ffffff"], ["#30343e", "#c8c8d0"], ["#d86a8a", "#fff0f4"], ["#58a8b8", "#ffffff"]];
const steel = () => M("#b8bec8", null, 0.3, undefined, 1, { metalness: 0.6 });
/** proximity sway: price tags and hangers swing more when the camera is close */
const sway = (cam: V3, p: V3, t: number, k: number) => { const d = Math.hypot(cam[0] - p[0], cam[1] - p[1], cam[2] - p[2]); const a = 0.05 + 0.5 * clamp(1 - d / 5.5); return a * Math.sin(t * 5.5 + k * 1.7) * 0.6 + 0.03 * Math.sin(t * 1.3 + k); };

/** a hanging sweater: hook, hanger, knit body, sleeves, ribbed hem and collar, optional price tag on a string */
export const Garment: React.FC<{ p: V3; ci: number; k: number; tag?: string | null; cam: V3; t: number; big?: boolean; held?: boolean }> = ({ p, ci, k, tag, cam, t, big, held }) => {
  const [c, c2] = COLS[ci % COLS.length]; const sw = held ? 0 : sway(cam, p, t, k); const km = memo(`gm${c}`, () => new THREE.MeshStandardMaterial({ map: knitTex(c, c2), roughness: 0.95 }));
  const dark = M(c, null, 0.9, undefined, 1, { color: new THREE.Color(c).multiplyScalar(0.7) as any });
  return (
    <group position={p} rotation={[0, 0, sw * 0.4]}>
      {!held ? <Cy r={0.012} h={0.14} p={[0, 0.05, 0]} m={steel()} s={5} cast={false} /> : null}
      <Bx g={[0.5, 0.012, 0.012]} p={[0, -0.1, 0]} m={steel()} r={[0, 0, 0.0]} cast={false} />
      <mesh position={[0, -0.52, 0]} castShadow material={km}><boxGeometry args={[0.6, 0.78, 0.16]} /></mesh>
      <mesh position={[-0.37, -0.42, 0]} rotation={[0, 0, 0.22]} castShadow material={km}><boxGeometry args={[0.17, 0.62, 0.15]} /></mesh>
      <mesh position={[0.37, -0.42, 0]} rotation={[0, 0, -0.22]} castShadow material={km}><boxGeometry args={[0.17, 0.62, 0.15]} /></mesh>
      <Bx g={[0.64, 0.07, 0.17]} p={[0, -0.9, 0]} m={M("#ffffff", null, 0.9, undefined, 1, { color: new THREE.Color(c).multiplyScalar(0.62) as any })} />
      <mesh position={[0, -0.14, 0.01]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.1, 0.032, 6, 14]} /><meshStandardMaterial color={c2} roughness={0.9} /></mesh>
      {tag ? (
        <group position={[0.2, -0.1, 0.1]} rotation={[sway(cam, p, t, k + 3) * 1.2, 0, sway(cam, p, t, k + 5) * 1.4]}>
          <Cy r={0.004} h={0.24} p={[0, -0.12, 0]} m={M("#e8e0d0", null, 0.9)} s={4} cast={false} />
          <mesh position={[0, -0.24 - (big ? 0.2 : 0.14), 0]}><boxGeometry args={[big ? 0.3 : 0.2, big ? 0.4 : 0.27, 0.01]} /><meshStandardMaterial map={tagTex(tag)} roughness={0.7} emissive="#ffffff" emissiveMap={tagTex(tag)} emissiveIntensity={big ? 0.55 : 0.2} /></mesh>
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
    {[0, 1, 2, 3, 4, 5].map((i) => { const [c, c2] = COLS[(seed + i) % 8]; return <group key={i} position={[-0.95 + (i % 3) * 0.95, 0.89, i < 3 ? -0.3 : 0.32]}>{[0, 1, 2, 3].map((k) => <mesh key={k} position={[0, 0.07 + k * 0.13, 0]} rotation={[0, (k % 2) * 0.06, 0]}><boxGeometry args={[0.7, 0.12, 0.5]} /><meshStandardMaterial map={knitTex(c, c2)} roughness={0.95} /></mesh>)}</group>; })}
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
const sweater = (c = 0) => <group position={[0, -0.12, 0.14]} rotation={[0.25, 0, 0.08]}><mesh><boxGeometry args={[0.46, 0.34, 0.16]} /><meshStandardMaterial map={knitTex(COLS[c][0], COLS[c][1])} roughness={0.95} /></mesh><mesh position={[-0.27, -0.02, 0]}><boxGeometry args={[0.14, 0.3, 0.14]} /><meshStandardMaterial map={knitTex(COLS[c][0], COLS[c][1])} roughness={0.95} /></mesh></group>;

export const MiaPath = () => { const s = (i: number) => ss(i); return [{ t: 0, x: 0, z: 40 }, { t: s(1) - 0.2, x: 0, z: 40 }, { t: s(1) + 3.6, x: 0.5, z: 11 }, { t: s(2) + 1.8, x: 0, z: -1.5 }, { t: s(4) + 0.3, x: 0, z: -1.5 }, { t: s(4) + 1.4, x: -2.6, z: -2.9 }, { t: s(4) + 3.0, x: -1.4, z: 4.5 }, { t: s(9) - 0.2, x: -1.4, z: 4.5 }, { t: s(9) + 0.7, x: 2.4, z: 6.8 }, { t: s(10) + 0.3, x: 2.4, z: 6.8 }, { t: s(10) + 2.9, x: -14.5, z: -12.4 }]; };
export const miaFaces = (): FaceKey[] => { const s = (i: number) => ss(i); return [{ t: 0, e: "neutral" }, { t: s(1) + 0.4, e: "happy" }, { t: s(2) + 0.8, e: "hopeful" }, { t: s(2) + 3.8, e: "think" }, { t: s(3) + 0.3, e: "nervous" }, { t: s(3) + 2.6, e: "hopeful" }, { t: s(4) + 0.6, e: "grin" }, { t: s(4) + 3.2, e: "smug" }, { t: s(5) + 0.4, e: "think" }, { t: s(6) + 0.2, e: "shock" }, { t: s(7) + 0.2, e: "think" }, { t: s(8) + 0.4, e: "worried" }, { t: s(9) + 1.2, e: "determined" }, { t: s(9) + 2.2, e: "grin" }, { t: s(10) + 1.0, e: "smug" }, { t: s(10) + 3.4, e: "laugh" }]; };

export const PriceWorld: React.FC<{ t: number; cam: V3; priceMode?: "tag" | "rounded"; showMall?: boolean }> = ({ t, cam, priceMode = "tag" }) => {
  const tint = "#fff2e0"; const mp = lerpPath(MiaPath(), t); const holding = t > ss(4) + 1.9;
  const parts = React.useMemo(() => {
    const r = rnd(9); const racks: React.ReactNode[] = []; void r; return racks;
  }, []);
  void parts;
  const crowdT = clamp((t - ss(7)) / 2.0);
  return (
    <group>
      <fog attach="fog" args={["#f0e8d8", 40, 130]} /><color attach="background" args={["#e8dfd0"]} />
      <mesh position={[0, 20, 10]}><sphereGeometry args={[260, 24, 16]} /><meshBasicMaterial color="#f4ecdc" side={THREE.BackSide} fog={false} /></mesh>
      {/* store shell */}
      <Bx g={[46, 0.2, 40]} p={[0, -0.1, 0]} m={M("#ffffff", tp("wood", 8, 7), 0.35, "#a08868", 0.18)} />
      <Bx g={[46, 8.4, 0.4]} p={[0, 4.2, -19]} m={M("#ffffff", tp("wall", 8, 1), 0.9, "#c8b898", 0.12)} />
      <Bx g={[0.4, 8.4, 40]} p={[-23, 4.2, 0]} m={M("#ffffff", tp("wall", 8, 1), 0.9, "#c8b898", 0.12)} /><Bx g={[0.4, 8.4, 40]} p={[23, 4.2, 0]} m={M("#ffffff", tp("wall", 8, 1), 0.9, "#c8b898", 0.12)} />
      {[-13.5, 13.5].map((x) => <Bx key={x} g={[19, 8.4, 0.4]} p={[x, 4.2, 20]} m={M("#ffffff", tp("wall", 8, 1), 0.9, "#c8b898", 0.12)} />)}
      <Bx g={[8, 4.2, 0.4]} p={[0, 6.3, 20]} m={M("#ffffff", tp("wall", 3, 1), 0.9)} />
      <mesh position={[0, 6.6, 20.25]}><planeGeometry args={[7.4, 1.4]} /><meshStandardMaterial map={tp("brand")} emissive="#fff" emissiveMap={tp("brand")} emissiveIntensity={0.6} /></mesh>
      <Bx g={[46, 0.3, 40]} p={[0, 8.5, 0]} m={M("#f4f0e8", null, 0.9)} cast={false} />
      {Array.from({ length: 4 }, (_, i) => Array.from({ length: 3 }, (_, j) => <group key={`${i}${j}`} position={[-15 + i * 10, 8.2, -12 + j * 12]}><Bx g={[0.5, 0.3, 4]} p={[0, 0, 0]} m={M("#2a2a30", null, 0.5)} /><Bx g={[0.3, 0.14, 0.3]} p={[0, -0.2, -1.2]} m={M("#fffbea", null, 0.3, "#fffbea", 1.1)} cast={false} /><Bx g={[0.3, 0.14, 0.3]} p={[0, -0.2, 1.2]} m={M("#fffbea", null, 0.3, "#fffbea", 1.1)} cast={false} /><Glow p={[0, -0.6, 0]} s={5} c="#fff2d0" o={0.07} /></group>))}
      {/* back wall shelving with folded sweaters + posters + sale banners */}
      {[-15, -7, 7, 15].map((x, i) => <group key={x} position={[x, 0, -18.5]}><Bx g={[6, 4.4, 0.8]} p={[0, 2.2, 0]} m={M("#6a5238", null, 0.7)} />{[0, 1, 2, 3].map((r) => [0, 1, 2, 3].map((c) => { const [cc, c2] = COLS[(i + r * 3 + c) % 8]; return <mesh key={`${r}${c}`} position={[-2.2 + c * 1.45, 0.65 + r * 1.0, 0.45]}><boxGeometry args={[1.2, 0.5, 0.5]} /><meshStandardMaterial map={knitTex(cc, c2)} roughness={0.95} /></mesh>; }))}</group>)}
      <mesh position={[0, 5.6, -18.7]}><planeGeometry args={[6, 3]} /><meshStandardMaterial map={tp("sale")} emissive="#fff" emissiveMap={tp("sale")} emissiveIntensity={0.5} /></mesh>
      <group position={[22.6, 3.4, 4]} rotation={[0, -Math.PI / 2, 0]}><Bx g={[3.4, 5, 0.14]} p={[0, 0, 0]} m={M("#1a1a22", null, 0.5)} /><mesh position={[0, 0, 0.08]}><planeGeometry args={[3.2, 4.8]} /><meshStandardMaterial map={tp("poster")} emissive="#fff" emissiveMap={tp("poster")} emissiveIntensity={0.45} /></mesh></group>
      {[-8, 8].map((x) => <group key={x} position={[x, 6.4, 6]}>{[-1.4, 1.4].map((dx) => <Cy key={dx} r={0.02} h={2.1} p={[dx, 1.05, 0]} m={steel()} s={5} cast={false} />)}<mesh position={[0, 0, 0]}><boxGeometry args={[3.4, 1.0, 0.1]} /><meshStandardMaterial map={tp("sale")} emissive="#fff" emissiveMap={tp("sale")} emissiveIntensity={0.5} /></mesh></group>)}
      {/* fitting rooms + cash desk */}
      <group position={[20, 0, -10]}><mesh position={[0, 4.4, 0]}><planeGeometry args={[6, 1.2]} /><meshStandardMaterial map={tp("fit")} emissive="#fff" emissiveMap={tp("fit")} emissiveIntensity={0.6} /></mesh>{[0, 1, 2].map((i) => <group key={i} position={[-2 + i * 2, 0, 0]}><Bx g={[1.8, 3.6, 0.12]} p={[0, 1.8, -1]} m={M(["#c0402a", "#3a8a5a", "#2f6fb8"][i], null, 0.9)} /><Bx g={[0.1, 3.6, 1.4]} p={[-0.95, 1.8, -0.3]} m={M("#d8cfc0", null, 0.7)} /></group>)}</group>
      <group position={[-15, 0, -12.5]}><Bx g={[5.4, 1.1, 1.6]} p={[0, 0.55, 0]} m={M("#2a2d38", null, 0.4)} /><Bx g={[5.6, 0.1, 1.8]} p={[0, 1.15, 0]} m={M("#c8a05a", null, 0.4)} /><Bx g={[0.7, 0.55, 0.5]} p={[-1.4, 1.5, 0]} m={M("#1a1a22", null, 0.4)} /><mesh position={[-1.4, 1.65, 0.28]} rotation={[-0.2, 0, 0]}><planeGeometry args={[0.6, 0.34]} /><meshBasicMaterial color="#58f0d0" /></mesh></group>
      <Char look="kyle" t={t} p={[-15, 0, -14.2]} cam={cam} scale={1.05} tint={tint} seed={61} face={facePerf([{ t: 0, e: "bored" }, { t: ss(10) + 2.6, e: "happy" }, { t: ss(10) + 3.6, e: "smug" }], t, 61)} />
      {/* racks, tables, mannequins */}
      <Rack p={[-3.6, 0, -4.6]} seed={0} cam={cam} t={t} tags={{ 8: "$29.99", 3: "$29.99", 5: "$29.99" }} big={{ 8: true }} skip={holding ? 8 : -1} />
      <Rack p={[3.6, 0, -4.6]} seed={2} cam={cam} t={t} tags={{ 0: "$30.00", 4: "$30.00", 6: "$30.00" }} big={{ 0: true }} />
      <Rack p={[-14, 0, 2]} ry={Math.PI / 2} seed={4} cam={cam} t={t} tags={{ 2: "$19.99", 6: "$49.99" }} /><Rack p={[14, 0, 3]} ry={Math.PI / 2} seed={5} cam={cam} t={t} tags={{ 1: "$39.99", 5: "$24.99" }} />
      <Rack p={[-10, 0, -9]} seed={6} cam={cam} t={t} tags={{ 4: "$34.99" }} /><Rack p={[10, 0, -9]} seed={7} cam={cam} t={t} tags={{ 3: "$59.99" }} />
      <Table p={[-8, 0, 8]} seed={1} sign="$14.99" /><Table p={[8, 0, 9]} seed={3} sign="$17.99" /><Table p={[-17, 0, 10]} seed={5} sign="$9.99" /><Table p={[17, 0, 12]} seed={6} sign="$12.99" />
      {[-3, 0, 3].map((x, i) => <Mannequin key={i} p={[x * 2.4 - 8, 0, 17]} c={["#c0402a", "#3a8a5a", "#2f6fb8"][i]} />)}
      <PriceStand p={[0, 0, 5.4]} t={t} mode={priceMode} />
      {/* experiment tables for "three real field experiments" */}
      {[-6, 0, 6].map((x, i) => <group key={x} position={[x, 0, -11.5]}><Bx g={[3.6, 0.1, 1.8]} p={[0, 0.9, 0]} m={M("#7a5a3a", null, 0.6)} />{[[-1.6, -0.7], [1.6, -0.7], [-1.6, 0.7], [1.6, 0.7]].map(([a, b], k) => <Bx key={k} g={[0.08, 0.9, 0.08]} p={[a, 0.45, b]} m={M("#5a3e26", null, 0.7)} />)}{[-0.9, 0.9].map((dx, k) => <group key={k} position={[dx, 0.95, 0]}><Garment p={[0, 0.7, 0]} ci={i * 2 + k} k={i * 2 + k + 40} tag={k === 0 ? "$29.99" : "$30.00"} cam={cam} t={t} />{k === 0 ? null : null}</group>)}</group>)}
      {[-1, 0, 1].map((x, i) => [0, 1, 2, 3, 4, 5].map((k) => { const side = k % 3 === 0 ? 1 : 0; const lookC = ["dealer", "pia", "max", "ben", "lena", "raj"][k]; const n = [2, 3, 5][k % 3]; void n; const gx = x * 6 + (side ? -0.9 : 0.9) + (k - 3) * 0.2; const vis = crowdT * (side ? 1 : 0.55); const zz = -9.9 + (k % 3) * 0.55; return vis > 0.2 + (k % 3) * 0.2 ? <Char key={`${i}${k}`} look={lookC} t={t} p={[gx, 0, zz]} cam={cam} scale={0.95} tint={tint} seed={80 + i * 6 + k} pose="idle" face={facePerf([{ t: 0, e: side ? "happy" : "bored" }], t, 80 + i * 6 + k)} /> : null; }))}
      {/* Mia */}
      <Char look="zoe" t={t} p={[mp.x, 0, mp.z]} cam={cam} scale={1.02} tint={tint} seed={5} pose={mp.mv ? "walk" : holding ? "hold" : "idle"} gait={1.15} amp={1.15} face={facePerf(miaFaces(), t, 5)} handR={holding ? sweater(0) : undefined} />
      {/* shoppers wandering */}
      {[["ned", -17, 4, 0], ["gus", 13, -2, 1], ["ivy", -6, 11, 2], ["raj", 7, 12, 3]].map(([look, x, z, k], i) => <Char key={i} look={look as string} t={t} p={[(x as number) + Math.sin(t * 0.3 + (k as number)) * 0.6, 0, z as number]} cam={cam} scale={1} tint={tint} seed={90 + i} pose="idle" face={facePerf([{ t: 0, e: ["think", "neutral", "happy", "bored"][i] }], t, 90 + i)} />)}
      {/* mall outside the entrance */}
      <Bx g={[120, 0.2, 60]} p={[0, -0.1, 50]} m={M("#ffffff", tp("mall", 30, 15), 0.3, "#b8b2a6", 0.2)} />
      {[-30, -10, 10, 30].map((x, i) => <group key={x} position={[x, 0, 54]}><Bx g={[16, 9, 1]} p={[0, 4.5, 0]} m={M("#d8cfc0", null, 0.8)} /><mesh position={[0, 3, -0.55]}><planeGeometry args={[12, 5]} /><meshBasicMaterial map={tp("front")} /></mesh><Bx g={[13, 1.3, 0.3]} p={[0, 7.1, -0.6]} m={M(["#c0402a", "#3a8a5a", "#2f6fb8", "#8a4aa8"][i], null, 0.6, ["#c0402a", "#3a8a5a", "#2f6fb8", "#8a4aa8"][i], 0.4)} cast={false} /></group>)}
      {[-18, 18, -34, 34].map((x, i) => <group key={x} position={[x, 0, 38 + (i % 2) * 6]}><Cy r={0.5} rb={0.42} h={0.8} p={[0, 0.4, 0]} m={M("#9a5a3a", null, 0.7)} s={14} />{[0, 1, 2, 3, 4, 5].map((k) => <Sp key={k} r={0.5} p={[Math.cos(k * 1.1) * 0.35, 1.3 + (k % 2) * 0.4, Math.sin(k * 1.1) * 0.35]} m={M("#3a8a3a", null, 0.8)} />)}</group>)}
      {[-8, 8].map((x) => <group key={x} position={[x, 0, 30]}><Bx g={[2.6, 0.12, 0.8]} p={[0, 0.5, 0]} m={M("#8a5a2a", null, 0.7)} /><Bx g={[2.6, 0.7, 0.1]} p={[0, 0.9, -0.35]} m={M("#8a5a2a", null, 0.7)} />{[-1.1, 1.1].map((dx) => <Bx key={dx} g={[0.1, 0.5, 0.7]} p={[dx, 0.25, 0]} m={steel()} />)}</group>)}
      {[-22, -11, 11, 22].map((x, i) => <group key={`pl${x}`} position={[x, 0, 28]}><Cy r={0.5} h={9} p={[0, 4.5, 0]} m={M("#d8d2c6", null, 0.7)} s={14} /><Cy r={0.62} h={0.4} p={[0, 0.2, 0]} m={M("#8a8478", null, 0.7)} s={14} />{i % 2 ? <mesh position={[0, 6.2, 0.55]}><planeGeometry args={[1.6, 2.4]} /><meshStandardMaterial map={tp("sale")} emissive="#fff" emissiveMap={tp("sale")} emissiveIntensity={0.4} /></mesh> : null}</group>)}
      {[-12, 12].map((x, i) => <group key={`bn${x}`} position={[x, 8.6, 36]}><Cy r={0.02} h={2.4} p={[0, 1.2, 0]} m={steel()} s={5} cast={false} /><mesh position={[0, 0, 0]}><boxGeometry args={[3.6, 1.0, 0.12]} /><meshStandardMaterial map={tp("brand")} emissive="#fff" emissiveMap={tp("brand")} emissiveIntensity={0.5} /></mesh></group>)}
      <Bx g={[120, 0.3, 80]} p={[0, 14, 52]} m={M("#dfe9f0", null, 0.4, "#ffffff", 0.5, { transparent: true, opacity: 0.55 })} cast={false} />
      <hemisphereLight args={["#fff6e4", "#b8a890", 1.2]} />
      <directionalLight color="#fff0d0" intensity={1.6} position={[10, 26, 30]} castShadow shadow-mapSize-width={2048} shadow-mapSize-height={2048} shadow-camera-left={-30} shadow-camera-right={30} shadow-camera-top={30} shadow-camera-bottom={-24} shadow-camera-near={1} shadow-camera-far={90} shadow-bias={-0.0022} shadow-normalBias={0.05} />
      {[-14, 0, 14].map((x) => [-10, 6].map((z) => <pointLight key={`${x}${z}`} color="#ffe6c0" intensity={26} distance={22} decay={1.5} position={[x, 7, z]} />))}
    </group>
  );
};
