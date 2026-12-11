import React from "react";
import { AbsoluteFill } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { PostFX } from "../hotel/PostFX";
import { RealCat, loadCats } from "./realcat";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
const Rig: React.FC<{ p: number[]; l: number[] }> = ({ p, l }) => { const c = useThree((s) => s.camera) as THREE.PerspectiveCamera; React.useLayoutEffect(() => { c.fov = 30; c.near = 0.05; c.far = 100; c.updateProjectionMatrix(); c.position.set(p[0], p[1], p[2]); c.lookAt(l[0], l[1], l[2]); c.updateMatrixWorld(); }); return null; };
export const CatTest: React.FC<{ view?: string }> = ({ view = "side" }) => {
  const [ok, setOk] = React.useState(false); React.useEffect(() => { loadCats().then(() => setOk(true)); }, []);
  if (!ok) return null;
  const side = view === "side";
  const cam = side ? [0, 1.0, 9] : [7, 1.0, 5.2]; const poses: any[] = [["sit", 0], ["walk", 0.25], ["sit", 0.9], ["lie", 0], ["stand", 0]];
  return (
    <AbsoluteFill style={{ background: "#9ab" }}>
      <ThreeCanvas width={1600} height={500} flat camera={{ fov: 30, position: cam as any }}>
        <Rig p={cam} l={[0, 0.5, 0]} /><color attach="background" args={["#b8c8d8"]} />
        <hemisphereLight args={["#fff", "#886", 1.4]} /><directionalLight position={[3, 6, 5]} intensity={2.2} />
        {poses.map(([pose, x], i) => <RealCat key={i} t={1} p={[-4 + i * 2, 0, 0]} ry={side ? PI2 : 0.7} scale={2.0} pose={pose} walk={x} dip={pose === "sit" && x > 0.5 ? 1 : 0} sash={i === 0} bandage={i === 3} mood="happy" />)}
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
const PI2 = Math.PI / 2;
