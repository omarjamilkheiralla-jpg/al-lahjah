import * as THREE from "three";
import React from "react";
import { Bx, Cy, Sp, Glow, M, type V3 } from "../eiffel/kit";
import { Ph } from "../showcase/ph";
import { Tree } from "../tama/world";
import { sx4 } from "../svalbard/tx4";
import { rnd } from "../eiffel/tex";
import { sx6, surf, MED, medXY } from "./tx6";
import { Cosmos } from "../svalbard/cosmos";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

const mat = (c: string, map: THREE.Texture | null, rough = 0.6, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) => M(c, map, rough, undefined, 1, extra);
const PI = Math.PI;

/* ============================================================ chart helpers: a wartime map with glowing arrows */
export const chartXZ = (lon: number, lat: number, W: number): [number, number] => { const [px, py] = medXY(lon, lat); return [(px / MED.W - 0.5) * W, (py / MED.H - 0.5) * W * (MED.H / MED.W)]; };
export const ChartArrow: React.FC<{ from: [number, number]; to: [number, number]; W: number; k: number; color: string; lift?: number; y?: number; bow?: number }> = ({ from, to, W, k, color, lift = 0.35, y = 0, bow = 0.5 }) => {
  const a = chartXZ(from[0], from[1], W), b = chartXZ(to[0], to[1], W);
  const curve = React.useMemo(() => { const pts: THREE.Vector3[] = []; const dx = b[0] - a[0], dz = b[1] - a[1]; for (let i = 0; i <= 40; i++) { const u = i / 40; pts.push(new THREE.Vector3(a[0] + dx * u - dz * bow * 0.3 * Math.sin(u * PI), y + Math.sin(u * PI) * lift * 0.6 + 0.03, a[1] + dz * u + dx * bow * 0.3 * Math.sin(u * PI))); } return new THREE.CatmullRomCurve3(pts); }, [from[0], from[1], to[0], to[1], W, y, lift, bow]);
  const geo = React.useMemo(() => new THREE.TubeGeometry(curve, 60, 0.035 * W / 4.2, 10), [curve, W]);
  const kk = Math.min(1, Math.max(0, k)); geo.setDrawRange(0, Math.floor((geo.index?.count ?? 0) * kk));
  const tip = curve.getPoint(Math.max(0.001, kk)); const dir = curve.getTangent(Math.max(0.001, Math.min(0.999, kk)));
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
  return (<group>
    <mesh geometry={geo}><meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.75} roughness={0.4} /></mesh>
    {kk > 0.02 ? <mesh position={tip} quaternion={q}><coneGeometry args={[0.07 * W / 4.2, 0.18 * W / 4.2, 14]} /><meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.8} roughness={0.4} /></mesh> : null}
  </group>);
};
export const Pin: React.FC<{ p: V3; color: string; t: number; s?: number; pulse?: boolean }> = ({ p, color, t, s = 1, pulse = true }) => {
  const k = pulse ? 1 + 0.18 * Math.sin(t * 4) : 1;
  return (<group position={p} scale={s}>
    <Cy r={0.012} h={0.3} p={[0, 0.15, 0]} m={mat("#c8ccd4", null, 0.3, { metalness: 0.9 })} s={8} />
    <Sp r={0.075} p={[0, 0.33, 0]} m={mat(color, null, 0.25, { emissive: color, emissiveIntensity: 0.5 })} />
    <mesh position={[-0.025, 0.36, 0.04]}><sphereGeometry args={[0.02, 8, 6]} /><meshBasicMaterial color="#ffffff" /></mesh>
    <mesh rotation={[-PI / 2, 0, 0]} position={[0, 0.01, 0]} scale={k}><ringGeometry args={[0.13, 0.17, 32]} /><meshBasicMaterial color={color} transparent opacity={0.8} side={THREE.DoubleSide} /></mesh>
  </group>);
};
/** the chart lying flat on a table: aged paper with a thin frame; origin at the centre */
export const ChartSheet: React.FC<{ W?: number; y?: number }> = ({ W = 4.2, y = 0 }) => (
  <group position={[0, y, 0]}>
    <mesh rotation={[-PI / 2, 0, 0]} receiveShadow><planeGeometry args={[W, W * (MED.H / MED.W)]} /><meshStandardMaterial map={sx6("medChart")} color="#c0b8a8" roughness={0.9} /></mesh>
    <Bx g={[W + 0.1, 0.012, 0.05]} p={[0, -0.004, -(W * (MED.H / MED.W)) / 2 - 0.02]} m={mat("#3a2a16", null, 0.7)} /><Bx g={[W + 0.1, 0.012, 0.05]} p={[0, -0.004, (W * (MED.H / MED.W)) / 2 + 0.02]} m={mat("#3a2a16", null, 0.7)} />
    <Bx g={[0.05, 0.012, W * (MED.H / MED.W) + 0.1]} p={[-W / 2 - 0.02, -0.004, 0]} m={mat("#3a2a16", null, 0.7)} /><Bx g={[0.05, 0.012, W * (MED.H / MED.W) + 0.1]} p={[W / 2 + 0.02, -0.004, 0]} m={mat("#3a2a16", null, 0.7)} />
  </group>
);

