import * as THREE from "three";
import React, { useMemo } from "react";
import { useThree } from "@react-three/fiber";
import { Bx, Cy, Sp, Glow, M, memo, type V3 } from "../eiffel/kit";
import { tja } from "./tex";
import { sm, clamp } from "./timeline";

/* ------------------------------------------------------------------ shared materials */
export const bronzeM = (rep = 4) => memo("bm" + rep, () => { const m = new THREE.MeshStandardMaterial({ map: tja("bronze", rep, 2), color: "#ffffff", roughness: 0.32, metalness: 0.75, emissive: "#2a1204", emissiveIntensity: 0.25, envMapIntensity: 1.1 }); return m; });
export const goldM = () => memo("gm", () => new THREE.MeshStandardMaterial({ color: "#f2c53d", roughness: 0.22, metalness: 0.85, emissive: "#6a4a08", emissiveIntensity: 0.3 }));
const darkM = () => memo("dm", () => new THREE.MeshStandardMaterial({ color: "#1a1008", roughness: 0.6 }));
const toothM = () => memo("tm", () => new THREE.MeshStandardMaterial({ color: "#f4ecd8", roughness: 0.45 }));

/** sky/sun environment so metals and puddles have something to reflect */
export const Env: React.FC<{ dusk?: number }> = ({ dusk = 0 }) => {
  const { gl, scene } = useThree();
  React.useLayoutEffect(() => {
    const es = new THREE.Scene(); const g = new THREE.SphereGeometry(40, 32, 20); const col: number[] = []; const p = g.attributes.position;
    const top = new THREE.Color(dusk ? "#8a7aa8" : "#7fb4e8"), mid = new THREE.Color(dusk ? "#ffe0c0" : "#f4efe0"), bot = new THREE.Color(dusk ? "#5a3a2a" : "#8a8070");
    for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 40; const c = y > 0.1 ? mid.clone().lerp(top, Math.min(1, (y - 0.1) / 0.8)) : mid.clone().lerp(bot, Math.min(1, (0.1 - y) / 0.5)); col.push(c.r, c.g, c.b); }
    g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    es.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
    const sun = new THREE.Mesh(new THREE.SphereGeometry(4, 16, 12), new THREE.MeshBasicMaterial({ color: dusk ? "#ffd8a0" : "#fff6e0" })); sun.position.set(dusk ? -22 : 16, dusk ? 12 : 26, 18); es.add(sun);
    const pm = new THREE.PMREMGenerator(gl); const rt = pm.fromScene(es, 0.015); scene.environment = rt.texture; (scene as any).environmentIntensity = dusk ? 0.4 : 0.7;
    return () => { scene.environment = null; rt.dispose(); pm.dispose(); g.dispose(); };
  }, [gl, scene, dusk]);
  return null;
};

/* ------------------------------------------------------------------ the pot: ONE smooth lathe surface */
const PROFILE: [number, number][] = [[0.0, 0.16], [0.6, 0.16], [0.68, 0.18], [0.7, 0.26], [0.8, 0.38], [1.0, 0.66], [1.2, 1.02], [1.29, 1.4], [1.25, 1.72], [1.12, 1.98], [0.94, 2.16], [0.86, 2.26], [0.88, 2.31], [0.97, 2.35], [0.97, 2.41], [0.9, 2.44], [0.86, 2.46], [0.78, 2.52], [0.6, 2.66], [0.36, 2.78], [0.14, 2.86], [0.0, 2.88]];
const potGeo = () => memo("potgeo", () => {
  const c = new THREE.CatmullRomCurve3(PROFILE.map(([r, y]) => new THREE.Vector3(r, y, 0)), false, "centripetal"); const pts = c.getPoints(160).map((v) => new THREE.Vector2(Math.max(0, v.x), v.y));
  const g = new THREE.LatheGeometry(pts, 128); g.computeVertexNormals(); return g;
});
export const profileR = (y: number) => { let best = 0; for (let i = 0; i < PROFILE.length - 1; i++) { const [r0, y0] = PROFILE[i], [r1, y1] = PROFILE[i + 1]; if (y >= y0 && y <= y1) best = r0 + ((y - y0) / Math.max(1e-6, y1 - y0)) * (r1 - r0); } return best; };
export const Pot: React.FC = () => (
  <group>
    <mesh geometry={potGeo()} material={bronzeM(6)} castShadow receiveShadow />
    {/* raised bands that follow the profile exactly */}
    {[0.5, 0.86, 1.3, 1.62, 1.98].map((y, i) => <mesh key={i} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow><torusGeometry args={[profileR(y) + 0.008, 0.022 + (i === 2 ? 0.012 : 0), 12, 128]} /><meshStandardMaterial color="#d8a048" roughness={0.28} metalness={0.8} /></mesh>)}
    {/* eight round medallions between the dragons */}
    {Array.from({ length: 8 }, (_, i) => { const a = (i + 0.5) / 8 * Math.PI * 2; const r = profileR(1.28); return <group key={i} position={[Math.cos(a) * r, 1.28, Math.sin(a) * r]} rotation={[0, -a + Math.PI / 2, 0]}><mesh position={[0, 0, 0.012]}><circleGeometry args={[0.2, 32]} /><meshStandardMaterial color="#c88838" roughness={0.3} metalness={0.8} /></mesh><mesh position={[0, 0, 0.02]}><ringGeometry args={[0.14, 0.18, 32]} /><meshStandardMaterial color="#e8b860" roughness={0.25} metalness={0.85} /></mesh><mesh position={[0, 0, 0.03]}><circleGeometry args={[0.07, 24]} /><meshStandardMaterial color="#8a5a24" roughness={0.4} metalness={0.7} /></mesh></group>; })}
    {/* lid knob */}
    <mesh position={[0, 2.93, 0]} material={goldM()} castShadow><sphereGeometry args={[0.1, 28, 20]} /></mesh>
    <mesh position={[0, 2.88, 0]} material={bronzeM(1)}><cylinderGeometry args={[0.05, 0.09, 0.08, 20]} /></mesh>
  </group>
);

