import * as THREE from "three";
import React, { useLayoutEffect } from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { RickPerson } from "./RickPerson";
import { PRESETS } from "../full/face";

const CAST: { look: string; expr: string; x: number; y: number; pose?: any }[] = [
  { look: "ray", expr: "deadpan", x: -3, y: 0 }, { look: "coaster", expr: "grin", x: 0, y: 0 }, { look: "rich", expr: "laugh", x: 3, y: 0 },
  { look: "clerk", expr: "worried", x: -3, y: -3.7 }, { look: "guard", expr: "angry", x: 0, y: -3.7 }, { look: "king", expr: "smug", x: 3, y: -3.7 },
  { look: "auditor", expr: "shock", x: -3, y: -7.4 }, { look: "clara", expr: "happy", x: 0, y: -7.4 }, { look: "ray", expr: "sad", x: 3, y: -7.4 },
];
const Rig: React.FC<{ y: number; z: number; fov: number }> = ({ y, z, fov }) => { const c = useThree((s) => s.camera) as THREE.PerspectiveCamera; useLayoutEffect(() => { c.fov = fov; c.position.set(0, y, z); c.lookAt(0, y, 0); c.updateProjectionMatrix(); c.updateMatrixWorld(); }); return null; };
export const RickSheet: React.FC = () => {
  const f = useCurrentFrame(); const { width, height } = useVideoConfig(); const t = f / 30;
  return (
    <AbsoluteFill style={{ background: "#ddd0ec" }}>
      <ThreeCanvas width={width} height={height} flat camera={{ fov: 40, position: [0, -3.2, 20] }} gl={{ antialias: true }}>
        <Rig y={-2.6} z={19} fov={40} /><color attach="background" args={["#ddd0ec"]} />
        {CAST.map((c, i) => <RickPerson key={i} look={c.look} face={PRESETS[c.expr]} t={t} position={[c.x, c.y, 0]} seed={i + 2} pose={c.pose ?? "idle"} still />)}
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
export const RickClose: React.FC<{ look?: string; expr?: string }> = ({ look = "ray", expr = "deadpan" }) => {
  const f = useCurrentFrame(); const { width, height } = useVideoConfig(); const t = f / 30;
  return (
    <AbsoluteFill style={{ background: "#2b3a30" }}>
      <ThreeCanvas width={width} height={height} flat camera={{ fov: 30, position: [0, 1.7, 5] }} gl={{ antialias: true }}>
        <Rig y={1.8} z={5.2} fov={30} /><color attach="background" args={["#2b3a30"]} />
        <RickPerson look={look} face={PRESETS[expr]} t={t} position={[0, 0, 0]} seed={3} still />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