/* ============================================================ props */
const RB = (w: number, h: number, d: number, r = 0.02) => memo2(`rb${w}${h}${d}${r}`, () => new RoundedBoxGeometry(w, h, d, 5, r));
const memo2 = <T,>(k: string, f: () => T): T => { const c = ((memo2 as any).c ??= {}) as Record<string, T>; return (c[k] ??= f()); };
export const Briefcase: React.FC<{ p: V3; r?: V3; s?: number; chain?: number }> = ({ p, r = [0, 0, 0], s = 1, chain = 0 }) => {
  const leather = React.useMemo(() => new THREE.MeshStandardMaterial({ map: sx6("leatherHi", 1, 1), bumpMap: sx6("leatherHi", 1, 1), bumpScale: 1.4, color: "#a08068", roughness: 0.48, metalness: 0.04 }), []);
  const brass = mat("#d8b050", null, 0.26, { metalness: 0.95 }); const dark = mat("#2a1608", null, 0.5);
  const piping = mat("#3a2010", null, 0.45);
  const links = React.useMemo(() => {
    const out: { pos: THREE.Vector3; rot: THREE.Euler }[] = []; const pts: THREE.Vector3[] = [new THREE.Vector3(0.33, 0.3, 0.0), new THREE.Vector3(0.42, 0.24, 0.03), new THREE.Vector3(0.5, 0.1, 0.07), new THREE.Vector3(0.58, 0.02, 0.12), new THREE.Vector3(0.7, 0.015, 0.2), new THREE.Vector3(0.84, 0.015, 0.16), new THREE.Vector3(0.98, 0.015, 0.24), new THREE.Vector3(1.1, 0.015, 0.3)];
    const c = new THREE.CatmullRomCurve3(pts); const n = 34; for (let i = 0; i <= n; i++) { const u = i / n; const q = c.getPoint(u); const tg = c.getTangent(u); const e = new THREE.Euler(); const m = new THREE.Matrix4().lookAt(new THREE.Vector3(), tg, new THREE.Vector3(0, 1, 0)); e.setFromRotationMatrix(m); if (i % 2) e.z += Math.PI / 2; out.push({ pos: q, rot: e }); } return out;
  }, []);
  return (
    <group position={p} rotation={r} scale={s}>
      <mesh position={[0, 0.2, 0]} geometry={RB(0.62, 0.4, 0.16, 0.035)} material={leather} castShadow receiveShadow />
      <mesh position={[0, 0.2, 0]} geometry={RB(0.64, 0.025, 0.175, 0.012)} material={piping} />
      <mesh position={[0, 0.397, 0]} geometry={RB(0.63, 0.02, 0.17, 0.01)} material={piping} /><mesh position={[0, 0.004, 0]} geometry={RB(0.63, 0.02, 0.17, 0.01)} material={piping} />
      {/* handle: a proper arch on two brass mounts, on the top face */}
      <mesh position={[0, 0.41, 0]} rotation={[0, 0, 0]}><torusGeometry args={[0.095, 0.014, 12, 28, PI]} /><meshStandardMaterial color="#3a1e0e" roughness={0.45} /></mesh>
      {[-0.095, 0.095].map((x) => <group key={x} position={[x, 0.405, 0]}><Cy r={0.026} h={0.02} p={[0, 0, 0]} m={brass} s={14} /><Sp r={0.016} p={[0, 0.008, 0]} m={brass} /></group>)}
      {/* front: lock plate with keyhole, two latches, corner caps, a small name plate */}
      <mesh position={[0, 0.31, 0.082]} geometry={RB(0.13, 0.075, 0.016, 0.012)} material={brass} />
      <mesh position={[0, 0.31, 0.092]}><circleGeometry args={[0.012, 14]} /><meshStandardMaterial color="#120a04" /></mesh><mesh position={[0, 0.296, 0.0925]}><planeGeometry args={[0.006, 0.02]} /><meshStandardMaterial color="#120a04" /></mesh>
      {[-0.21, 0.21].map((x) => <group key={x}><mesh position={[x, 0.3, 0.082]} geometry={RB(0.075, 0.1, 0.014, 0.01)} material={brass} /><mesh position={[x, 0.27, 0.091]}><circleGeometry args={[0.009, 12]} /><meshStandardMaterial color="#120a04" /></mesh></group>)}
      {[[-0.305, 0.385], [0.305, 0.385], [-0.305, 0.015], [0.305, 0.015]].map(([x, y], i) => <mesh key={i} position={[x, y, 0.045]} geometry={RB(0.045, 0.045, 0.09, 0.012)} material={brass} />)}
      <mesh position={[0, 0.12, 0.082]} geometry={RB(0.11, 0.045, 0.012, 0.008)} material={brass} /><mesh position={[0, 0.12, 0.0885]}><planeGeometry args={[0.085, 0.026]} /><meshStandardMaterial color="#1a1208" /></mesh>
      {/* stitched edge */}
      {Array.from({ length: 26 }, (_, i) => <mesh key={i} position={[-0.27 + i * 0.0216, 0.365, 0.0815]}><boxGeometry args={[0.011, 0.004, 0.002]} /><meshStandardMaterial color="#e8c890" roughness={0.6} /></mesh>)}
      {/* the chain: a ring plate on the side, then dense links running down and across the surface to a leather wrist cuff */}
      {chain ? <>
        <mesh position={[0.318, 0.3, 0.0]} geometry={RB(0.02, 0.07, 0.07, 0.008)} material={brass} />
        {links.map((l, i) => <mesh key={i} position={l.pos} rotation={l.rot} castShadow><torusGeometry args={[0.021, 0.0062, 8, 16]} /><meshStandardMaterial color="#8a6a34" roughness={0.3} metalness={0.95} /></mesh>)}
        <group position={[1.13, 0.03, 0.31]} rotation={[PI / 2, 0, 0.4]}><mesh><torusGeometry args={[0.05, 0.016, 10, 28]} /><meshStandardMaterial color="#4a2a14" roughness={0.5} /></mesh><mesh position={[0.05, 0, 0]} geometry={RB(0.03, 0.026, 0.026, 0.006)} material={brass} /></group>
      </> : null}
    </group>
  );
};
export const Canister: React.FC<{ p: V3; r?: V3; open?: number; t?: number }> = ({ p, r = [0, 0, 0], open = 0, t = 0 }) => {
  const steel = mat("#c8d0d8", sx4("steelBrush", 3, 1), 0.38, { metalness: 0.85 }); const dark = mat("#5a636e", null, 0.4, { metalness: 0.9 });
  return (
    <group position={p} rotation={r}>
      <Cy r={0.34} h={2.2} p={[0, 0.34, 0]} m={steel} rot={[0, 0, PI / 2]} s={36} />
      {[-0.9, -0.3, 0.3, 0.9].map((x) => <mesh key={x} position={[x, 0.34, 0]} rotation={[0, 0, PI / 2]}><torusGeometry args={[0.345, 0.025, 10, 40]} /><meshStandardMaterial color="#6a737e" metalness={0.9} roughness={0.35} /></mesh>)}
      <Cy r={0.37} h={0.08} p={[1.12, 0.34, 0]} m={dark} rot={[0, 0, PI / 2]} s={36} />
      {Array.from({ length: 12 }, (_, i) => <Sp key={i} r={0.018} p={[1.17, 0.34 + Math.cos((i / 12) * 2 * PI) * 0.3, Math.sin((i / 12) * 2 * PI) * 0.3]} m={mat("#e8e0c8", null, 0.3, { metalness: 0.9 })} />)}
      {[-0.55, 0.55].map((x) => <mesh key={x} position={[x, 0.7, 0]} rotation={[0, 0, 0]}><torusGeometry args={[0.1, 0.018, 8, 20, PI]} /><meshStandardMaterial color="#3a4048" metalness={0.8} roughness={0.4} /></mesh>)}
      <mesh position={[0.1, 0.34, 0.345]}><planeGeometry args={[0.7, 0.35]} /><meshStandardMaterial map={sx6("canisterLabel")} roughness={0.7} /></mesh>
      <Bx g={[2.0, 0.05, 0.7]} p={[0, 0.0, 0]} m={mat("#4a3a28", null, 0.8)} /><Bx g={[0.1, 0.2, 0.7]} p={[-0.7, 0.1, 0]} m={mat("#4a3a28", null, 0.8)} /><Bx g={[0.1, 0.2, 0.7]} p={[0.7, 0.1, 0]} m={mat("#4a3a28", null, 0.8)} />
      {/* cold vapour: dry ice packed inside */}
      {Array.from({ length: 6 }, (_, i) => <Glow key={i} p={[1.2 + Math.sin(t * 0.8 + i) * 0.1 + i * 0.05, 0.25 + ((t * 0.18 + i * 0.2) % 1) * 0.5, Math.cos(i * 2) * 0.12]} s={0.4 + i * 0.05} c="#d8ecff" o={0.28 * (1 - ((t * 0.18 + i * 0.2) % 1))} />)}
    </group>
  );
};
export const Uniform: React.FC<{ p: V3; r?: V3 }> = ({ p, r = [0, 0, 0] }) => {
  const cloth = mat("#8a98c0", sx6("tweed", 3, 3), 0.85, { color: "#8a98c0" }); const gold = mat("#e0b848", null, 0.25, { metalness: 0.9 });
  const torso = React.useMemo(() => new THREE.LatheGeometry([[0.05, 0], [0.31, 0.0], [0.30, 0.2], [0.27, 0.45], [0.31, 0.62], [0.30, 0.74], [0.22, 0.84], [0.1, 0.9], [0.05, 0.92]].map(([x, y]) => new THREE.Vector2(x, y)), 28), []);
  return (<group position={p} rotation={r}>
    {/* hanger */}
    <Cy r={0.012} h={0.5} p={[0, 2.12, 0]} m={mat("#8a6a3a", null, 0.5)} s={8} />
    <mesh position={[0, 2.02, 0]} rotation={[0, 0, 0]}><torusGeometry args={[0.05, 0.01, 8, 18, PI * 1.4]} /><meshStandardMaterial color="#8a6a3a" roughness={0.5} /></mesh>
    <Bx g={[0.52, 0.025, 0.03]} p={[0, 1.98, 0]} m={mat("#8a6a3a", null, 0.5)} r={[0, 0, 0]} />
    {/* tunic: smooth torso, sloped shoulders, sleeves, collar, buttons, belt */}
    <mesh position={[0, 1.05, 0]} scale={[1, 1, 0.55]} castShadow><primitive object={torso} attach="geometry" /><primitive object={cloth} attach="material" /></mesh>
    <Cy r={0.075} rb={0.06} h={0.74} p={[-0.3, 1.64, 0]} m={cloth} rot={[0, 0, 0.1]} s={16} /><Cy r={0.075} rb={0.06} h={0.74} p={[0.3, 1.64, 0]} m={cloth} rot={[0, 0, -0.1]} s={16} />
    {[-0.37, 0.37].map((x) => <Cy key={x} r={0.068} h={0.05} p={[x * 0.82, 1.27, 0]} m={mat("#e8e0cc", null, 0.7)} rot={[0, 0, x < 0 ? 0.1 : -0.1]} s={16} />)}
    <mesh position={[0, 1.93, 0.02]} rotation={[0, 0, 0]}><torusGeometry args={[0.1, 0.035, 10, 24, PI]} /><meshStandardMaterial color="#6a7aa8" roughness={0.8} /></mesh>
    {[-0.09, 0.09].map((x) => <Bx key={x} g={[0.1, 0.1, 0.03]} p={[x, 1.82, 0.1]} m={mat("#a02a2a", null, 0.7)} r={[0, 0, x < 0 ? 0.5 : -0.5]} />)}
    {[1.74, 1.62, 1.5, 1.38, 1.26].map((y) => <Sp key={y} r={0.022} p={[0, y, 0.165]} m={gold} />)}
    {[-0.28, 0.28].map((x) => <Bx key={x} g={[0.14, 0.03, 0.2]} p={[x, 1.92, 0.0]} m={gold} r={[0, 0, x < 0 ? 0.3 : -0.3]} />)}
    <Bx g={[0.1, 0.12, 0.012]} p={[0.17, 1.55, 0.168]} m={mat("#e8e0d0", null, 0.7)} />
    <mesh position={[0, 1.1, 0]} scale={[1, 1, 0.55]}><cylinderGeometry args={[0.31, 0.31, 0.06, 28]} /><meshStandardMaterial color="#2a1c10" roughness={0.5} /></mesh>
    <Bx g={[0.07, 0.07, 0.02]} p={[0, 1.1, 0.176]} m={gold} />
  </group>);
};
export const OfficerCap: React.FC<{ p: V3; r?: number }> = ({ p, r = 0 }) => (
  <group position={p} rotation={[0, r, 0]}>
    <Cy r={0.2} h={0.1} p={[0, 0.07, 0]} m={mat("#ffffff", sx6("tweed", 1, 1), 0.85, { color: "#1e2a44" })} s={28} />
    <Cy r={0.23} rb={0.2} h={0.05} p={[0, 0.14, 0]} m={mat("#1e2a44", null, 0.8)} s={28} />
    <Cy r={0.2} h={0.03} p={[0, 0.03, 0]} m={mat("#e0b848", null, 0.3, { metalness: 0.8 })} s={28} />
    <Bx g={[0.22, 0.012, 0.14]} p={[0, 0.02, 0.2]} m={mat("#0e1220", null, 0.35, { metalness: 0.2 })} />
    <Sp r={0.028} p={[0, 0.075, 0.205]} m={mat("#e0b848", null, 0.25, { metalness: 0.9 })} />
  </group>
);
export const PocketLitter: React.FC<{ p: V3 }> = ({ p }) => {
  const paperM = (tex: string) => <meshStandardMaterial map={sx6(tex)} roughness={0.85} />;
  return (<group position={p}>
    {/* love letter, folded corner */}
    <mesh position={[-0.55, 0.004, 0.1]} rotation={[-PI / 2, 0, 0.18]}><planeGeometry args={[0.55, 0.75]} />{paperM("loveLetter")}</mesh>
    <mesh position={[-0.52, 0.007, 0.34]} rotation={[-PI / 2, 0, -0.1]}><planeGeometry args={[0.4, 0.55]} />{paperM("loveLetter")}</mesh>
    {/* photo of Pam in a white-edged print */}
    <group position={[0.1, 0.01, 0.02]} rotation={[0, -0.12, 0]}><Bx g={[0.4, 0.012, 0.5]} p={[0, 0, 0]} m={mat("#f0e8d4", null, 0.7)} /><mesh position={[0, 0.0075, 0]} rotation={[-PI / 2, 0, 0]}><planeGeometry args={[0.37, 0.47]} />{paperM("pamPhoto")}</mesh></group>
    {/* receipt */}
    <mesh position={[0.62, 0.005, -0.12]} rotation={[-PI / 2, 0, 0.3]}><planeGeometry args={[0.36, 0.5]} />{paperM("receipt")}</mesh>
    {/* theatre ticket stubs */}
    <mesh position={[0.35, 0.012, 0.42]} rotation={[-PI / 2, 0, 0.5]}><planeGeometry args={[0.3, 0.143]} />{paperM("ticket")}</mesh>
    <mesh position={[0.5, 0.016, 0.5]} rotation={[-PI / 2, 0, -0.25]}><planeGeometry args={[0.3, 0.143]} />{paperM("ticket")}</mesh>
    {/* ring box with a diamond ring standing in the cushion slot */}
    <group position={[-0.2, 0.0, -0.38]} rotation={[0, 0.4, 0]}>
      <Bx g={[0.22, 0.07, 0.22]} p={[0, 0.035, 0]} m={mat("#6a0e1c", null, 0.95)} />
      <Bx g={[0.2, 0.03, 0.2]} p={[0, 0.085, 0]} m={mat("#a01830", null, 0.98)} />
      <Bx g={[0.2, 0.008, 0.012]} p={[0, 0.102, 0]} m={mat("#2a0610", null, 1)} />
      <Bx g={[0.225, 0.025, 0.12]} p={[0, 0.17, -0.14]} m={mat("#6a0e1c", null, 0.9)} r={[-1.2, 0, 0]} />
      <Bx g={[0.2, 0.01, 0.1]} p={[0, 0.165, -0.125]} m={mat("#e8dcc0", null, 0.9)} r={[-1.2, 0, 0]} />
      <mesh position={[0, 0.15, 0]}><torusGeometry args={[0.045, 0.011, 12, 30]} /><meshStandardMaterial color="#f0d070" metalness={0.95} roughness={0.18} /></mesh>
      <mesh position={[0, 0.215, 0]}><octahedronGeometry args={[0.03, 0]} /><meshPhysicalMaterial color="#ffffff" metalness={0.1} roughness={0.02} emissive="#cfe8ff" emissiveIntensity={0.7} /></mesh>
      <Glow p={[0, 0.22, 0.02]} s={0.25} c="#dff0ff" o={0.6} />
    </group>
    {/* cigarettes, matches, pencil stub, keys */}
    <Bx g={[0.2, 0.03, 0.12]} p={[0.9, 0.016, 0.3]} m={mat("#2a5a3a", null, 0.6)} r={[0, 0.6, 0]} />
    <Bx g={[0.1, 0.025, 0.06]} p={[0.85, 0.014, 0.05]} m={mat("#c8a850", null, 0.6)} r={[0, -0.3, 0]} />
    <Cy r={0.012} h={0.16} p={[-0.9, 0.012, -0.3]} m={mat("#c87a30", null, 0.5)} rot={[0, 0, PI / 2]} s={8} />
    <group position={[-0.9, 0.0, 0.5]} rotation={[0, 0.7, 0]}><mesh position={[0, 0.012, 0]} rotation={[-PI / 2, 0, 0]}><torusGeometry args={[0.04, 0.007, 8, 18]} /><meshStandardMaterial color="#b8bcc4" metalness={0.9} roughness={0.3} /></mesh><Bx g={[0.1, 0.012, 0.03]} p={[0.09, 0.012, 0]} m={mat("#c8a050", null, 0.3, { metalness: 0.9 })} /><Bx g={[0.08, 0.012, 0.025]} p={[0.07, 0.012, 0.05]} m={mat("#b8bcc4", null, 0.3, { metalness: 0.9 })} /></group>
    {/* naval and military club bill */}
    <mesh position={[0.05, 0.006, -0.46]} rotation={[-PI / 2, 0, 0.08]}><planeGeometry args={[0.34, 0.2]} /><meshStandardMaterial color="#e6dcc0" roughness={0.9} /></mesh>
  </group>);
};

