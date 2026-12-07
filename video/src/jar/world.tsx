import * as THREE from "three";
import React, { useMemo } from "react";
import { Bx, Cy, Sp, Glow, M, type V3 } from "../eiffel/kit";
import { tja } from "./tex";
import { memo } from "../eiffel/tex";
import { Forest, Roof, Tree } from "../tama/world";
import { bake, texOf } from "../japan/models";
import { ttx } from "../tama/tex";
import { sm, clamp } from "./timeline";
import { Pot, Dragon as DragonNew, Frog, Plinth, Env, bronzeM, goldM, profileR } from "./pot";

const bronze = () => M("#ffffff", tja("bronze", 3, 3), 0.3, "#4a2a0c", 0.18, { metalness: 0.4 });
const gold = () => M("#f2c53d", null, 0.25, "#a87a14", 0.4, { metalness: 0.7 });
const toadM = () => M("#ffffff", tja("toad", 1, 1), 0.55);
const rockMat = () => memo("jrock", () => new THREE.MeshStandardMaterial({ map: texOf("Rocks.jpg") ?? null, color: "#ffffff", emissive: "#4a4238", emissiveIntensity: 0.5, roughness: 0.9 }));
const grassMat = () => memo("jgrass", () => new THREE.MeshStandardMaterial({ map: texOf("Grass.png") ?? null, color: "#8ab04a", roughness: 0.9, side: THREE.DoubleSide, alphaTest: 0.4 }));
const red = () => M("#ffffff", tja("redwood", 1, 2), 0.6);

/** the eight dragons: index 4 faces west (-x) */
export const ang = (i: number) => (i / 8) * Math.PI * 2;
const R = 1.28;
export type Drops = { k: number; t0: number }[]; // dragon index + time its ball drops
/** ball height: rests in the dragon's mouth, falls into the toad over 0.45 s after t0 */
export const BALL_Z = 2.22; export const BALL_Y0 = 1.95; export const BALL_Y1 = 0.52;
export const ballY = (t: number, t0: number | null) => (t0 === null || t < t0 ? BALL_Y0 : BALL_Y1 + (BALL_Y0 - BALL_Y1) * (1 - clamp((t - t0) / 0.55) ** 2));

