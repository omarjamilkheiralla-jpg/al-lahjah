import * as THREE from "three";
import React from "react";
import { Bx, Cy, Sp, Glow, M, type V3 } from "../eiffel/kit";
import { Cosmos } from "./cosmos";
import { sx3 } from "./tx3";
import { sx4 } from "./tx4";
import { bake, texOf } from "../japan/models";
import { rnd } from "../eiffel/tex";

/* ================================================================ height field: ridged multi-octave noise, valley floor in front, mountain massif behind */
const hash = (x: number, y: number) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const vn = (x: number, y: number) => { const xi = Math.floor(x), yi = Math.floor(y); const xf = x - xi, yf = y - yi; const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf); const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
const fbm = (x: number, y: number, o = 5) => { let a = 0.5, f = 1, s = 0; for (let i = 0; i < o; i++) { s += a * vn(x * f, y * f); f *= 2.03; a *= 0.5; } return s; };
const ridged = (x: number, y: number, o = 5) => { let a = 0.5, f = 1, s = 0, w = 1; for (let i = 0; i < o; i++) { let n = 1 - Math.abs(2 * vn(x * f + i * 7.3, y * f - i * 3.1) - 1); n *= n; s += a * n * w; w = Math.min(1, n * 2.2); f *= 2.05; a *= 0.5; } return s; };
const ss = (a: number, b: number, x: number) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
export const PLAT = 1.2;
export const H = (x: number, z: number) => {
  const wx = x + (fbm(x * 0.01, z * 0.01, 3) - 0.5) * 40, wz = z + (fbm(x * 0.012 + 9, z * 0.012, 3) - 0.5) * 40; // domain warp
  const back = ss(-6, -150, z); // grows toward the back
  const side = ss(34, 120, Math.abs(x)); // valley walls left and right
  const massif = Math.max(back, side * 0.85);
  const peaks = ridged(wx * 0.014, wz * 0.014, 6);
  const rolling = fbm(x * 0.05, z * 0.05, 4);
  let h = massif * (16 + peaks * 92) + rolling * 2.4 * (0.3 + massif) + Math.sin(x * 0.07 + z * 0.05) * 0.5 + (fbm(x * 0.35, z * 0.35, 3) - 0.5) * 1.8 * (0.2 + massif) + (fbm(x * 1.1, z * 1.1, 2) - 0.5) * 0.5 * massif;
  h += (z < 0 ? ss(0, -40, z) * 4 : 0);
  const d = Math.max(Math.abs(x) - 11, z + 3.5, -17 - z, 0); // distance outside the flat service platform
  const w = 1 - ss(0, 7, d);
  return h * (1 - w) + PLAT * w;
};

const nrm = (x: number, z: number) => { const e = 0.8; const dx = H(x + e, z) - H(x - e, z), dz = H(x, z + e) - H(x, z - e); const n = new THREE.Vector3(-dx, 2 * e, -dz).normalize(); return n; };
const MOON = new THREE.Vector3(-0.5, 0.75, 0.55).normalize();
const shade = (x: number, z: number, y: number) => {
  const n = nrm(x, z); const slope = 1 - n.y; const lam = Math.max(0, n.dot(MOON)); const rockK = ss(0.15, 0.34, slope + (fbm(x * 0.2, z * 0.2, 3) - 0.5) * 0.12);
  const snow = new THREE.Color().setRGB(0.80 + 0.18 * lam, 0.86 + 0.13 * lam, 0.98); const strata = 0.78 + 0.22 * Math.sin(y * 1.9 + fbm(x * 0.1, z * 0.1, 3) * 6);
  const rock = new THREE.Color().setRGB(0.36 * strata, 0.36 * strata, 0.42 * strata + 0.04 * lam);
  const c = snow.clone().lerp(rock, rockK); const amb = 0.5 + 0.5 * lam; c.multiplyScalar(0.42 + 0.58 * amb); const ice = ss(0.05, 0.2, slope) * (1 - rockK) * 0.25; c.lerp(new THREE.Color("#9fc6ee"), ice); const sp = 0.94 + 0.06 * vn(x * 1.7, z * 1.7); c.multiplyScalar(sp); return c;
};
const TerrainMesh: React.FC<{ x0: number; x1: number; z0: number; z1: number; nx: number; nz: number; dy?: number }> = ({ x0, x1, z0, z1, nx, nz, dy = 0 }) => {
  const geo = React.useMemo(() => {
    const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0, nx, nz); g.rotateX(-Math.PI / 2); const p = g.attributes.position; const col: number[] = []; const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i) + cx, z = p.getZ(i) + cz; const y = H(x, z) + dy; p.setX(i, x); p.setY(i, y); p.setZ(i, z); const c = shade(x, z, y); col.push(c.r, c.g, c.b); }
    g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); return g;
  }, [x0, x1, z0, z1, nx, nz, dy]);
  return <mesh geometry={geo} receiveShadow castShadow><meshStandardMaterial vertexColors bumpMap={sx4("snowGrain", 70, 70)} bumpScale={1.2} roughness={0.9} /></mesh>;
};