/** a big writing table (3.4 x 1.8 m) so every prop on it really rests on a surface */
export const BigTable: React.FC = () => {
  const top = surf("dark_wood", 3, 1.5, "#ffffff", 0.45);
  return (<group>
    <mesh position={[0, 0.9, 0]} castShadow receiveShadow><boxGeometry args={[3.4, 0.1, 1.8]} /><primitive object={top} attach="material" /></mesh>
    <Bx g={[3.5, 0.025, 1.9]} p={[0, 0.84, 0]} m={mat("#1a120a", null, 0.5)} />
    <Bx g={[3.1, 0.22, 1.5]} p={[0, 0.72, 0]} m={mat("#3a2412", null, 0.55)} />
    {[-1.1, 0, 1.1].map((x) => <group key={x}><Bx g={[0.9, 0.17, 0.03]} p={[x, 0.72, 0.77]} m={surf("dark_wood", 0.5, 0.3, "#c8b0a0", 0.5)} /><Bx g={[0.2, 0.025, 0.03]} p={[x, 0.72, 0.8]} m={mat("#c8a850", null, 0.3, { metalness: 0.9 })} /></group>)}
    {[[-1.55, -0.78], [1.55, -0.78], [-1.55, 0.78], [1.55, 0.78]].map(([x, z], i) => <group key={i}><Bx g={[0.16, 0.84, 0.16]} p={[x, 0.42, z]} m={mat("#3a2412", null, 0.5)} /><Bx g={[0.2, 0.06, 0.2]} p={[x, 0.03, z]} m={mat("#c8a850", null, 0.3, { metalness: 0.8 })} /></group>)}
  </group>);
};

