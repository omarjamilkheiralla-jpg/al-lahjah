import * as THREE from "three";
import React from "react";
import { Bx, Cy, Sp, Glow, Char, M, BM, BG, memo, rnd, type V3 } from "../eiffel/kit";
import { tx } from "../eiffel/tex";
import { tsx, beltTex } from "./tex";
import { ss, se, wt, clamp, sm, LX } from "./timeline";
import { ACT, FACES, pathAt, beltPos, laneSpeed, QZ, stuck } from "./choreo";
import { facePerf, type FaceP } from "../full/face";

const F = () => memo("faces", FACES), A = () => memo("acts", ACT);
const ITEM = ["#e8546a", "#3fa3d8", "#f2c53d", "#58b86a", "#f08a3a", "#fff", "#c46ad8"];

const StoreStatic = React.memo(({ ceiling }: { ceiling: boolean }) => {
  const r = rnd(7); const lanes: React.ReactNode[] = [];
  LX.forEach((x, n) => lanes.push(
    <group key={n} position={[x, 0, 0]}>
      <Bx g={[2.5, 1.05, 2.0]} p={[0, 0.525, -0.6]} m={M("#dcd8cc", null, 0.5)} /><Bx g={[2.6, 0.08, 2.1]} p={[0, 1.08, -0.6]} m={M("#7a7a86", null, 0.3, undefined, 1, { metalness: 0.5 })} />
      <Bx g={[0.9, 0.04, 0.7]} p={[0, 1.13, 0.5]} m={M("#10202a", null, 0.1, "#2a5a6a", 0.4)} />
      <Bx g={[1.3, 0.14, 4.8]} p={[0, 0.7, 3.4]} m={M("#9a9aa6", null, 0.4)} /><Bx g={[0.1, 0.5, 4.8]} p={[-0.68, 0.9, 3.4]} m={M("#8a8a96", null, 0.4)} /><Bx g={[0.1, 0.5, 4.8]} p={[0.68, 0.9, 3.4]} m={M("#8a8a96", null, 0.4)} />
      <Bx g={[1.6, 0.9, 5.2]} p={[0, 0.45, 3.4]} m={M("#c8c4b8", null, 0.6)} cast={false} />
      <Cy r={0.05} h={4.6} p={[0, 6.0, -0.9]} m={M("#2a2a32", null, 0.5)} s={6} cast={false} />
      <mesh position={[0, 6.7, -0.9]}><boxGeometry args={[2.0, 1.4, 0.16]} /><meshStandardMaterial map={tsx("digit" + (n + 1))} emissive="#ffffff" emissiveMap={tsx("digit" + (n + 1))} emissiveIntensity={0.7} /></mesh>
      <Bx g={[1.0, 0.7, 0.08]} p={[-0.7, 1.7, -0.5]} m={M("#1a1a22", null, 0.4)} r={[-0.25, 0.3, 0]} />
    </group>));
  const shelves: React.ReactNode[] = [];
  for (let i = 0; i < 7; i++) shelves.push(<mesh key={i} position={[-21 + i * 7, 2.2, -12.6]}><boxGeometry args={[6.4, 4.4, 1.2]} /><meshStandardMaterial map={tsx("shelf")} roughness={0.6} emissive="#ffffff" emissiveMap={tsx("shelf")} emissiveIntensity={0.35} /></mesh>);
  return (
    <group>
      <Bx g={[70, 0.2, 80]} p={[0, -0.1, 12]} m={M("#ffffff", tsx("tile", 16, 18), 0.25, "#a0a098", 0.2)} />
      <Bx g={[70, 12, 0.4]} p={[0, 6, -14]} m={M("#f2eee4", null, 0.9, "#a89a80", 0.15)} />
      <Bx g={[0.4, 12, 80]} p={[-34, 6, 12]} m={M("#f2eee4", null, 0.9, "#a89a80", 0.15)} /><Bx g={[0.4, 12, 80]} p={[34, 6, 12]} m={M("#f2eee4", null, 0.9, "#a89a80", 0.15)} />
      <mesh position={[0, 8.6, -13.7]}><planeGeometry args={[18, 3.4]} /><meshStandardMaterial map={tsx("milkSign")} emissive="#ffffff" emissiveMap={tsx("milkSign")} emissiveIntensity={0.6} /></mesh>
      {shelves}
      <mesh position={[8, 2.6, -13.5]}><planeGeometry args={[12, 4.4]} /><meshStandardMaterial map={tsx("fridge")} emissive="#cfe6f4" emissiveMap={tsx("fridge")} emissiveIntensity={0.5} /></mesh>
      {lanes}
      {ceiling ? <><Bx g={[70, 0.3, 80]} p={[0, 9.4, 12]} m={M("#e8e4da", null, 0.9)} />{Array.from({ length: 4 }, (_, i) => Array.from({ length: 3 }, (_, j) => <mesh key={`${i}${j}`} position={[-12 + i * 8, 9.2, -2 + j * 10]}><boxGeometry args={[5, 0.1, 1.2]} /><meshBasicMaterial color="#fffbe8" /></mesh>))}</> : null}
      {/* entrance with glowing sun doors */}
      <mesh position={[0, 3, 38]}><planeGeometry args={[10, 6]} /><meshBasicMaterial map={tsx("doors")} /></mesh>
      <Glow p={[0, 3, 37]} s={22} c="#fff0c0" o={0.4} />
      <hemisphereLight args={["#fff6e4", "#a89c88", 1.05]} />
      <directionalLight color="#fff0d0" intensity={1.4} position={[6, 24, 14]} castShadow shadow-mapSize-width={2048} shadow-mapSize-height={2048} shadow-camera-left={-24} shadow-camera-right={24} shadow-camera-top={30} shadow-camera-bottom={-16} shadow-camera-near={1} shadow-camera-far={60} shadow-bias={-0.0006} />
      {[-12, 0, 12].map((x) => <pointLight key={x} color="#fff2d8" intensity={30} distance={26} decay={1.5} position={[x, 7.6, 4]} />)}
    </group>
  );
});
/** belt, items, scanner glow and screens for every lane */
const LaneDyn: React.FC<{ t: number }> = ({ t }) => (
  <group>
    {LX.map((x, n) => {
      const bp = beltPos(n, t); const tex = beltTex(n); tex.offset.y = -bp * 0.25; const err = n === 1 && stuck(t);
      const scan = Math.sin(t * 40) > 0 ? 1 : 0.3;
      return (
        <group key={n} position={[x, 0, 0]}>
          <mesh position={[0, 0.79, 3.4]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[1.2, 4.7]} /><meshStandardMaterial map={tex} roughness={0.6} /></mesh>
          {Array.from({ length: 7 }, (_, i) => { const z = 5.4 - ((i * 0.72 + bp) % 5.0); const k = (i * 5 + n * 3) % 7; return z > 0.9 ? <Bx key={i} g={[0.34 + (k % 3) * 0.08, 0.3 + (k % 2) * 0.14, 0.32]} p={[((i % 3) - 1) * 0.3, 0.96 + (k % 2) * 0.07, z]} m={M(ITEM[k], null, 0.5)} cast={false} /> : null; })}
          <mesh position={[0, 1.14, 0.5]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[0.2, 0.7]} /><meshBasicMaterial color="#ff2a2a" transparent opacity={(n !== 1 || !err ? 0.4 + 0.5 * scan : 0.9) * (laneSpeed(n, t) > 0.05 ? 1 : 0.35)} blending={THREE.AdditiveBlending} depthWrite={false} /></mesh>
          <mesh position={[-0.7, 1.72, -0.44]} rotation={[-0.25, 0.3, 0]}><planeGeometry args={[0.9, 0.58]} /><meshBasicMaterial map={tsx(err ? "errScreen" : "regScreen")} /></mesh>
          {err ? <Glow p={[0, 2.4, -0.4]} s={3.2} c="#ff3a30" o={0.55 * (0.6 + 0.4 * Math.sin(t * 9))} /> : null}
        </group>);
    })}
  </group>
);
const Cart: React.FC<{ p: V3; k: number; load: number }> = ({ p, k, load }) => (
  <group position={p}>
    <Bx g={[1.0, 0.06, 1.15]} p={[0, 0.5, 0]} m={M("#c0c4cc", null, 0.3, undefined, 1, { metalness: 0.5 })} />
    {[[-0.5, 0], [0.5, 0]].map(([x], i) => <Bx key={i} g={[0.05, 0.5, 1.15]} p={[x, 0.78, 0]} m={M("#b0b4bc", null, 0.3)} />)}
    <Bx g={[1.0, 0.5, 0.05]} p={[0, 0.78, 0.58]} m={M("#b0b4bc", null, 0.3)} /><Bx g={[1.0, 0.05, 0.05]} p={[0, 1.1, -0.58]} m={M("#2a2a32", null, 0.5)} />
    {[[-0.4, -0.45], [0.4, -0.45], [-0.4, 0.45], [0.4, 0.45]].map(([x, z], i) => <Cy key={i} r={0.08} h={0.06} p={[x, 0.08, z]} m={M("#1a1a1e", null, 0.6)} rot={[0, 0, Math.PI / 2]} s={10} cast={false} />)}
    {Array.from({ length: load }, (_, i) => <Bx key={i} g={[0.3, 0.26 + (i % 3) * 0.08, 0.3]} p={[((i % 3) - 1) * 0.28, 0.78 + (i % 2) * 0.06, ((i * 7) % 5) * 0.14 - 0.3]} m={M(ITEM[(i + k) % 7], null, 0.5)} />)}
  </group>
);
const milk = <mesh position={[0, -0.12, 0.05]}><boxGeometry args={[0.13, 0.22, 0.13]} /><meshBasicMaterial color="#f4f8ff" /></mesh>;
const book = <mesh position={[0, -0.1, 0.06]} rotation={[0, 0, 0.1]}><boxGeometry args={[0.42, 0.52, 0.12]} /><meshBasicMaterial color="#f2c53d" /></mesh>;
export const Store: React.FC<{ t: number; cam: V3; ceiling?: boolean; rings?: number | null; basket?: boolean; lasers?: number | null; bag?: boolean }> = ({ t, cam, ceiling = true, rings = null, basket = false, lasers = null, bag = false }) => {
  const a = A(), f = F(); const tint = "#fff4e0";
  const act = (keys: any) => pathAt(keys, t);
  const person = (id: string, look: string, keys: any, fk: any, seed: number, scale = 1, extra: any = {}) => {
    const q = act(keys); if (q.z > 38 && q.x > 7 && !extra.always) return null; const face: FaceP = facePerf(fk, t, seed);
    return <Char key={id} look={look} t={t} p={[q.x, 0, q.z]} cam={cam} scale={scale} tint={tint} seed={seed} pose={q.moving ? "walk" : (extra.pose ?? "idle")} gait={1.1} amp={1.1} face={face} handR={extra.handR} handL={extra.handL} yawK={0.9} />;
  };
  const bg = (id: string, look: string, x: number, z: number, e: string, seed: number) => <Char key={id} look={look} t={t} p={[x, 0, z]} cam={cam} scale={1} tint={tint} seed={seed} face={facePerf([{ t: 0, e }], t, seed)} />;
  const cashiers: [string, string, any][] = [["jo", "c1", 0], ["mia", "c2", 1], ["kyle", "c3", 2], ["jo", "c4", 3]];
  return (
    <group>
      <fog attach="fog" args={["#e8e4d8", 40, 120]} /><color attach="background" args={["#d8d4c8"]} />
      <StoreStatic ceiling={ceiling} /><LaneDyn t={t} />
      {cashiers.map(([look, fk, n], i) => <Char key={`c${i}`} look={look} t={t} p={[LX[n], 0, n === 2 && t > ss(12) + 0.4 ? -1.15 : -2.5]} cam={cam} scale={1.05} tint={tint} seed={50 + i} pose="idle" face={facePerf((f as any)[fk], t, 50 + i)} />)}
      {person("sam", "sam", a.sam, f.sam, 11, 1, { handR: milk })}
      {person("coupon", "coupon", a.coupon, f.coupon, 12, 1, { handR: book, pose: "hold" })}
      {person("big", "dealer2", a.big, f.big, 13, 1.05)}
      {person("granny", "granny", a.granny, f.granny, 14, 0.95)}
      {person("teen", "teen", a.teen, f.teen, 15, 1)}
      {bg("b1", "granny", LX[0], QZ[0], "bored", 21)}{bg("b2", "coupon", LX[0], QZ[1], "annoyed", 22)}{bg("b3", "teen", LX[0], QZ[2], "bored", 23)}{bg("b4", "sam", LX[0], QZ[3], "sleepy", 24)}
      {bg("b5", "teen", LX[3], QZ[0], "neutral", 25)}{bg("b6", "granny", LX[3], QZ[1], "happy", 26)}{bg("b7", "dealer2", LX[3], QZ[2], "think", 27)}
      <Cart p={[LX[2] + 1.0, 0, QZ[0] - 0.4]} k={1} load={0} /><Cart p={[LX[1] + 1.0, 0, QZ[0] - 0.4]} k={2} load={0} />
      {[[0, 0], [0, 1], [0, 2], [3, 0], [3, 1], [3, 2]].map(([n, k]) => <Cart key={`${n}${k}`} p={[LX[n] + 1.0, 0, QZ[k] - 0.5]} k={n + k} load={4 + k} />)}

      {/* wall clock above the lanes */}
      <group position={[LX[2], 7.6, -13.55]}><mesh><circleGeometry args={[1.5, 40]} /><meshStandardMaterial map={tx("clock")} emissive="#ffffff" emissiveMap={tx("clock")} emissiveIntensity={0.5} /></mesh>
        <mesh position={[0, 0, 0.03]} rotation={[0, 0, -t * 0.03]}><boxGeometry args={[0.1, 1.0, 0.04]} /><meshBasicMaterial color="#1a1a22" /></mesh><mesh position={[0, 0, 0.05]} rotation={[0, 0, -t * 0.002]}><boxGeometry args={[0.1, 0.7, 0.04]} /><meshBasicMaterial color="#1a1a22" /></mesh></group>
      {basket ? <group position={[cam[0], cam[1] - 0.3, cam[2] + 0.5]}><Bx g={[1.3, 0.1, 0.1]} p={[0, -0.18, 0.3]} m={M("#d8402e", null, 0.4)} cast={false} /><Bx g={[0.08, 0.7, 0.08]} p={[-0.62, 0.1, 0.3]} m={M("#d8402e", null, 0.4)} cast={false} /><Bx g={[0.08, 0.7, 0.08]} p={[0.62, 0.1, 0.3]} m={M("#d8402e", null, 0.4)} cast={false} /><Bx g={[1.3, 0.08, 0.08]} p={[0, 0.46, 0.3]} m={M("#a8a8b0", null, 0.3)} cast={false} /><Bx g={[0.2, 0.34, 0.2]} p={[0.1, -0.02, 0.5]} m={M("#f4f8ff", null, 0.5)} cast={false} /></group> : null}
      {lasers !== null ? <group position={[cam[0], cam[1] + 0.05, cam[2] + 0.05]}>{[0, 1, 2, 3].map((i) => <mesh key={i} rotation={[0.2 + i * 0.35, 0.2, Math.sin(t * 30 + i) * 0.5 + i]} position={[0, 0.18, 0.4]}><planeGeometry args={[0.02, 2.2]} /><meshBasicMaterial color="#ff2a2a" transparent opacity={0.6} blending={THREE.AdditiveBlending} depthWrite={false} /></mesh>)}<mesh position={[0, 0, 0.12]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[1.2, 0.9]} /><meshBasicMaterial color="#6ac8ff" transparent opacity={0.1} depthWrite={false} /></mesh></group> : null}
      {bag ? <group position={[cam[0], cam[1], cam[2]]}><mesh position={[0, 0.78, -0.3]}><boxGeometry args={[1.0, 0.1, 2.4]} /><meshStandardMaterial color="#b8884a" roughness={0.95} /></mesh><mesh position={[0, -0.7, -0.3]}><boxGeometry args={[1.0, 0.1, 2.4]} /><meshStandardMaterial color="#a67a40" roughness={0.95} /></mesh><mesh position={[0.5, 0, 0]}><boxGeometry args={[0.1, 1.6, 2.4]} /><meshStandardMaterial color="#a67a40" roughness={0.95} /></mesh><mesh position={[-1.0, 0.5, -1.6]} rotation={[0, 0, 0.2]}><boxGeometry args={[0.1, 0.5, 0.8]} /><meshStandardMaterial color="#b8884a" roughness={0.95} /></mesh><Bx g={[0.2, 0.36, 0.2]} p={[-0.4, -0.5, 0.2]} m={M("#f4f8ff", null, 0.5)} cast={false} /></group> : null}
      {rings !== null ? LX.map((x, n) => <mesh key={n} position={[x, 0.06, 7]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[3.4, 16]} /><meshBasicMaterial color={n === rings ? "#58f080" : "#ffffff"} transparent opacity={n === rings ? 0.55 : 0.06} depthWrite={false} blending={THREE.AdditiveBlending} /></mesh>) : null}
    </group>
  );
};