/* ================================================================ real rock models (Quaternius) placed on the slopes, sunk into the snow */
const Rocks: React.FC<{ seed?: number; n?: number }> = ({ seed = 3, n = 90 }) => {
  const r = rnd(seed);
  const list = React.useMemo(() => Array.from({ length: n }, (_, i) => { const a = r() * 6.283; const rad = 8 + Math.pow(r(), 0.7) * 70; const x = Math.cos(a) * rad * 0.9, z = -4 - Math.abs(Math.sin(a)) * rad * 0.9 + (r() < 0.25 ? 18 : 0); const d = Math.max(Math.abs(x) - 11, z + 3.5, -17 - z); if (d < 1.2 && i % 3) return null; const s = 0.5 + Math.pow(r(), 2) * 3.8; return { name: ["Rock_1", "Rock_2", "Rock_3"][i % 3], x, z, y: H(x, z) - s * 0.25, s, ry: r() * 6.3 }; }).filter(Boolean) as { name: string; x: number; z: number; y: number; s: number; ry: number }[], [n, seed]);
  const mat = React.useMemo(() => new THREE.MeshStandardMaterial({ map: texOf("Rocks.jpg") ?? null, color: "#f0f4fc", roughness: 0.9, emissive: "#2a3a5c", emissiveIntensity: 0.9 }), []);
  return <group>{list.map((q, i) => <group key={i} position={[q.x, q.y, q.z]} rotation={[0, q.ry, 0]}>{bake(q.name, q.s).map((part, k) => <mesh key={k} geometry={part.geo} material={mat} castShadow receiveShadow />)}</group>)}</group>;
};