export const Jar: React.FC<{ t: number; drops?: Drops }> = ({ t, drops = [] }) => (
  <group>
    <Plinth />
    <group position={[0, 0.39, 0]}>
      <pointLight color="#ffd9a0" intensity={6} distance={9} decay={1.6} position={[2.2, 3.4, 3.0]} />
      <Pot />
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const t0 = drops.find((d) => d.k === i)?.t0 ?? null; const catching = t0 !== null && t > t0 + 0.5 ? t - t0 - 0.5 : 0; return (
        <group key={i} rotation={[0, -ang(i) + Math.PI / 2, 0]}>
          <DragonNew i={i} t={t} t0={t0} />
          <group position={[0, 0, 1.68]}><Frog t={t} seed={i} catch={catching} /></group>
          <mesh position={[0, ballY(t, t0), BALL_Z]} material={goldM()} castShadow><sphereGeometry args={[0.075, 28, 20]} /></mesh>
        </group>); })}
    </group>
  </group>
);
/** half-cut jar: you see the pendulum swing and the lever push one dragon's jaw */
export const JarCut: React.FC<{ t: number; t0: number }> = ({ t, t0 }) => {
  const k = t - t0; const sw = k < 0 ? 0 : Math.sin(k * 8) * 0.3 * Math.exp(-k * 0.7); const hit = k > 0.55 ? sm(clamp((k - 0.55) / 0.2)) : 0;
  const shell = memo("cutshell", () => { const pts: THREE.Vector2[] = []; for (let y = 0.16; y <= 2.46; y += 0.04) pts.push(new THREE.Vector2(profileR2(y), y)); const g = new THREE.LatheGeometry(pts, 96, Math.PI * 0.12, Math.PI * 1.76); g.computeVertexNormals(); return g; });
  return (
    <group>
      <Plinth />
      <group position={[0, 0.39, 0]}>
        <mesh geometry={shell} castShadow><meshStandardMaterial map={tja("bronze", 6, 2)} side={THREE.DoubleSide} roughness={0.35} metalness={0.7} envMapIntensity={1.1} /></mesh>
        <mesh position={[0, 2.47, 0]}><cylinderGeometry args={[0.9, 0.9, 0.04, 48]} /><meshStandardMaterial map={tja("bronze", 3, 1)} roughness={0.4} metalness={0.7} /></mesh>
        {/* pendulum: hangs from the lid, ball never touches the shell */}
        <group position={[0, 2.44, 0]} rotation={[0, 0, sw]}>
          <Cy r={0.03} h={0.85} p={[0, -0.425, 0]} m={M("#d8d2c0", null, 0.25, undefined, 1, { metalness: 0.8 })} s={12} />
          <Sp r={0.2} p={[0, -1.02, 0]} m={bronzeM(2)} />
          <mesh position={[0, -0.82, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.07, 0.014, 10, 24]} /><meshStandardMaterial color="#e8b860" metalness={0.8} roughness={0.3} /></mesh>
        </group>
        {/* eight levers: a pad at the centre ring, a rod to the wall, then a gold ball in the dragon's mouth */}
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const push = i === 4 ? hit * 0.16 : 0; return (
          <group key={i} rotation={[0, -ang(i), 0]}>
            <Bx g={[0.7, 0.05, 0.05]} p={[0.72 + push, 1.42, 0]} m={M("#c8c4b4", null, 0.25, undefined, 1, { metalness: 0.8 })} />
            <Bx g={[0.07, 0.16, 0.14]} p={[0.4 + push, 1.42, 0]} m={bronzeM(1)} />
            <Cy r={0.025} h={0.9} p={[1.12, 1.9, 0]} m={M("#c8c4b4", null, 0.25, undefined, 1, { metalness: 0.8 })} s={8} />
          </group>); })}
        <Glow p={[0, 1.4, 0]} s={3} c="#ffd890" o={0.25} />
      </group>
    </group>
  );
};
const profileR2 = (y: number) => profileR(y) - 0.03;

const ridge = (seed: number, w: number, h: number) => { const sh = new THREE.Shape(); sh.moveTo(-w, 0); let x = -w; let k = seed; while (x <= w) { k = (k * 16807) % 2147483647; const n = k / 2147483647; const y = h * (0.35 + 0.65 * (0.5 + 0.5 * Math.sin(x * 0.045 + seed)) * (0.7 + 0.3 * n)); sh.lineTo(x, y); x += 5; } sh.lineTo(w, 0); sh.closePath(); return new THREE.ShapeGeometry(sh); };
const Pagoda: React.FC<{ p: V3; s?: number }> = ({ p, s = 1 }) => <group position={p} scale={s}>
  <Bx g={[8, 0.8, 8]} p={[0, 0.4, 0]} m={M("#ffffff", tja("stone", 4, 1), 0.9)} />
  {[0, 1, 2, 3, 4].map((k) => <group key={k} position={[0, 0.8 + k * 2.4, 0]}><Bx g={[5.2 - k * 0.7, 1.7, 5.2 - k * 0.7]} p={[0, 0.85, 0]} m={M("#ffffff", tja("redwood", 2, 1), 0.7)} /><mesh position={[0, 2.0, 0]} rotation={[0, Math.PI / 4, 0]} castShadow><coneGeometry args={[4.6 - k * 0.65, 1.3, 4]} /><meshStandardMaterial color="#35465a" roughness={0.6} /></mesh></group>)}
  <Cy r={0.12} h={2.2} p={[0, 13.0, 0]} m={M("#e0a840", null, 0.3, undefined, 1, { metalness: 0.8 })} s={10} />
