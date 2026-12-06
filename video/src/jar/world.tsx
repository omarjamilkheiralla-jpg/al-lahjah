import * as THREE from "three";
import React from "react";
import { Bx, Cy, Sp, Glow, M, type V3 } from "../eiffel/kit";
import { tja } from "./tex";
import { ttx } from "../tama/tex";
import { Forest, Roof } from "../tama/world";
import { sm, clamp } from "./timeline";

const bronze = () => M("#ffffff", tja("bronze", 3, 3), 0.35, "#3a2008", 0.25, { metalness: 0.65 });
const gold = () => M("#f2c53d", null, 0.25, "#a87a14", 0.4, { metalness: 0.7 });
const toadM = () => M("#6a7a4a", null, 0.6);
const red = () => M("#ffffff", tja("redwood", 1, 2), 0.6);

/** the eight dragons: index 4 faces west (-x) */
export const ang = (i: number) => (i / 8) * Math.PI * 2;
const R = 1.28;
export type Drops = { k: number; t0: number }[]; // dragon index + time its ball drops
/** ball height: rests in the dragon's mouth, falls into the toad over 0.45 s after t0 */
export const ballY = (t: number, t0: number | null) => (t0 === null || t < t0 ? 1.62 : 1.62 - (1.62 - 0.52) * clamp((t - t0) / 0.45) ** 2);

const Dragon: React.FC<{ i: number; drop: number | null; t: number }> = ({ i, drop, t }) => {
  const a = ang(i); const jaw = drop !== null ? sm(clamp((t - drop + 0.12) / 0.12)) * (1 - sm(clamp((t - drop - 0.7) / 0.5))) : 0;
  return (
    <group rotation={[0, -a + Math.PI / 2, 0]}>
      <group position={[0, 0, R]}>
        {/* neck + head + horns + eyes (faces outward, +z) */}
        <Cy r={0.13} h={0.9} p={[0, 1.55, -0.22]} m={bronze()} rot={[0.5, 0, 0]} s={12} />
        <Sp r={0.24} p={[0, 1.85, 0.15]} m={bronze()} sc={[1, 0.85, 1.5]} />
        <group position={[0, 1.7, 0.4]} rotation={[jaw * 0.6, 0, 0]}><Bx g={[0.26, 0.07, 0.34]} p={[0, 0, 0.05]} m={bronze()} /></group>
        <Cy r={0.04} h={0.3} p={[-0.1, 2.05, 0.05]} m={bronze()} rot={[-0.5, 0, 0.3]} s={6} /><Cy r={0.04} h={0.3} p={[0.1, 2.05, 0.05]} m={bronze()} rot={[-0.5, 0, -0.3]} s={6} />
        <Sp r={0.045} p={[-0.11, 1.92, 0.3]} m={M("#fff4c8", null, 0.3, "#ffd070", 1)} /><Sp r={0.045} p={[0.11, 1.92, 0.3]} m={M("#fff4c8", null, 0.3, "#ffd070", 1)} />
        {/* the ball */}
        <Sp r={0.1} p={[0, ballY(t, drop), 0.52]} m={gold()} />
        {/* the toad below, mouth open */}
        <Sp r={0.34} p={[0, 0.32, 0.45]} m={toadM()} sc={[1.2, 0.6, 1]} />
        <Sp r={0.12} p={[-0.18, 0.55, 0.38]} m={toadM()} /><Sp r={0.12} p={[0.18, 0.55, 0.38]} m={toadM()} />
        <Bx g={[0.26, 0.05, 0.14]} p={[0, 0.44, 0.74]} m={M("#14100a", null, 0.9)} />
      </group>
    </group>
  );
};
export const Jar: React.FC<{ t: number; drops?: Drops }> = ({ t, drops = [] }) => (
  <group>
    <Bx g={[3.8, 0.3, 3.8]} p={[0, 0.15, 0]} m={M("#ffffff", tja("stone", 3, 3), 0.9)} />
    <Sp r={1.28} p={[0, 1.05, 0]} m={bronze()} sc={[1, 0.82, 1]} />
    <Cy r={0.85} rb={1.05} h={0.5} p={[0, 1.95, 0]} m={bronze()} s={32} />
    <Cy r={0.9} h={0.12} p={[0, 2.25, 0]} m={bronze()} s={32} /><Sp r={0.42} p={[0, 2.38, 0]} m={bronze()} sc={[1, 0.6, 1]} /><Sp r={0.08} p={[0, 2.72, 0]} m={gold()} />
    {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => <Dragon key={i} i={i} t={t} drop={drops.find((d) => d.k === i)?.t0 ?? null} />)}
    <mesh position={[0, 0.32, 2.2]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[0.1, 0.1]} /><meshBasicMaterial color="#000" /></mesh>
  </group>
);
/** half-cut jar: you see the pendulum swing and the lever push one dragon's jaw */
export const JarCut: React.FC<{ t: number; t0: number }> = ({ t, t0 }) => {
  const k = t - t0; const sw = k < 0 ? 0 : Math.sin(k * 9) * 0.35 * Math.exp(-k * 0.9); const hit = k > 0.5 ? sm(clamp((k - 0.5) / 0.2)) : 0;
  return (
    <group>
      <Bx g={[3.8, 0.3, 3.8]} p={[0, 0.15, 0]} m={M("#ffffff", tja("stone", 3, 3), 0.9)} />
      <mesh position={[0, 1.2, 0]}><cylinderGeometry args={[1.25, 1.1, 1.8, 40, 1, true, Math.PI * 0.12, Math.PI * 1.76]} /><meshStandardMaterial map={tja("bronze", 3, 2)} side={THREE.DoubleSide} roughness={0.4} metalness={0.5} /></mesh>
      <Cy r={1.25} h={0.08} p={[0, 2.12, 0]} m={bronze()} s={32} />
      <group position={[0, 2.08, 0]} rotation={[0, 0, sw]}>
        <Cy r={0.035} h={1.3} p={[0, -0.65, 0]} m={M("#c8c4b8", null, 0.3, undefined, 1, { metalness: 0.6 })} s={8} /><Sp r={0.24} p={[0, -1.35, 0]} m={bronze()} />
      </group>
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const L = i === 4 ? 0.35 + hit * 0.18 : 0.35; return <group key={i} rotation={[0, -ang(i), 0]}><Bx g={[0.9, 0.06, 0.06]} p={[0.5 + (i === 4 ? hit * 0.18 : 0), 0.78, 0]} m={M("#c8c4b8", null, 0.3, undefined, 1, { metalness: 0.6 })} /><Sp r={0.07} p={[L + 0.9, 0.78, 0]} m={gold()} /></group>; })}
      <Glow p={[0, 1.2, 0]} s={3} c="#ffd890" o={0.25} />
    </group>
  );
};

