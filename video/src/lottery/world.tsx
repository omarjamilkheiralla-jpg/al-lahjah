import * as THREE from "three";
import React from "react";
import { Bx, Cy, Sp, Glow, M, type V3 } from "../eiffel/kit";
import { ltx } from "./tex";
import { tsx } from "../store/tex";

const wood = () => M("#8a5a34", null, 0.7);
const dark = () => M("#2a2c34", null, 0.5);
const steel = () => M("#aeb4be", null, 0.3, undefined, 1, { metalness: 0.5 });
const lamp = (x: number, y: number, z: number, k: number) => (
  <group key={k} position={[x, y, z]}>
    <Cy r={0.02} h={1.2} p={[0, 0.6, 0]} m={dark()} s={5} cast={false} />
    <mesh position={[0, 0, 0]}><coneGeometry args={[0.55, 0.4, 20, 1, true]} /><meshStandardMaterial color="#2f9f93" emissive="#2f9f93" emissiveIntensity={0.25} side={THREE.DoubleSide} roughness={0.5} /></mesh>
    <Sp r={0.14} p={[0, -0.14, 0]} m={M("#fff4c8", null, 0.3, "#fff4c8", 2)} />
    <Glow p={[0, -0.3, 0]} s={3.4} c="#ffe2a0" o={0.35} />
    <pointLight color="#ffe6b8" intensity={14} distance={11} decay={1.6} position={[0, -0.4, 0]} />
  </group>
);

/** convenience store: checkered floor, green/orange walls, shelves, counter with register, window, door */
export const Shop: React.FC<{ daylight?: boolean }> = ({ daylight = true }) => (
  <group>
    <Bx g={[18, 0.2, 18]} p={[0, -0.1, 0]} m={M("#ffffff", ltx("floor", 9, 9), 0.35, "#a8a094", 0.12)} />
    {/* back wall + shelves */}
    <Bx g={[18, 5.4, 0.3]} p={[0, 2.7, -5.2]} m={M("#ffffff", ltx("wallGreen", 5, 1.4), 0.9)} />
    {[-5.5, -1.8, 1.8, 5.5].map((x, i) => <group key={i} position={[x, 0, -4.7]}>
      <Bx g={[3.0, 2.8, 0.7]} p={[0, 1.4, 0]} m={M("#e0d8c8", null, 0.7)} />
      <mesh position={[0, 1.5, 0.37]}><planeGeometry args={[2.8, 2.4]} /><meshStandardMaterial map={tsx("shelf")} emissive="#ffffff" emissiveMap={tsx("shelf")} emissiveIntensity={0.25} roughness={0.7} /></mesh>
    </group>)}
    {/* side walls */}
    <Bx g={[0.3, 5.4, 18]} p={[-9, 2.7, 0]} m={M("#ffffff", ltx("wallGreen", 5, 1.4), 0.9)} />
    <Bx g={[0.3, 1.4, 18]} p={[9, 0.7, 0]} m={M("#ffffff", ltx("wallGreen", 5, 0.4), 0.9)} /><Bx g={[0.3, 1.4, 18]} p={[9, 4.7, 0]} m={M("#c9a35a", null, 0.9)} />
    {/* right wall window to the outside, with frame */}
    <mesh position={[8.82, 2.65, 0]} rotation={[0, -Math.PI / 2, 0]}><planeGeometry args={[18, 2.7]} /><meshBasicMaterial map={ltx("outside")} /></mesh>
    {[-6, 0, 6].map((z) => <Bx key={z} g={[0.4, 2.8, 0.18]} p={[8.9, 2.65, z]} m={M("#f2eadb", null, 0.7)} />)}
    {/* counter */}
    <Bx g={[7, 0.8, 1.3]} p={[0, 0.4, 0]} m={M("#c98a3a", null, 0.6)} />
    <Bx g={[7.3, 0.1, 1.5]} p={[0, 0.85, 0]} m={M("#f4efe2", null, 0.35)} />
    <Bx g={[7.0, 0.18, 1.32]} p={[0, 0.09, 0]} m={dark()} />
    {/* register + lotto terminal */}
    <Bx g={[0.8, 0.5, 0.6]} p={[2.4, 1.15, -0.2]} m={M("#d8d4c8", null, 0.5)} /><Bx g={[0.7, 0.35, 0.04]} p={[2.4, 1.55, -0.3]} m={dark()} r={[-0.25, 0, 0]} />
    <Bx g={[0.5, 0.18, 0.5]} p={[-2.5, 0.99, 0.1]} m={M("#c7312a", null, 0.4)} />
    {/* hanging LOTTO sign + store sign */}
    {[-1.1, 1.1].map((x) => <Cy key={x} r={0.015} h={1.2} p={[x, 4.6, -3]} m={steel()} s={5} cast={false} />)}
    <mesh position={[0, 3.7, -3]}><planeGeometry args={[2.6, 0.87]} /><meshBasicMaterial map={ltx("signLotto")} transparent /></mesh>
    <mesh position={[-6, 3.6, -5.03]}><planeGeometry args={[3.2, 0.8]} /><meshBasicMaterial map={ltx("signStore")} /></mesh>
    {/* door on the left wall */}
    <Bx g={[0.2, 3.1, 1.8]} p={[-8.82, 1.55, 3.2]} m={M("#b0562b", null, 0.6)} /><mesh position={[-8.7, 1.8, 3.2]} rotation={[0, Math.PI / 2, 0]}><planeGeometry args={[1.2, 1.4]} /><meshBasicMaterial map={ltx("outside")} /></mesh>
<mesh position={[0, 5.4, 0]} rotation={[Math.PI / 2, 0, 0]}><planeGeometry args={[18, 18]} /><meshStandardMaterial map={ltx("ceil")} roughness={0.9} side={THREE.DoubleSide} /></mesh>
    {lamp(-3, 4.6, 0.5, 1)}{lamp(3, 4.6, 0.5, 2)}{lamp(0, 4.6, 4.5, 3)}
    <hemisphereLight args={[daylight ? "#fff4e0" : "#8a9ac8", "#b8aa94", daylight ? 1.1 : 0.5]} />
    <directionalLight color="#fff0d0" intensity={1.3} position={[6, 12, 8]} castShadow shadow-mapSize-width={2048} shadow-mapSize-height={2048} shadow-camera-left={-10} shadow-camera-right={10} shadow-camera-top={10} shadow-camera-bottom={-10} shadow-camera-near={1} shadow-camera-far={40} shadow-bias={-0.0006} />
  </group>
);

