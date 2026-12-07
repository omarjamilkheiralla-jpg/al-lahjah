import * as THREE from "three";
import React from "react";
import { Bx, Cy, Sp, Glow, M, type V3 } from "../eiffel/kit";
import { ttx } from "../tama/tex";
import { Forest, Train } from "../tama/world";
import { cv } from "../emu/world";
import { memo } from "../eiffel/tex";
import { sm, clamp } from "./timeline";

export { Train };
const steel = () => M("#b8bec8", null, 0.28, undefined, 1, { metalness: 0.6 });
const rust = () => M("#9a6a48", null, 0.5, undefined, 1, { metalness: 0.4 });
const tex = (n: string, f: () => THREE.CanvasTexture) => memo(`rl${n}`, f);
const signTex = (txt: string, bg: string) => tex("sg" + txt + bg, () => cv(512, 256, (g, w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = "#fff"; g.lineWidth = 12; g.strokeRect(14, 14, w - 28, h - 28); g.fillStyle = "#fff"; g.font = "120px 'Lilita One', 'Arial Black', sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(txt, w / 2, h / 2 + 6); }, false));
const gravelBump = () => tex("grv", () => cv(256, 256, (g, w, h) => { g.fillStyle = "#6a645a"; g.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { const v = 70 + ((i * 53) % 120); g.fillStyle = `rgb(${v},${v - 4},${v - 10})`; g.beginPath(); g.arc((i * 97) % w, (i * 61) % h, 1.5 + (i % 4), 0, 7); g.fill(); } }, true));

/** z offset of the track at x when it kinks (k 0..1) */
export const kz = (x: number, k: number, cx = 0) => k * 1.25 * Math.exp(-(((x - cx) / 3.2) ** 2));

/** open land: sky, hills, grass, gravel bed, trees, poles, light. hot=1 gives a harsh orange-white summer glare */
export const Land: React.FC<{ hot?: number; dusk?: number }> = ({ hot = 0, dusk = 0 }) => {
  const sk = dusk > 0.5 ? "skyDusk" : "sky"; const fogc = dusk > 0.5 ? "#f3c898" : hot > 0.5 ? "#f6e6c4" : "#dfe9e0";
  return (
    <group>
      <mesh position={[0, 50, -175]}><planeGeometry args={[560, 190]} /><meshBasicMaterial map={ttx(sk)} fog={false} /></mesh>
      <mesh position={[-175, 50, 20]} rotation={[0, Math.PI / 2, 0]}><planeGeometry args={[560, 190]} /><meshBasicMaterial map={ttx(sk)} fog={false} /></mesh>
      <mesh position={[175, 50, 20]} rotation={[0, -Math.PI / 2, 0]}><planeGeometry args={[560, 190]} /><meshBasicMaterial map={ttx(sk)} fog={false} /></mesh>
      <mesh position={[0, 0, 20]}><sphereGeometry args={[170, 32, 20]} /><meshBasicMaterial map={ttx(sk)} side={THREE.BackSide} fog={false} depthWrite={false} /></mesh>
      {[[-90, 24], [-20, 34], [60, 28], [130, 22]].map(([x, h], i) => <mesh key={i} position={[x, 0, -120]} scale={[1.8, h / 30, 1]}><sphereGeometry args={[34, 20, 12]} /><meshStandardMaterial color={["#6a9a7a", "#5a8a74", "#7aa88a", "#628e78"][i]} roughness={0.95} /></mesh>)}
      <Bx g={[260, 0.2, 200]} p={[0, -0.1, 20]} m={M("#ffffff", ttx("grass", 40, 30), 0.95)} />
      <Bx g={[140, 0.16, 4.4]} p={[0, 0.0, 0]} m={M("#ffffff", gravelBump(), 0.95)} />{[-2.3, 2.3].map((z) => <Bx key={z} g={[140, 0.1, 0.5]} p={[0, 0.0, z]} m={M("#7a6a50", null, 0.95)} />)}
      <Forest />
      {[-30, -12, 6, 24].map((x) => <group key={x} position={[x, 0, 3.4]}><Cy r={0.1} h={6.4} p={[0, 3.2, 0]} m={M("#8a7a68", null, 0.9)} s={8} /><Bx g={[0.1, 0.1, 2.0]} p={[0, 6.0, 0]} m={M("#6a5a48", null, 0.9)} /></group>)}
      <fog attach="fog" args={[fogc, 40, 190]} /><color attach="background" args={[fogc]} />
      <hemisphereLight args={[dusk > 0.5 ? "#ffd2a0" : hot > 0.5 ? "#fff0d0" : "#e8f2ff", "#6a7a58", 1.05]} />
      <directionalLight color={dusk > 0.5 ? "#ff9a5a" : hot > 0.5 ? "#fff2c8" : "#fff0d0"} intensity={hot > 0.5 ? 2.0 : 1.6} position={[dusk > 0.5 ? -14 : 12, dusk > 0.5 ? 9 : 22, 10]} castShadow shadow-mapSize-width={2048} shadow-mapSize-height={2048} shadow-camera-left={-26} shadow-camera-right={26} shadow-camera-top={20} shadow-camera-bottom={-12} shadow-camera-near={1} shadow-camera-far={70} shadow-bias={-0.0008} />
    </group>
  );
};

/** the track along x. kink 0..1 bends it sideways. gaps=true shows a small gap every 8 m. glow tints the steel orange (hot). */
export const Track: React.FC<{ kink?: number; gaps?: boolean; kc?: number; glow?: number; from?: number; to?: number }> = ({ kink = 0, gaps = false, kc = 0, glow = 0, from = -50, to = 50 }) => {
  const segs: React.ReactNode[] = []; const L = 1;
  for (let x = from; x < to; x += L) {
    const xm = x + L / 2; const z0 = kz(x, kink, kc), z1 = kz(x + L, kink, kc); const dz = z1 - z0; const rz = Math.atan2(dz, L); const zm = (z0 + z1) / 2;
    const gapHere = gaps && Math.abs(((xm + 4) % 8 + 8) % 8 - 0) < 0.51;
    const len = gapHere ? L - 0.16 : L + 0.02;
    for (const s of [-0.72, 0.72]) segs.push(<Bx key={`r${x}${s}`} g={[len, 0.14, 0.1]} p={[xm, 0.27, zm + s]} r={[0, -rz, 0]} m={glow > 0 ? M("#d8a888", null, 0.3, "#ff7a30", glow * 0.2, { metalness: 0.5 }) : steel()} />);
    if (Math.round(x) % 1 === 0) segs.push(<Bx key={`s${x}`} g={[0.3, 0.1, 2.2]} p={[xm, 0.16, zm]} r={[0, -rz, 0]} m={M("#ffffff", ttx("wood", 1, 1), 0.9)} cast={false} />);
    if (gapHere) for (const s of [-0.72, 0.72]) segs.push(<Bx key={`p${x}${s}`} g={[0.7, 0.2, 0.04]} p={[xm, 0.28, zm + s + (s > 0 ? 0.07 : -0.07)]} m={rust()} />);
  }
  return <group>{segs}</group>;
};

export const Thermo: React.FC<{ p: V3; v: number }> = ({ p, v }) => <group position={p}>
  <Bx g={[0.4, 2.8, 0.14]} p={[0, 1.4, 0]} m={M("#f6f1e4", null, 0.6)} />
  <Bx g={[0.14, 2.2, 0.06]} p={[0, 1.5, 0.1]} m={M("#c9c4b8", null, 0.5)} />
  <Bx g={[0.14, 0.05 + 2.1 * clamp(v), 0.07]} p={[0, 0.4 + (0.05 + 2.1 * clamp(v)) / 2, 0.1]} m={M("#e0302a", null, 0.4, "#e0302a", 0.6)} />
  <Sp r={0.2} p={[0, 0.3, 0.1]} m={M("#e0302a", null, 0.4, "#e0302a", 0.6)} />
</group>;

export const Sign: React.FC<{ p: V3; txt: string; bg?: string; ry?: number }> = ({ p, txt, bg = "#c7312a", ry = 0 }) => <group position={p} rotation={[0, ry, 0]}>
  <Cy r={0.06} h={2.4} p={[0, 1.2, 0]} m={M("#6a5a48", null, 0.8)} s={8} />
  <Bx g={[1.9, 1.0, 0.08]} p={[0, 2.5, 0]} m={M("#2a2a30", null, 0.6)} />
  <mesh position={[0, 2.5, 0.05]}><planeGeometry args={[1.8, 0.9]} /><meshBasicMaterial map={signTex(txt, bg)} /></mesh>
</group>;

/** yellow arrows pushing outward along the rail */
export const Push: React.FC<{ p: V3; k: number; col?: string }> = ({ p, k, col = "#ffd23a" }) => <group position={p} scale={[1, 1, 1]}>
  {[-1, 1].map((d) => <group key={d} position={[d * (0.3 + k * 0.4), 0, 0]} scale={[d, 1, 1]}>
    <Bx g={[0.3 + k * 1.0, 0.1, 0.16]} p={[0.3 + k * 0.5, 0, 0]} m={M(col, null, 0.4, col, 0.8)} cast={false} />
    <mesh position={[0.65 + k * 1.0, 0, 0]} rotation={[0, 0, -Math.PI / 2]}><coneGeometry args={[0.22, 0.4, 4]} /><meshStandardMaterial color={col} emissive={col} emissiveIntensity={0.8} /></mesh>
  </group>)}
</group>;

/** shimmering heat above the rails (soft layered discs, no floating solids) */
export const Haze: React.FC<{ t: number; a?: number }> = () => null;
const HazeOld: React.FC<{ t: number; a?: number }> = ({ t, a = 0.14 }) => <group>
  {[0, 1, 2, 3, 4].map((i) => <mesh key={i} position={[-8 + i * 4 + Math.sin(t * 1.3 + i) * 0.5, 0.9 + (i % 2) * 0.35, 0]} rotation={[0, 0, 0]}><planeGeometry args={[4.5, 1.4 + Math.sin(t * 2 + i) * 0.15]} /><meshBasicMaterial color="#fff2cc" transparent opacity={a} depthWrite={false} fog={false} /></mesh>)}
</group>;
export { sm };
