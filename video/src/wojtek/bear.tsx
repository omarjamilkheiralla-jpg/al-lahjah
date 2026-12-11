import * as THREE from "three";
import React from "react";
import { Bx, Cy, Sp, Blob, M, type V3 } from "../eiffel/kit";
import { sx7 } from "./tx7";

const INK = "#241410";
const ink = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide });
const PI = Math.PI;
type Mats = { fur: THREE.Material; furL: THREE.Material; muzzle: THREE.Material; dark: THREE.Material; claw: THREE.Material; pad: THREE.Material };
const matsFor = (bronze: boolean): Mats => {
  if (bronze) { const b = (c: string) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.55, metalness: 0.6 }); return { fur: b("#8a6a3a"), furL: b("#a08048"), muzzle: b("#a88a52"), dark: b("#3a2a14"), claw: b("#c8a868"), pad: b("#5a4222") }; }
  return {
    fur: new THREE.MeshStandardMaterial({ map: sx7("bearFur"), roughness: 0.95 }), furL: new THREE.MeshStandardMaterial({ map: sx7("bearFurLight"), roughness: 0.95 }),
    muzzle: new THREE.MeshStandardMaterial({ map: sx7("bearMuzzle"), roughness: 0.9 }), dark: new THREE.MeshStandardMaterial({ color: "#150c08", roughness: 0.3, metalness: 0.1 }),
    claw: new THREE.MeshStandardMaterial({ color: "#e8dcc0", roughness: 0.5 }), pad: new THREE.MeshStandardMaterial({ color: "#2a1a14", roughness: 0.7 }),
  };
};
const MATS = { fur: matsFor(false), bronze: matsFor(true) };
/** an ellipsoid with a toon outline (inverted hull) */
const E: React.FC<{ p: V3; s: V3; m: THREE.Material; line?: number; rot?: V3; noInk?: boolean }> = ({ p, s, m, line = 1.075, rot, noInk }) => (
  <group position={p} rotation={rot} scale={s}>
    <mesh castShadow receiveShadow material={m}><sphereGeometry args={[1, 36, 26]} /></mesh>
    {noInk ? null : <mesh scale={line}><sphereGeometry args={[1, 28, 20]} /><primitive object={ink} attach="material" /></mesh>}
  </group>
);
/** one limb: upper part, forearm bent by `bend`, paw with claws. Points down (-y) at rest; `swing` rotates the whole limb forward about x. */
const Limb: React.FC<{ p: V3; swing: number; bend: number; L1: number; L2: number; w: number; mats: Mats; side?: number; hind?: boolean; sx?: number }> = ({ p, swing, bend, L1, L2, w, mats, side = 1, hind = false, sx = 0 }) => (
  <group position={p} rotation={[-swing, 0, sx]}>
    <E p={[0, -L1 * 0.48, 0]} s={[w, L1 * 0.62, w * 0.95]} m={mats.fur} noInk />
    <group position={[0, -L1, 0]} rotation={[-bend, 0, 0]}>
      <E p={[0, -L2 * 0.46, 0]} s={[w * 0.82, L2 * 0.6, w * 0.8]} m={mats.fur} />
      <group position={[0, -L2 * 0.98, hind ? 0.06 : 0.03]}>
        <E p={[0, -0.01, hind ? 0.07 : 0.03]} s={[w * 0.95, w * 0.5, hind ? w * 1.6 : w * 1.15]} m={mats.fur} />
        {[-1.5, -0.5, 0.5, 1.5].map((k, i) => <mesh key={i} position={[k * w * 0.26, -w * 0.18, (hind ? w * 1.55 : w * 1.1) + 0.04]} rotation={[PI / 2 + 0.25, 0, 0]} castShadow><coneGeometry args={[w * 0.1, w * 0.46, 10]} /><primitive object={mats.claw} attach="material" /></mesh>)}
        <mesh position={[0, -w * 0.34, hind ? w * 0.9 : w * 0.6]} rotation={[-PI / 2, 0, 0]} scale={[1, 1.2, 1]}><circleGeometry args={[w * 0.5, 20]} /><primitive object={mats.pad} attach="material" /></mesh>
      </group>
    </group>
  </group>
);
export type ArmMode = "down" | "carry" | "drink" | "salute" | "wave" | "paws";
const ARMS: Record<ArmMode, { s: number; b: number; s2?: number; b2?: number }> = {
  down: { s: 0, b: 0.15 }, carry: { s: 1.15, b: 0.95 }, drink: { s: 1.5, b: 1.3 }, salute: { s: 2.25, b: 1.55, s2: 0.05, b2: 0.15 }, wave: { s: 2.3, b: 0.5, s2: 0.05, b2: 0.15 }, paws: { s: 0.95, b: 0.55 },
};
export const Bear: React.FC<{
  t: number; p?: V3; ry?: number; scale?: number; up?: number; arms?: ArmMode; walk?: number; seed?: number; cap?: boolean; chevrons?: boolean; mood?: "calm" | "happy" | "sleepy" | "surprised"; cub?: boolean; bronze?: boolean; sit?: boolean;
  holding?: React.ReactNode; shadow?: boolean; look?: number; mouth?: number;
}> = ({ t, p = [0, 0, 0], ry = 0, scale = 1, up = 0, arms = "down", walk = 0, seed = 0, cap = false, chevrons = false, mood = "calm", cub = false, bronze = false, sit = false, holding, shadow = true, look = 0, mouth = 0 }) => {
  const mats = bronze ? MATS.bronze : MATS.fur; const ph = seed * 1.9;
  const th = up * 1.12 + (sit ? 0.55 : 0); // torso pitch
  const breathe = 1 + Math.sin(t * 2.1 + ph) * 0.014;
  const hipY = sit ? 0.34 : 0.64; const H: V3 = [0, hipY, -0.3];
  const rot = new THREE.Euler(-th, 0, 0); const wp = (v: V3) => new THREE.Vector3(...v).applyEuler(rot).add(new THREE.Vector3(...H));
  const arm = ARMS[arms]; const sw = Math.sin(walk * 6.283) * 0.5 * Math.min(1, 1 - up * 1.2 + 0.0); const walkAmt = walk ? 1 : 0;
  const blink = ((t + ph) % 3.7) < 0.12; const lid = blink ? 1 : mood === "sleepy" ? 0.55 : mood === "surprised" ? -0.2 : mood === "happy" ? 0.25 : 0.12;
  const ear = Math.max(0, Math.sin(t * 2.7 + ph)) > 0.96 ? 0.25 : 0;
  const headTurn = Math.sin(t * 0.8 + ph) * 0.12 + look; const headPitch = th * 0.9 - 0.12 + (mood === "sleepy" ? 0.12 : 0) + Math.sin(t * 1.3 + ph) * 0.03;
  const shoulderL = wp([-0.3, 0.12, 0.62]), shoulderR = wp([0.3, 0.12, 0.62]);
  const armSwing = (side: number) => (arms === "down" ? (up > 0.5 ? 0.12 : 0) + (walkAmt ? sw * (side > 0 ? 1 : -1) : 0) : arm.s);
  const armBend = arm.b;
  const sc = cub ? 0.42 : 1; const headK = cub ? 1.3 : 1;
  const hindSw = walkAmt ? sw : 0;
  const hold = holding ? <group position={[0, hipY + 0.52 * Math.min(1, up + 0.2), 0.42 + 0.2 * up]}>{holding}</group> : null;
  const seatLegs = sit ? { s: 1.35, b: -0.15 } : { s: -0.12 - hindSw, b: 0.2 };
  return (
    <group position={p} rotation={[0, ry, 0]} scale={scale * sc}>
      {shadow ? <Blob p={[0, 0, 0.1]} s={cub ? 2.4 : 2.1} o={0.75} /> : null}
      {/* hind legs and rump */}
      {[-1, 1].map((sd) => <Limb key={sd} p={[sd * 0.24, hipY - 0.02, -0.3]} swing={sit ? seatLegs.s : (-0.12 - hindSw * sd)} bend={sit ? seatLegs.b : 0.22} L1={0.34} L2={0.34} w={0.17} mats={mats} hind side={sd} sx={sit ? sd * 0.22 : sd * 0.05} />)}
      <group position={H} rotation={[-th, 0, 0]} scale={[1, breathe, 1]}>
        <E p={[0, 0.0, -0.1]} s={[0.4, 0.36, 0.4]} m={mats.fur} noInk />
        <E p={[0, 0.1, 0.36]} s={[0.46, 0.47, 0.66]} m={mats.fur} />
        <E p={[0, -0.04, 0.54]} s={[0.34, 0.3, 0.4]} m={mats.furL} noInk line={1.0} />
        <E p={[0, 0.1, 0.62]} s={[0.5, 0.42, 0.34]} m={mats.fur} noInk />
        <E p={[0, 0.22, 0.84]} s={[0.3, 0.27, 0.3]} m={mats.fur} noInk />
        <E p={[0, 0.36, 0.4]} s={[0.36, 0.2, 0.46]} m={mats.fur} noInk />
        {/* shoulder hump and tail */}
        <E p={[0, 0.5, 0.52]} s={[0.3, 0.16, 0.3]} m={mats.furL} noInk />
        <E p={[0, 0.06, -0.48]} s={[0.09, 0.09, 0.07]} m={mats.fur} />
        {/* head */}
        <group position={[0, 0.3, 0.98]} rotation={[headPitch - th * 0.0, headTurn, 0]} scale={headK}>
          <E p={[0, 0, 0]} s={[0.255, 0.235, 0.255]} m={mats.fur} />
          <E p={[0, 0.17, 0.02]} s={[0.17, 0.07, 0.15]} m={mats.furL} noInk line={1} />
          <E p={[0, -0.07, 0.25]} s={[0.15, 0.115, 0.2]} m={mats.muzzle} line={1.09} />
          <E p={[0, -0.01, 0.43]} s={[0.065, 0.048, 0.04]} m={mats.dark} line={1.12} />
          <mesh position={[0, -0.075, 0.405]} rotation={[0.15, 0, 0]}><torusGeometry args={[0.045 + mouth * 0.02, 0.006, 8, 20, PI]} /><meshBasicMaterial color={INK} /></mesh>
          {mouth > 0.3 ? <E p={[0, -0.1, 0.38]} s={[0.05, 0.03 * mouth, 0.05]} m={new THREE.MeshStandardMaterial({ color: "#7a2a30", roughness: 0.6 })} noInk /> : null}
          {[-1, 1].map((sd) => <group key={sd}>
            <E p={[sd * 0.105, 0.065, 0.195]} s={[0.04, 0.04 * (1 - Math.max(0, lid) * 0.2), 0.03]} m={mats.dark} line={1.2} />
            <mesh position={[sd * 0.1, 0.075, 0.222]}><sphereGeometry args={[0.012, 10, 8]} /><meshBasicMaterial color="#ffffff" /></mesh>
            {lid > 0 ? <E p={[sd * 0.105, 0.065 + 0.03, 0.2]} s={[0.052, 0.052 * Math.min(1, lid), 0.04]} m={mats.fur} noInk /> : null}
            <mesh position={[sd * 0.105, 0.115 - Math.max(0, lid) * 0.01, 0.2]} rotation={[0.1, 0, sd * (mood === "happy" ? 0.15 : mood === "surprised" ? -0.2 : -0.08)]}><boxGeometry args={[0.07, 0.016, 0.03]} /><meshBasicMaterial color={INK} /></mesh>
            <E p={[sd * 0.17, 0.2 + (sd < 0 ? ear * 0.03 : 0), -0.03]} s={[0.085, 0.085, 0.05]} m={mats.fur} />
            <E p={[sd * 0.17, 0.2 + (sd < 0 ? ear * 0.03 : 0), 0.0]} s={[0.05, 0.05, 0.03]} m={mats.furL} noInk line={1} />
          </group>)}
          {cap ? <group position={[0, 0.15, -0.01]} rotation={[-0.1, 0, 0.04]}>
            <Bx g={[0.31, 0.12, 0.29]} p={[0, 0.07, 0]} m={M("#7a7248", null, 0.85)} />
            <Bx g={[0.34, 0.07, 0.32]} p={[0, 0.015, 0]} m={M("#6a6240", null, 0.85)} />
            <mesh position={[0, 0.14, 0]} rotation={[0, PI / 4, 0]}><boxGeometry args={[0.36, 0.03, 0.36]} /><meshStandardMaterial color="#8a8250" roughness={0.85} /></mesh>
            <Sp r={0.022} p={[0, 0.045, 0.165]} m={M("#d8c070", null, 0.3, undefined, 1, { metalness: 0.9 })} />
          </group> : null}
        </group>
      </group>
      {/* front legs: arms */}
      {[-1, 1].map((sd) => { const sp = sd < 0 ? shoulderL : shoulderR; const useRight = sd > 0 && (arms === "salute" || arms === "wave"); const a = useRight ? { s: arm.s, b: arm.b } : arms === "salute" || arms === "wave" ? { s: 0.12, b: 0.15 } : { s: armSwing(sd), b: armBend };
        return <Limb key={sd} p={[sp.x, sp.y, sp.z]} swing={a.s} bend={a.b} L1={0.36} L2={0.34} w={0.155} mats={mats} sx={sd * (arms === "carry" || arms === "drink" || arms === "paws" ? -0.12 : 0.06)} />; })}
      {chevrons ? <group position={[shoulderL.x - 0.02, shoulderL.y - 0.2, shoulderL.z]} rotation={[0, -PI / 2, 0]}><mesh><boxGeometry args={[0.2, 0.2, 0.01]} /><meshStandardMaterial map={sx7("chevrons")} roughness={0.8} /></mesh></group> : null}
      {hold}
    </group>
  );
};