/* ------------------------------------------------------------------ helpers: tapered tube along a curve */
const taper = (pts: V3[], r0: number, r1: number, seg = 28, rad = 14, bulge = 0) => {
  const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))); const g = new THREE.TubeGeometry(c, seg, 1, rad, false); const pos = g.attributes.position as THREE.BufferAttribute; const ring = rad + 1;
  for (let i = 0; i < pos.count; i++) { const k = Math.floor(i / ring) / seg; const r = r0 + (r1 - r0) * k + Math.sin(k * Math.PI) * bulge; const p = c.getPoint(k); const v = new THREE.Vector3(pos.getX(i), pos.getY(i), pos.getZ(i)).sub(p).multiplyScalar(r).add(p); pos.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals(); return g;
};
const Tube: React.FC<{ pts: V3[]; r0: number; r1: number; m: THREE.Material; seg?: number; bulge?: number }> = ({ pts, r0, r1, m, seg = 28, bulge = 0 }) => { const g = useMemo(() => taper(pts, r0, r1, seg, 14, bulge), [JSON.stringify(pts), r0, r1, bulge]); return <mesh geometry={g} material={m} castShadow />; };

/* ------------------------------------------------------------------ the dragon: neck, skull, snout, hinged jaw, teeth, horns, whiskers, mane. local +z is outward. */
export const Dragon: React.FC<{ i: number; t: number; t0: number | null }> = ({ i, t, t0 }) => {
  const open = t0 === null ? 0.0 : sm(clamp((t - t0 + 0.2) / 0.18)) * (1 - sm(clamp((t - t0 - 0.9) / 0.5)));
  const idle = Math.sin(t * 1.3 + i) * 0.015;
  const m = bronzeM(3); const gold = goldM();
  const neck: V3[] = [[0, 1.45, 1.1], [0, 1.78, 1.3], [0, 2.08, 1.52], [0, 2.14, 1.72], [0, 2.02, 1.86]];
  return (
    <group>
      <Tube pts={neck} r0={0.17} r1={0.12} m={m} seg={36} bulge={0.03} />
      {/* mane fins along the back of the neck */}
      {[0.2, 0.34, 0.48, 0.62, 0.76].map((k, n) => { const x = k; const y = 1.45 + 0.7 * Math.sin(k * 1.9) + 0.17; return <mesh key={n} position={[0, y + 0.05 + (n % 2) * 0.01, 1.1 + k * 0.78]} rotation={[0.7 - k * 0.8, 0, 0]} castShadow><coneGeometry args={[0.045, 0.2 - n * 0.015, 12]} /><meshStandardMaterial color="#e0a040" roughness={0.3} metalness={0.8} /></mesh>; })}
      <group position={[0, 1.98 + idle, 1.84]} rotation={[0.1, 0, 0]}>
        {/* skull */}
        <mesh position={[0, 0.02, 0]} scale={[1, 0.86, 1.2]} material={m} castShadow><sphereGeometry args={[0.2, 40, 28]} /></mesh>
        {/* brow ridges + eyes */}
        {[-1, 1].map((s) => <group key={s}><mesh position={[s * 0.11, 0.11, 0.1]} rotation={[0, 0, s * -0.4]} material={m}><capsuleGeometry args={[0.025, 0.1, 6, 12]} /></mesh><mesh position={[s * 0.13, 0.07, 0.12]} material={goldM()}><sphereGeometry args={[0.046, 20, 16]} /></mesh><mesh position={[s * 0.15, 0.07, 0.15]} scale={[0.4, 1, 0.6]} material={darkM()}><sphereGeometry args={[0.032, 12, 12]} /></mesh></group>)}
        {/* upper snout */}
        <Tube pts={[[0, 0.01, 0.1], [0, -0.01, 0.24], [0, -0.04, 0.34]]} r0={0.15} r1={0.085} m={m} seg={14} />
        <mesh position={[0, -0.03, 0.38]} scale={[1, 0.8, 1.1]} material={m}><sphereGeometry args={[0.088, 24, 16]} /></mesh>
        {[-1, 1].map((s) => <mesh key={s} position={[s * 0.035, -0.015, 0.45]} material={darkM()}><sphereGeometry args={[0.013, 8, 8]} /></mesh>)}
        {/* upper teeth */}
        {[-0.07, -0.035, 0.035, 0.07].map((x, n) => <mesh key={n} position={[x, -0.1, 0.3 + (n % 2) * 0.06]} rotation={[Math.PI, 0, 0]} material={toothM()}><coneGeometry args={[0.012, 0.045, 8]} /></mesh>)}
        {/* hinged lower jaw */}
        <group position={[0, -0.07, 0.07]} rotation={[open * 0.62, 0, 0]}>
          <Tube pts={[[0, -0.03, 0.0], [0, -0.04, 0.18], [0, -0.03, 0.34]]} r0={0.1} r1={0.06} m={m} seg={14} />
          <mesh position={[0, -0.025, 0.28]} material={new THREE.MeshStandardMaterial({ color: "#a83a3a", roughness: 0.55 })}><boxGeometry args={[0.1, 0.012, 0.22]} /></mesh>
          {[-0.05, 0.05].map((x, n) => <mesh key={n} position={[x, 0.01, 0.3]} material={toothM()}><coneGeometry args={[0.011, 0.04, 8]} /></mesh>)}
        </group>
        {/* horns, ears, whiskers, beard */}
        {[-1, 1].map((s) => <group key={s}>
          <Tube pts={[[s * 0.08, 0.15, -0.02], [s * 0.12, 0.27, -0.1], [s * 0.15, 0.36, -0.24], [s * 0.14, 0.4, -0.38]]} r0={0.032} r1={0.006} m={gold} seg={20} />
          <mesh position={[s * 0.19, 0.01, -0.02]} rotation={[0, s * 0.5, s * 0.3]} material={m}><coneGeometry args={[0.07, 0.13, 3]} /></mesh>
          <Tube pts={[[s * 0.07, -0.05, 0.36], [s * 0.2, -0.1, 0.46], [s * 0.34, -0.2, 0.42], [s * 0.42, -0.36, 0.3]]} r0={0.009} r1={0.003} m={gold} seg={22} />
        </group>)}
        <Tube pts={[[0, -0.1, 0.18], [0, -0.17, 0.22], [0, -0.26, 0.2]]} r0={0.018} r1={0.004} m={gold} seg={10} />
      </group>
    </group>
  );
};

