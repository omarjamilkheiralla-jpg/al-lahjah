import * as THREE from "three";
import React, { useMemo } from "react";
import { Bx, Cy, Sp, Glow, M, type V3 } from "../eiffel/kit";
import { cv } from "../emu/world";
import { memo, rnd } from "../eiffel/tex";
import { Forest } from "../tama/world";
import { ttx } from "../tama/tex";
import { sm, clamp } from "./timeline";

const wood = () => M("#ffffff", memo("stw", () => { const t = ttx("wood", 2, 1); return t; }), 0.8);
const sail = () => M("#ffffff", memo("stsail", () => cv(128, 128, (g, w, h) => { g.fillStyle = "#efe6cc"; g.fillRect(0, 0, w, h); for (let i = 0; i < 6; i++) { g.fillStyle = "rgba(120,100,70,.18)"; g.fillRect(0, i * 22 + 18, w, 2); } for (let i = 0; i < 260; i++) { g.fillStyle = "rgba(100,80,50,.08)"; g.fillRect((i * 37) % w, (i * 91) % h, 2, 2); } }, false)), 0.9, undefined, 1, { side: THREE.DoubleSide });
const seaTex = () => memo("stsea", () => cv(256, 256, (g, w, h) => { g.fillStyle = "#4f9ab8"; g.fillRect(0, 0, w, h); const r = rnd(3); for (let i = 0; i < 160; i++) { g.strokeStyle = r() < 0.5 ? "rgba(255,255,255,.12)" : "rgba(10,40,60,.18)"; g.lineWidth = 2; g.beginPath(); const x = r() * w, y = r() * h; g.moveTo(x, y); g.quadraticCurveTo(x + 14, y - 5, x + 30, y); g.stroke(); } }, true));

/** wave height at (x,z). calm = list of {x,z,r} patches where the small ripples vanish (oil). rough = 0..1 */
export type Calm = { x: number; z: number; r: number; k: number };
export const wave = (x: number, z: number, t: number, rough: number, calm: Calm[] = []) => {
  const big = Math.sin(x * 0.18 + t * 0.9) * 0.8 + Math.sin(z * 0.14 - t * 0.7 + 1.3) * 0.6;
  let small = Math.sin(x * 0.9 + z * 0.5 + t * 2.4) * 0.28 + Math.sin(x * 1.3 - z * 0.8 + t * 3.1) * 0.2 + Math.sin(z * 1.7 + t * 2.0) * 0.14;
  let c = 0; for (const p of calm) { const d = Math.hypot(x - p.x, z - p.z); c = Math.max(c, p.k * (1 - sm(clamp((d - p.r * 0.7) / (p.r * 0.5))))); }
  return rough * (big * 0.8 + small * (1 - c));
};

export const Sea: React.FC<{ t: number; rough?: number; calm?: Calm[]; sky?: string }> = ({ t, rough = 1, calm = [], sky = "#8a9aa4" }) => {
  const N = 90, S = 90;
  const geo = useMemo(() => { const g = new THREE.PlaneGeometry(S * 2, S * 2, N, N); g.rotateX(-Math.PI / 2); return g; }, []);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) pos.setY(i, wave(pos.getX(i), pos.getZ(i), t, rough, calm));
  pos.needsUpdate = true; geo.computeVertexNormals();
  const tx = seaTex(); tx.repeat.set(16, 16); tx.wrapS = tx.wrapT = THREE.RepeatWrapping;
  return (
    <group>
      <mesh geometry={geo} receiveShadow><meshStandardMaterial color="#ffffff" map={tx} roughness={0.5} metalness={0.05} /></mesh>
      <mesh position={[0, 40, -170]}><planeGeometry args={[600, 200]} /><meshBasicMaterial map={ttx("sky")} fog={false} /></mesh>
      <mesh position={[-170, 40, 0]} rotation={[0, Math.PI / 2, 0]}><planeGeometry args={[600, 200]} /><meshBasicMaterial map={ttx("sky")} fog={false} /></mesh>
      <mesh position={[170, 40, 0]} rotation={[0, -Math.PI / 2, 0]}><planeGeometry args={[600, 200]} /><meshBasicMaterial map={ttx("sky")} fog={false} /></mesh>
      <mesh position={[0, 40, 170]} rotation={[0, Math.PI, 0]}><planeGeometry args={[600, 200]} /><meshBasicMaterial map={ttx("sky")} fog={false} /></mesh>
      <fog attach="fog" args={[sky, 30, 150]} /><color attach="background" args={[sky]} />
      <hemisphereLight args={["#dfe8f0", "#4a6a7a", rough > 0.5 ? 0.85 : 1.1]} />
      <directionalLight color="#fff0d8" intensity={rough > 0.5 ? 1.2 : 1.7} position={[10, 20, 12]} castShadow shadow-mapSize-width={2048} shadow-mapSize-height={2048} shadow-camera-left={-24} shadow-camera-right={24} shadow-camera-top={20} shadow-camera-bottom={-16} shadow-camera-near={1} shadow-camera-far={70} shadow-bias={-0.0008} />
    </group>
  );
};

