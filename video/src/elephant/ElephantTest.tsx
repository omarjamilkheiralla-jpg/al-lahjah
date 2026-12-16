import React from "react";
import { AbsoluteFill, useDelayRender } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { RealElephant, loadElephant, type EAct } from "./realelephant";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
const Rig: React.FC<{ p: number[]; l: number[] }> = ({ p, l }) => { const c = useThree((s) => s.camera) as THREE.PerspectiveCamera; React.useLayoutEffect(() => { c.fov = 30; c.near = 0.05; c.far = 200; c.updateProjectionMatrix(); c.position.set(p[0], p[1], p[2]); c.lookAt(l[0], l[1], l[2]); c.updateMatrixWorld(); }); return null; };
export const ElephantTest: React.FC<{ debug?: boolean; view?: string; rot?: [number, number, number][] }> = ({ debug = true, view = "side", rot }) => {
  if (view === "head") return <HeadTest rot={rot} />;
  const [ok, setOk] = React.useState(false); const { delayRender, continueRender } = useDelayRender(); React.useEffect(() => { const h = delayRender("el"); loadElephant().then(() => { setOk(true); continueRender(h); }); }, []);
  if (!ok) return null;
  const rots: any[] = [undefined, [[0.6, 0, 0], [0, 0, 0], [0, 0, 0]], [[-0.6, 0, 0], [0, 0, 0], [0, 0, 0]], [[0, 0.6, 0], [0, 0, 0], [0, 0, 0]], [[0, 0, 0.6], [0, 0, 0], [0, 0, 0]], [[0, -0.6, 0], [0, 0, 0], [0, 0, 0]]];
  const acts: [EAct, number][] = [["Idle", 0.5], ["Idle", 0.5], ["Idle", 0.5], ["Idle", 0.5], ["Idle", 0.5], ["Idle", 0.5]];
  const side = view === "side";
  const cam = side ? [0, 2.5, 30] : [5, 2.2, 7];
  return (
    <AbsoluteFill style={{ background: "#9ab" }}>
      <ThreeCanvas width={1800} height={600} flat camera={{ fov: 30, position: cam as any }}>
        <Rig p={cam} l={side ? [0, 2.5, 0] : [0, 1, 0]} /><color attach="background" args={["#b8c8d8"]} />
        <hemisphereLight args={["#fff", "#886", 1.4]} /><directionalLight position={[3, 6, 5]} intensity={2.2} />
        {acts.map(([a, tt], i) => <RealElephant key={i} t={tt} actT={tt} p={side ? [-15.5 + i * 6.2, 0, 0] : [-6 + i * 2.6, 0, 0]} ry={side ? Math.PI / 2 : 0.9} scale={side ? 0.5 : 0.3} act={a} debug={debug} trunkRot={rots[i]} />)}
      </ThreeCanvas>
    </AbsoluteFill>
  );
};

const HeadTest: React.FC<{ rot?: [number, number, number][] }> = ({ rot }) => {
  const [ok, setOk] = React.useState(false); const { delayRender, continueRender } = useDelayRender(); React.useEffect(() => { const h = delayRender("el"); loadElephant().then(() => { setOk(true); continueRender(h); }); }, []);
  if (!ok) return null;
  const cam = [0.5, 1.6, 12]; const l = [0.5, 1.5, 0];
  return (
    <AbsoluteFill style={{ background: "#9ab" }}>
      <ThreeCanvas width={1800} height={600} flat camera={{ fov: 30, position: cam as any }}>
        <Rig p={cam} l={l} /><color attach="background" args={["#b8c8d8"]} />
        <hemisphereLight args={["#fff", "#886", 1.4]} /><directionalLight position={[3, 6, 5]} intensity={2.2} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}><planeGeometry args={[40, 40]} /><meshStandardMaterial color="#c8a070" /></mesh><RealElephant t={0.5} actT={0.5} p={[0, 0, 0]} ry={Math.PI / 2} scale={0.5} act="Idle" trunkRot={rot} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
