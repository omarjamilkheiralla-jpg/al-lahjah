import * as THREE from "three";
import React from "react";
import { Cy, Blob, type V3 } from "../eiffel/kit";
import { sx8 } from "./tx8";

const PI = Math.PI;
const INK = "#241410";
const ink = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide });
type Mats = { fur: THREE.Material; cream: THREE.Material; dark: THREE.Material; pink: THREE.Material; white: THREE.Material; iris: THREE.Material; cloth: THREE.Material; red: THREE.Material; gold: THREE.Material };
const mkMats = (kit: boolean): Mats => ({
  fur: new THREE.MeshStandardMaterial({ map: sx8(kit ? "catFurKit" : "catFur"), roughness: 0.95 }),
  cream: new THREE.MeshStandardMaterial({ color: "#f4e2bc", roughness: 0.95 }),
  dark: new THREE.MeshStandardMaterial({ color: "#1a0e08", roughness: 0.35 }),
  pink: new THREE.MeshStandardMaterial({ color: "#e48c8c", roughness: 0.5 }),
  white: new THREE.MeshStandardMaterial({ color: "#fffaf0", roughness: 0.3 }),
  iris: new THREE.MeshStandardMaterial({ color: "#8ac040", roughness: 0.25, emissive: "#3a6a10", emissiveIntensity: 0.35 }),
  cloth: new THREE.MeshStandardMaterial({ color: "#f2eee4", roughness: 0.9 }),
  red: new THREE.MeshStandardMaterial({ color: "#c82e28", roughness: 0.55 }),
  gold: new THREE.MeshStandardMaterial({ color: "#e8c040", roughness: 0.25, metalness: 0.8 }),
});
const E: React.FC<{ p: V3; s: V3; m: THREE.Material; rot?: V3; noInk?: boolean; line?: number }> = ({ p, s, m, rot, noInk, line = 1.09 }) => (
  <group position={p} rotation={rot} scale={s}>
    <mesh castShadow receiveShadow material={m}><sphereGeometry args={[1, 36, 26]} /></mesh>
    {noInk ? null : <mesh scale={line}><sphereGeometry args={[1, 24, 16]} /><primitive object={ink} attach="material" /></mesh>}
  </group>
);
const Leg: React.FC<{ p: V3; swing: number; L: number; w: number; m: Mats; bend?: number }> = ({ p, swing, L, w, m, bend = 0 }) => (
  <group position={p} rotation={[-swing, 0, 0]}>
    <E p={[0, -L * 0.3, 0]} s={[w, L * 0.36, w * 1.05]} m={m.fur} noInk />
    <group position={[0, -L * 0.6, 0]} rotation={[bend, 0, 0]}>
      <E p={[0, -L * 0.18, 0]} s={[w * 0.78, L * 0.24, w * 0.8]} m={m.fur} noInk />
      <E p={[0, -L * 0.4, w * 0.5]} s={[w * 0.95, w * 0.62, w * 1.45]} m={m.cream} />
    </group>
  </group>
);
export type CatPose = "stand" | "sit" | "lie" | "walk";
export const Cat: React.FC<{
  t: number; p?: V3; ry?: number; scale?: number; pose?: CatPose; walk?: number; kit?: boolean; mood?: "calm" | "happy" | "sleepy" | "surprised" | "scared" | "sad";
  look?: number; dip?: number; tail?: boolean; sash?: boolean; bandage?: boolean; seed?: number; shadow?: boolean; tilt?: number; holding?: React.ReactNode;
}> = ({ t, p = [0, 0, 0], ry = 0, scale = 1, pose = "stand", walk = 0, kit = false, mood = "calm", look = 0, dip = 0, tail = false, sash = false, bandage = false, seed = 0, shadow = true, tilt = 0, holding }) => {
  const m = React.useMemo(() => mkMats(kit), [kit]);
  const ph = seed * 1.7; const breathe = 1 + Math.sin(t * 2.4 + ph) * 0.02;
  const blink = ((t + ph) % 4.1) < 0.11; const lid = blink ? 1 : mood === "sleepy" ? 0.7 : mood === "surprised" ? -0.25 : mood === "happy" ? 0.3 : 0.08;
  const earFlat = mood === "scared" ? 0.7 : mood === "sad" ? 0.3 : 0; const earTw = Math.max(0, Math.sin(t * 3.1 + ph)) > 0.97 ? 0.25 : 0;
  const sw = Math.sin(walk * PI * 2) * 0.62; const bob = pose === "walk" ? Math.abs(Math.sin(walk * PI * 2)) * 0.012 : 0;
  const k = kit ? 0.55 : 1; const headK = kit ? 1.45 : 1;
  const sit = pose === "sit", lie = pose === "lie";
  // head anchor + body layout per pose
  const hx: V3 = sit ? [0, 0.5, 0.09] : lie ? [0, 0.17, 0.3] : [0, 0.35 - dip * 0.1, 0.3 + dip * 0.04];
  const headPitch = (dip * 0.75) + (mood === "sad" ? 0.15 : 0) - (sit ? 0.05 : 0.02);
  const headYaw = look + Math.sin(t * 0.7 + ph) * 0.08;
  return (
    <group position={[p[0], p[1] + bob, p[2]]} rotation={[0, ry, tilt]} scale={scale * k}>
      {shadow ? <Blob p={[0, 0, 0.02]} s={1.1} o={0.7} /> : null}
      {/* body */}
      {sit ? <>
        <E p={[0, 0.25, -0.03]} s={[0.105 * breathe, 0.19, 0.125]} m={m.fur} rot={[-0.3, 0, 0]} />
        <E p={[0, 0.27, 0.05]} s={[0.07, 0.15, 0.06]} m={m.cream} noInk rot={[-0.25, 0, 0]} />
        {[-1, 1].map((s) => <E key={s} p={[s * 0.1, 0.095, -0.05]} s={[0.07, 0.095, 0.14]} m={m.fur} />)}
        {[-1, 1].map((s) => <E key={s} p={[s * 0.07, 0.025, 0.13]} s={[0.04, 0.026, 0.075]} m={m.cream} />)}
        {[-1, 1].map((s) => <Leg key={s} p={[s * 0.062, 0.36, 0.09]} swing={0.02} L={0.36} w={0.036} m={m} />)}
        <E p={[0, 0.33, 0.07]} s={[0.07, 0.07, 0.09]} m={m.fur} noInk />
      </> : lie ? <>
        <E p={[0, 0.095, 0]} s={[0.125 * breathe, 0.1, 0.27]} m={m.fur} />
        {[-1, 1].map((s) => <E key={s} p={[s * 0.065, 0.032, 0.27]} s={[0.04, 0.03, 0.08]} m={m.cream} />)}
        <E p={[0, 0.13, 0.2]} s={[0.07, 0.07, 0.09]} m={m.fur} noInk />
      </> : <>
        <E p={[0, 0.235 + (pose === "walk" ? 0 : 0), 0]} s={[0.1 * breathe, 0.105 * breathe, 0.26]} m={m.fur} />
        <E p={[0, 0.2, 0.02]} s={[0.07, 0.07, 0.2]} m={m.cream} noInk />
        <E p={[0, 0.3, 0.2]} s={[0.085, 0.09, 0.1]} m={m.fur} noInk />
        {[-1, 1].map((s) => <E key={s} p={[s * 0.085, 0.19, -0.19]} s={[0.065, 0.1, 0.11]} m={m.fur} noInk />)}
        {[-1, 1].map((s, i) => <Leg key={s} p={[s * 0.062, 0.22, 0.2]} swing={pose === "walk" ? sw * (i ? 1 : -1) : 0.02} L={0.22} w={0.036} m={m} bend={pose === "walk" ? 0.25 : 0} />)}
        {[-1, 1].map((s, i) => <Leg key={s} p={[s * 0.07, 0.2, -0.2]} swing={pose === "walk" ? -sw * (i ? 1 : -1) : -0.05} L={0.2} w={0.04} m={m} bend={pose === "walk" ? -0.3 : 0.15} />)}
      </>}
      {tail ? <group position={sit ? [0, 0.05, -0.2] : lie ? [0, 0.1, -0.27] : [0, 0.25, -0.28]}>{[0, 1, 2, 3, 4, 5].map((i) => { const a = i * 0.28 + Math.sin(t * 2 + i * 0.5 + ph) * 0.05; return <E key={i} p={[Math.sin(t * 1.6 + ph + i * 0.4) * 0.012 * i, Math.sin(a) * (0.05 + i * 0.012) * (i + 1) * 0.55, -Math.cos(a) * 0.032 * i]} s={[0.026 - i * 0.002, 0.026 - i * 0.002, 0.04]} m={i === 5 ? m.cream : m.fur} noInk={i > 0} />; })}</group> : null}
      {/* the famous stub of a tail */}
      {tail ? null : <E p={sit ? [0, 0.045, -0.2] : lie ? [0, 0.1, -0.27] : [0, 0.25, -0.285]} s={[0.026, 0.026, 0.04]} m={m.fur} />}
      {/* sash and bandage */}
      {sash ? <group position={sit ? [0, 0.28, -0.01] : [0, 0.26, 0.12]} rotation={sit ? [-0.3, 0, 0.62] : [0, 0, 0.62]}><mesh rotation={[PI / 2, 0, 0]} scale={sit ? [1, 1.08, 1] : [1, 1, 1]}><torusGeometry args={[0.122, 0.014, 10, 36]} /><primitive object={m.red} attach="material" /></mesh><mesh position={[0.0, 0.0, 0.123]}><circleGeometry args={[0.024, 20]} /><primitive object={m.gold} attach="material" /></mesh></group> : null}
      {bandage ? <group position={sit ? [0, 0.22, 0.0] : [0, 0.235, 0.0]}><Cy r={0.118} h={0.1} p={[0, 0, 0]} m={m.cloth} rot={[PI / 2, 0, 0]} s={28} /></group> : null}
      {/* head */}
      <group position={hx} rotation={[headPitch, headYaw, 0]} scale={headK}>
        <E p={[0, 0, 0]} s={[0.1, 0.088, 0.088]} m={m.fur} />
        {[-1, 1].map((s) => <E key={s} p={[s * 0.06, -0.03, 0.05]} s={[0.04, 0.032, 0.04]} m={m.cream} noInk />)}
        <E p={[0, -0.034, 0.078]} s={[0.044, 0.034, 0.038]} m={m.cream} />
        <E p={[0, -0.012, 0.108]} s={[0.016, 0.011, 0.01]} m={m.pink} noInk />
        <mesh position={[0, -0.05, 0.1]} rotation={[0.2, 0, 0]}><torusGeometry args={[0.018 + (mood === "happy" ? 0.006 : 0), 0.0028, 8, 18, PI]} /><meshBasicMaterial color={INK} /></mesh>
        {[-1, 1].map((s) => <group key={s}>
          <E p={[s * 0.042, 0.022, 0.07]} s={[0.026, 0.03 * (1 - Math.max(0, lid) * 0.9), 0.014]} m={m.white} noInk />
          {lid < 0.85 ? <><E p={[s * 0.042, 0.02, 0.079]} s={[0.017, 0.022 * (1 - Math.max(0, lid) * 0.6), 0.008]} m={m.iris} noInk /><E p={[s * 0.042, 0.02, 0.084]} s={[0.006, 0.017 * (1 - Math.max(0, lid) * 0.6), 0.005]} m={m.dark} noInk /><mesh position={[s * 0.038, 0.03, 0.087]}><sphereGeometry args={[0.004, 8, 6]} /><meshBasicMaterial color="#fff" /></mesh></> : null}
          <mesh position={[s * 0.042, 0.022 + 0.03 * (1 - Math.max(0, lid)) * 0.2 + 0.016, 0.075]} rotation={[0.1, 0, s * (mood === "sad" ? -0.35 : mood === "scared" ? 0.3 : 0.12)]}><boxGeometry args={[0.044, 0.006, 0.012]} /><meshBasicMaterial color={INK} /></mesh>
          {/* ears: pointed, inked */}
          <group position={[s * 0.062, 0.078, -0.005]} rotation={[earTw * (s < 0 ? 1 : 0) - earFlat * 0.5, 0, s * (-0.28 - earFlat)]}>
            <mesh castShadow><coneGeometry args={[0.04, 0.078, 4]} /><primitive object={m.fur} attach="material" /></mesh>
            <mesh scale={1.1} position={[0, -0.004, 0]}><coneGeometry args={[0.04, 0.078, 4]} /><primitive object={ink} attach="material" /></mesh>
            <mesh position={[0, -0.006, 0.014]} scale={[0.6, 0.7, 0.6]}><coneGeometry args={[0.04, 0.078, 4]} /><primitive object={m.pink} attach="material" /></mesh>
          </group>
          {[-0.016, 0, 0.016].map((dy, j) => <Cy key={j} r={0.0011} h={0.1} p={[s * 0.088, -0.034 + dy, 0.09]} m={m.white} rot={[0, 0, PI / 2 + s * (j - 1) * 0.14]} s={5} cast={false} />)}
        </group>)}
        {holding}
      </group>
    </group>
  );
};