/** wooden sailing ship, bow toward +x. sits on the wave at its own position. deck at y ~ 1.1 */
export const Ship: React.FC<{ t: number; at: V3; rough?: number; calm?: Calm[]; bags?: number; scale?: number; children?: React.ReactNode }> = ({ t, at, rough = 1, calm = [], bags = 0, scale = 1, children }) => {
  const y = wave(at[0], at[2], t, rough, calm) * 0.8; const pitch = (wave(at[0] + 2, at[2], t, rough, calm) - wave(at[0] - 2, at[2], t, rough, calm)) * 0.09; const roll = (wave(at[0], at[2] + 2, t, rough, calm) - wave(at[0], at[2] - 2, t, rough, calm)) * 0.09;
  return (
    <group position={[at[0], at[1] + y, at[2]]} rotation={[roll, 0, pitch]} scale={scale}>
      <Bx g={[9, 1.6, 3.2]} p={[0, 0.6, 0]} m={wood()} />
      <Bx g={[2.6, 1.4, 2.6]} p={[5.4, 0.8, 0]} r={[0, 0, -0.3]} m={wood()} />
      <Bx g={[2.0, 1.1, 3.0]} p={[-5.2, 1.1, 0]} m={wood()} />
      <Bx g={[9.2, 0.14, 3.3]} p={[0, 1.46, 0]} m={M("#3a2a1a", null, 0.9)} />
      <Bx g={[9.2, 0.5, 0.12]} p={[0, 1.8, 1.6]} m={wood()} /><Bx g={[9.2, 0.5, 0.12]} p={[0, 1.8, -1.6]} m={wood()} />
      <Bx g={[8.8, 0.12, 3.1]} p={[0, 0.0, 0]} m={M("#c8a050", null, 0.7)} />
      <Cy r={0.14} h={9} p={[0.4, 5.9, 0]} m={M("#5a3a22", null, 0.8)} s={10} />
      <Cy r={0.1} h={6.4} p={[-3, 4.6, 0]} m={M("#5a3a22", null, 0.8)} s={10} />
      <Bx g={[0.1, 5.6, 5.6]} p={[0.7, 6.4, 0]} m={sail()} />
      <Bx g={[0.1, 3.6, 3.8]} p={[-2.8, 5.0, 0]} m={sail()} />
      <Bx g={[0.1, 0.1, 6.2]} p={[0.7, 9.2, 0]} m={M("#5a3a22", null, 0.8)} />
      {children}
      {Array.from({ length: bags }, (_, i) => <group key={i} position={[-1 + i * 1.6, 1.4, 1.75 + 0.35]}><Sp r={0.3} p={[0, 0.2, 0]} m={M("#c8aa6a", null, 0.95)} sc={[1, 1.2, 0.8]} /><Cy r={0.04} h={0.9} p={[0, 0, 0.2]} rot={[0.4, 0, 0]} m={M("#6a5a3a", null, 0.9)} s={6} /></group>)}
    </group>
  );
};