/* ============================================================ rooms */
export type RoomKind = "london" | "berlin" | "archive";
const WALL: Record<RoomKind, { wall: string; trim: string; floor: string; lamp: string; tex: string }> = {
  london: { wall: "#c4c4a8", trim: "#2a4a3a", floor: "wood_floor", lamp: "#ffd9a0", tex: "painted_plaster_wall" },
  berlin: { wall: "#8a98a2", trim: "#3a3f46", floor: "wood_floor_worn", lamp: "#e8eeff", tex: "painted_plaster_wall" },
  archive: { wall: "#b8b4a8", trim: "#4a4a44", floor: "concrete_floor_worn_001", lamp: "#fff0d0", tex: "grey_plaster" },
};
export const Room: React.FC<{ kind: RoomKind; t: number; chart?: boolean; desk?: boolean }> = ({ kind, t, chart = true, desk = true }) => {
  const C = WALL[kind]; const W = 12, D = 11, Hh = 4.2;
  const wallM = surf(C.tex, 4, 1.6, C.wall, 0.9); const woodM = surf("dark_wood", 3, 1, "#ffffff", 0.55);
  return (
    <group>
      <mesh rotation={[-PI / 2, 0, 0]} position={[0, 0, -1]} receiveShadow><planeGeometry args={[W, D]} />{(() => { const m = surf(C.floor, 5, 4.5, "#ffffff", 0.6); return <primitive object={m} attach="material" />; })()}</mesh>
      <mesh position={[0, Hh / 2, -6.5]} receiveShadow><planeGeometry args={[W, Hh]} /><primitive object={wallM} attach="material" /></mesh>
      <mesh position={[-W / 2, Hh / 2, -1]} rotation={[0, PI / 2, 0]} receiveShadow><planeGeometry args={[D, Hh]} /><primitive object={surf(C.tex, 4, 1.6, C.wall, 0.9)} attach="material" /></mesh>
      <mesh position={[W / 2, Hh / 2, -1]} rotation={[0, -PI / 2, 0]} receiveShadow><planeGeometry args={[D, Hh]} /><primitive object={surf(C.tex, 4, 1.6, C.wall, 0.9)} attach="material" /></mesh>
      <mesh position={[0, Hh, -1]} rotation={[PI / 2, 0, 0]}><planeGeometry args={[W, D]} /><meshStandardMaterial color="#e8e0cc" roughness={0.95} /></mesh>
      {/* wainscot: dark panelling with a cap rail, and a skirting board */}
      <mesh position={[0, 0.7, -6.46]}><boxGeometry args={[W, 1.4, 0.06]} /><primitive object={woodM} attach="material" /></mesh>
      <Bx g={[W, 0.08, 0.12]} p={[0, 1.42, -6.45]} m={mat("#1a120a", null, 0.4)} /><Bx g={[W, 0.14, 0.1]} p={[0, 0.07, -6.44]} m={mat("#1a120a", null, 0.5)} />
      {[-W / 2 + 0.04, W / 2 - 0.04].map((x, i) => <mesh key={i} position={[x, 0.7, -1]} rotation={[0, i ? -PI / 2 : PI / 2, 0]}><boxGeometry args={[D, 1.4, 0.06]} /><primitive object={woodM} attach="material" /></mesh>)}
      {/* ceiling beams and crown moulding */}
      {[-4.5, -1.5, 1.5, 4.5].map((x) => <Bx key={x} g={[0.4, 0.35, D]} p={[x, Hh - 0.18, -1]} m={mat("#ffffff", sx6("tweed", 1, 1), 0.8, { color: "#3a2a1a" })} />)}
      <Bx g={[W, 0.16, 0.16]} p={[0, Hh - 0.08, -6.42]} m={mat("#d8ccae", null, 0.8)} />
      {/* blackout window on the left wall: moon-blue glass, mullions, half-drawn curtain */}
      <group position={[-W / 2 + 0.06, 2.4, -3.2]} rotation={[0, PI / 2, 0]}>
        <mesh><planeGeometry args={[1.8, 2.3]} /><meshBasicMaterial color={kind === "archive" ? "#cfe0f0" : "#2a3c66"} /></mesh>
        <Bx g={[1.95, 0.1, 0.12]} p={[0, 1.2, 0.04]} m={mat("#e8e0cc", null, 0.6)} /><Bx g={[1.95, 0.1, 0.12]} p={[0, -1.2, 0.04]} m={mat("#e8e0cc", null, 0.6)} />
        <Bx g={[0.1, 2.4, 0.12]} p={[-0.95, 0, 0.04]} m={mat("#e8e0cc", null, 0.6)} /><Bx g={[0.1, 2.4, 0.12]} p={[0.95, 0, 0.04]} m={mat("#e8e0cc", null, 0.6)} /><Bx g={[0.06, 2.3, 0.1]} p={[0, 0, 0.04]} m={mat("#e8e0cc", null, 0.6)} /><Bx g={[1.8, 0.06, 0.1]} p={[0, 0, 0.04]} m={mat("#e8e0cc", null, 0.6)} />
        {[-0.75, -0.5, -0.25, 0].map((x, i) => <mesh key={i} position={[x - 0.05, 0.0, 0.12 + (i % 2) * 0.03]}><boxGeometry args={[0.24, 2.5, 0.05]} /><meshStandardMaterial color={["#1a1a22", "#22222c", "#16161e", "#1e1e28"][i]} roughness={0.95} /></mesh>)}
        <Bx g={[2.2, 0.06, 0.1]} p={[0, 1.3, 0.14]} m={mat("#b8923a", null, 0.3, { metalness: 0.8 })} />
        <pointLight color="#6a8ad0" intensity={14} distance={9} decay={1.6} position={[0.8, 0, 1.5]} />
      </group>
      {/* the big chart on the back wall in a heavy frame, with a lamp over it */}
      {chart ? <group position={[1.6, 2.55, -6.38]}>
        <Bx g={[4.5, 1.78, 0.1]} p={[0, 0, 0]} m={mat("#1a120a", null, 0.45)} />
        <mesh position={[0, 0, 0.06]}><planeGeometry args={[4.2, 1.45]} /><meshStandardMaterial map={sx6("medChart")} color="#b8b0a0" roughness={0.9} /></mesh>
        {kind === "berlin" ? <>{[[22.2, 39.3], [9, 40.1]].map(([lo, la], i) => { const [x, z] = chartXZ(lo, la, 4.2); return <Sp key={i} r={0.06} p={[x, -z, 0.12]} m={mat("#d03030", null, 0.3, { emissive: "#d03030", emissiveIntensity: 0.6 })} />; })}</> : null}
      </group> : null}
      {/* furniture: bookcase, grandfather clock, file cabinets, frames, rug */}
      <Ph id="wooden_bookshelf_worn" p={[-4.6, 0, -5.8]} h={2.5} r={0} />
      <Ph id="vintage_grandfather_clock_01" p={[5.2, 0, -5.9]} h={2.7} r={0} />
      <Ph id="drawer_cabinet" p={[-2.4, 0, -6.05]} h={1.3} r={0} />
      <Ph id="hanging_picture_frame_01" p={[-2.4, 2.3, -6.4]} h={0.8} r={0} /><Ph id="hanging_picture_frame_02" p={[4.2, 2.4, -6.4]} h={0.9} r={0} /><Ph id="wall_clock" p={[-1.0, 3.45, -6.4]} h={0.7} r={0} />
      <Ph id="metal_trash_can" p={[3.4, 0, -5.6]} h={0.55} /><Ph id="potted_plant_02" p={[-5.6, 0, -2.2]} h={1.3} />
      <mesh rotation={[-PI / 2, 0, 0.0]} position={[0, 0.012, -2.4]}><planeGeometry args={[5.2, 3.4]} /><meshStandardMaterial map={sx6("rugWeave")} color="#a89888" roughness={0.95} /></mesh>
      {kind === "archive" ? <>{[-3.4, 3.8].map((x) => <group key={x}><Ph id="steel_frame_shelves_02" p={[x, 0, -5.7]} h={2.4} r={0} />{[0, 1, 2].map((k) => <Ph key={k} id="cardboard_box_01" p={[x - 0.5 + k * 0.5, 0.45 + (k % 2) * 0.8, -5.7]} h={0.35} r={k * 0.4} />)}</group>)}</> : null}
      {desk ? <group position={[0, 0, -3.4]}>
        <BigTable />
        <Ph id="desk_lamp_arm_01" p={[1.1, 0.95, -0.2]} h={0.55} r={-0.6} emissive={0.6} />
        <Ph id="binder_notebook" p={[-1.0, 0.95, 0.1]} h={0.06} r={0.4} /><Ph id="vintage_oil_lamp" p={[-1.5, 0.95, -0.2]} h={0.32} />
        <Ph id="WoodenChair_01" p={[0.2, 0, -1.4]} h={1.0} r={0.15} />
      </group> : null}
      {desk ? <Ph id="hanging_industrial_lamp" p={[0, 3.55, -2.6]} h={0.9} emissive={1.2} /> : null}
      <hemisphereLight args={[kind === "berlin" ? "#c8d4e0" : "#ffe9c8", "#5a4a38", 0.3]} />
      <pointLight color={C.lamp} intensity={26} distance={16} decay={1.6} position={[0, 3.2, -2.4]} />
      <pointLight color={C.lamp} intensity={9} distance={10} decay={1.7} position={[1.6, 2.2, -4.8]} />
      <Glow p={[0, 3.2, -2.6]} s={3.2} c={C.lamp} o={0.35} />
    </group>
  );
};