/** lottery / ombudsman office: wood floor, teal wall, big desk, filing cabinets, window, framed pictures */
export const Office: React.FC = () => (
  <group>
    <Bx g={[18, 0.2, 18]} p={[0, -0.1, 0]} m={M("#ffffff", ltx("wood", 6, 6), 0.55)} />
    <Bx g={[18, 5.4, 0.3]} p={[0, 2.7, -5.2]} m={M("#ffffff", ltx("wallTeal", 5, 1.4), 0.9)} />
    <Bx g={[0.3, 5.4, 18]} p={[-9, 2.7, 0]} m={M("#ffffff", ltx("wallTeal", 5, 1.4), 0.9)} /><Bx g={[0.3, 5.4, 18]} p={[9, 2.7, 0]} m={M("#ffffff", ltx("wallTeal", 5, 1.4), 0.9)} />
    {/* window on the back wall */}
    <Bx g={[3.4, 2.4, 0.2]} p={[-5, 3.0, -5.02]} m={M("#f2eadb", null, 0.6)} />
    <mesh position={[-5, 3.0, -4.9]}><planeGeometry args={[3.0, 2.0]} /><meshBasicMaterial map={ltx("outside")} /></mesh>
    {/* desk */}
    <Bx g={[4.6, 0.12, 1.8]} p={[0, 0.82, -1.9]} m={wood()} /><Bx g={[4.4, 0.76, 1.6]} p={[0, 0.38, -1.9]} m={M("#7a4a2a", null, 0.7)} />
    <Bx g={[0.6, 0.04, 0.8]} p={[-1.3, 0.9, -1.7]} m={M("#f6f1e4", null, 0.7)} /><Bx g={[0.6, 0.04, 0.8]} p={[1.4, 0.91, -1.9]} m={M("#f6f1e4", null, 0.7)} r={[0, 0.3, 0]} />
    {/* filing cabinets + pictures */}
    {[3.2, 5.2].map((x) => <Bx key={x} g={[1.6, 3.0, 0.9]} p={[x, 1.5, -4.5]} m={M("#a9b6c4", null, 0.5)} />)}
    <mesh position={[3.2, 4.2, -5.03]}><planeGeometry args={[1.3, 1.0]} /><meshBasicMaterial map={ltx("outside")} /></mesh>
    {/* wall calendar frame */}
    <Bx g={[1.9, 2.4, 0.1]} p={[0, 3.2, -5.05]} m={M("#2a2a32", null, 0.5)} /><mesh position={[0, 3.2, -4.98]}><planeGeometry args={[1.7, 2.18]} /><meshBasicMaterial map={ltx("cal2001")} /></mesh>
<mesh position={[0, 5.4, 0]} rotation={[Math.PI / 2, 0, 0]}><planeGeometry args={[18, 18]} /><meshStandardMaterial map={ltx("ceil")} roughness={0.9} side={THREE.DoubleSide} /></mesh>
    {lamp(-2.5, 4.7, 0.2, 1)}{lamp(2.5, 4.7, 0.2, 2)}
    <hemisphereLight args={["#fff2dc", "#b8aa94", 1.0]} />
    <directionalLight color="#fff0d0" intensity={1.1} position={[-5, 10, 8]} castShadow shadow-mapSize-width={2048} shadow-mapSize-height={2048} shadow-camera-left={-10} shadow-camera-right={10} shadow-camera-top={10} shadow-camera-bottom={-10} shadow-camera-near={1} shadow-camera-far={40} shadow-bias={-0.0006} />
  </group>
);

export const TicketMesh: React.FC<{ p: V3; r?: V3; s?: number; glow?: number }> = ({ p, r = [0, 0, 0], s = 1, glow = 0 }) => (
  <group position={p} rotation={r} scale={s}>
    <mesh><planeGeometry args={[0.42, 0.27]} /><meshBasicMaterial map={ltx("ticket")} side={THREE.DoubleSide} /></mesh>
    {glow > 0 ? <Glow p={[0, 0, 0.04]} s={1.6 * s} c="#ffe36a" o={glow} /> : null}
  </group>
);
/** ticket held in a hand (use as handR / handL) */
export const HeldTicket = <group position={[0, -0.12, 0.08]} rotation={[0, 0.3, 0.2]}><mesh><planeGeometry args={[0.4, 0.26]} /><meshBasicMaterial map={ltx("ticket")} side={THREE.DoubleSide} /></mesh></group>;

export const Stack: React.FC<{ p: V3; n: number; r?: number }> = ({ p, n, r = 0 }) => (
  <group position={p} rotation={[0, r, 0]}>{Array.from({ length: n }, (_, i) => <Bx key={i} g={[0.5, 0.1, 0.24]} p={[0, 0.05 + i * 0.105, 0]} m={M("#ffffff", ltx("cash"), 0.6, "#3a8a46", 0.5)} />)}</group>
);
