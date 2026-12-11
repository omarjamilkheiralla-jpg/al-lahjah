import * as THREE from "three";
import React from "react";
import { AbsoluteFill, useVideoConfig, useDelayRender } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { PostFX } from "../hotel/PostFX";
import { loadFonts } from "../full/fonts";
import { Env } from "../jar/pot";
import { loadPh, Ph } from "../showcase/ph";
import { Bear } from "./bear";
const Rig: React.FC<{ p: number[]; l: number[]; fov: number }> = ({ p, l, fov }) => { const c = useThree((s) => s.camera) as THREE.PerspectiveCamera; React.useLayoutEffect(() => { c.fov = fov; c.near = 0.1; c.far = 500; c.updateProjectionMatrix(); c.position.set(p[0], p[1], p[2]); c.lookAt(l[0], l[1], l[2]); c.updateMatrixWorld(); }); return null; };
export const BearTest: React.FC<{ view?: string }> = ({ view = "a" }) => {
  const { width, height } = useVideoConfig(); const [ok, setOk] = React.useState(false); const { delayRender, continueRender } = useDelayRender();
  React.useEffect(() => { const h = delayRender("a"); Promise.all([loadFonts(), loadPh(["wooden_military_crate", "ammo_box"])]).then(() => { setOk(true); continueRender(h); }); }, []);
  if (!ok) return <AbsoluteFill style={{ background: "#222" }} />;
  const t = 1.3;
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <ThreeCanvas width={width} height={height} flat shadows camera={{ fov: 40, position: [0, 1.6, 7] }} gl={{ antialias: true }}>
        <Rig p={view === "a" ? [0.3, 2.0, 11] : [1.5, 1.2, 3.4]} l={[0, 0.9, 0]} fov={view === "a" ? 42 : 34} />
        <color attach="background" args={["#c8b890"]} /><Env dusk={1} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[60, 60]} /><meshStandardMaterial color="#a89a70" roughness={1} /></mesh>
        <hemisphereLight args={["#fff0d0", "#6a5a40", 0.8]} /><directionalLight color="#ffe0b0" intensity={2.2} position={[4, 8, 6]} castShadow />
        <Bear t={t} p={[-2.2, 0, 0]} ry={0.5} seed={1} walk={0.2} />
        <Bear t={t} p={[-0.6, 0, 0]} ry={0.1} up={1} arms="down" seed={2} cap />
        <Bear t={t} p={[1.2, 0, 0]} ry={-0.2} up={1} arms="carry" seed={3} chevrons holding={<Ph id="wooden_military_crate" h={0.4} />} />
        <Bear t={t} p={[2.8, 0, 0.3]} ry={-0.4} up={1} arms="salute" seed={4} cap mood="happy" />
        <Bear t={t} p={[-1.4, 0, 2.0]} ry={0.3} cub sit seed={5} mood="surprised" />
        <Bear t={t} p={[0.6, 0, 2.2]} ry={-0.2} cub up={0.1} seed={6} mood="sleepy" />
        <Bear t={t} p={[2.0, 0, 2.2]} ry={-0.5} bronze up={1} seed={7} />
        <PostFX focus={7} range={6} bokeh={0.8} frame={0} grain={0.1} contrast={0.1} sat={0.1} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