/** Han courtyard: stone floor, red pillared hall, tiled roofs, lanterns, gate, real trees around */
export const Courtyard: React.FC<{ dusk?: number }> = ({ dusk = 0 }) => {
  const sky = dusk > 0.5 ? "#f3c898" : "#d8e8e0";
  return (
    <group>
      <Bx g={[120, 0.2, 120]} p={[0, -0.1, 0]} m={M("#ffffff", tja("stone", 30, 30), 0.9)} />
      {/* the great hall behind the jar */}
      <Bx g={[22, 0.8, 8]} p={[0, 0.4, -12]} m={M("#ffffff", tja("stone", 6, 2), 0.9)} />
      <Bx g={[20, 5.2, 0.6]} p={[0, 3.4, -15.6]} m={M("#ffffff", tja("redwood", 5, 1.4), 0.7)} />
      {[-9, -6, -3, 0, 3, 6, 9].map((x) => <Cy key={x} r={0.4} h={5.4} p={[x, 3.5, -9.4]} m={red()} s={14} />)}
      <Roof p={[0, 7.2, -12.2]} w={22} d={9.5} />
      <Bx g={[22.6, 0.4, 9.2]} p={[0, 6.0, -12.2]} m={M("#4a3a2a", null, 0.8)} />
      {[-7, 0, 7].map((x) => <group key={x} position={[x, 3.0, -9.1]}><Cy r={0.04} h={0.9} p={[0, 0.7, 0]} m={M("#3a2a1a", null, 0.8)} s={6} /><Sp r={0.32} p={[0, 0, 0]} m={M("#e0302a", null, 0.5, "#ff7a4a", 0.9)} sc={[1, 1.15, 1]} /><Glow p={[0, 0, 0]} s={2.2} c="#ffb070" o={0.5} /></group>)}
      {/* side walls and gate */}
      {[-1, 1].map((s) => <Bx key={s} g={[0.6, 2.6, 30]} p={[s * 16, 1.3, 2]} m={M("#ffffff", tja("redwood", 8, 1), 0.7)} />)}
      <Bx g={[32.6, 0.3, 0.9]} p={[0, 2.8, -14]} m={M("#4a3a2a", null, 0.8)} cast={false} />
      <group position={[0, 0, 15]}><Cy r={0.4} h={5} p={[-3, 2.5, 0]} m={red()} s={14} /><Cy r={0.4} h={5} p={[3, 2.5, 0]} m={red()} s={14} /><Bx g={[7.6, 0.6, 1.2]} p={[0, 5.1, 0]} m={M("#4a3a2a", null, 0.8)} /><Roof p={[0, 5.9, 0]} w={7.6} d={2.4} /></group>
<>{[[-3.5,5,2.2,1.3],[4,7,1.6,1.0],[-6,2,1.2,0.8],[6.5,2.5,1.8,1.1],[0.5,9,2.4,1.2]].map(([x,z,a,b],i)=><mesh key={"pd"+i} position={[x,0.012,z]} rotation={[-Math.PI/2,0,i]} scale={[a,b,1]}><circleGeometry args={[1,28]} /><meshStandardMaterial color={sky} roughness={0.04} metalness={0.5} transparent opacity={0.8} /></mesh>)}</>
      <Forest />
      <fog attach="fog" args={[sky, 36, 150]} /><color attach="background" args={[sky]} /><mesh><sphereGeometry args={[170, 24, 16]} /><meshBasicMaterial color={sky} side={THREE.BackSide} fog={false} /></mesh>
      <hemisphereLight args={[dusk > 0.5 ? "#ffd2a0" : "#f2f6ff", "#8a7a68", dusk > 0.5 ? 0.9 : 1.05]} />
      <directionalLight color={dusk > 0.5 ? "#ff9a5a" : "#fff0d0"} intensity={dusk > 0.5 ? 2.0 : 1.5} position={[dusk > 0.5 ? -14 : 10, 16, 12]} castShadow shadow-mapSize-width={2048} shadow-mapSize-height={2048} shadow-camera-left={-20} shadow-camera-right={20} shadow-camera-top={18} shadow-camera-bottom={-14} shadow-camera-near={1} shadow-camera-far={60} shadow-bias={-0.0008} />
    </group>
  );
};