/** the shallow London pond: grass, bank, calm water, trees */
export const Pond: React.FC<{ t: number; oil?: number }> = ({ t, oil = 0 }) => {
  const geo = useMemo(() => { const g = new THREE.CircleGeometry(9, 60, 0, Math.PI * 2); g.rotateX(-Math.PI / 2); return g; }, []);
  return (
    <group>
      <mesh position={[0, 0, -170]}><planeGeometry args={[600, 200]} /><meshBasicMaterial map={ttx("sky")} fog={false} /></mesh>
      <mesh position={[-170, 0, 0]} rotation={[0, Math.PI / 2, 0]}><planeGeometry args={[600, 200]} /><meshBasicMaterial map={ttx("sky")} fog={false} /></mesh>
      <mesh position={[0, 0, 170]} rotation={[0, Math.PI, 0]}><planeGeometry args={[600, 200]} /><meshBasicMaterial map={ttx("sky")} fog={false} /></mesh>
      <Bx g={[260, 0.2, 260]} p={[0, -0.1, 0]} m={M("#ffffff", ttx("grass", 40, 40), 0.95)} />
      <mesh geometry={geo} position={[0, 0.03, 0]}><meshStandardMaterial color="#6a8aa0" roughness={0.12} metalness={0.4} /></mesh>
      {Array.from({ length: 16 }, (_, i) => { const a = i / 16 * Math.PI * 2; return <Sp key={i} r={0.7 + (i % 3) * 0.2} p={[Math.cos(a) * 9.1, 0.05, Math.sin(a) * 9.1]} m={M("#8a8478", null, 0.95)} sc={[1, 0.5, 1]} />; })}
      {/* ripples that wind makes, and a smooth oiled patch growing from the centre */}
      {[0, 1, 2, 3, 4, 5, 6].map((i) => { const r = 1.4 + i * 1.1; const a = 0.5 * (1 - oil * (r < 7 * oil ? 1 : 0)); return <mesh key={i} position={[0, 0.045, 0]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[r + Math.sin(t * 2 + i) * 0.08, r + 0.12, 40]} /><meshBasicMaterial color="#e8f4ff" transparent opacity={a * 0.5} depthWrite={false} /></mesh>; })}
      {oil > 0 && <mesh position={[0, 0.055, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[Math.min(8.4, oil * 8.4), 48]} /><meshStandardMaterial color="#c8d8e8" roughness={0.02} metalness={0.7} transparent opacity={0.65} /></mesh>}
      <Forest />
      <fog attach="fog" args={["#dfe9e0", 40, 190]} /><color attach="background" args={["#dfe9e0"]} />
      <hemisphereLight args={["#e8f2ff", "#6a7a58", 1.05]} />
      <directionalLight color="#fff0d0" intensity={1.6} position={[12, 22, 10]} castShadow shadow-mapSize-width={2048} shadow-mapSize-height={2048} shadow-camera-left={-22} shadow-camera-right={22} shadow-camera-top={20} shadow-camera-bottom={-16} shadow-camera-near={1} shadow-camera-far={70} shadow-bias={-0.0008} />
    </group>
  );
};

export const Bottle: React.FC<{ p: V3; ry?: number }> = ({ p, ry = 0 }) => <group position={p} rotation={[0, ry, 0]}><Cy r={0.14} h={0.5} p={[0, 0.25, 0]} m={M("#d8a82a", null, 0.3, "#8a6a10", 0.3)} s={14} /><Cy r={0.05} h={0.2} p={[0, 0.6, 0]} m={M("#d8a82a", null, 0.3)} s={10} /></group>;

export const Plate: React.FC<{ p: V3; txt: string; bg?: string; ry?: number; w?: number }> = ({ p, txt, bg = "#2a4a6a", ry = 0, w = 1.9 }) => {
  const tx = memo("stp" + txt + bg, () => cv(512, 256, (g, ww, hh) => { g.fillStyle = bg; g.fillRect(0, 0, ww, hh); g.strokeStyle = "#fff"; g.lineWidth = 12; g.strokeRect(14, 14, ww - 28, hh - 28); g.fillStyle = "#fff"; g.font = (txt.length > 6 ? "96px" : "130px") + " 'Lilita One', 'Arial Black', sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(txt, ww / 2, hh / 2 + 6); }, false));
  return <group position={p} rotation={[0, ry, 0]}><Cy r={0.06} h={2.4} p={[0, 1.2, 0]} m={M("#6a5a48", null, 0.8)} s={8} /><Bx g={[w, w / 2 + 0.1, 0.08]} p={[0, 2.5, 0]} m={M("#2a2a30", null, 0.6)} /><mesh position={[0, 2.5, 0.05]}><planeGeometry args={[w - 0.1, w / 2]} /><meshBasicMaterial map={tx} /></mesh></group>;
};