/* ------------------------------------------------------------------ the frog: legs, belly, throat, eyes, open mouth facing UP under the dragon */
const frogM = () => memo("frogm", () => new THREE.MeshStandardMaterial({ map: tja("toad", 1, 1), roughness: 0.42, metalness: 0.05, emissive: "#102a08", emissiveIntensity: 0.18 }));
const bellyM = () => memo("frogb", () => new THREE.MeshStandardMaterial({ color: "#d9e0a2", roughness: 0.5 }));
export const Frog: React.FC<{ t: number; seed?: number; catch?: number }> = ({ t, seed = 0, catch: c = 0 }) => {
  const m = frogM(); const gulp = c > 0 ? Math.sin(c * 14) * 0.012 * (1 - clamp(c / 0.9)) : 0; const br = 1 + Math.sin(t * 2.2 + seed) * 0.02;
  return (
    <group rotation={[0, Math.PI, 0]}>{/* faces the pot (toward -z in dragon space) */}
      <mesh position={[0, 0.2, -0.12]} scale={[1.1, 0.72 * br, 1.15]} material={m} castShadow receiveShadow><sphereGeometry args={[0.33, 40, 28]} /></mesh>
      <mesh position={[0, 0.1, -0.2]} scale={[0.95, 0.5, 0.95]} material={bellyM()}><sphereGeometry args={[0.31, 28, 20]} /></mesh>
      {/* hind legs: thigh + shin + foot */}
      {[-1, 1].map((s) => <group key={s}>
        <mesh position={[s * 0.34, 0.17, 0.02]} scale={[0.6, 0.8, 1.15]} material={m} castShadow><sphereGeometry args={[0.2, 24, 18]} /></mesh>
        <Tube pts={[[s * 0.36, 0.12, 0.12], [s * 0.46, 0.06, 0.24], [s * 0.34, 0.03, 0.4]]} r0={0.07} r1={0.035} m={m} seg={14} />
        <mesh position={[s * 0.3, 0.015, 0.46]} scale={[1.4, 0.35, 1.5]} material={m}><sphereGeometry args={[0.06, 14, 10]} /></mesh>
        {[-1, 0, 1].map((f) => <mesh key={f} position={[s * 0.3 + f * 0.05, 0.012, 0.54]} scale={[0.6, 0.4, 1.4]} material={m}><sphereGeometry args={[0.025, 8, 6]} /></mesh>)}
        <Tube pts={[[s * 0.2, 0.2, -0.44], [s * 0.26, 0.12, -0.5], [s * 0.24, 0.03, -0.58]]} r0={0.045} r1={0.03} m={m} seg={12} />
        {[-1, 0, 1].map((f) => <mesh key={f} position={[s * 0.24 + f * 0.04, 0.015, -0.64]} scale={[0.6, 0.4, 1.4]} material={m}><sphereGeometry args={[0.022, 8, 6]} /></mesh>)}
      </group>)}
      {/* head tilted up: broad upper jaw, open mouth, tongue */}
      <group position={[0, 0.34, -0.44]} rotation={[0.95, 0, 0]}>
        <mesh scale={[1.25, 0.55, 1]} material={m} castShadow><sphereGeometry args={[0.24, 36, 24]} /></mesh>
        <mesh position={[0, -0.09, -0.1]} rotation={[-0.7 - gulp, 0, 0]} scale={[1.1, 0.33, 0.95]} material={m}><sphereGeometry args={[0.21, 32, 20]} /></mesh>
        <mesh position={[0, 0.0, -0.06]} scale={[1.05, 0.22, 0.9]} material={new THREE.MeshStandardMaterial({ color: "#8a1a24", roughness: 0.4, emissive: "#3a0810", emissiveIntensity: 0.3 })}><sphereGeometry args={[0.2, 28, 16]} /></mesh>
        <mesh position={[0, 0.0, -0.12]} scale={[0.55, 0.12, 0.6]} material={new THREE.MeshStandardMaterial({ color: "#e0707a", roughness: 0.35 })}><sphereGeometry args={[0.16, 20, 14]} /></mesh>
        {[-1, 1].map((s) => <group key={s}><mesh position={[s * 0.14, 0.11, 0.08]} material={m}><sphereGeometry args={[0.075, 22, 16]} /></mesh><mesh position={[s * 0.14, 0.15, 0.1]} material={goldM()}><sphereGeometry args={[0.052, 20, 14]} /></mesh><mesh position={[s * 0.14, 0.17, 0.13]} scale={[1, 1, 0.6]} material={darkM()}><sphereGeometry args={[0.03, 12, 10]} /></mesh></group>)}
      </group>
    </group>
  );
};

