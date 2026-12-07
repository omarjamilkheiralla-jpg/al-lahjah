import * as THREE from "three";
import React from "react";
import { Bx, Cy, Sp, Glow, M, Blob, Char, type V3 } from "../eiffel/kit";
import { stx2 } from "./tx2";
import { stx } from "./tx";
import { Ph } from "./ph";
import { rnd } from "../eiffel/tex";
import { face } from "./scenes1";
import { Tree } from "../tama/world";

const metal = (c: string, r = 0.25) => M(c, null, r, undefined, 1, { metalness: 0.9 });

/* ---------------------------------------------------------------- 1. dark room, one bulb, rings on the floor, steel balls */
export const StageRoom: React.FC<{ t: number }> = ({ t }) => {
  const stool = (x: number, z: number, i: number) => (
    <group key={i} position={[x, 0, z]}>
      <Cy r={0.3} h={0.07} p={[0, 0.78, 0]} m={M("#9a6a38", stx("planks", 0.4, 0.4), 0.55)} s={22} />
      {[0, 1, 2, 3].map((k) => <Cy key={k} r={0.025} rb={0.035} h={0.8} p={[Math.cos(k * 1.57 + 0.8) * 0.2, 0.38, Math.sin(k * 1.57 + 0.8) * 0.2]} m={M("#5a3a1a", null, 0.6)} s={6} rot={[Math.sin(k * 1.57 + 0.8) * 0.12, 0, -Math.cos(k * 1.57 + 0.8) * 0.12]} />)}
      <Cy r={0.2} h={0.02} p={[0, 0.3, 0]} m={M("#5a3a1a", null, 0.6)} rot={[0, 0, 0]} s={16} />
      {i % 2 ? <Sp r={0.17} p={[0, 0.99, 0]} m={metal("#d8dce6", 0.12)} /> : <><Cy r={0.26} rb={0.18} h={0.05} p={[0, 0.84, 0]} m={M("#f4f0e6", null, 0.2)} s={24} /><Cy r={0.17} h={0.008} p={[0, 0.865, 0]} m={M("#e0dccc", null, 0.2)} s={20} /></>}
    </group>
  );
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><circleGeometry args={[9, 64]} /><meshStandardMaterial map={stx2("ringFloor")} roughness={0.55} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]}><planeGeometry args={[40, 40]} /><meshStandardMaterial color="#2a1c10" roughness={0.9} /></mesh>
      {/* walls with panelling, skirting, picture rail */}
      <Bx g={[22, 7, 0.3]} p={[0, 3.5, -7]} m={M("#ffffff", stx2("wallGreen", 5, 1), 0.85)} /><Bx g={[0.3, 7, 22]} p={[-9, 3.5, 0]} m={M("#ffffff", stx2("wallGreen", 5, 1), 0.85)} /><Bx g={[0.3, 7, 22]} p={[9, 3.5, 0]} m={M("#ffffff", stx2("wallGreen", 5, 1), 0.85)} />
      <Bx g={[22, 0.14, 0.2]} p={[0, 1.55, -6.82]} m={M("#5a4630", null, 0.5)} /><Bx g={[22, 0.3, 0.16]} p={[0, 0.15, -6.84]} m={M("#4a3a28", null, 0.5)} /><Bx g={[22, 0.12, 0.2]} p={[0, 5.2, -6.82]} m={M("#5a4630", null, 0.5)} />
      <Bx g={[0.2, 0.14, 22]} p={[-8.82, 1.55, 0]} m={M("#5a4630", null, 0.5)} />
      {/* oval portraits, light switch, wall sconces */}
      {[-1.2, 1.2].map((x, i) => <group key={x} position={[x, 3.4, -6.8]}><mesh scale={[1, 1.25, 1]}><circleGeometry args={[0.45, 32]} /><meshStandardMaterial color="#c8a070" roughness={0.5} /></mesh><mesh scale={[1, 1.25, 1]} position={[0, 0, 0.01]}><circleGeometry args={[0.38, 32]} /><meshStandardMaterial color={i ? "#d8c8a0" : "#a8b0a0"} roughness={0.7} /></mesh><Sp r={0.1} p={[0, 0.08, 0.04]} m={M("#2a1a10", null, 0.7)} sc={[1, 1, 0.3]} /><mesh position={[0, -0.18, 0.04]} scale={[1.4, 0.8, 0.4]}><sphereGeometry args={[0.14, 12, 8]} /><meshStandardMaterial color="#2a1a10" roughness={0.7} /></mesh></group>)}
      <Bx g={[0.1, 0.16, 0.03]} p={[-7.0, 1.4, -6.84]} m={M("#e8ddc0", null, 0.4)} cast={false} />
      <Ph id="industrial_wall_lamp" p={[-2.0, 3.2, -6.8]} h={0.7} /><Ph id="industrial_wall_lamp" p={[2.0, 3.2, -6.8]} h={0.7} />
      {/* furniture and clutter */}
      {[[-2.3, -1.4], [2.4, -1.2], [-3.0, 1.8], [3.0, 1.6], [-1.5, 3.4], [1.6, 3.5], [0, -3.2], [-2.6, -3.6], [2.7, -3.5]].map(([x, z], i) => stool(x, z, i))}
      <Ph id="wooden_display_shelves_01" p={[-3.4, 0, -6.2]} h={3.0} /><Ph id="vintage_cabinet_01" p={[3.6, 0, -6.1]} h={2.4} />
      <Ph id="brass_goblets" p={[-3.4, 0, -6.0]} h={0.3} /><Ph id="wine_bottles_01" p={[3.7, 1.3, -6.1]} h={0.6} />
      <Ph id="modern_arm_chair_01" p={[0, 0, -1.6]} h={1.6} r={0} />
      <Ph id="potted_plant_04" p={[-4.6, 0, -5.0]} h={2.0} /><Ph id="brass_vase_03" p={[4.8, 0, -4.9]} h={0.9} />
      <group position={[-7.7, 0, 1.8]}><Bx g={[0.5, 0.9, 0.5]} p={[0, 0.45, 0]} m={M("#5a3a1a", stx("planks", 0.3, 0.3), 0.5)} />{[0, 1, 2].map((i) => <Bx key={i} g={[0.34, 0.07, 0.24]} p={[0, 0.94 + i * 0.075, 0]} m={M(["#8a2a2a", "#2a4a7a", "#c8962a"][i], null, 0.6)} r={[0, i * 0.4, 0]} />)}</group>
      {/* the hanging bulb: cord, socket, glass, glow, the cone of light */}
      <Cy r={0.012} h={2.6} p={[0, 5.7, 0]} m={M("#1a1410", null, 0.5)} s={6} /><Cy r={0.07} h={0.18} p={[0, 4.4, 0]} m={M("#6a5a40", null, 0.4, undefined, 1, { metalness: 0.7 })} s={12} />
      <Sp r={0.17} p={[0, 4.18, 0]} m={M("#fff4c8", null, 0.2, "#ffe9a0", 3)} sc={[1, 1.25, 1]} /><Glow p={[0, 4.18, 0]} s={3.2} c="#ffd890" o={0.7} />
      <mesh position={[0, 2.1, 0]}><coneGeometry args={[3.6, 4.2, 40, 1, true]} /><meshBasicMaterial color="#ffe0a0" transparent opacity={0.07} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.BackSide} /></mesh>
      <spotLight color="#ffdca0" intensity={190} position={[0, 4.1, 0]} angle={0.62} penumbra={0.55} decay={1.4} distance={22} castShadow shadow-mapSize-width={2048} shadow-mapSize-height={2048} shadow-bias={-0.0004} />
      <pointLight color="#ffcf90" intensity={9} distance={11} decay={1.6} position={[0, 3.2, 1.5]} />
      <Blob p={[0.0, 0.02, 1.0]} s={1.9} o={0.8} />
      <Char look="sam" t={t} p={[0, 0, 1.0]} cam={[0, 1.4, 7.5]} scale={1.2} tint="#ffeed8" seed={5} face={face("deadpan", t, 5)} pose="idle"
        handL={<Sp r={0.16} p={[0, -0.05, 0]} m={metal("#e0e4ee", 0.1)} />} handR={<Sp r={0.16} p={[0, -0.05, 0]} m={metal("#e0e4ee", 0.1)} />} />
    </group>
  );
};