</group>;
/** far scenery: layered ink-wash mountains, pagodas, a city wall with gates, houses, hazy pines */
export const Horizon: React.FC = () => {
  const ridges = useMemo(() => [[-130, 6, 150, 52, "#7f95a8"], [-105, 3, 150, 40, "#8ea4b4"], [-85, 11, 130, 26, "#9db2bc"]] as [number, number, number, number, string][], []);
  const trees = useMemo(() => { let k = 5; const r = () => (k = (k * 16807) % 2147483647) / 2147483647; return Array.from({ length: 70 }, () => ({ n: ["PineTree_1", "PineTree_2", "NormalTree_1", "MapleTree_1"][Math.floor(r() * 4)], p: [-90 + r() * 180, 0, -48 - r() * 28] as V3, h: 7 + r() * 8, ry: r() * 6, tint: ["#6a8a5a", "#7a9a62", "#5a7a56", "#a89050"][Math.floor(r() * 4)] })); }, []);
  return (
    <group>
      {ridges.map(([z, sd, w, h, c], i) => <mesh key={i} geometry={ridge(sd as number, w as number, h as number)} position={[0, -0.5, z as number]}><meshStandardMaterial color={c as string} roughness={1} emissive={c as string} emissiveIntensity={0.35} /></mesh>)}
      <Pagoda p={[-38, 0, -72]} s={1.1} /><Pagoda p={[52, 0, -88]} s={1.4} /><Pagoda p={[8, 0, -100]} s={1.8} />
      {/* city wall with crenellations and a gate tower */}
      <Bx g={[170, 7, 2.4]} p={[0, 3.5, -58]} m={M("#ffffff", tja("stone", 40, 2), 0.9)} />
      {Array.from({ length: 56 }, (_, i) => <Bx key={i} g={[1.6, 1.1, 2.6]} p={[-83 + i * 3, 7.55, -58]} m={M("#c8bca0", null, 0.9)} />)}
      <group position={[-16, 0, -58]}><Bx g={[9, 10, 5]} p={[0, 5, 0]} m={M("#ffffff", tja("redwood", 3, 1.4), 0.7)} /><Bx g={[5, 5, 0.4]} p={[0, 2.6, 2.6]} m={M("#10080a", null, 0.6)} /><Roof p={[0, 11.2, 0]} w={11} d={6.5} /></group>
      {Array.from({ length: 16 }, (_, i) => { const x = -80 + i * 10 + ((i * 7) % 5); return <group key={i} position={[x, 0, -64 - (i % 3) * 3]}><Bx g={[4, 2.6, 3.4]} p={[0, 1.3, 0]} m={M("#ffffff", tja("plaster", 2, 1), 0.9)} /><Roof p={[0, 2.7, 0]} w={4.4} d={3.8} /></group>; })}
      {trees.map((t, i) => <Tree key={i} name={t.n} h={t.h} p={t.p} ry={t.ry} tint={t.tint} />)}
    </group>
  );
};
export const Stele: React.FC<{ p: V3; name?: string }> = ({ p, name = "plaque" }) => <group position={p} rotation={[0, -0.5, 0]}><Bx g={[1.7, 0.18, 0.9]} p={[0, 0.09, 0]} m={M("#ffffff", tja("stone", 2, 1), 0.7)} /><group position={[0, 0.2, 0.0]} rotation={[-0.62, 0, 0]}><Bx g={[1.5, 0.1, 0.9]} p={[0, 0.45, 0]} m={M("#6a5238", null, 0.6, undefined, 1, { metalness: 0.4 })} /><mesh position={[0, 0.45, 0.056]}><planeGeometry args={[1.38, 0.78]} /><meshBasicMaterial map={tja(name)} /></mesh></group></group>;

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
<>{[[-3.5,5,2.2,1.3],[4,7,1.6,1.0],[-6,2,1.2,0.8],[6.5,2.5,1.8,1.1],[0.5,9,2.4,1.2]].map(([x,z,a,b],i)=><mesh key={"pd"+i} position={[x,0.014,z]} rotation={[-Math.PI/2,0,i]} scale={[a,b,1]}><circleGeometry args={[1,40]} /><meshStandardMaterial color="#a8c8d8" roughness={0.03} metalness={0.92} envMapIntensity={1.6} transparent opacity={0.92} /></mesh>)}</>
      <Forest />
      <Env dusk={dusk} /><Horizon />
      <fog attach="fog" args={[sky, 36, 150]} /><color attach="background" args={[sky]} /><mesh><sphereGeometry args={[170, 24, 16]} /><meshBasicMaterial color={sky} side={THREE.BackSide} fog={false} /></mesh>
      <hemisphereLight args={[dusk > 0.5 ? "#ffd2a0" : "#f2f6ff", "#8a7a68", dusk > 0.5 ? 0.9 : 1.05]} />
      <directionalLight color={dusk > 0.5 ? "#ff9a5a" : "#fff0d0"} intensity={dusk > 0.5 ? 2.0 : 1.5} position={[dusk > 0.5 ? -14 : 10, 16, 12]} castShadow shadow-mapSize-width={2048} shadow-mapSize-height={2048} shadow-camera-left={-20} shadow-camera-right={20} shadow-camera-top={18} shadow-camera-bottom={-14} shadow-camera-near={1} shadow-camera-far={60} shadow-bias={-0.0008} />
    </group>
  );
};