/* ============================================================ sea, sky, submarine */
/** moving water: a displaced grid with travelling swells, white crests, a scrolling ripple texture; calmer toward the beach */
export const Sea: React.FC<{ t: number; y?: number; w?: number; d?: number; zc?: number; tint?: string; amp?: number; shore?: boolean }> = ({ t, y = -0.03, w = 150, d = 120, zc = 70, tint = "#7aa4be", amp = 0.16, shore = true }) => {
  const NX = 150, NZ = 110;
  const { geo, ox, oz } = React.useMemo(() => { const g = new THREE.PlaneGeometry(w, d, NX, NZ); g.rotateX(-PI / 2); const pos = g.attributes.position; const ox = new Float32Array(pos.count), oz = new Float32Array(pos.count); for (let i = 0; i < pos.count; i++) { ox[i] = pos.getX(i); oz[i] = pos.getZ(i); } g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(pos.count * 3), 3)); return { geo: g, ox, oz }; }, [w, d]);
  const pos = geo.attributes.position as THREE.BufferAttribute; const col = geo.attributes.color as THREE.BufferAttribute;
  const base = React.useMemo(() => new THREE.Color(tint), [tint]);
  for (let i = 0; i < pos.count; i++) {
    const x = ox[i], zl = oz[i]; const wz = zl + zc; const k = shore ? Math.min(1, Math.max(0.0, (wz - 4.5) / 14)) : 1;
    const h = amp * k * (Math.sin(x * 0.32 + wz * 0.14 + t * 1.25) + 0.62 * Math.sin(wz * 0.55 - t * 1.05 + x * 0.21) + 0.38 * Math.sin((x + wz) * 0.95 + t * 2.1) + 0.25 * Math.sin(x * 1.7 - wz * 1.3 + t * 2.9));
    pos.setY(i, h); const crest = Math.max(0, h / (amp * 1.7) - 0.45) * 2.0; const c = Math.min(1, crest);
    col.setXYZ(i, base.r + (1 - base.r) * c * 0.9, base.g + (1 - base.g) * c * 0.9, base.b + (1 - base.b) * c * 0.9);
  }
  pos.needsUpdate = true; col.needsUpdate = true; geo.computeVertexNormals();
  const tx = React.useMemo(() => { const x = sx6("seaWaves", 40, 30).clone(); x.wrapS = x.wrapT = THREE.RepeatWrapping; return x; }, []);
  tx.repeat.set(40, 30); tx.offset.set(t * 0.015, t * 0.01);
  return (
    <group>
      <mesh geometry={geo} position={[0, y, zc]} receiveShadow><meshStandardMaterial vertexColors map={tx} roughness={0.2} metalness={0.2} envMapIntensity={0.9} /></mesh>
      <mesh rotation={[-PI / 2, 0, 0]} position={[0, y - 0.15, zc + d / 2 + 600]}><planeGeometry args={[3000, 1200]} /><meshStandardMaterial color={tint} roughness={0.35} metalness={0.1} /></mesh>
      <mesh rotation={[-PI / 2, 0, 0]} position={[0, y - 0.15, zc - d / 2 - 600]}><planeGeometry args={[3000, 1200]} /><meshStandardMaterial color={tint} roughness={0.35} metalness={0.1} /></mesh>
      <mesh rotation={[-PI / 2, 0, 0]} position={[w / 2 + 700, y - 0.15, zc]}><planeGeometry args={[1400, 3000]} /><meshStandardMaterial color={tint} roughness={0.35} metalness={0.1} /></mesh>
      <mesh rotation={[-PI / 2, 0, 0]} position={[-w / 2 - 700, y - 0.15, zc]}><planeGeometry args={[1400, 3000]} /><meshStandardMaterial color={tint} roughness={0.35} metalness={0.1} /></mesh>
    </group>
  );
};
/** dawn sky dome with streaky clouds, a sun disc on the horizon and a gold haze band */
export const SkyDome: React.FC<{ sun?: V3 }> = ({ sun = [0, 11, 760] }) => (
  <group>
    <mesh><sphereGeometry args={[900, 40, 24]} /><meshBasicMaterial map={sx6("dawnSky", 1, 1)} side={THREE.BackSide} fog={false} depthWrite={false} /></mesh>
    <Sp r={22} p={sun} m={mat("#fff4d0", null, 0.3, { emissive: "#fff0c0", emissiveIntensity: 2.5, fog: false })} />
    <Glow p={sun} s={260} c="#ffc890" o={0.55} /><Glow p={sun} s={90} c="#fff2d0" o={0.7} />
  </group>
);
/** real crisp stars: thousands of round points in three sizes, plus a faint milky way and nebulae */
export const StarSky: React.FC<{ t?: number }> = ({ t = 0 }) => {
  const layers = React.useMemo(() => [0, 1, 2].map((L) => { const n = [4200, 1100, 160][L]; const r = rnd(200 + L); const pos = new Float32Array(n * 3), col = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const a = r() * 6.283, b = Math.acos(1 - 2 * r()); const R = 800; pos[i * 3] = R * Math.sin(b) * Math.cos(a); pos[i * 3 + 1] = Math.abs(R * Math.cos(b)) * 0.9 + 20; pos[i * 3 + 2] = R * Math.sin(b) * Math.sin(a); const k = r(); const c = k < 0.6 ? [1, 1, 1] : k < 0.8 ? [0.7, 0.8, 1] : k < 0.93 ? [1, 0.85, 0.7] : [1, 0.7, 0.7]; const br = 0.55 + 0.45 * r(); col[i * 3] = c[0] * br; col[i * 3 + 1] = c[1] * br; col[i * 3 + 2] = c[2] * br; } const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.BufferAttribute(col, 3)); return g; }), []);
  const dot = sx6("starDot");
  return (
    <group>
      <mesh rotation={[0, 0.5, 0]}><sphereGeometry args={[850, 40, 24]} /><meshBasicMaterial map={sx6("nebulaSky")} side={THREE.BackSide} fog={false} depthWrite={false} /></mesh>
      {layers.map((g, i) => <points key={i} geometry={g}><pointsMaterial map={dot} size={[2.6, 4.4, 8][i] * (1 + 0.08 * Math.sin(t * 2 + i))} sizeAttenuation={false} vertexColors transparent depthWrite={false} fog={false} alphaTest={0.02} /></points>)}
    </group>
  );
};
/** rolling scrubby hills with vertex colours (olive, tan, rock), flat near the beach so nothing floats */
const hillH = (x: number, z: number) => { const k = Math.min(1, Math.max(0, (-z - 62) / 70)); const k2 = k * k * (3 - 2 * k); return k2 * (7 + 9 * (0.5 + 0.5 * Math.sin(x * 0.045 + 1.3) * Math.cos(z * 0.07)) + 3 * Math.sin(x * 0.13 + z * 0.09)); };
export const Hills: React.FC = () => {
  const geo = React.useMemo(() => { const g = new THREE.PlaneGeometry(420, 150, 160, 60); g.rotateX(-PI / 2); const p = g.attributes.position; const col: number[] = []; const r = rnd(7); for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i) - 100; const h = hillH(x, z); p.setY(i, h); p.setZ(i, z); const n = 0.5 + 0.5 * Math.sin(x * 0.4) * Math.cos(z * 0.35); const c = new THREE.Color().setRGB(0.52 + 0.18 * n + h * 0.004, 0.5 + 0.12 * n, 0.3 + 0.08 * n - h * 0.004); const rock = Math.max(0, h - 10) * 0.05; c.lerp(new THREE.Color("#a89a82"), Math.min(0.6, rock)); c.multiplyScalar(0.9 + r() * 0.1); col.push(c.r, c.g, c.b); } g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); return g; }, []);
  return <mesh geometry={geo} receiveShadow><meshStandardMaterial vertexColors roughness={0.98} map={sx6("sandFine", 30, 10)} /></mesh>;
};
export const Submarine: React.FC<{ p: V3; r?: number; t: number }> = ({ p, r = 0, t }) => {
  const prof = React.useMemo(() => { const pts: THREE.Vector2[] = []; const L = 22; for (let i = 0; i <= 40; i++) { const u = i / 40; const rad = u < 0.18 ? 0.04 + Math.sqrt(u / 0.18) * 1.5 : u > 0.88 ? 0.04 + Math.sqrt((1 - u) / 0.12) * 1.5 : 1.5; pts.push(new THREE.Vector2(rad, -L / 2 + u * L)); } return pts; }, []);
  const hull = mat("#ffffff", sx6("subHull", 6, 2), 0.55, { metalness: 0.4, color: "#9aa6b2" });
  const bob = Math.sin(t * 0.7) * 0.05; const rail = mat("#8a929c", null, 0.4, { metalness: 0.8 });
  return (
    <group position={[p[0], p[1] + bob, p[2]]} rotation={[0, r, Math.sin(t * 0.5) * 0.012]}>
      <mesh rotation={[0, 0, PI / 2]} scale={[1, 1, 1]} castShadow receiveShadow position={[0, 0.2, 0]}><latheGeometry args={[prof, 40]} /><primitive object={hull} attach="material" /></mesh>
      <Bx g={[19, 0.12, 2.9]} p={[0, 1.5, 0]} m={surf("weathered_planks", 8, 1, "#9a8a70", 0.8)} />
      {/* conning tower with windows and hatch */}
      <group position={[0.5, 1.6, 0]}>
        <Bx g={[4.2, 1.8, 1.4]} p={[0, 0.9, 0]} m={hull} /><Bx g={[3.6, 0.12, 1.5]} p={[-0.1, 1.9, 0]} m={mat("#3a424c", null, 0.5, { metalness: 0.6 })} />
        {[-1.4, -0.6, 0.2].map((x, i) => <mesh key={i} position={[x, 1.1, 0.71]}><planeGeometry args={[0.45, 0.35]} /><meshStandardMaterial color="#10161e" roughness={0.1} metalness={0.8} /></mesh>)}
        <Cy r={0.07} h={2.8} p={[0.8, 3.1, 0.2]} m={rail} s={10} /><Cy r={0.07} h={2.4} p={[1.3, 2.9, -0.25]} m={rail} s={10} /><Bx g={[0.3, 0.12, 0.22]} p={[0.8, 4.5, 0.2]} m={mat("#2a2e34", null, 0.4)} />
        <Cy r={0.03} h={2.6} p={[-1.6, 3.2, 0]} m={mat("#c8ccd4", null, 0.3, { metalness: 0.9 })} s={8} />
        <mesh position={[-1.6, 4.0, 0.2]}><planeGeometry args={[0.7, 0.45]} /><meshStandardMaterial color="#ffffff" side={THREE.DoubleSide} roughness={0.9} /></mesh>
      </group>
      {/* deck gun */}
      <group position={[-5.2, 1.7, 0]}><Cy r={0.32} h={0.4} p={[0, 0.2, 0]} m={mat("#3a424c", null, 0.4, { metalness: 0.7 })} s={14} /><Cy r={0.1} h={1.9} p={[-0.9, 0.55, 0]} m={mat("#2a3038", null, 0.35, { metalness: 0.8 })} rot={[0, 0, PI / 2 - 0.18]} s={12} /></group>
      {/* railings */}
      {Array.from({ length: 12 }, (_, i) => <Cy key={i} r={0.025} h={0.7} p={[-8 + i * 1.5, 1.95, 1.4]} m={rail} s={6} />)}
      <Bx g={[17.6, 0.03, 0.03]} p={[0, 2.3, 1.4]} m={rail} /><Bx g={[17.6, 0.03, 0.03]} p={[0, 2.1, 1.4]} m={rail} />
      {/* wash and foam around the waterline */}
      <mesh rotation={[-PI / 2, 0, 0]} position={[0, 0.05, 0]}><planeGeometry args={[25, 6]} /><meshBasicMaterial map={sx6("foam", 3, 1)} transparent opacity={0.65} depthWrite={false} /></mesh>
    </group>
  );
};