/* ---------------------------------------------------------------- 2. snowy night: cross-section of graves, strings, bells */
const Bell: React.FC<{ p: V3; s?: number }> = ({ p, s = 1 }) => {
  const geo = React.useMemo(() => { const pts = [[0.02, 0.5], [0.06, 0.46], [0.12, 0.38], [0.18, 0.22], [0.26, 0.04], [0.31, -0.06], [0.33, -0.1], [0.3, -0.12], [0.24, -0.08]].map(([x, y]) => new THREE.Vector2(x, y)); return new THREE.LatheGeometry(pts, 28); }, []);
  return <group position={p} scale={s}><mesh geometry={geo} castShadow><meshStandardMaterial color="#d8a838" metalness={0.9} roughness={0.28} emissive="#5a3a08" emissiveIntensity={0.25} side={THREE.DoubleSide} /></mesh><Sp r={0.06} p={[0, -0.14, 0]} m={metal("#c8962a")} /><Cy r={0.012} h={0.2} p={[0, 0.58, 0]} m={M("#8a6a30", null, 0.5)} s={6} /></group>;
};
const Coffin: React.FC<{ p: V3; lid?: boolean }> = ({ p, lid }) => {
  const shape = React.useMemo(() => { const s = new THREE.Shape(); s.moveTo(-1.1, 0.12); s.lineTo(-0.9, 0.3); s.lineTo(0.9, 0.3); s.lineTo(1.2, 0.12); s.lineTo(0.9, -0.3); s.lineTo(-0.9, -0.3); s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: 0.5, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2 }); }, []);
  return <group position={p}><mesh geometry={shape} castShadow><meshStandardMaterial color="#6a3a1c" map={stx("planks", 0.5, 0.2)} roughness={0.5} /></mesh>{lid ? <Bx g={[2.2, 0.06, 0.52]} p={[0.05, 0.35, 0.26]} m={M("#7a4a26", null, 0.5)} r={[0, 0, 0.05]} /> : null}<Bx g={[1.8, 0.02, 0.4]} p={[0, 0.24, 0.25]} m={M("#a8283a", null, 0.9)} cast={false} /></group>;
};
export const GraveCutaway: React.FC<{ t: number }> = ({ t }) => {
  const r = rnd(4);
  return (
    <group>
      {/* the soil block, cut face toward the camera */}
      <mesh position={[0, -4.6, 0]} receiveShadow><boxGeometry args={[16, 9.2, 1.4]} /><meshStandardMaterial map={stx2("soil", 1, 1.5)} roughness={0.95} /></mesh>
      <mesh position={[0, 0.08, 0.1]} receiveShadow><boxGeometry args={[16.1, 0.28, 1.5]} /><meshStandardMaterial map={stx2("snow", 6, 1)} roughness={0.9} /></mesh>
      {[-6, -2.4, 1.2, 4.6, 7].map((x, i) => <mesh key={i} position={[x, 0.3 + (i % 2) * 0.05, 0.3]} scale={[1.6 + (i % 3) * 0.4, 0.5, 1]}><sphereGeometry args={[0.8, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color="#eef4fc" roughness={0.9} /></mesh>)}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.0, -14]} receiveShadow><planeGeometry args={[80, 60]} /><meshStandardMaterial map={stx2("snow", 12, 10)} roughness={0.95} /></mesh>
      {/* three graves: coffin, sleeper, string up to the bell post */}
      {[-3.1, 0, 3.1].map((x, i) => <group key={i}>
        <Coffin p={[x, -3.4 - (i % 2) * 0.5, 0.5]} lid />
        <group position={[x + 0.1, -3.3 - (i % 2) * 0.5, 1.3]} rotation={[0, 0, -Math.PI / 2]}><Char look={["coupon", "sam", "teen"][i]} t={t} p={[0, -0.55, 0]} cam={[0, 0.5, 10]} scale={0.62} tint="#e8e0f0" seed={20 + i} face={face(i === 1 ? "worried" : "sleepy", t, 20 + i)} yawOverride={0} pose="sleep" shadow={false} /></group>
        <Cy r={0.016} h={3.4 + (i % 2) * 0.5} p={[x + 0.35, -1.6 - (i % 2) * 0.25, 0.75]} m={M("#e8d8a8", null, 0.8)} s={6} />
        <Bx g={[0.1, 2.2, 0.1]} p={[x + 0.35, 1.1, 0.75]} m={M("#5a3a1a", stx("planks", 0.2, 0.6), 0.6)} />
        <Bx g={[0.9, 0.08, 0.1]} p={[x + 0.05, 2.15, 0.75]} m={M("#5a3a1a", null, 0.6)} /><Bell p={[x - 0.2, 1.8, 0.75]} s={0.9} />
        <mesh position={[x - 0.6, 0.65, 0.95]} rotation={[0, 0.2, 0]}><boxGeometry args={[0.7, 1.1, 0.14]} /><meshStandardMaterial map={stx2("gravestone")} roughness={0.85} /></mesh>
        <Sp r={0.1} p={[x + 0.35, 0.02, 0.75]} m={M("#eef4fc", null, 0.9)} sc={[2.2, 0.5, 1.6]} />
        <Ph id="Lantern_01" p={[x + 0.8, 0.12, 1.0]} h={0.55} emissive={1.4} /><pointLight color="#ffc070" intensity={7} distance={5} decay={1.7} position={[x + 0.8, 0.8, 1.3]} />
      </group>)}
      {/* strata details: roots, bones, a buried box */}
      <Bx g={[0.5, 0.35, 0.3]} p={[-1.9, -4.4, 0.6]} m={M("#6a4a2a", stx("planks", 0.3, 0.3), 0.7)} /><Bx g={[0.52, 0.06, 0.32]} p={[-1.9, -4.22, 0.6]} m={metal("#c8962a")} />
      {/* snowy village at the back, moon, stars, falling flakes */}
      {Array.from({ length: 11 }, (_, i) => { const x = -17 + i * 3.4 + (r() - 0.5), z = -7 - r() * 4; const w = 2.2 + r() * 1.2, h = 1.6 + r() * 0.8; const col = ["#d8e0f0", "#c8d4e8", "#e8dcc8", "#c0cfe6"][i % 4]; return (
        <group key={i} position={[x, 0, z]}><Bx g={[w, h, 2]} p={[0, h / 2, 0]} m={M(col, null, 0.85)} /><mesh position={[0, h + 0.5, 0]} rotation={[0, 0, Math.PI / 4]} scale={[1, 1, 2.2 / 1.0]}><boxGeometry args={[w * 0.74, w * 0.74, 0.9]} /><meshStandardMaterial color="#8a4a3a" roughness={0.85} /></mesh><mesh position={[0, h + 0.78, 0]} rotation={[0, 0, Math.PI / 4]} scale={[1, 1, 2.2]}><boxGeometry args={[w * 0.6, w * 0.6, 0.9]} /><meshStandardMaterial color="#f2f6ff" roughness={0.9} /></mesh>
          {[-0.6, 0.6].map((dx, k) => <Bx key={k} g={[0.42, 0.52, 0.04]} p={[dx * w * 0.4, h * 0.55, 1.02]} m={M("#ffcf78", null, 0.4, "#ffcf78", 1.8)} cast={false} />)}<Glow p={[0, h * 0.55, 1.4]} s={2.2} c="#ffb860" o={0.28} /></group>); })}
      <Sp r={2.2} p={[8, 11, -32]} m={M("#fff6dc", null, 0.5, "#fff1c8", 1.5)} /><Glow p={[8, 11, -32]} s={22} c="#cfe0ff" o={0.4} />
      {Array.from({ length: 140 }, (_, i) => <Sp key={i} r={0.035} p={[-8 + r() * 16, 0.5 + r() * 7, -2 + r() * 8]} m={M("#ffffff", null, 0.9, "#ffffff", 1.5)} />)}
      {[-9, 9].map((x) => <Tree key={x} name="PineTree_1" h={7} p={[x, 0, -3.5]} ry={x} tint="#a8c0d8" />)}
      <hemisphereLight args={["#7a8cc8", "#2a3050", 0.65]} />
      <directionalLight color="#a8bce8" intensity={0.9} position={[6, 10, 8]} castShadow shadow-mapSize-width={2048} shadow-mapSize-height={2048} shadow-camera-left={-12} shadow-camera-right={12} shadow-camera-top={8} shadow-camera-bottom={-8} />
      <pointLight color="#ffd8a0" intensity={14} distance={10} decay={1.6} position={[0, -2.6, 3]} />
    </group>
  );
};

