import * as THREE from "three";
import React, { useMemo } from "react";
import { RINK, RLOOKS, rickHead, rickTorso } from "./paintR";
import { PRESETS, P0, type FaceP } from "../full/face";
import type { Pose } from "../full/person";

/** Rick-style character: near-white round head with outline, pill torso, long thin black limbs, round black hands. */
const ribbon = (len: number, w0: number, w1: number) => {
  const s = new THREE.Shape(); const n = 8;
  s.moveTo(-w0, 0); s.lineTo(-w1, -len);
  for (let i = 0; i <= n; i++) { const a = Math.PI + (i / n) * Math.PI; s.lineTo(Math.cos(a) * w1 * -1 * -1, -len + Math.sin(a) * w1 * 0.9); }
  s.lineTo(w0, 0); s.closePath(); return new THREE.ShapeGeometry(s);
};
const ink = new THREE.MeshBasicMaterial({ color: RINK, side: THREE.DoubleSide });
const hi = new THREE.MeshBasicMaterial({ color: "#6a5560", side: THREE.DoubleSide });
const UP = 0.42, LOW = 0.44, LEG = 0.86;
const upGeo = ribbon(UP, 0.026, 0.022), lowGeo = ribbon(LOW, 0.022, 0.018), legGeo = ribbon(LEG, 0.028, 0.024);
const hiGeo = ribbon(0.4, 0.005, 0.004);
const handGeo = new THREE.CircleGeometry(0.082, 24); const handHi = new THREE.CircleGeometry(0.022, 10);
const footGeo = (() => { const g = new THREE.CircleGeometry(0.075, 18); g.scale(1.5, 0.55, 1); return g; })();

const angles = (pose: Pose, t: number, ph: number, power = 1) => {
  const sw = Math.sin(t * 2.2 + ph);
  switch (pose) {
    case "crank": return { as: -0.3 + sw * 0.28 * power, ae: 0.95 - sw * 0.2, bs: 0.3 + sw * 0.28 * power, be: -0.95 - sw * 0.2 };
    case "hold": return { as: -0.45, ae: 1.25, bs: 0.45, be: -1.25 };
    case "cross": return { as: 0.4, ae: 1.9, bs: -0.4, be: -1.9 };
    case "cheer": { const w = Math.sin(t * 9 + ph) * 0.18; return { as: -2.65 + w, ae: -0.25, bs: 2.65 - w, be: 0.25 }; }
    case "point": return { as: -0.14, ae: 0.12, bs: 1.55, be: 0.05 };
    case "shake": return { as: -0.14, ae: 0.12, bs: 0.95 + Math.sin(t * 8) * 0.08, be: -0.55 };
    case "salute": return { as: -0.14, ae: 0.12, bs: 0.6, be: -2.35 };
    case "sleep": return { as: -0.12, ae: 0.2, bs: 0.12, be: -0.2 };
    case "walk": return { as: -0.15 + Math.sin(t * 7 + ph) * 0.35, ae: 0.1, bs: 0.15 - Math.sin(t * 7 + ph) * 0.35, be: -0.1 };
    default: return { as: -0.13 + sw * 0.03, ae: 0.16, bs: 0.13 - sw * 0.03, be: -0.16 };
  }
};

export type RickProps = {
  look: string; t: number; position?: [number, number, number]; scale?: number; seed?: number; pose?: Pose; power?: number; lean?: number;
  tint?: string; face?: FaceP; expr?: string; handR?: React.ReactNode; handL?: React.ReactNode; still?: boolean; gait?: number; amp?: number; sitPose?: number; yaw?: number;
};