/* ================================================================ the entrance building: panelled concrete, glazing with glare, steel door, snow load, icicles, pipes, lamps, sign */
const Entrance: React.FC<{ t: number }> = ({ t }) => {
  const flick = 0.88 + 0.12 * Math.sin(t * 7); const concrete = <meshStandardMaterial map={sx4("concretePanel", 3, 1.2)} roughness={0.78} />;
  return (
    <group position={[0, PLAT, -10]}>
      {/* retaining wings and the main block, set into the mountain */}
      <mesh position={[0, 1.7, 0]} castShadow receiveShadow><boxGeometry args={[9.6, 3.4, 5.4]} />{concrete}</mesh>
      <mesh position={[-6.2, 1.1, -0.6]} rotation={[0, 0.5, 0]} castShadow receiveShadow><boxGeometry args={[4.4, 2.2, 1.0]} />{concrete}</mesh>
      <mesh position={[6.2, 1.1, -0.6]} rotation={[0, -0.5, 0]} castShadow receiveShadow><boxGeometry args={[4.4, 2.2, 1.0]} />{concrete}</mesh>
      <mesh position={[0, 3.65, 1.0]} rotation={[0.36, 0, 0]} castShadow><boxGeometry args={[10.0, 0.5, 6.0]} />{concrete}</mesh>
      {/* snow resting on the sloped roof */}
      <mesh position={[0, 3.98, 0.95]} rotation={[0.36, 0, 0]}><boxGeometry args={[9.8, 0.22, 5.6]} /><meshStandardMaterial color="#eef4fc" roughness={0.95} bumpMap={sx4("snowGrain", 6, 4)} bumpScale={1.4} /></mesh>
      {/* the glowing prism art along the roof edge */}
      {Array.from({ length: 24 }, (_, i) => <mesh key={i} position={[-4.6 + i * 0.4, 3.35 + Math.sin(i) * 0.015, 3.6]} rotation={[0.36, 0, 0]}><boxGeometry args={[0.07, 0.16, 3.6]} /><meshStandardMaterial color={["#bff4ff", "#ffe9a8", "#cfe8ff", "#ffffff"][i % 4]} emissive={["#6adfff", "#ffd36a", "#9ad0ff", "#ffffff"][i % 4]} emissiveIntensity={1.0 * flick} metalness={0.85} roughness={0.12} /></mesh>)}
      {/* icicles hanging from the roof edge */}
      {Array.from({ length: 34 }, (_, i) => { const len = 0.18 + hash(i, 2) * 0.5; return <mesh key={i} position={[-4.7 + i * 0.28, 3.0 - len / 2, 3.75 + 0.2]}><cylinderGeometry args={[0.035, 0.004, len, 6]} /><meshStandardMaterial color="#d8efff" transparent opacity={0.78} roughness={0.08} metalness={0.2} emissive="#6a9ac8" emissiveIntensity={0.3} /></mesh>; })}
      {/* snow drifts banked against the walls and wings, so the house sits IN the snow */}
      {Array.from({ length: 16 }, (_, i) => { const x = -9 + i * 1.2; return <mesh key={`d${i}`} position={[x, 0.18 + hash(i, 3) * 0.25, 2.9 + hash(i, 4) * 0.5]} scale={[1.3 + hash(i, 5) * 0.8, 0.45 + hash(i, 6) * 0.4, 1.1 + hash(i, 7) * 0.7]}><sphereGeometry args={[1, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color="#d6e2f4" roughness={0.95} bumpMap={sx4("snowGrain", 3, 3)} bumpScale={1.5} /></mesh>; })}
      {/* steel door set in a deep frame, with glazing, handle, kick plate, frost */}
      <mesh position={[0, 1.3, 2.74]}><boxGeometry args={[2.7, 2.6, 0.34]} /><meshStandardMaterial map={sx4("steelBrush", 2, 2)} metalness={0.85} roughness={0.35} /></mesh>
      <mesh position={[0, 1.2, 2.93]}><boxGeometry args={[2.1, 2.3, 0.1]} /><meshStandardMaterial map={sx4("steelBrush", 1, 2)} color="#7f8794" metalness={0.9} roughness={0.28} /></mesh>
      <mesh position={[0, 1.9, 3.0]}><planeGeometry args={[1.0, 0.5]} /><meshStandardMaterial color="#10161e" metalness={0.9} roughness={0.05} /></mesh><mesh position={[0, 1.9, 3.01]}><planeGeometry args={[1.0, 0.5]} /><meshBasicMaterial map={sx4("glassGlare")} transparent opacity={0.8} /></mesh>
      <Bx g={[0.22, 0.08, 0.14]} p={[0.7, 1.15, 3.05]} m={M("#e8edf4", null, 0.2, undefined, 1, { metalness: 0.95 })} /><Bx g={[2.0, 0.3, 0.04]} p={[0, 0.2, 3.0]} m={M("#6a7482", null, 0.3, undefined, 1, { metalness: 0.9 })} />
      <mesh position={[0, 0.06, 3.2]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[3.4, 1.8]} /><meshBasicMaterial color="#ffe6a8" transparent opacity={0.14} /></mesh>
      {/* sign board standing on the roof so no roof edge can cover it (aspect 4:1) */}
      <group position={[0, 4.55, 0.4]}>
        <Bx g={[3.5, 1.08, 0.12]} p={[0, 0, -0.08]} m={M("#2a3444", null, 0.5, undefined, 1, { metalness: 0.5 })} />
        <mesh position={[0, 0, 0.0]}><planeGeometry args={[3.2, 0.8]} /><meshStandardMaterial map={sx4("vaultSign")} roughness={0.45} metalness={0.2} /></mesh>
        {[-1.4, 1.4].map((x) => <Cy key={x} r={0.05} h={0.9} p={[x, -0.9, -0.08]} m={M("#6a7482", null, 0.4, undefined, 1, { metalness: 0.8 })} s={8} />)}
        {[-1.55, 1.55].map((x) => <group key={x} position={[x, 0.7, 0.2]}><Bx g={[0.2, 0.12, 0.2]} p={[0, 0, 0]} m={M("#4a5260", null, 0.3, undefined, 1, { metalness: 0.7 })} /><Glow p={[0, 0, 0.2]} s={1.6} c="#ffe0a0" o={0.45} /></group>)}
      </group>
      {/* wall lamps with glare, side vents, pipes and a handrail */}
      {[-1.9, 1.9].map((x) => <group key={x} position={[x, 2.1, 2.76]}><Bx g={[0.34, 0.5, 0.16]} p={[0, 0, 0]} m={M("#4a5260", null, 0.3, undefined, 1, { metalness: 0.7 })} /><Sp r={0.13} p={[0, 0, 0.14]} m={M("#fff0c8", null, 0.3, "#ffe090", 3)} /><Glow p={[0, 0, 0.35]} s={2.6} c="#ffd890" o={0.5 * flick} /></group>)}
      {[-3.4, 3.4].map((x) => <group key={x} position={[x, 1.7, 2.72]}><Bx g={[1.0, 0.7, 0.1]} p={[0, 0, 0]} m={M("#5a626e", null, 0.4, undefined, 1, { metalness: 0.7 })} />{Array.from({ length: 6 }, (_, k) => <Bx key={k} g={[0.9, 0.03, 0.06]} p={[0, -0.26 + k * 0.1, 0.07]} m={M("#2a3038", null, 0.5)} />)}</group>)}
      {[-4.2, 4.2].map((x, i) => <Cy key={x} r={0.09 + i * 0.02} h={3.0} p={[x, 1.7, 2.8]} m={M("#c8a64a", null, 0.35, undefined, 1, { metalness: 0.85 })} s={10} />)}
      <Bx g={[4.4, 0.06, 0.06]} p={[0, 0.95, 4.4]} m={M("#c82a2a", null, 0.4, undefined, 1, { metalness: 0.6 })} />{[-2.1, 0, 2.1].map((x) => <Cy key={x} r={0.03} h={0.95} p={[x, 0.48, 4.4]} m={M("#c82a2a", null, 0.4, undefined, 1, { metalness: 0.6 })} s={6} />)}
      <pointLight color="#ffd890" intensity={34} distance={16} decay={1.7} position={[0, 2.8, 5]} /><pointLight color="#7ad8ff" intensity={14} distance={12} decay={1.6} position={[0, 4.4, 4.6]} />
    </group>
  );
};

/* ================================================================ ground details: plowed apron, tracks, poles with reflectors, fence, hut with lit windows, mast, wires, snowmobile */
const Site: React.FC<{ t: number }> = ({ t }) => {
  const r = rnd(8);
  const wires = React.useMemo(() => { const pts = (a: V3, b: V3) => Array.from({ length: 24 }, (_, i) => { const u = i / 23; return new THREE.Vector3(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - Math.sin(u * Math.PI) * 1.1, a[2] + (b[2] - a[2]) * u); }); return [pts([-22, H(-22, 6) + 8.2, 6], [-6, H(-6, 4) + 8.2, 4]), pts([-6, H(-6, 4) + 8.2, 4], [10, H(10, 2) + 8.2, 2]), pts([10, H(10, 2) + 8.2, 2], [26, H(26, 0) + 8.2, 0])].map((p) => new THREE.CatmullRomCurve3(p)); }, []);
  return (
    <group>
      {/* plowed apron + road with tire tracks and snow banks */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, PLAT + 0.04, 6]}><planeGeometry args={[18, 22]} /><meshStandardMaterial color="#8d9ab0" bumpMap={sx4("snowGrain", 8, 8)} bumpScale={1.4} roughness={0.85} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, PLAT + 0.06, 10]}><planeGeometry args={[5.2, 30]} /><meshStandardMaterial color="#3e444e" bumpMap={sx4("snowGrain", 3, 12)} bumpScale={1.0} roughness={0.8} /></mesh>
      {[-1.5, 1.5].map((x) => <mesh key={x} rotation={[-Math.PI / 2, 0, 0]} position={[x, PLAT + 0.08, 12]}><planeGeometry args={[0.5, 30]} /><meshStandardMaterial color="#222830" roughness={0.6} /></mesh>)}
      {[-3.4, 3.4].map((x) => <mesh key={x} position={[x, PLAT + 0.2, 10]} scale={[0.9, 0.5, 15]}><boxGeometry args={[1, 1, 1]} /><meshStandardMaterial color="#e8f0fa" roughness={0.95} bumpMap={sx4("snowGrain", 3, 6)} bumpScale={2} /></mesh>)}
      {/* poles with red/white reflector bands */}
      {Array.from({ length: 12 }, (_, i) => <group key={i} position={[i % 2 ? 3.1 : -3.1, PLAT, 22 - i * 2.6]}><Cy r={0.04} h={2.0} p={[0, 1.0, 0]} m={M("#f4f4f0", null, 0.5)} s={6} /><Cy r={0.045} h={0.4} p={[0, 1.7, 0]} m={M("#d82a2a", null, 0.5)} s={6} /><Cy r={0.046} h={0.1} p={[0, 1.2, 0]} m={M("#fffbe0", null, 0.3, "#fff0c0", 1.2)} s={6} /></group>)}
      {/* fence along the platform edge */}
      {Array.from({ length: 16 }, (_, i) => <group key={i} position={[-14 + i * 1.9, PLAT, -2.5]}><Cy r={0.05} h={1.4} p={[0, 0.7, 0]} m={M("#6a7480", null, 0.5, undefined, 1, { metalness: 0.7 })} s={6} /><Bx g={[1.9, 0.04, 0.04]} p={[0.95, 1.2, 0]} m={M("#6a7480", null, 0.5, undefined, 1, { metalness: 0.7 })} /><Bx g={[1.9, 0.04, 0.04]} p={[0.95, 0.7, 0]} m={M("#6a7480", null, 0.5, undefined, 1, { metalness: 0.7 })} /></group>)}
      {/* service hut with lit windows, chimney and a snow roof */}
      <group position={[-12.5, PLAT, 0]} rotation={[0, 0.3, 0]}>
        <mesh position={[0, 1.2, 0]} castShadow><boxGeometry args={[4.0, 2.4, 3.0]} /><meshStandardMaterial map={sx4("concretePanel", 1.5, 1)} color="#cc5a3a" roughness={0.8} /></mesh>
        <mesh position={[0, 2.9, 0]} rotation={[0, 0, Math.PI / 4]} scale={[1, 1, 1.1]}><boxGeometry args={[2.1, 2.1, 2.9]} /><meshStandardMaterial color="#3a424e" roughness={0.7} /></mesh>
        <mesh position={[0, 3.45, 0]} scale={[1.6, 0.18, 1.02]}><boxGeometry args={[2.0, 1, 2.9]} /><meshStandardMaterial color="#eef4fc" roughness={0.95} /></mesh>
        {[-1.0, 1.0].map((x) => <group key={x} position={[x, 1.4, 1.52]}><Bx g={[0.8, 0.8, 0.06]} p={[0, 0, 0]} m={M("#2a2f38", null, 0.5)} /><Bx g={[0.66, 0.66, 0.05]} p={[0, 0, 0.04]} m={M("#ffd88a", null, 0.4, "#ffc860", 1.8)} cast={false} /><Bx g={[0.66, 0.04, 0.06]} p={[0, 0, 0.06]} m={M("#2a2f38", null, 0.5)} cast={false} /><Bx g={[0.04, 0.66, 0.06]} p={[0, 0, 0.06]} m={M("#2a2f38", null, 0.5)} cast={false} /><Glow p={[0, 0, 0.3]} s={2.6} c="#ffc860" o={0.55} /></group>)}
        <Bx g={[0.4, 0.8, 0.4]} p={[1.2, 3.7, -0.5]} m={M("#5a3a2a", null, 0.9)} />
      </group>
      {/* radio mast with a blinking red lamp, and sagging power lines on poles */}
      <group position={[14, PLAT, -2]}><Cy r={0.08} h={9} p={[0, 4.5, 0]} m={M("#c4ccd6", null, 0.4, undefined, 1, { metalness: 0.8 })} s={8} />{[2.5, 5, 7.5].map((y) => <Bx key={y} g={[1.4 - y * 0.09, 0.05, 0.05]} p={[0, y, 0]} m={M("#c4ccd6", null, 0.4, undefined, 1, { metalness: 0.8 })} />)}<Sp r={0.12} p={[0, 9.1, 0]} m={M("#ff3030", null, 0.3, "#ff2020", Math.sin(t * 4) > 0 ? 4 : 0.4)} />{Math.sin(t * 4) > 0 ? <Glow p={[0, 9.1, 0]} s={3} c="#ff4040" o={0.7} /> : null}</group>
      {[-22, -6, 10, 26].map((x, i) => { const z = [6, 4, 2, 0][i]; return <group key={x} position={[x, H(x, z), z]}><Cy r={0.14} h={8.4} p={[0, 4.2, 0]} m={M("#4a3a2a", null, 0.9)} s={8} /><Bx g={[2.2, 0.14, 0.14]} p={[0, 8.2, 0]} m={M("#4a3a2a", null, 0.9)} /></group>; })}
      {wires.map((c, i) => <mesh key={i}><tubeGeometry args={[c, 28, 0.02, 4]} /><meshStandardMaterial color="#14181e" roughness={0.6} /></mesh>)}
      {/* a snowmobile and a sled parked by the apron */}
      <group position={[6.2, PLAT, 5.5]} rotation={[0, -0.5, 0]}><Bx g={[1.8, 0.4, 0.7]} p={[0, 0.5, 0]} m={M("#d82a2a", null, 0.35, undefined, 1, { metalness: 0.3 })} /><Bx g={[0.9, 0.3, 0.6]} p={[-0.3, 0.8, 0]} m={M("#20242c", null, 0.5)} /><Bx g={[2.0, 0.08, 0.3]} p={[0.1, 0.12, 0.34]} m={M("#20242c", null, 0.6)} /><Bx g={[2.0, 0.08, 0.3]} p={[0.1, 0.12, -0.34]} m={M("#20242c", null, 0.6)} /><Bx g={[0.1, 0.5, 0.5]} p={[0.7, 0.95, 0]} m={M("#aab4c0", null, 0.2, undefined, 1, { metalness: 0.7 })} r={[0, 0, -0.5]} /></group>
      {/* crates and barrels by the door, frosted */}
      {[[-3.6, 0, 0], [-4.3, 0, 0.9], [-3.9, 0.55, 0.3]].map(([x, y, z], i) => <Bx key={i} g={[0.8, 0.55, 0.6]} p={[x as number, PLAT + (y as number) + 0.28, -4.8 + (z as number)]} m={M(["#b8864a", "#9a6a34", "#a87a40"][i], null, 0.85)} r={[0, i * 0.25, 0]} />)}
      {Array.from({ length: 6 }, (_, i) => <Cy key={i} r={0.3} h={0.9} p={[4.2 + (i % 3) * 0.7, PLAT + 0.45, -4.6 + Math.floor(i / 3) * 0.7]} m={M(["#c8402a", "#3a6ab8", "#d8b02a"][i % 3], null, 0.4, undefined, 1, { metalness: 0.5 })} s={14} />)}
    </group>
  );
};