/* ---------------------------------------------------------------- 3. a town of perfect circles around a button, from above */
export const RingTown: React.FC<{ t: number }> = ({ t }) => {
  const r = rnd(9);
  const ring = (n: number, rad: number, k: number) => Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2 + k; const x = Math.cos(a) * rad, z = Math.sin(a) * rad; const w = 1.9 + r() * 0.7, d = 1.6 + r() * 0.5, h = 1.0 + r() * 0.7;
    const wall = ["#e8d8b8", "#d8e0d0", "#e0c8b0", "#c8d8e0", "#f0e4c8"][Math.floor(r() * 5)]; const roof = ["#b8442f", "#2f5a7a", "#7a3a2a", "#3f6a4a", "#8a5a30"][Math.floor(r() * 5)];
    return <group key={`${k}${i}`} position={[x, 0, z]} rotation={[0, -a + Math.PI / 2, 0]}>
      <Bx g={[w, h, d]} p={[0, h / 2, 0]} m={M(wall, null, 0.85)} />
      <mesh position={[0, h + 0.42, 0]} rotation={[0, 0, Math.PI / 4]} scale={[1, 1, d * 1.12 / 1.0]}><boxGeometry args={[w * 0.74, w * 0.74, 1]} /><meshStandardMaterial color={roof} roughness={0.7} /></mesh>
      <Bx g={[0.28, 0.6, 0.28]} p={[w * 0.28, h + 0.7, 0]} m={M("#8a5a3a", null, 0.9)} />
      <Bx g={[0.4, 0.62, 0.05]} p={[0, 0.31, d / 2 + 0.02]} m={M("#5a3a22", null, 0.7)} cast={false} />
      {[-0.55, 0.55].map((dx) => <Bx key={dx} g={[0.3, 0.32, 0.05]} p={[dx, h * 0.65, d / 2 + 0.02]} m={M("#ffe08a", null, 0.4, "#ffd070", 0.8)} cast={false} />)}
      <Bx g={[w * 0.9, 0.28, 0.06]} p={[0, 0.14, d / 2 + 0.9]} m={M("#f2eee0", null, 0.7)} />
      <mesh position={[0, 0.03, d / 2 + 0.7]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[w * 0.9, 1.1]} /><meshStandardMaterial map={stx2("lawn", 2, 1)} roughness={0.95} /></mesh>
    </group>;
  });
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><circleGeometry args={[34, 96]} /><meshStandardMaterial map={stx2("lawn", 12, 12)} roughness={0.95} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}><circleGeometry args={[6.2, 64]} /><meshStandardMaterial map={stx2("plaza")} roughness={0.7} /></mesh>
      {[9, 13.2, 17.4, 21.6, 25.8].map((rad, i) => <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]} receiveShadow><ringGeometry args={[rad - 0.9, rad + 0.9, 96]} /><meshStandardMaterial map={stx2("asphalt", 24, 2)} roughness={0.9} /></mesh>)}
      {[9, 13.2, 17.4, 21.6, 25.8].map((rad, i) => <mesh key={`l${i}`} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 0]}><ringGeometry args={[rad - 0.05, rad + 0.05, 96]} /><meshBasicMaterial color="#f2d65a" /></mesh>)}
      {Array.from({ length: 8 }, (_, i) => <mesh key={i} rotation={[-Math.PI / 2, 0, (i / 8) * Math.PI * 2]} position={[0, 0.035, 0]}><planeGeometry args={[60, 1.6]} /><meshStandardMaterial map={stx2("asphalt", 30, 1)} roughness={0.9} /></mesh>)}
      {ring(14, 11.1, 0.1)}{ring(18, 15.3, 0.2)}{ring(22, 19.5, 0.05)}{ring(26, 23.7, 0.15)}{ring(30, 27.9, 0)}
      {/* the plaza: dome over the red button, guards, founders, benches, lamps */}
      <Cy r={1.4} rb={1.7} h={1.0} p={[0, 0.5, 0]} m={M("#7a8290", stx2("rockWall", 1, 1), 0.8)} s={32} />
      <Cy r={0.6} h={0.28} p={[0, 1.14, 0]} m={M("#e8c030", null, 0.3, undefined, 1, { metalness: 0.7 })} s={28} /><Cy r={0.42} h={0.22} p={[0, 1.36, 0]} m={M("#d82a2a", null, 0.25, "#a01010", 0.6)} s={24} />
      <mesh position={[0, 1.0, 0]}><sphereGeometry args={[1.25, 36, 18, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color="#cfe8f6" transparent opacity={0.22} roughness={0.04} metalness={0.15} side={THREE.DoubleSide} /></mesh>
      {Array.from({ length: 12 }, (_, i) => { const a = i * 0.5236; return <group key={i} position={[Math.cos(a) * 4.8, 0, Math.sin(a) * 4.8]}><Cy r={0.06} h={2.0} p={[0, 1, 0]} m={M("#2a2e36", null, 0.4, undefined, 1, { metalness: 0.6 })} s={8} /><Sp r={0.2} p={[0, 2.05, 0]} m={M("#fff0c0", null, 0.3, "#ffe090", 2)} /><Glow p={[0, 2.1, 0]} s={2.4} c="#ffd890" o={0.3} /></group>; })}
      {Array.from({ length: 28 }, (_, i) => { const a = (i / 28) * 6.283 + 0.1, rad = i % 2 ? 7.4 : 6.0 + (i % 5) * 0.2; return <Char key={i} look={["sam", "teen", "granny", "mia", "jo", "clerkA", "clerkB", "honestC"][i % 8]} t={t} p={[Math.cos(a) * rad, 0, Math.sin(a) * rad]} cam={[0, 40, 0]} scale={1.1} tint="#fff4e0" seed={30 + i} shadow={false} />; })}
      {Array.from({ length: 48 }, (_, i) => { const a = i * 2.399, rad = 7.4 + (i * 7.3 % 20) ; return <Tree key={`t${i}`} name={["NormalTree_2", "BirchTree_2", "MapleTree_2"][i % 3]} h={2.6 + (i % 4) * 0.5} p={[Math.cos(a) * (rad + 2.1), 0, Math.sin(a) * (rad + 2.1)]} ry={i} tint={["#9ad860", "#7ac860", "#4aa86a", "#f0e070"][i % 4]} />; })}
      {[[-30, -8], [28, 14], [-14, 30], [18, -29], [-32, 18], [30, -12]].map(([x, z], i) => <Tree key={i} name={["NormalTree_1", "MapleTree_1", "BirchTree_1"][i % 3]} h={6.5} p={[x, 0, z]} ry={i} tint={["#9ad860", "#4aa86a", "#f2b04a"][i % 3]} />)}
      <hemisphereLight args={["#e8f2ff", "#6a8a50", 0.9]} />
      <directionalLight color="#fff0d0" intensity={2.2} position={[-14, 30, 10]} castShadow shadow-mapSize-width={4096} shadow-mapSize-height={4096} shadow-camera-left={-34} shadow-camera-right={34} shadow-camera-top={34} shadow-camera-bottom={-34} shadow-camera-near={1} shadow-camera-far={90} />
    </group>
  );
};