export const RickPerson: React.FC<RickProps> = ({ look, t, position = [0, 0, 0], scale = 1, seed = 1, pose = "idle", power = 1, lean = 0, tint = "#ffffff", face, expr = "neutral", handR, handL, still, gait = 1, amp = 1, sitPose, yaw = 0 }) => {
  const L = RLOOKS[look] ?? RLOOKS.ray; const ph = (seed * 2.399) % 6;
  const P: FaceP = face ?? PRESETS[expr] ?? P0;
  const boil = still ? 0 : Math.floor(t * 4 + seed) % 2;
  const headMat = useMemo(() => new THREE.MeshBasicMaterial({ transparent: true, alphaTest: 0.04, side: THREE.DoubleSide }), []);
  const torsoMat = useMemo(() => new THREE.MeshBasicMaterial({ transparent: true, alphaTest: 0.04, side: THREE.DoubleSide }), []);
  headMat.map = rickHead(look, P, seed, boil); headMat.color.set(tint); torsoMat.map = rickTorso(look, boil); torsoMat.color.set(tint);
  const pantsMat = useMemo(() => new THREE.MeshBasicMaterial({ color: L.pants, side: THREE.DoubleSide }), [L.pants]);
  const bob = still ? 0 : Math.sin(t * 2.4 + ph) * 0.012; const breathe = 1 + (still ? 0 : Math.sin(t * 2.4 + ph) * 0.015);
  const nod = still ? 0 : Math.sin(t * 1.3 + ph) * 0.05 + Math.pow(Math.max(0, Math.sin(t * 0.9 + ph * 1.7)), 6) * 0.06 + (pose === "sleep" ? 0.12 : 0);
  const a0 = angles(pose, t, ph, power);
  const a = still ? a0 : { as: a0.as + Math.sin(t * 1.3 + ph) * 0.1, ae: a0.ae + Math.sin(t * 1.9 + ph + 1) * 0.15, bs: a0.bs - Math.sin(t * 1.2 + ph + 2) * 0.1, be: a0.be - Math.sin(t * 1.7 + ph + 3) * 0.15 };
  const walking = pose === "walk"; const step = Math.sin(t * 7 * gait + ph);
  const tilt = P.tilt + nod;
  const Arm: React.FC<{ s: number; e: number; x: number; z: number; prop?: React.ReactNode }> = ({ s, e, x, z, prop }) => (
    <group position={[x, 1.64, z]} rotation={[0, 0, s]}>
      <mesh geometry={upGeo} material={ink} />
      <group position={[0, -UP + 0.01, 0.002]} rotation={[0, 0, e]}>
        <mesh geometry={lowGeo} material={ink} />
        <mesh geometry={handGeo} material={ink} position={[0, -LOW - 0.04, 0.002]} />
        <mesh geometry={handHi} material={hi} position={[-0.025, -LOW - 0.02, 0.004]} />
        {prop ? <group position={[0, -LOW - 0.05, 0.02]}>{prop}</group> : null}
      </group>
    </group>
  );
  return (
    <group position={[position[0], position[1] + 0.1, position[2]]} rotation={[0, still ? 0 : Math.sin(t * 0.8 + ph) * 0.2 + (walking ? Math.sin(t * 3.5 * gait + ph) * 0.1 : 0) + yaw, 0]} scale={[scale, scale, scale]}>
      <group position={[0, bob * 0.3, 0]}>
        {[-1, 1].map((side) => {
          const sw = walking ? side * step * 0.2 * amp : 0; const lift = walking ? Math.max(0, side * step) * 0.07 * Math.min(2, amp) : 0;
          return (
            <group key={side} position={[side * (sitPose ? 0.14 : 0.12), 0.86 + lift, sitPose ? 0.3 : -0.03]} rotation={[0, 0, sitPose ? 0 : sw]} scale={[1, sitPose ?? 1, 1]}>
              <mesh geometry={legGeo} material={ink} />
              <mesh geometry={footGeo} material={ink} position={[side * 0.07, -LEG, 0.002]} />
            </group>
          );
        })}
      </group>
      <group position={[0, bob + 0.9, 0]} rotation={[0, 0, lean + (still ? 0 : Math.sin(t * 1.15 + ph) * 0.04 + (walking ? Math.sin(t * 7 * gait + ph) * 0.03 : 0))]}><group position={[0, -0.9, 0]}>
        <Arm s={a.as} e={a.ae} x={-0.31} z={-0.01} prop={handL} />
        <mesh material={torsoMat} position={[0, 1.17, 0]} scale={[1, breathe, 1]}><planeGeometry args={[0.74, 1.11]} /></mesh>
        <group position={[0, 2.45, 0.03]} rotation={[0, still ? 0 : Math.sin(t * 0.9 + ph + 1) * 0.08, tilt]} scale={[1 + P.pop * 0.6, 1 + P.pop, 1]}>
          <group position={[0, -0.27, 0]}><mesh material={headMat} position={[0, 0.27, 0]}><planeGeometry args={[2, 2]} /></mesh></group>
        </group>
        <Arm s={a.bs} e={a.be} x={0.31} z={0.05} prop={handR} />
      </group></group>
    </group>
  );
};
