import * as THREE from "three";
import React from "react";
import { Bx, Cy, Sp, Glow, Char, M, BG, memo, rnd, type V3 } from "../eiffel/kit";
import { tx } from "../eiffel/tex";
import { tsx, beltTex } from "./tex";
import { Item, NKINDS } from "./items";
import { ss, wt, LX } from "./timeline";
import { ACT, FACES, pathAt, beltPos, laneSpeed, QZ, stuck, SX } from "./choreo";
import { facePerf } from "../full/face";

const FK = () => memo("faces", FACES), AC = () => memo("acts", ACT);
const steel = () => M("#aeb4be", null, 0.3, undefined, 1, { metalness: 0.6 });
const darkM = () => M("#2a2c34", null, 0.5);

/** one checkout lane: counter with scanner, monitor on a stand, card terminal, belt with rails, bag rack, candy rack */
const LaneStatic: React.FC<{ x: number; n: number }> = ({ x, n }) => (
  <group position={[x, 0, 0]}>
    <Bx g={[2.5, 1.05, 2.0]} p={[0, 0.525, -0.6]} m={M("#e6e2d6", null, 0.5)} /><Bx g={[2.6, 0.08, 2.1]} p={[0, 1.09, -0.6]} m={M("#6a6e7a", null, 0.3, undefined, 1, { metalness: 0.5 })} />
    <Bx g={[2.52, 0.12, 2.02]} p={[0, 0.06, -0.6]} m={M("#2a2c34", null, 0.6)} />
    {/* scanner window */}
    <Bx g={[0.9, 0.03, 0.7]} p={[0, 1.14, 0.45]} m={M("#10202a", null, 0.1, "#2a5a6a", 0.35)} />
    {/* monitor on a stand, facing the customer, standing on the counter */}
    <Cy r={0.18} h={0.04} p={[-0.7, 1.15, -0.95]} m={darkM()} s={14} /><Bx g={[0.06, 0.34, 0.06]} p={[-0.7, 1.34, -0.95]} m={darkM()} />
    <group position={[-0.7, 1.72, -0.95]} rotation={[-0.12, 0, 0]}><Bx g={[0.95, 0.62, 0.07]} p={[0, 0, 0]} m={darkM()} /></group>
    {/* card terminal */}
    <Bx g={[0.26, 0.05, 0.34]} p={[0.8, 1.16, -0.1]} m={M("#1a1a22", null, 0.4)} r={[-0.25, 0, 0]} /><Bx g={[0.2, 0.01, 0.12]} p={[0.8, 1.2, -0.12]} m={M("#58f0d0", null, 0.3, "#58f0d0", 0.8)} r={[-0.25, 0, 0]} cast={false} />
    {/* conveyor: low housing, dark belt, side rails, end divider */}
    <Bx g={[1.6, 0.76, 5.1]} p={[0, 0.38, 3.3]} m={M("#d8d4c8", null, 0.6)} />
    <Bx g={[0.1, 0.26, 5.1]} p={[-0.75, 0.9, 3.3]} m={steel()} /><Bx g={[0.1, 0.26, 5.1]} p={[0.75, 0.9, 3.3]} m={steel()} />
    <Bx g={[1.5, 0.3, 0.06]} p={[0, 0.95, 5.85]} m={M("#e8c030", null, 0.5)} r={[0.2, 0, 0]} />
    {/* bag rack + candy rack at the end of the counter */}
    <Bx g={[0.5, 0.5, 0.1]} p={[1.0, 1.5, -1.5]} m={M("#c8a05a", null, 0.8)} /><Bx g={[0.9, 1.1, 0.5]} p={[1.9, 0.55, 0.9]} m={M("#c8d0d8", null, 0.5)} />
    {[0, 1, 2].map((r) => [0, 1, 2].map((c) => <Bx key={`${r}${c}`} g={[0.22, 0.12, 0.34]} p={[1.65 + c * 0.25, 0.4 + r * 0.3, 0.9]} m={M(["#e8546a", "#f2c53d", "#3fa3d8", "#58b86a"][(r + c + n) % 4], null, 0.4)} cast={false} />))}
    {/* lane sign hangs from the gantry */}
    {[-0.8, 0.8].map((dx) => <Cy key={dx} r={0.025} h={5.8} p={[dx, 8.3, -0.9]} m={steel()} s={6} cast={false} />)}
    <mesh position={[0, 5.4, -0.9]}><boxGeometry args={[2.0, 1.3, 0.14]} /><meshStandardMaterial map={tsx("digit" + (n + 1))} emissive="#ffffff" emissiveMap={tsx("digit" + (n + 1))} emissiveIntensity={0.7} /></mesh>
    <mesh position={[0, 5.4, -0.82]} rotation={[0, Math.PI, 0]}><planeGeometry args={[1.9, 1.2]} /><meshBasicMaterial color="#1f4fa8" /></mesh>
  </group>
);
const StoreStatic = React.memo(({ ceiling }: { ceiling: boolean }) => {
  const r = rnd(7); const parts: React.ReactNode[] = [];
  // refrigerated cases along the back wall
  for (let i = 0; i < 12; i++) { const x = -17.6 + i * 3.2; parts.push(
    <group key={`f${i}`} position={[x, 0, -13.1]}>
      <Bx g={[3.1, 4.6, 1.3]} p={[0, 2.3, 0]} m={M("#dfe6ec", null, 0.5)} /><Bx g={[3.1, 0.34, 1.4]} p={[0, 0.17, 0.05]} m={M("#2a2c34", null, 0.6)} />
      <mesh position={[0, 2.5, 0.66]}><planeGeometry args={[2.7, 3.7]} /><meshStandardMaterial map={tsx("fridgeDoor")} emissive="#bfe0f4" emissiveMap={tsx("fridgeDoor")} emissiveIntensity={0.65} roughness={0.2} /></mesh>
      <Bx g={[0.07, 1.4, 0.07]} p={[1.28, 2.4, 0.74]} m={steel()} cast={false} /><Bx g={[3.1, 0.18, 1.5]} p={[0, 4.7, 0.05]} m={M("#fffbea", null, 0.4, "#fffbea", 1.2)} cast={false} />
    </group>); }
  // gondola shelving aisles (two-sided units with products on both faces) and end-caps
  [-22, -14, 14, 22].forEach((gx, gi) => { parts.push(
    <group key={`g${gi}`} position={[gx, 0, -7.8]}>
      <Bx g={[1.3, 3.4, 9]} p={[0, 1.7, 0]} m={M("#cfcfd6", null, 0.6)} />
      {[-1, 1].map((sd) => <mesh key={sd} position={[sd * 0.66, 1.8, 0]} rotation={[0, sd * Math.PI / 2, 0]}><planeGeometry args={[8.6, 3.0]} /><meshStandardMaterial map={tsx("gond", 3, 1)} roughness={0.6} emissive="#ffffff" emissiveMap={tsx("gond", 3, 1)} emissiveIntensity={0.3} /></mesh>)}
      <mesh position={[0, 1.8, 4.52]}><planeGeometry args={[1.2, 3.0]} /><meshStandardMaterial map={tsx("sale")} emissive="#ffffff" emissiveMap={tsx("sale")} emissiveIntensity={0.4} /></mesh>
      <Cy r={0.02} h={2.4} p={[0, 4.6, 4.2]} m={steel()} s={5} cast={false} /><mesh position={[0, 5.5, 4.2]}><boxGeometry args={[0.9, 1.1, 0.06]} /><meshStandardMaterial map={tsx("aisle")} emissive="#ffffff" emissiveMap={tsx("aisle")} emissiveIntensity={0.6} /></mesh>
    </group>); });
  // produce tables on the left, bakery on the right (real round fruit)
  const fruit: React.ReactNode[] = []; for (let i = 0; i < 46; i++) { const col = ["#d83a2a", "#f08a2a", "#e8c030", "#58b04a"][i % 4]; fruit.push(<Sp key={i} r={0.17} p={[-30.4 + (i % 9) * 0.38, 1.36 + Math.floor(i / 23) * 0.0 + (Math.floor((i % 9) / 3) % 2) * 0.05, -4.2 + Math.floor(i / 9) * 0.36]} m={M(col, null, 0.35)} />); }
  parts.push(<group key="prod"><Bx g={[4, 0.9, 3.4]} p={[-29, 0.45, -2.6]} m={M("#8a5a2a", null, 0.8)} /><Bx g={[4.2, 0.12, 3.6]} p={[-29, 1.0, -2.6]} m={M("#6a4a22", null, 0.8)} />{fruit}<mesh position={[-29, 8.4, -13.4]}><planeGeometry args={[7, 2.2]} /><meshStandardMaterial map={tsx("signGen")} emissive="#fff" emissiveMap={tsx("signGen")} emissiveIntensity={0.5} /></mesh></group>);
  parts.push(<group key="bake"><Bx g={[7, 1.1, 1.8]} p={[27, 0.55, -10.5]} m={M("#e6e2d6", null, 0.5)} /><Bx g={[7.2, 1.7, 1.9]} p={[27, 1.2, -10.5]} m={M("#aee0f0", null, 0.1, "#cfeaf6", 0.2, { transparent: true, opacity: 0.35 })} />{[-2.5, -1.2, 0, 1.3, 2.6].map((x, i) => <Sp key={i} r={1} p={[27 + x, 1.35, -10.5]} m={M(["#c8864a", "#e0b070", "#a8602a", "#d8a05a", "#c8864a"][i], null, 0.7)} sc={[0.38, 0.2, 0.26]} />)}<mesh position={[27, 8.4, -13.4]}><planeGeometry args={[7, 2.2]} /><meshStandardMaterial map={tsx("signBake")} emissive="#fff" emissiveMap={tsx("signBake")} emissiveIntensity={0.5} /></mesh></group>);
  // plants and posts
  [-9, 9, -18, 18].forEach((x, i) => parts.push(<group key={`pl${i}`} position={[x, 0, 14 - (i % 2) * 6]}><Cy r={0.45} rb={0.38} h={0.7} p={[0, 0.35, 0]} m={M("#9a5a3a", null, 0.7)} s={14} />{[0, 1, 2, 3, 4].map((k) => <Sp key={k} r={0.4} p={[Math.cos(k * 1.3) * 0.28, 1.0 + (k % 2) * 0.3, Math.sin(k * 1.3) * 0.28]} m={M("#3a8a3a", null, 0.8)} />)}</group>));
  return (
    <group>
      <Bx g={[80, 0.2, 90]} p={[0, -0.1, 10]} m={M("#ffffff", tsx("tile", 20, 22), 0.2, "#b0aca2", 0.22, { metalness: 0.05 })} />
      <Bx g={[80, 12.4, 0.4]} p={[0, 6.2, -14]} m={M("#ffffff", tsx("wallLow", 10, 1), 0.9, "#c8bca0", 0.15)} />
      <Bx g={[0.4, 12.4, 90]} p={[-38, 6.2, 10]} m={M("#ffffff", tsx("wallLow", 10, 1), 0.9, "#c8bca0", 0.15)} /><Bx g={[0.4, 12.4, 90]} p={[38, 6.2, 10]} m={M("#ffffff", tsx("wallLow", 10, 1), 0.9, "#c8bca0", 0.15)} />
      <mesh position={[0, 9.9, -13.55]}><planeGeometry args={[16, 3.2]} /><meshStandardMaterial map={tsx("signDairy")} emissive="#ffffff" emissiveMap={tsx("signDairy")} emissiveIntensity={0.6} /></mesh>
      {parts}
      {LX.map((x, n) => <LaneStatic key={n} x={x} n={n} />)}
      {/* overhead gantry the lane signs hang from, with pillars */}
      <Bx g={[44, 0.5, 0.5]} p={[0, 11.3, -0.9]} m={steel()} />{[-21, 21].map((x) => <Bx key={x} g={[0.6, 11.4, 0.6]} p={[x, 5.7, -0.9]} m={steel()} />)}
      {ceiling ? <>
        <mesh position={[0, 11.9, 10]} rotation={[Math.PI / 2, 0, 0]}><planeGeometry args={[80, 90]} /><meshStandardMaterial map={tsx("ceil", 20, 22)} roughness={0.9} side={THREE.DoubleSide} /></mesh>
        {Array.from({ length: 5 }, (_, i) => Array.from({ length: 4 }, (_, j) => <group key={`${i}${j}`} position={[-24 + i * 12, 11.75, -4 + j * 10]}><Bx g={[5.5, 0.12, 1.3]} p={[0, 0, 0]} m={M("#ffffff", null, 0.3, "#fffbea", 1.6)} cast={false} /><Glow p={[0, -0.9, 0]} s={7} c="#fff4d8" o={0.18} /></group>))}
        {[-12, 12].map((x) => <Bx key={x} g={[1.4, 0.9, 80]} p={[x, 11.2, 10]} m={M("#cfd2d8", null, 0.5)} />)}
      </> : null}
      <mesh position={[0, 3, 40]}><planeGeometry args={[12, 7]} /><meshBasicMaterial map={tsx("doors")} /></mesh><Glow p={[0, 3, 39]} s={26} c="#fff0c0" o={0.45} />
      <hemisphereLight args={["#fff6e4", "#b8aa94", 1.15]} />
      <directionalLight color="#fff0d0" intensity={1.5} position={[6, 26, 16]} castShadow shadow-mapSize-width={2048} shadow-mapSize-height={2048} shadow-camera-left={-26} shadow-camera-right={26} shadow-camera-top={30} shadow-camera-bottom={-18} shadow-camera-near={1} shadow-camera-far={70} shadow-bias={-0.0006} />
      {[-18, -6, 6, 18].map((x) => <pointLight key={x} color="#fff0d8" intensity={34} distance={30} decay={1.5} position={[x, 9.5, 4]} />)}
      <pointLight color="#cfe8ff" intensity={40} distance={26} decay={1.4} position={[0, 5, -9]} />
    </group>
  );
});
/** belt, items, scanner glow, register screens (all attached to something) */
const LaneDyn: React.FC<{ t: number }> = ({ t }) => (
  <group>
    {LX.map((x, n) => {
      const bp = beltPos(n, t); const tex = beltTex(n); tex.offset.y = -bp * 0.25; const err = n === 1 && stuck(t);
      return (
        <group key={n} position={[x, 0, 0]}>
          <mesh position={[0, 0.78, 3.3]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[1.4, 4.9]} /><meshStandardMaterial map={tex} roughness={0.6} /></mesh>
          {Array.from({ length: 6 }, (_, i) => { const z = 5.6 - ((i * 0.84 + bp) % 5.0); return z > 1.0 ? <Item key={i} kind={(i * 3 + n * 2) % NKINDS} p={[((i % 3) - 1) * 0.3, 0.79, z]} ry={i * 1.7} s={1.25} /> : null; })}
          <mesh position={[0, 1.151, 0.45]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[0.8, 0.06]} /><meshBasicMaterial color="#ff2a2a" transparent opacity={laneSpeed(n, t) > 0.05 || !err ? 0.75 : 0.25} blending={THREE.AdditiveBlending} depthWrite={false} /></mesh>
          <mesh position={[-0.7, 1.72, -0.905]} rotation={[-0.12, 0, 0]}><planeGeometry args={[0.85, 0.5]} /><meshBasicMaterial map={tsx(err ? "errScreen" : "regScreen")} /></mesh>
          {err ? <mesh position={[0, 6.25, -0.9]}><sphereGeometry args={[0.18, 12, 10]} /><meshBasicMaterial color={Math.sin(t * 4) > 0 ? "#ff3a30" : "#7a1a14"} /></mesh> : null}
        </group>);
    })}
  </group>
);
const Trolley: React.FC<{ p: V3; k: number; load: number }> = ({ p, k, load }) => (
  <group position={p}>
    <Bx g={[0.95, 0.05, 1.1]} p={[0, 0.42, 0]} m={steel()} />
    {[-0.47, 0.47].map((x) => <Bx key={x} g={[0.04, 0.46, 1.1]} p={[x, 0.68, 0]} m={steel()} />)}
    <Bx g={[0.95, 0.46, 0.04]} p={[0, 0.68, 0.55]} m={steel()} /><Bx g={[0.95, 0.04, 0.04]} p={[0, 1.02, -0.55]} m={darkM()} />
    {[[-0.38, -0.46], [0.38, -0.46], [-0.38, 0.46], [0.38, 0.46]].map(([x, z], i) => <Cy key={i} r={0.07} h={0.05} p={[x, 0.07, z]} m={darkM()} rot={[0, 0, Math.PI / 2]} s={10} cast={false} />)}
    {Array.from({ length: load }, (_, i) => <Item key={i} kind={(i + k * 3) % NKINDS} p={[((i % 3) - 1) * 0.26, 0.45, ((i * 5) % 7) * 0.12 - 0.36]} ry={i} s={1.2} />)}
  </group>
);
const milk = <group position={[0, -0.16, 0.06]} scale={0.9}><Item kind={0} p={[0, 0, 0]} s={1.5} /></group>;
const book = <mesh position={[0, -0.1, 0.06]} rotation={[0, 0, 0.1]}><boxGeometry args={[0.36, 0.46, 0.1]} /><meshBasicMaterial color="#f2c53d" /></mesh>;
export const Store: React.FC<{ t: number; cam: V3; ceiling?: boolean; rings?: number | null; basket?: boolean; lasers?: number | null; bag?: boolean }> = ({ t, cam, ceiling = true, rings = null, basket = false, lasers = null, bag = false }) => {
  const a = AC(), f = FK(); const tint = "#fff4e0";
  const person = (id: string, look: string, keys: any, fk: any, seed: number, scale = 1, extra: any = {}) => {
    const q = pathAt(keys, t); if (q.z > 38) return null;
    return <Char key={id} look={look} t={t} p={[q.x, 0, q.z]} cam={cam} scale={scale} tint={tint} seed={seed} pose={q.moving ? "walk" : (extra.pose ?? "idle")} gait={1.1} amp={1.1} face={facePerf(fk, t, seed)} handR={extra.handR} />;
  };
  const bg = (id: string, look: string, lane: number, slot: number, e: string, seed: number) => <Char key={id} look={look} t={t} p={[LX[lane] + SX, 0, QZ[slot]]} cam={cam} scale={1} tint={tint} seed={seed} face={facePerf([{ t: 0, e }], t, seed)} />;
  const cashiers: [string, string, number][] = [["jo", "c1", 0], ["mia", "c2", 1], ["kyle", "c3", 2], ["dee", "c4", 3]];
  return (
    <group>
      <fog attach="fog" args={["#e8e4d8", 55, 150]} /><color attach="background" args={["#d8d4c8"]} />
      <StoreStatic ceiling={ceiling} /><LaneDyn t={t} />
      {cashiers.map(([look, fk, n], i) => <Char key={`c${i}`} look={look} t={t} p={[LX[n], 0, n === 2 && t > ss(12) + 0.4 ? -1.15 : -2.7]} cam={cam} scale={1.05} tint={tint} seed={50 + i} pose="idle" face={facePerf((f as any)[fk], t, 50 + i)} />)}
      {person("sam", "sam", a.sam, f.sam, 11, 1, { handR: milk })}
      {person("coupon", "coupon", a.coupon, f.coupon, 12, 1, { handR: book, pose: "hold" })}
      {person("big", "ned", a.big, f.big, 13, 1.05)}
      {person("granny", "pia", a.granny, f.granny, 14, 0.95)}
      {person("teen", "max", a.teen, f.teen, 15, 1)}
      {bg("b1", "lena", 0, 0, "bored", 21)}{bg("b2", "gus", 0, 1, "annoyed", 22)}{bg("b3", "ivy", 0, 2, "bored", 23)}{bg("b4", "ben", 0, 3, "sleepy", 24)}
      {bg("b5", "raj", 3, 0, "neutral", 25)}{bg("b6", "granny", 3, 1, "happy", 26)}{bg("b7", "teen", 3, 2, "think", 27)}
      {[[0, 0], [0, 1], [0, 2], [3, 0], [3, 1], [3, 2], [1, 0], [1, 1], [2, 0]].map(([n, k]) => <Trolley key={`${n}${k}`} p={[LX[n] + SX + 1.0, 0, QZ[k] - 0.2]} k={n + k} load={n === 1 || n === 2 ? 0 : 5 + k} />)}
      {/* wall clock on the back wall right of the dairy sign */}
      <group position={[15.5, 9.2, -13.5]}><mesh><circleGeometry args={[1.4, 40]} /><meshStandardMaterial map={tx("clock")} emissive="#ffffff" emissiveMap={tx("clock")} emissiveIntensity={0.5} /></mesh><mesh position={[0, 0, 0.03]} rotation={[0, 0, -t * 0.03]}><boxGeometry args={[0.1, 0.95, 0.04]} /><meshBasicMaterial color="#1a1a22" /></mesh><mesh position={[0, 0, 0.05]} rotation={[0, 0, -t * 0.002]}><boxGeometry args={[0.1, 0.65, 0.04]} /><meshBasicMaterial color="#1a1a22" /></mesh></group>
      {basket ? <group position={[cam[0], cam[1] - 0.3, cam[2] + 0.5]}><Bx g={[1.3, 0.1, 0.1]} p={[0, -0.18, 0.3]} m={M("#d8402e", null, 0.4)} cast={false} /><Bx g={[0.08, 0.7, 0.08]} p={[-0.62, 0.1, 0.3]} m={M("#d8402e", null, 0.4)} cast={false} /><Bx g={[0.08, 0.7, 0.08]} p={[0.62, 0.1, 0.3]} m={M("#d8402e", null, 0.4)} cast={false} /><Bx g={[1.3, 0.08, 0.08]} p={[0, 0.46, 0.3]} m={steel()} cast={false} /><Item kind={0} p={[0.1, -0.15, 0.55]} s={1.6} /></group> : null}
      {lasers !== null ? <group position={[cam[0], cam[1] - 0.04, cam[2]]}><mesh position={[0, 0.0, 0.1]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[1.0, 0.8]} /><meshStandardMaterial color="#6ac8ff" transparent opacity={0.12} roughness={0.05} depthWrite={false} /></mesh>{[-0.22, 0, 0.22].map((x, i) => <mesh key={i} position={[x, 0.01, 0.1]} rotation={[-Math.PI / 2, 0, 0.0]}><planeGeometry args={[0.012, 0.8]} /><meshBasicMaterial color="#ff2a2a" transparent opacity={0.55} blending={THREE.AdditiveBlending} depthWrite={false} /></mesh>)}<mesh position={[0, 0.011, 0.1]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[1.0, 0.012]} /><meshBasicMaterial color="#ff2a2a" transparent opacity={0.6} blending={THREE.AdditiveBlending} depthWrite={false} /></mesh><Item kind={0} p={[0.0, 0.3 + Math.sin(t * 2.0) * 0.02, 0.2]} ry={t * 0.8} s={1.4} /></group> : null}
      {bag ? <group position={[cam[0], cam[1], cam[2]]}><mesh position={[0, 0.85, -0.9]}><boxGeometry args={[1.7, 0.1, 2.6]} /><meshStandardMaterial color="#b8884a" roughness={0.95} /></mesh><mesh position={[0, -0.75, -0.9]}><boxGeometry args={[1.7, 0.1, 2.6]} /><meshStandardMaterial color="#a67a40" roughness={0.95} /></mesh><Item kind={0} p={[-0.3, -0.7, 0.25]} s={2} /><Item kind={2} p={[-0.3, -0.7, -0.4]} s={1.8} /></group> : null}
      {rings !== null ? LX.map((x, n) => <mesh key={n} position={[x + 0.9, 0.06, 7]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[4.2, 16]} /><meshBasicMaterial color={n === rings ? "#58f080" : "#ffffff"} transparent opacity={n === rings ? 0.5 : 0.05} depthWrite={false} blending={THREE.AdditiveBlending} /></mesh>) : null}
    </group>
  );
};
