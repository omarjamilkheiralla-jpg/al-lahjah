import * as THREE from "three";
import React, { useLayoutEffect } from "react";
import { AbsoluteFill, useDelayRender, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { PostFX } from "../hotel/PostFX";
import { loadFonts } from "../full/fonts";
import { OUT } from "../full/paint";
import { loadModels } from "../japan/models";
import { loadPh } from "./ph";
import { DetailedOffice } from "./scenes1";
import { StageRoom, GraveCutaway, RingTown } from "./scenes2";
import { MineTunnel, TwoArmies } from "./scenes3";
import { Env } from "../jar/pot";

const Spot: React.FC<{ from: [number, number, number]; to: [number, number, number]; color?: string; intensity: number; angle: number; penumbra?: number; map?: number }> = ({ from, to, color = "#ffe2a8", intensity, angle, penumbra = 0.2, map = 4096 }) => {
  const tg = React.useMemo(() => { const o = new THREE.Object3D(); o.position.set(...to); return o; }, [to[0], to[1], to[2]]);
  return <><primitive object={tg} /><spotLight color={color} intensity={intensity} position={from} angle={angle} penumbra={penumbra} decay={1.5} distance={40} castShadow shadow-mapSize-width={map} shadow-mapSize-height={map} shadow-bias={-0.0003} target={tg} /></>;
};

type Cam = { p: [number, number, number]; l: [number, number, number]; fov: number; roll?: number };
const Rig: React.FC<Cam> = ({ p, l, fov, roll = 0 }) => { const c = useThree((s) => s.camera) as THREE.PerspectiveCamera; useLayoutEffect(() => { c.fov = fov; c.near = 0.1; c.far = 400; c.updateProjectionMatrix(); c.position.set(...p); c.up.set(0, 1, 0); c.lookAt(...l); c.rotateZ(roll); c.updateMatrixWorld(); }); return null; };

const PH_IDS = ["potted_plant_02", "potted_plant_04", "modern_ceiling_lamp_01", "wooden_table_02", "modern_arm_chair_01", "Lantern_01", "tea_set_01", "ceramic_vase_01", "CoffeeCart_01", "Barrel_01", "wine_barrel_01", "barrel_03", "wine_bottles_01", "tea_set_01", "brass_goblets", "jug_01", "wooden_bowl_01", "brass_vase_02", "ceramic_vase_01", "Shelf_01", "wooden_display_shelves_01", "vintage_cabinet_01", "book_encyclopedia_set_01", "CoffeeCart_01", "industrial_wall_lamp", "brass_diya_lantern"];

type Def = { bg: string; fog: [string, number, number]; cam: Cam; focus: number; range: number; bokeh: number; contrast?: number; grain?: number; sat?: number; vig?: number; env?: boolean | number; render: (t: number) => React.ReactNode; overlay?: React.ReactNode };

const STRIPES = (angle: number, a: number, mask: string) => <AbsoluteFill style={{ background: `repeating-linear-gradient(${angle}deg, rgba(255,226,170,0) 0px, rgba(255,226,170,0) 34px, rgba(255,232,180,${a}) 34px, rgba(255,232,180,${a}) 62px)`, mixBlendMode: "soft-light", WebkitMaskImage: mask, maskImage: mask }} />;

export const DEFS: Record<string, Def> = {
  office: { bg: "#d8c9a6", fog: ["#e8d9b8", 18, 46], cam: { p: [1.7, 1.9, 0.9], l: [-0.55, 1.2, -3.2], fov: 60 }, focus: 4.4, range: 3.4, bokeh: 2.2, contrast: 0.1, env: true,
    render: (t) => (<>
      <DetailedOffice t={t} />
      <hemisphereLight args={["#ffe9c8", "#8a7458", 0.45]} />
      <Spot from={[-4.2, 4.0, -9.6]} to={[0.4, 0.8, -2.4]} intensity={430} angle={0.42} />
      <pointLight color="#9fd8d0" intensity={22} distance={14} decay={1.7} position={[-5, 2.4, 1]} />
      <pointLight color="#ffd08a" intensity={30} distance={13} decay={1.6} position={[1.5, 3.2, -1]} />
    </>),
    overlay: STRIPES(112, 0.3, "radial-gradient(ellipse 70% 46% at 50% 46%, #000 30%, transparent 82%)") },
};

DEFS.stage = { bg: "#0b0f0d", fog: ["#101812", 12, 34], cam: { p: [0, 1.9, 10.2], l: [0, 1.7, 0.4], fov: 48 }, focus: 10.2, range: 6, bokeh: 1.8, contrast: 0.14, vig: 0.45, env: 1, render: (t) => (<><StageRoom t={t} /><hemisphereLight args={["#5a6a52", "#2a1c10", 0.7]} /></>) };
DEFS.graves = { bg: "#0e1430", fog: ["#18224a", 18, 60], cam: { p: [0, -1.6, 16.5], l: [0, -1.8, 0], fov: 48 }, focus: 16.5, range: 9, bokeh: 1.4, contrast: 0.12, vig: 0.5, render: (t) => <GraveCutaway t={t} /> };
DEFS.town = { bg: "#a8d0f0", fog: ["#cfe4f4", 90, 220], cam: { p: [0, 88, 24], l: [0, 0, 1], fov: 38 }, focus: 96, range: 70, bokeh: 0.8, contrast: 0.1, vig: 0.3, render: (t) => <RingTown t={t} /> };

DEFS.mine = { bg: "#2a1a0c", fog: ["#4a3018", 10, 40], cam: { p: [0, 1.55, 8.4], l: [0, 1.5, -8], fov: 52 }, focus: 8.5, range: 7, bokeh: 1.6, contrast: 0.16, vig: 0.5, sat: 0.2, env: 1, render: (t) => <MineTunnel t={t} /> };
DEFS.armies = { bg: "#9fd0f2", fog: ["#cfe6f6", 70, 200], cam: { p: [0, 3.0, 27], l: [0, 2.2, -14], fov: 58 }, focus: 24, range: 30, bokeh: 1.4, contrast: 0.12, vig: 0.32, sat: 0.2, env: true, render: (t) => <TwoArmies t={t} /> };

export const Showcase: React.FC<{ scene: string }> = ({ scene }) => {
  OUT.k = 1.35; // slightly thicker outlines on every character (user request)
  const f = useCurrentFrame(); const { width, height } = useVideoConfig(); const t = 3 + f / 30;
  const [ok, setOk] = React.useState(false); const { delayRender, continueRender } = useDelayRender();
  React.useEffect(() => { const h = delayRender("assets"); Promise.all([loadFonts(), loadModels(), loadPh(PH_IDS)]).then(() => { setOk(true); continueRender(h); }); }, [delayRender, continueRender]);
  const D = DEFS[scene]; if (!D) return <AbsoluteFill style={{ background: "#400" }} />;
  if (!ok) return <AbsoluteFill style={{ background: D.bg }} />;
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <ThreeCanvas width={width} height={height} flat shadows camera={{ fov: D.cam.fov, position: D.cam.p }} gl={{ antialias: true }}>
        <fog attach="fog" args={D.fog} /><color attach="background" args={[D.bg]} />
        <Rig {...D.cam} />
        {D.env ? <Env dusk={D.env === true ? 0 : 1} /> : null}
        {D.render(t)}
        <PostFX focus={D.focus} range={D.range} bokeh={D.bokeh} frame={f} grain={D.grain ?? 0.16} contrast={D.contrast ?? 0.1} sat={D.sat ?? 0.14} />
      </ThreeCanvas>
      {D.overlay}
      <AbsoluteFill style={{ background: `radial-gradient(ellipse at 50% 46%, rgba(0,0,0,0) 52%, rgba(10,6,4,${D.vig ?? 0.42}) 100%)` }} />
    </AbsoluteFill>
  );
};
