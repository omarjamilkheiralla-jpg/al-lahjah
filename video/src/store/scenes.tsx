import * as THREE from "three";
import React from "react";
import { Bx, Cy, Sp, Glow, Char, M, memo, rnd, Sky } from "../eiffel/kit";
import { tx } from "../eiffel/tex";
import { wt } from "./timeline";
import { facePerf } from "../full/face";

/** First-person from a car dashboard waiting at red lights; they turn green and nobody notices */
const Light: React.FC<{ p: [number, number, number]; green: number }> = ({ p, green }) => (
  <group position={p}>
    <Cy r={0.12} h={7} p={[0, -3.5, 0]} m={M("#2a2a30", null, 0.5)} s={8} />
    <Bx g={[0.8, 2.2, 0.6]} p={[0, 0, 0]} m={M("#1a1a1e", null, 0.5)} />
    {[0.65, 0, -0.65].map((y, i) => <Cy key={i} r={0.38} h={0.12} p={[0, y, 0.3]} m={M("#0e0e10", null, 0.5)} rot={[Math.PI / 2, 0, 0]} s={14} cast={false} />)}
    <Sp r={0.28} p={[0, 0.65, 0.36]} m={M(green < 0.5 ? "#ff3a30" : "#3a1010", null, 0.2, green < 0.5 ? "#ff2a20" : "#000", green < 0.5 ? 2.4 : 0)} />
    <Sp r={0.28} p={[0, 0, 0.36]} m={M("#4a3a10", null, 0.3)} />
    <Sp r={0.28} p={[0, -0.65, 0.36]} m={M(green >= 0.5 ? "#40ff70" : "#103a18", null, 0.2, green >= 0.5 ? "#30ff60" : "#000", green >= 0.5 ? 2.4 : 0)} />
    <Glow p={[0, green < 0.5 ? 0.65 : -0.65, 0.5]} s={3.6} c={green < 0.5 ? "#ff3a30" : "#40ff70"} o={0.85} />
  </group>
);
const Tree: React.FC<{ p: [number, number, number]; s?: number }> = ({ p, s = 1 }) => (
  <group position={p} scale={s}><Cy r={0.2} rb={0.3} h={3.4} p={[0, 1.7, 0]} m={M("#4a3a2a", null, 0.9)} s={8} />{[[0, 4.2, 0, 1.7], [1.0, 3.7, 0.4, 1.2], [-1.0, 3.8, -0.3, 1.2], [0.2, 5.0, 0.3, 1.1]].map(([x, y, z, r], i) => <Sp key={i} r={r} p={[x, y, z]} m={M(["#4a8a3a", "#5a9a44", "#3e7a30", "#6aa850"][i], null, 0.85)} />)}</group>
);
const Car: React.FC<{ p: [number, number, number]; c: string; tail?: boolean; ry?: number }> = ({ p, c, tail = true, ry = 0 }) => (
  <group position={p} rotation={[0, ry, 0]}>
    <Bx g={[1.9, 0.75, 4.2]} p={[0, 0.7, 0]} m={M(c, null, 0.25, undefined, 1, { metalness: 0.3 })} /><Bx g={[1.6, 0.6, 2.2]} p={[0, 1.3, 0.2]} m={M("#9ab4c8", null, 0.15)} />
    {[[-0.95, 1.4], [0.95, 1.4], [-0.95, -1.4], [0.95, -1.4]].map(([x, z], i) => <Cy key={i} r={0.38} h={0.28} p={[x, 0.38, z]} m={M("#16161a", null, 0.7)} rot={[0, 0, Math.PI / 2]} s={14} cast={false} />)}
    {tail ? [-0.65, 0.65].map((x) => <Bx key={x} g={[0.4, 0.2, 0.05]} p={[x, 0.85, 2.12]} m={M("#ff3a30", null, 0.3, "#ff2a20", 1.6)} cast={false} />) : null}
  </group>
);
export const RedLights: React.FC<{ t: number }> = ({ t }) => {
  const tg = wt(10, 14); const g = t > tg ? 1 : 0;
  const bld = React.useMemo(() => { const r = rnd(4); return Array.from({ length: 20 }, (_, i) => ({ x: (i % 2 ? 1 : -1) * (10 + r() * 2), z: -6 - Math.floor(i / 2) * 10, h: 9 + r() * 12, w: 8 + r() * 3 })); }, []);
  const lamps = [-1, 1].flatMap((sd) => [-14, -34, -54].map((z) => ({ sd, z })));
  const walkers = [0, 1, 2].map((i) => ({ x: -9 + ((t * (0.7 + i * 0.12) + i * 5) % 18), z: -19.3 + i * 0.7, look: ["pia", "max", "ned"][i] }));
  return (
    <group>
      <Sky p={[0, 0, 0]} r={220} />
      <fog attach="fog" args={["#d8a890", 36, 170]} /><color attach="background" args={["#d8a890"]} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -60]}><planeGeometry args={[16, 220]} /><meshStandardMaterial color="#3a3a42" roughness={0.85} /></mesh>
      {[-1, 1].map((sd) => <Bx key={sd} g={[5, 0.3, 220]} p={[sd * 10.5, 0.1, -60]} m={M("#9a968e", null, 0.9)} />)}
      {[-1, 1].map((sd) => <Bx key={`k${sd}`} g={[0.35, 0.34, 220]} p={[sd * 8, 0.13, -60]} m={M("#6a666e", null, 0.8)} cast={false} />)}
      {Array.from({ length: 12 }, (_, i) => <Bx key={i} g={[0.25, 0.02, 3]} p={[0, 0.02, -4 - i * 9]} m={M("#f2f2e8", null, 0.7)} cast={false} />)}
      {/* zebra crossing with pedestrians */}
      {Array.from({ length: 11 }, (_, i) => <Bx key={i} g={[1.0, 0.02, 3.2]} p={[-6.5 + i * 1.3, 0.025, -19.5]} m={M("#f4f4ec", null, 0.8)} cast={false} />)}
      {walkers.map((w, i) => <Char key={i} look={w.look} t={t} p={[w.x, 0.1, w.z]} cam={[0, 1.5, 3]} scale={0.9} tint="#ffd9b0" seed={70 + i} pose="walk" gait={0.9} amp={1} flip={false} shadow face={facePerf([{ t: 0, e: "neutral" }], t, 70 + i)} yawOverride={0} />)}
      {bld.map((b, i) => <mesh key={i} position={[b.x, b.h / 2, b.z]}><boxGeometry args={[b.w, b.h, 8]} /><meshStandardMaterial map={tx(["facade", "facade2", "facade3"][i % 3])} roughness={0.9} emissive="#ffd8a0" emissiveMap={tx(["facade", "facade2", "facade3"][i % 3])} emissiveIntensity={0.35} /></mesh>)}
      {[-1, 1].map((sd) => [-8, -18, -28, -40].map((z, i) => <group key={`${sd}${z}`} position={[sd * 8.4, 0, z]}><Bx g={[2.6, 0.12, 2.6]} p={[sd * -0.4, 3.2, 0]} m={M(i % 2 ? "#a8322e" : "#2c5a46", null, 0.8)} r={[0, 0, sd * 0.25]} cast={false} /></group>))}
      {[-8, -22, -36, -50].map((z, i) => <Tree key={z} p={[i % 2 ? 8.2 : -8.2, 0.2, z]} s={0.8 + (i % 3) * 0.1} />)}
      {lamps.map((l, i) => <group key={i} position={[l.sd * 8, 0, l.z]}><Cy r={0.1} rb={0.16} h={5.4} p={[0, 2.7, 0]} m={M("#1c1d22", null, 0.5)} s={8} /><Bx g={[1.4, 0.1, 0.1]} p={[-l.sd * 0.7, 5.4, 0]} m={M("#1c1d22", null, 0.5)} /><Bx g={[0.5, 0.2, 0.3]} p={[-l.sd * 1.3, 5.3, 0]} m={M("#ffe8b0", null, 0.3, "#ffbe5a", 2)} /><Glow p={[-l.sd * 1.3, 5.2, 0]} s={5} c="#ffbe6a" o={0.8} /></group>)}
      {[-10, -26, -44].map((z, i) => <Light key={z} p={[3.4 - i * 0.2, 6.2, z]} green={g} />)}
      {/* billboard */}
      <group position={[-12, 9, -45]}><Bx g={[7, 3.4, 0.3]} p={[0, 0, 0]} m={M("#fff6e0", null, 0.6, "#fff0c0", 0.5)} /><Bx g={[0.3, 9, 0.3]} p={[0, -4.5, -0.3]} m={M("#4a4a52", null, 0.6)} /></group>
      {/* traffic: tail-lit cars ahead, a bus, parked cars */}
      <Car p={[-3, 0, -7]} c="#c0453a" tail={!g} /><Car p={[3, 0, -13]} c="#3a6ab0" tail={!g} /><Car p={[-3.2, 0, -30]} c="#f2c53d" tail /><Car p={[6.2, 0, -16]} c="#58a86a" tail ry={0} />
      <Bx g={[2.8, 3.0, 9]} p={[3.2, 1.7, -42]} m={M("#e8e0c8", null, 0.5)} />
      {/* interior: dash top, vents, cluster, console, phone, mirror, air freshener, visor, A-pillars */}
      <Bx g={[4.6, 0.7, 1.7]} p={[0, 0.25, 0.5]} m={M("#1c1a22", null, 0.5)} />
      <Bx g={[4.2, 0.14, 1.2]} p={[0, 0.66, 0.1]} m={M("#2a2832", null, 0.35)} />
      <mesh position={[0, 0.82, 0.78]} rotation={[-0.5, 0, 0]}><planeGeometry args={[1.5, 0.62]} /><meshStandardMaterial color="#0e1218" roughness={0.3} emissive="#9ab4c8" emissiveIntensity={0.25} /></mesh>
      {[-0.5, 0.5].map((x) => <Cy key={x} r={0.26} h={0.04} p={[x, 0.86, 0.72]} m={M("#c8c8d0", null, 0.3, "#8ab4d0", 0.5)} rot={[-0.5 + Math.PI / 2, 0, 0]} s={20} cast={false} />)}
      {[-1.35, 1.35].map((x) => <group key={x} position={[x, 0.78, 0.2]}>{[0, 1, 2, 3].map((k) => <Bx key={k} g={[0.5, 0.025, 0.28]} p={[0, 0.02 + k * 0.0, -0.1 + k * 0.0]} m={M("#9a9aa4", null, 0.3)} r={[0, 0, 0]} cast={false} />)}</group>)}
      <Bx g={[0.9, 0.2, 0.9]} p={[0, 0.78, -0.3]} m={M("#1a1a22", null, 0.4)} />
      <mesh position={[1.55, 1.0, 0.05]} rotation={[-0.4, -0.3, 0]}><boxGeometry args={[0.46, 0.84, 0.05]} /><meshStandardMaterial color="#10141c" emissive="#58a8f0" emissiveIntensity={0.7} /></mesh>
      <mesh position={[0, 0.75, 0.3]} rotation={[-1.0, 0, 0]}><torusGeometry args={[0.64, 0.08, 10, 36]} /><meshStandardMaterial color="#0e0e12" roughness={0.45} /></mesh>
      <Bx g={[0.4, 0.08, 0.08]} p={[0, 0.75, 0.3]} m={M("#0e0e12", null, 0.45)} r={[-1.0, 0, 0]} />
      {[-0.54, 0.54].map((x) => <Sp key={x} r={0.12} p={[x, 0.88, 0.14]} m={M("#f0c8a0", null, 0.7)} sc={[1.1, 0.8, 1]} />)}
      <Bx g={[0.24, 3.8, 0.34]} p={[-1.6, 1.95, -0.7]} m={M("#14121a", null, 0.5)} r={[0, 0, 0.12]} /><Bx g={[0.24, 3.8, 0.34]} p={[1.6, 1.95, -0.7]} m={M("#14121a", null, 0.5)} r={[0, 0, -0.12]} />
      <Bx g={[3.9, 0.22, 0.34]} p={[0, 3.75, -0.7]} m={M("#14121a", null, 0.5)} /><Bx g={[1.1, 0.5, 0.5]} p={[-1.0, 3.5, -0.5]} m={M("#2a2830", null, 0.6)} r={[0.2, 0, 0]} />
      <Bx g={[0.8, 0.26, 0.12]} p={[0, 3.35, -0.55]} m={M("#0e0e12", null, 0.2)} /><mesh position={[0, 3.35, -0.48]}><planeGeometry args={[0.7, 0.2]} /><meshStandardMaterial color="#6a7a8a" roughness={0.1} metalness={0.8} /></mesh>
      <group position={[0.3, 3.3, -0.5]} rotation={[0, 0, Math.sin(t * 1.4) * 0.12]}><Cy r={0.005} h={0.5} p={[0, -0.25, 0]} m={M("#c8c8d0", null, 0.5)} s={4} cast={false} /><mesh position={[0, -0.6, 0]}><boxGeometry args={[0.2, 0.3, 0.02]} /><meshStandardMaterial color="#58c878" roughness={0.6} /></mesh></group>
      <Bx g={[3.6, 0.04, 0.5]} p={[0, 1.8, -0.9]} m={M("#9a9aa6", null, 0.5)} r={[0.1, 0, 0]} cast={false} />
      {Math.floor(t * 2.5) % 2 === 0 ? <Glow p={[-0.55, 0.62, 0.55]} s={0.5} c="#40ff70" o={0.9} /> : null}
      <mesh position={[0, 1.9, -0.9]} rotation={[0.1, 0, 0]}><planeGeometry args={[3.2, 3.2]} /><meshBasicMaterial color="#ffffff" transparent opacity={0.04} depthWrite={false} /></mesh>
      <hemisphereLight args={["#ffe2c0", "#6a5a50", 1.15]} /><directionalLight color="#ffc890" intensity={1.8} position={[-10, 14, -20]} />
    </group>
  );
};