/** the village: plaster houses with tile roofs, doors, windows, a well, fences, haystacks. Shakes during the earthquake. */
const House: React.FC<{ p: V3; ry?: number; w?: number; d?: number; h?: number; c?: string }> = ({ p, ry = 0, w = 2.8, d = 2.4, h = 1.9, c = "#ffffff" }) => <group position={p} rotation={[0, ry, 0]}>
  <Bx g={[w, h, d]} p={[0, h / 2, 0]} m={M(c, tja("plaster", 2, 1), 0.9)} />
  <Bx g={[w + 0.2, 0.16, d + 0.2]} p={[0, 0.08, 0]} m={M("#7a7468", null, 0.9)} />
  <Roof p={[0, h + 0.1, 0]} w={w + 0.3} d={d + 0.4} />
  <Bx g={[0.7, 1.3, 0.08]} p={[0, 0.7, d / 2 + 0.03]} m={M("#6a3a1e", tja("redwood", 1, 1), 0.7)} />
  {[-1, 1].map((sx) => <group key={sx}><Bx g={[0.55, 0.5, 0.06]} p={[sx * 0.95, 1.15, d / 2 + 0.03]} m={M("#1a1410", null, 0.5)} /><Bx g={[0.7, 0.08, 0.14]} p={[sx * 0.95, 0.88, d / 2 + 0.07]} m={M("#6a3a1e", null, 0.8)} /></group>)}
  <Cy r={0.08} h={0.5} p={[w * 0.28, h + 0.9, -d * 0.2]} m={M("#8a7a68", null, 0.9)} s={8} />