/* ============================================================ the Spanish beach at dawn */
export const HuelvaBeach: React.FC<{ t: number; floating?: boolean }> = ({ t, floating = true }) => {
  const r = rnd(4);
  const houses = React.useMemo(() => Array.from({ length: 36 }, (_, i) => { const x = -50 + (i % 18) * 5.6 + r() * 2, z = -78 - Math.floor(i / 18) * 8 - r() * 3; return { x, z, y: hillH(x, z - 0), w: 3 + r() * 2.5, h: 2.6 + r() * 2.5, d: 3 + r() * 2 }; }), []);
  const roofM = mat("#ffffff", sx6("roofTile", 2, 2), 0.8); const wallM = mat("#ffffff", sx6("whitewash", 1, 1), 0.9);
  const wob = Math.sin(t * 1.1) * 0.05;
  return (
    <group>
      <SkyDome />
      <Sea t={t} y={-0.04} w={170} d={120} zc={63} tint="#6f9ab8" />
      {/* sand: fine ripples, a darker wet band, foam that runs up and back down the shore, droplets of spray */}
      <mesh rotation={[-PI / 2, 0, 0]} position={[0, 0, -30]} receiveShadow><planeGeometry args={[260, 70]} /><meshStandardMaterial map={sx6("sandFine", 12, 4)} bumpMap={sx6("sandFine", 12, 4)} bumpScale={0.8} roughness={0.95} /></mesh>
      <mesh rotation={[-PI / 2, 0, 0]} position={[0, 0.012, 3.6]}><planeGeometry args={[260, 3.4]} /><meshStandardMaterial color="#8a7650" roughness={0.9} metalness={0} /></mesh>
      {[0, 1, 2, 3].map((i) => { const run = Math.sin(t * 0.8 + i * 1.6); return <mesh key={i} rotation={[-PI / 2, 0, 0]} position={[0, 0.02 + i * 0.002, 5.0 + run * 0.9 + i * 1.9]}><planeGeometry args={[260, 1.1 + 0.4 * Math.sin(t * 1.3 + i)]} /><meshBasicMaterial map={sx6("foam", 14, 1)} transparent opacity={0.85 - i * 0.16} depthWrite={false} /></mesh>; })}
      {/* hills and the white village with terracotta roofs and a bell tower, standing on the hill surface */}
      <Hills />
      {houses.map((h, i) => <group key={i} position={[h.x, h.y - 0.4, h.z]}><Bx g={[h.w, h.h, h.d]} p={[0, h.h / 2, 0]} m={wallM} /><mesh position={[0, h.h + 0.5, 0]} rotation={[0, 0, PI / 4]} scale={[1, 1, h.d / h.w]}><boxGeometry args={[h.w * 0.72, h.w * 0.72, h.w]} /><primitive object={roofM} attach="material" /></mesh><Bx g={[0.5, 0.8, 0.05]} p={[0.4, 0.9, h.d / 2 + 0.03]} m={mat("#3a5a7a", null, 0.6)} /><Bx g={[0.5, 0.6, 0.05]} p={[-0.7, 1.6, h.d / 2 + 0.03]} m={mat("#7a98b0", null, 0.2, { metalness: 0.4 })} /></group>)}
      <group position={[8, hillH(8, -80) - 0.4, -80]}><Bx g={[3, 12, 3]} p={[0, 6, 0]} m={wallM} /><Bx g={[2.2, 2.2, 2.2]} p={[0, 13, 0]} m={wallM} /><mesh position={[0, 15.4, 0]}><coneGeometry args={[1.8, 2.8, 4]} /><primitive object={roofM} attach="material" /></mesh><Bx g={[0.8, 1.2, 0.1]} p={[0, 13, 1.15]} m={mat("#1a1612", null, 0.8)} /></group>
      {Array.from({ length: 34 }, (_, i) => { const x = -70 + i * 4.2 + r() * 2, z = -64 - r() * 40; return <Tree key={`p${i}`} name={["PineTree_1", "PineTree_2", "PineTree_3"][i % 3]} h={6 + r() * 5} p={[x, hillH(x, z) - 0.3, z]} ry={r() * 6} tint={["#6a8a4a", "#5a7a40", "#7a9a52"][i % 3]} />; })}
      {/* beach life: dune grass, bushes, rocks, pebbles, driftwood, a few shells */}
      {Array.from({ length: 70 }, (_, i) => <Tree key={`g${i}`} name="Grass_Large" h={0.7 + r() * 0.8} p={[-40 + r() * 80, 0, -14 - r() * 22]} ry={r() * 6} tint={["#a8b86a", "#8aa05a", "#c8c47a", "#9ab060"][i % 4]} />)}
      {Array.from({ length: 22 }, (_, i) => <Tree key={`b${i}`} name="Bush_Large" h={0.9 + r() * 1.0} p={[-40 + r() * 80, 0, -18 - r() * 26]} ry={r() * 6} tint={["#7a9a4a", "#6a8a44", "#8aa858", "#9aa860"][i % 4]} />)}
      {Array.from({ length: 12 }, (_, i) => <Tree key={`f${i}`} name={["Flower_3_Clump", "Flower_4_Clump"][i % 2]} h={0.35} p={[-30 + r() * 60, 0, -12 - r() * 14]} ry={r() * 6} tint={["#f0d060", "#e0709a", "#f2f2f2"][i % 3]} />)}
      {Array.from({ length: 14 }, (_, i) => <Tree key={`r${i}`} name={["Rock_1", "Rock_2", "Rock_3"][i % 3]} h={0.25 + r() * 0.9} p={[-26 + r() * 52, 0, -4 - r() * 18]} ry={r() * 6} tint="#c8bca8" />)}
      {Array.from({ length: 60 }, (_, i) => <Tree key={`s${i}`} name={["Rock_1", "Rock_2", "Rock_3"][i % 3]} h={0.05 + r() * 0.1} p={[-14 + r() * 28, 0, 0.5 + r() * 3]} ry={r() * 6} tint="#d8cdb8" />)}
      {[[-8, 1.5, 0.3], [11, 2.5, -0.4], [-17, 3.0, 0.7]].map(([x, z, a], i) => <Cy key={i} r={0.07 + i * 0.015} h={1.6 + i * 0.5} p={[x, 0.1, z]} m={surf("weathered_brown_planks", 1, 2, "#c8c0b0", 0.9)} rot={[0.1, a, PI / 2 - 0.08]} s={9} />)}
      {/* a small wooden rowing boat pulled up on the sand, with nets, oars and a lantern */}
      <group position={[8.5, 0, 0.8]} rotation={[0, -0.5, 0.04]}>
        <mesh position={[0, 0.55, 0]} scale={[2.6, 0.9, 1.05]} castShadow><sphereGeometry args={[1, 28, 14, 0, PI * 2, PI / 2, PI / 2]} /><meshStandardMaterial map={sx6("whitewash", 1, 1)} color="#4a7a9a" roughness={0.6} side={THREE.DoubleSide} /></mesh>
        <mesh position={[0, 0.55, 0]} rotation={[PI / 2, 0, 0]} scale={[2.62, 1.07, 1]}><torusGeometry args={[1, 0.04, 8, 36]} /><meshStandardMaterial color="#3a2616" roughness={0.6} /></mesh>
        {[-0.8, 0, 0.8].map((x) => <Bx key={x} g={[0.18, 0.06, 1.8]} p={[x, 0.6, 0]} m={surf("weathered_brown_planks", 1, 1, "#ffffff", 0.7)} />)}
        <Cy r={0.04} h={2.6} p={[0.4, 0.68, 0.6]} m={mat("#a07a4a", null, 0.6)} rot={[0.2, 0.3, PI / 2]} s={8} /><Bx g={[0.5, 0.03, 0.18]} p={[1.5, 0.76, 0.9]} m={mat("#a07a4a", null, 0.6)} />
        <mesh position={[-0.6, 0.66, -0.2]} scale={[0.5, 0.25, 0.4]}><sphereGeometry args={[1, 12, 8]} /><meshStandardMaterial color="#8a7a4a" roughness={1} /></mesh>
        <mesh position={[0, 0.02, 0]} rotation={[-PI / 2, 0, 0]}><planeGeometry args={[7, 3]} /><meshBasicMaterial color="#000" transparent opacity={0.18} depthWrite={false} /></mesh>
      </group>
      {/* the briefcase washed up in the foam, chain trailing, small splashes and ripples around it */}
      {floating ? <group position={[-0.6, 0.03, 4.4]} rotation={[0, 0.5, 0]}>
        <Briefcase p={[0, 0, 0]} r={[0, 0, 0.03]} s={1.1} chain={1} />
        {[0, 1, 2].map((i) => { const ph = (t * 0.9 + i * 0.33) % 1; return <mesh key={i} rotation={[-PI / 2, 0, 0]} position={[0.2, 0.012, 0.1]} scale={0.5 + ph * 1.6}><ringGeometry args={[0.45, 0.5, 40]} /><meshBasicMaterial color="#ffffff" transparent opacity={0.5 * (1 - ph)} depthWrite={false} /></mesh>; })}
        {Array.from({ length: 12 }, (_, i) => { const ph = (t * 0.8 + i * 0.173) % 1; const a = i * 0.9; return <mesh key={`d${i}`} position={[Math.cos(a) * (0.3 + ph * 0.5), 0.04 + Math.sin(ph * PI) * 0.35, Math.sin(a) * (0.3 + ph * 0.5)]} scale={[1, 1.4, 1]}><sphereGeometry args={[0.018, 8, 6]} /><meshBasicMaterial color="#eef8ff" transparent opacity={0.8 * (1 - ph)} depthWrite={false} /></mesh>; })}
      </group> : null}
      <directionalLight color="#ffd0a0" intensity={2.6} position={[10, 7, 40]} />
    </group>
  );
};