/** the distant village (shakes during the earthquake) */
export const Village: React.FC<{ t: number; t0: number }> = ({ t, t0 }) => {
  const k = t - t0; const sh = k < 0 ? 0 : Math.sin(k * 38) * 0.09 * Math.exp(-k * 0.6);
  return (
    <group>
      <Bx g={[160, 0.2, 160]} p={[0, -0.1, 0]} m={M("#c8b078", null, 0.95)} />
      {[[-5, -3], [0, -6], [5, -2.5], [-2.5, 2.5], [3.2, 3.6], [-7.5, 1.5]].map(([x, z], i) => <group key={i} position={[x + sh * (i % 2 ? 1 : -1), 0, z]} rotation={[0, 0, sh * 0.5]}><Bx g={[2.6, 1.8, 2.2]} p={[0, 0.9, 0]} m={M("#c8a070", null, 0.95)} /><Bx g={[3.2, 0.2, 1.6]} p={[0, 2.1, -0.5]} r={[0.5, 0, 0]} m={M("#5a4a3a", null, 0.8)} /><Bx g={[3.2, 0.2, 1.6]} p={[0, 2.1, 0.5]} r={[-0.5, 0, 0]} m={M("#5a4a3a", null, 0.8)} /></group>)}
      {Array.from({ length: 14 }, (_, i) => <Glow key={i} p={[-6 + (i % 7) * 2, 0.8 + (i % 3) * 0.7, -2 + Math.floor(i / 7) * 5]} s={k > 0 ? 2.4 : 0.01} c="#d8c090" o={Math.max(0, 0.45 * Math.exp(-Math.max(0, k) * 0.25))} />)}
      <fog attach="fog" args={["#e8d8b0", 20, 90]} /><color attach="background" args={["#e8d8b0"]} />
      <hemisphereLight args={["#fff2dc", "#8a7a68", 1.1]} /><directionalLight color="#fff0d0" intensity={1.4} position={[8, 14, 8]} castShadow />
    </group>
  );
};
export const MapBoard: React.FC<{ p: V3 }> = ({ p }) => <group position={p}><Bx g={[3.4, 4.4, 0.18]} p={[0, 2.4, 0]} m={M("#6a4a1a", null, 0.7)} /><mesh position={[0, 2.4, 0.1]}><planeGeometry args={[3.1, 4.1]} /><meshBasicMaterial map={tja("map")} /></mesh>{[-1.3, 1.3].map((x) => <Cy key={x} r={0.08} h={2.2} p={[x, 1.1, -0.1]} m={M("#6a4a1a", null, 0.8)} s={8} />)}</group>;