</group>;
export const Village: React.FC<{ t: number; t0: number }> = ({ t, t0 }) => {
  const k = t - t0; const sh = k < 0 ? 0 : Math.sin(k * 38) * 0.09 * Math.exp(-k * 0.6);
  const hs: [number, number, number, string][] = [[-5, -3, 0.15, "#ffffff"], [0.5, -6, -0.1, "#f6e6c0"], [5.2, -2.8, -0.25, "#ffffff"], [-3.6, 3.4, 0.3, "#f6e6c0"], [3.6, 4.2, -0.3, "#ffffff"], [-8.4, 0.8, 0.1, "#ffffff"], [8.8, 1.4, -0.2, "#f6e6c0"]];
  return (
    <group>
      <mesh position={[0, 30, -150]}><planeGeometry args={[500, 190]} /><meshBasicMaterial map={ttx("sky")} fog={false} /></mesh>
      <mesh position={[-150, 30, 0]} rotation={[0, Math.PI / 2, 0]}><planeGeometry args={[500, 190]} /><meshBasicMaterial map={ttx("sky")} fog={false} /></mesh>
      <mesh position={[150, 30, 0]} rotation={[0, -Math.PI / 2, 0]}><planeGeometry args={[500, 190]} /><meshBasicMaterial map={ttx("sky")} fog={false} /></mesh>
      <Bx g={[200, 0.2, 200]} p={[0, -0.1, 0]} m={M("#ffffff", tja("dirt", 40, 40), 0.95)} />
      {hs.map(([x, z, ry, c], i) => <group key={i} position={[sh * (i % 2 ? 1 : -1), 0, 0]} rotation={[0, 0, sh * 0.4]}><House p={[x, 0, z]} ry={ry} c={c} /></group>)}
      {/* well */}
      <group position={[0.6, 0, 1.2]}><Cy r={0.55} h={0.7} p={[0, 0.35, 0]} m={M("#ffffff", tja("stone", 2, 1), 0.9)} s={18} /><Cy r={0.38} h={0.04} p={[0, 0.72, 0]} m={M("#10202a", null, 0.2)} s={18} />{[-1, 1].map((sx) => <Cy key={sx} r={0.05} h={1.3} p={[sx * 0.5, 1.25, 0]} m={M("#6a4a30", null, 0.8)} s={6} />)}<Bx g={[1.3, 0.1, 0.1]} p={[0, 1.9, 0]} m={M("#6a4a30", null, 0.8)} /></group>
      {/* fence and haystacks */}
      {Array.from({ length: 12 }, (_, i) => <Bx key={i} g={[0.1, 0.8, 0.1]} p={[-7 + i * 0.7, 0.4, 5.6]} m={M("#ffffff", ttx("wood", 1, 1), 0.85)} />)}<Bx g={[8.2, 0.08, 0.06]} p={[-2.9, 0.6, 5.6]} m={M("#6a4a30", null, 0.8)} /><Bx g={[8.2, 0.08, 0.06]} p={[-2.9, 0.3, 5.6]} m={M("#6a4a30", null, 0.8)} />
      {[[6.5, 4.8], [7.6, 5.4]].map(([x, z], i) => <Sp key={i} r={0.8} p={[x, 0.6, z]} m={M("#d8b858", null, 0.95)} sc={[1, 0.9, 1]} />)}
      <Forest /><Horizon />
      {Array.from({ length: 14 }, (_, i) => <Glow key={i} p={[-6 + (i % 7) * 2, 0.7 + (i % 3) * 0.5, -2 + Math.floor(i / 7) * 5]} s={k > 0 ? 1.8 : 0.01} c="#d8c090" o={Math.max(0, 0.22 * Math.exp(-Math.max(0, k) * 0.25))} />)}
      <fog attach="fog" args={["#e8dcc0", 30, 130]} /><color attach="background" args={["#e8dcc0"]} />
      <hemisphereLight args={["#fff2dc", "#8a7a68", 1.05]} /><directionalLight color="#fff0d0" intensity={1.7} position={[10, 18, 10]} castShadow shadow-mapSize-width={2048} shadow-mapSize-height={2048} shadow-camera-left={-20} shadow-camera-right={20} shadow-camera-top={18} shadow-camera-bottom={-14} shadow-camera-near={1} shadow-camera-far={60} shadow-bias={-0.0008} />
    </group>
  );
};
/** the broken ruins: real rock models, jar fragments, a fallen dragon head, grass, no floating bits */
export const Ruins: React.FC<{ t: number }> = ({ t }) => {
  const rocks: [string, number, V3, number][] = [["Rock_1", 0.9, [0.9, 0.15, 0.6], 0.5], ["Rock_2", 0.6, [-1.1, 0.15, 0.9], 2], ["Rock_3", 1.1, [-1.5, 0.15, -0.8], 4], ["Rock_1", 0.5, [1.7, 0.15, -0.4], 1], ["Rock_2", 0.45, [0.2, 0.15, 1.5], 3], ["Rock_3", 0.7, [1.2, 0.15, 1.3], 5]];
  return (
    <group>
      <Bx g={[5.4, 0.3, 5.4]} p={[0, 0.15, 0]} m={M("#ffffff", tja("stone", 4, 4), 0.9)} />
      {rocks.map(([n, h, p, ry], i) => <group key={i} position={p} rotation={[0, ry, 0]}>{bake(n, h).map((part, j) => <mesh key={j} geometry={part.geo} material={rockMat()} castShadow receiveShadow />)}</group>)}
      {/* shards of the bronze jar lying on the stone */}
      {[[-0.4, 0.3, 0.0, 0.5, 0.9, 1.3], [0.5, 0.3, -0.5, 2.0, 0.7, 1.0], [-1.0, 0.3, 0.3, 3.4, 0.6, 0.9]].map(([x, y, z, ry, len, r], i) => <mesh key={i} position={[x, y + 0.28, z]} rotation={[Math.PI / 2 - 0.25, 0, ry]} castShadow receiveShadow><cylinderGeometry args={[r, r, 0.08 + i * 0.01, 24, 1, true, 0, len * 1.6]} /><meshStandardMaterial map={tja("bronze", 2, 1)} roughness={0.35} metalness={0.4} side={THREE.DoubleSide} /></mesh>)}
      <Sp r={0.5} p={[0.2, 0.62, 0.2]} m={bronze()} sc={[1, 0.62, 1]} />
      <Cy r={0.9} h={0.12} p={[-0.9, 0.36, -0.9]} m={bronze()} s={28} rot={[0.12, 0, 0.1]} /><Sp r={0.34} p={[-0.9, 0.5, -0.9]} m={bronze()} sc={[1, 0.6, 1]} />
      {/* fallen dragon head with its ball */}
      <group position={[1.0, 0.36, 0.2]} rotation={[0, 0.7, 0.2]}><Sp r={0.24} p={[0, 0, 0]} m={bronze()} sc={[1, 0.85, 1.5]} /><Bx g={[0.26, 0.07, 0.34]} p={[0, -0.12, 0.2]} m={bronze()} /><Cy r={0.04} h={0.3} p={[-0.1, 0.2, -0.05]} m={bronze()} rot={[-0.5, 0, 0.3]} s={6} /><Cy r={0.04} h={0.3} p={[0.1, 0.2, -0.05]} m={bronze()} rot={[-0.5, 0, -0.3]} s={6} /></group>
      <Sp r={0.1} p={[0.55, 0.4, 0.8]} m={gold()} />
      {/* a toad knocked over */}
      <group position={[-0.2, 0.4, 1.0]} rotation={[0.2, 1.2, 0.3]}><Sp r={0.34} p={[0, 0, 0]} m={toadM()} sc={[1.25, 0.66, 1.05]} /><Sp r={0.1} p={[0.1, 0.18, 0.1]} m={M("#f0c838", null, 0.3)} /></group>
      {/* grass pushing between the cracks */}
      {[[-2.0, 1.4], [1.9, 1.8], [-1.8, -1.6], [2.1, -1.2], [0.3, -2.0]].map(([x, z], i) => <group key={i} position={[x, 0.28, z]} rotation={[0, i, 0]}>{bake("Grass_Large", 0.55).map((part, j) => <mesh key={j} geometry={part.geo} material={grassMat()} />)}</group>)}
      {/* dust hanging low in the light, soft and few */}
      <Glow p={[0, 1.0, 0]} s={5} c="#ffcf98" o={0.16} /><Glow p={[1.0, 0.6, 1.0]} s={3} c="#ffe2b8" o={0.14} />
    </group>
  );
};
export const MapBoard: React.FC<{ p: V3 }> = ({ p }) => <group position={p}><Bx g={[3.4, 4.4, 0.18]} p={[0, 2.4, 0]} m={M("#6a4a1a", null, 0.7)} /><mesh position={[0, 2.4, 0.1]}><planeGeometry args={[3.1, 4.1]} /><meshBasicMaterial map={tja("map")} /></mesh>{[-1.3, 1.3].map((x) => <Cy key={x} r={0.08} h={2.2} p={[x, 1.1, -0.1]} m={M("#6a4a1a", null, 0.8)} s={8} />)}</group>;