/* ============================================================ the cemetery at dusk */
export const Cemetery: React.FC<{ t: number; plate?: number }> = ({ t, plate = 0 }) => {
  const r = rnd(9);
  const stone = mat("#ffffff", sx6("granite", 1, 1), 0.55, { metalness: 0.05 });
  return (
    <group>
      <StarSky t={t} /><Cosmos sphere={false} r={300} giant={[-110, 120, -240]} giantR={22} moon={[100, 90, -250]} moonR={10} rot={0.4} />
      <mesh rotation={[-PI / 2, 0, 0]} position={[0, 0, -10]} receiveShadow><planeGeometry args={[160, 120]} /><meshStandardMaterial map={sx6("sandRipples", 40, 30)} color="#a89a78" roughness={1} /></mesh>
      {Array.from({ length: 70 }, (_, i) => <Tree key={`g${i}`} name="Grass_Large" h={0.5 + r() * 0.6} p={[-30 + r() * 60, 0, -26 + r() * 30]} ry={r() * 6} tint={["#7a9a5a", "#6a8a50", "#8aa060"][i % 3]} />)}
      {/* low whitewashed wall with a tiled cap, cypress-like pines, flowers */}
      <Bx g={[40, 1.6, 0.4]} p={[0, 0.8, -14]} m={mat("#ffffff", sx6("whitewash", 6, 1), 0.9)} /><Bx g={[40.4, 0.14, 0.7]} p={[0, 1.67, -14]} m={mat("#ffffff", sx6("roofTile", 12, 1), 0.8)} />
      {Array.from({ length: 12 }, (_, i) => <Tree key={`c${i}`} name={["PineTree_1", "PineTree_2"][i % 2]} h={6 + r() * 3} p={[-18 + i * 3.4 + r(), 0, -16 - r() * 2]} ry={r() * 6} tint="#2a4a30" />)}
      {Array.from({ length: 26 }, (_, i) => { const col = i % 6, row = Math.floor(i / 6); return <group key={i} position={[-9 + col * 3.6 + (r() - 0.5) * 0.3, 0, -8 + row * 3.1]} rotation={[0, (r() - 0.5) * 0.14, (r() - 0.5) * 0.04]}><Bx g={[0.9, 1.1, 0.16]} p={[0, 0.55, 0]} m={stone} /><Bx g={[1.1, 0.18, 0.4]} p={[0, 0.09, 0]} m={stone} /><Bx g={[0.9, 0.05, 1.8]} p={[0, 0.03, 0.9]} m={mat("#6a6a62", null, 0.9)} /></group>; })}
      {Array.from({ length: 16 }, (_, i) => <Tree key={`f${i}`} name={["Flower_3_Clump", "Flower_4_Clump"][i % 2]} h={0.45} p={[-8 + (i % 8) * 2.3, 0, -3 + Math.floor(i / 8) * 3.2]} ry={r() * 6} tint="#e0607a" />)}
      {/* the headstone in front: carved text on granite, a base, flowers and a candle; the brass plate fades in at the end */}
      <group position={[0, 0, 1.2]}>
        <Bx g={[1.9, 0.2, 0.9]} p={[0, 0.1, 0]} m={stone} /><Bx g={[1.5, 0.25, 0.7]} p={[0, 0.33, 0]} m={stone} />
        <mesh position={[0, 1.18, 0]} castShadow><boxGeometry args={[1.4, 1.6, 0.3]} /><meshStandardMaterial map={sx6("headstoneFace")} roughness={0.55} /></mesh>
        <mesh position={[0, 2.0, 0]} scale={[1, 0.28, 0.2]}><sphereGeometry args={[0.7, 24, 12]} /><primitive object={stone} attach="material" /></mesh>
        <mesh position={[0, 0.78, 0.17]}><planeGeometry args={[1.0, 0.31]} /><meshStandardMaterial map={sx6("namePlate")} metalness={0.7} roughness={0.35} transparent opacity={plate} emissive="#a07820" emissiveIntensity={0.25 * plate} /></mesh>
        <mesh position={[0, 0.02, 1.35]} scale={[1.3, 0.12, 0.55]} receiveShadow><sphereGeometry args={[1, 24, 10, 0, PI * 2, 0, PI / 2]} /><meshStandardMaterial map={sx6("sandFine", 2, 2)} color="#5a4a36" roughness={1} /></mesh>
        {Array.from({ length: 14 }, (_, i) => <Tree key={i} name={["Flower_3_Clump", "Flower_4_Clump"][i % 2]} h={0.3 + (i % 3) * 0.05} p={[-0.95 + (i % 7) * 0.32, 0.1, 1.15 + Math.floor(i / 7) * 0.4]} ry={i} tint={["#e8b84a", "#e0607a", "#f2f2f2"][i % 3]} />)}
        <Cy r={0.07} h={0.24} p={[0.95, 0.12, 0.7]} m={mat("#f0e8d0", null, 0.6)} s={14} /><Sp r={0.035} p={[0.95, 0.28, 0.7]} m={mat("#ffcf70", null, 0.3, { emissive: "#ffb040", emissiveIntensity: 2.4 })} /><Glow p={[0.95, 0.3, 0.7]} s={1.3} c="#ffb868" o={0.55 + 0.1 * Math.sin(t * 9)} />
        <pointLight color="#ffb868" intensity={4.5} distance={6} decay={1.8} position={[0.95, 0.5, 0.9]} />
      </group>
      <hemisphereLight args={["#5a6a9a", "#1a1e2a", 0.9]} /><directionalLight color="#a8bcf0" intensity={1.5} position={[-6, 9, 8]} />
    </group>
  );
};