/* ------------------------------------------------------------------ round pedestal: three stone steps with bronze trim */
export const Plinth: React.FC = () => (
  <group>
    <mesh position={[0, 0.1, 0]} receiveShadow castShadow><cylinderGeometry args={[3.35, 3.45, 0.2, 96]} /><meshStandardMaterial map={tja("stone", 6, 1)} roughness={0.55} metalness={0.05} /></mesh>
    <mesh position={[0, 0.27, 0]} receiveShadow castShadow><cylinderGeometry args={[3.0, 3.1, 0.14, 96]} /><meshStandardMaterial map={tja("stone", 5, 1)} color="#e8dcc4" roughness={0.5} /></mesh>
    <mesh position={[0, 0.36, 0]} receiveShadow><cylinderGeometry args={[2.75, 2.78, 0.06, 96]} /><meshStandardMaterial map={tja("stone", 4, 4)} roughness={0.45} /></mesh>
    <mesh position={[0, 0.2, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[3.38, 0.025, 10, 128]} /><meshStandardMaterial color="#d8a048" roughness={0.3} metalness={0.8} /></mesh>
    <mesh position={[0, 0.345, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[2.76, 0.022, 10, 128]} /><meshStandardMaterial color="#d8a048" roughness={0.3} metalness={0.8} /></mesh>
  </group>
);