/* ================================================================ falling snow (instanced, moves with time) and wind streaks */
const Snow: React.FC<{ t: number; n?: number }> = ({ t, n = 420 }) => {
  const ref = React.useCallback((m: THREE.InstancedMesh | null) => { if (!m) return; const mat = new THREE.Matrix4(); const q = new THREE.Quaternion(); for (let i = 0; i < n; i++) { const sp = 0.7 + (i % 7) * 0.13; const x = ((hash(i, 1) - 0.5) * 70) + Math.sin(t * 0.6 + i) * 0.5 + t * 1.2 * 0.5 % 0; const y = 16 - ((t * sp + hash(i, 2) * 16) % 16); const z = -6 + (hash(i, 3) - 0.5) * 60; const s = 0.03 + hash(i, 4) * 0.05; mat.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(s, s, s)); m.setMatrixAt(i, mat); } m.instanceMatrix.needsUpdate = true; }, [t, n]);
  return <instancedMesh ref={ref} args={[undefined, undefined, n]} frustumCulled={false}><icosahedronGeometry args={[1, 0]} /><meshBasicMaterial color="#eef6ff" transparent opacity={0.9} /></instancedMesh>;
};
const Wind: React.FC<{ t: number }> = ({ t }) => {
  const ref = React.useCallback((m: THREE.InstancedMesh | null) => { if (!m) return; const mat = new THREE.Matrix4(); const q = new THREE.Quaternion(); for (let i = 0; i < 70; i++) { const x = -40 + ((t * (6 + (i % 5)) + hash(i, 5) * 80) % 80); const y = 0.4 + hash(i, 6) * 7; const z = -4 + (hash(i, 7) - 0.5) * 40; mat.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(1.6 + hash(i, 8) * 2.4, 0.012, 0.012)); m.setMatrixAt(i, mat); } m.instanceMatrix.needsUpdate = true; }, [t]);
  return <instancedMesh ref={ref} args={[undefined, undefined, 70]} frustumCulled={false}><boxGeometry args={[1, 1, 1]} /><meshBasicMaterial color="#dfeaff" transparent opacity={0.35} /></instancedMesh>;
};

/* ================================================================ the whole night scene */
export const ArcticNight: React.FC<{ t: number }> = ({ t }) => (
  <group>
    <TerrainMesh x0={-70} x1={70} z0={-70} z1={40} nx={280} nz={220} />
    <TerrainMesh x0={-400} x1={400} z0={-460} z1={-66} nx={200} nz={110} dy={-0.4} />
    <TerrainMesh x0={-400} x1={-68} z0={-70} z1={40} nx={70} nz={26} dy={-0.4} />
    <TerrainMesh x0={68} x1={400} z0={-70} z1={40} nx={70} nz={26} dy={-0.4} />
    <TerrainMesh x0={-400} x1={400} z0={38} z1={200} nx={150} nz={30} dy={-0.4} />
    <Rocks />
    <Entrance t={t} />
    <Site t={t} />
    <Snow t={t} /><Wind t={t} />
    {/* town lights far down the valley */}
    {Array.from({ length: 36 }, (_, i) => { const x = -34 + (i % 18) * 3.9 + hash(i, 9) * 1.4, z = 88 + Math.floor(i / 18) * 6 + hash(i, 10) * 3; return <group key={i} position={[x, H(x, z), z]}><Bx g={[2.2, 1.5 + hash(i, 11), 1.8]} p={[0, 0.9, 0]} m={M(["#c8d4e8", "#e8c8a8", "#b8c8e0", "#e0e4ec"][i % 4], null, 0.8)} /><mesh position={[0, 2.1 + hash(i, 12) * 0.4, 0]} rotation={[0, 0, Math.PI / 4]} scale={[1, 1, 1.4]}><boxGeometry args={[1.3, 1.3, 1.5]} /><meshStandardMaterial color="#f2f6ff" roughness={0.9} /></mesh><Bx g={[0.4, 0.4, 0.04]} p={[0.3, 1.0, 0.92]} m={M("#ffcf78", null, 0.4, "#ffcf78", 2.4)} cast={false} /><Glow p={[0.3, 1.0, 1.3]} s={2.4} c="#ffb860" o={0.4} /></group>; })}
    {/* sky: aurora + stars; a moon; haze band at the horizon */}
    <Cosmos r={950} giant={[-330, 360, -780]} giantR={90} moon={[300, 230, -760]} moonR={30} rot={0.6} />
    <hemisphereLight args={["#7a96e0", "#2a3452", 1.15]} />
    <directionalLight color="#a8c0ff" intensity={2.0} position={[-30, 52, 36]} castShadow shadow-mapSize-width={4096} shadow-mapSize-height={4096} shadow-camera-left={-34} shadow-camera-right={34} shadow-camera-top={34} shadow-camera-bottom={-34} shadow-camera-near={1} shadow-camera-far={140} shadow-bias={-0.0006} />
  </group>
);
