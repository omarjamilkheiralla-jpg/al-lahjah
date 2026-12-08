import * as THREE from "three";
import React from "react";
import { Bx, Cy, Sp, Glow, M, type V3 } from "../eiffel/kit";
import { sx3, COUNTRY_KEYS } from "./tx3";
import { sx4 } from "./tx4";
import { sx5 } from "./tx5";
import { Cosmos } from "./cosmos";
import { rnd } from "../eiffel/tex";
import { cv } from "../emu/world";
import { memo } from "../eiffel/tex";

const temp = memo("tempPlate", () => cv(256, 128, (g, w, h) => { g.fillStyle = "#101820"; g.fillRect(0, 0, w, h); g.strokeStyle = "#4a5a6a"; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6); g.font = "74px 'Arial Black', sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#7ad8ff"; g.fillText("-18°C", w / 2, h / 2 + 4); }, false));
/** one recessed shelf bay cut into the rock: concrete lip, dark depth, strip light, steel shelf, boxes that stay inside the opening */
const Bay: React.FC<{ p: V3; w: number; h: number; keys: number; n?: number; frost?: number }> = ({ p, w, h, keys, n = 9, frost = 1 }) => {
  const step = (w - 0.5) / n; const lip = <meshStandardMaterial map={sx4("concretePanel", 2, 1)} roughness={0.8} />;
  return (
    <group position={p}>
      <mesh position={[0, 0, 0.04]}><planeGeometry args={[w, h]} /><meshStandardMaterial color="#0c1018" roughness={0.9} /></mesh>
      <mesh position={[0, h / 2 - 0.06, 0.1]}><boxGeometry args={[w - 0.2, 0.05, 0.14]} /><meshStandardMaterial color="#e8f6ff" emissive="#d0ecff" emissiveIntensity={1.6} /></mesh>
      <Glow p={[0, h / 2 - 0.2, 0.3]} s={w * 0.9} c="#bfe4ff" o={0.35} />
      <Bx g={[w - 0.14, 0.04, 0.34]} p={[0, -h / 2 + 0.2, 0.2]} m={M("#7a8694", sx4("steelBrush", 3, 1) as any, 0.4, undefined, 1, { metalness: 0.8 })} />
      {Array.from({ length: n }, (_, i) => <mesh key={i} position={[-(n - 1) * step / 2 + i * step, -h / 2 + 0.46, 0.24]} castShadow><boxGeometry args={[step * 0.86, 0.46, 0.3]} /><meshStandardMaterial map={sx3(COUNTRY_KEYS[(i + keys * 3) % COUNTRY_KEYS.length])} roughness={0.6} /></mesh>)}
      {/* lip: four concrete bars around the opening */}
      <mesh position={[0, h / 2 + 0.07, 0.12]}><boxGeometry args={[w + 0.3, 0.16, 0.26]} />{lip}</mesh><mesh position={[0, -h / 2 - 0.07, 0.12]}><boxGeometry args={[w + 0.3, 0.16, 0.26]} />{lip}</mesh>
      <mesh position={[-w / 2 - 0.07, 0, 0.12]}><boxGeometry args={[0.16, h + 0.3, 0.26]} />{lip}</mesh><mesh position={[w / 2 + 0.07, 0, 0.12]}><boxGeometry args={[0.16, h + 0.3, 0.26]} />{lip}</mesh>
      {frost ? Array.from({ length: 14 }, (_, i) => <mesh key={i} position={[-w / 2 + 0.1 + (i / 14) * w, -h / 2 + 0.02, 0.3]}><planeGeometry args={[0.18, 0.06]} /><meshBasicMaterial color="#e6f4ff" transparent opacity={0.45} /></mesh>) : null}
    </group>
  );
};
/** a far snowy ridge line: peaks, lit and shaded faces, deep base so there is never a gap to the ground */
const Ridge: React.FC<{ z: number; hmax: number; seed: number; base?: number; w?: number; tint?: string }> = ({ z, hmax, seed, base = -14, w = 360, tint = "#ffffff" }) => {
  const geo = React.useMemo(() => {
    const pts: [number, number][] = []; const N = 180; const f = (x: number) => { let n = 0; for (let o = 0; o < 5; o++) n += (1 - Math.abs(Math.sin(x * 0.012 * Math.pow(2, o) + seed * 1.7 + o * 2.1))) * Math.pow(0.5, o); return n; };
    for (let i = 0; i <= N; i++) { const x = -w / 2 + (i / N) * w; pts.push([x, 0.3 + Math.pow(f(x) / 1.9, 1.7) * hmax]); }
    const sh = new THREE.Shape(); sh.moveTo(-w / 2, base); pts.forEach(([x, y]) => sh.lineTo(x, y)); sh.lineTo(w / 2, base); sh.closePath();
    const g = new THREE.ShapeGeometry(sh); const p = g.attributes.position; const col: number[] = []; const c = new THREE.Color();
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); const k = Math.min(1, Math.max(0, (y - base) / (hmax * 0.8))); const ix = Math.round(((x + w / 2) / w) * N); const slope = (pts[Math.min(N, ix + 1)]?.[1] ?? 0) - (pts[Math.max(0, ix - 1)]?.[1] ?? 0); const lit = slope > 0 ? 1 : 0.62; c.set("#26346a").lerp(new THREE.Color("#dbe8fb").multiplyScalar(lit), Math.pow(k, 0.8)); c.multiply(new THREE.Color(tint)); col.push(c.r, c.g, c.b); }
    g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); return g;
  }, [hmax, seed, base, w, tint]);
  return <mesh geometry={geo} position={[0, 0, z]}><meshBasicMaterial vertexColors /></mesh>;
};
const rock = (rx = 6, ry = 3) => <meshStandardMaterial map={sx5("rockFace", rx, ry)} bumpMap={sx5("rockFace", rx, ry)} bumpScale={1.4} roughness={0.92} />;
/** a recessed opening with a concrete lip on four sides */
const Lip: React.FC<{ p: V3; w: number; h: number; z?: number }> = ({ p, w, h, z = 0.12 }) => {
  const lip = <meshStandardMaterial map={sx4("concretePanel", 2, 1)} roughness={0.8} />;
  return (<group position={p}>
    <mesh position={[0, h / 2 + 0.07, z]}><boxGeometry args={[w + 0.3, 0.16, 0.26]} />{lip}</mesh><mesh position={[0, -h / 2 - 0.07, z]}><boxGeometry args={[w + 0.3, 0.16, 0.26]} />{lip}</mesh>
    <mesh position={[-w / 2 - 0.07, 0, z]}><boxGeometry args={[0.16, h + 0.3, 0.26]} />{lip}</mesh><mesh position={[w / 2 + 0.07, 0, z]}><boxGeometry args={[0.16, h + 0.3, 0.26]} />{lip}</mesh>
  </group>);
};
export const MountainCutaway: React.FC<{ t: number; reveal?: number }> = ({ t, reveal = 1 }) => {
  const r = rnd(8);
  const ice = React.useMemo(() => Array.from({ length: 52 }, (_, i) => ({ x: -15 + i * 0.58 + (r() - 0.5) * 0.3, len: 0.18 + Math.pow(r(), 1.6) * 0.8, rad: 0.05 + r() * 0.04 })), []);
  return (
    <group>
      {/* the sky and the world behind: stars, galaxy, planets, far snowy ranges */}
      <group position={[0, -2, 0]}><Cosmos r={600} giant={[-70, 120, -480]} moon={[110, 200, -470]} giantR={42} moonR={14} rot={1.2} /></group>
      <Ridge z={-300} hmax={150} seed={2} tint="#aab8e8" w={900} base={-60} />
      <Ridge z={-120} hmax={70} seed={5} tint="#c8d4f4" w={500} base={-40} />
      <Ridge z={-45} hmax={34} seed={9} w={300} base={-30} />
      {/* the mountain face: wide, tall, flat layered rock; it fills the frame to the sides and bottom */}
      <mesh position={[0, -14.7, 0]} castShadow receiveShadow><boxGeometry args={[70, 30, 1.6]} />{rock(7, 3)}</mesh>
      {/* snow cap with a rounded overhang and icicles that grow out of it, same colour */}
      <mesh position={[0, 0.2, 0.1]}><boxGeometry args={[70.3, 0.55, 1.9]} /><meshStandardMaterial color="#e9f1fb" roughness={0.9} bumpMap={sx4("snowGrain", 8, 1)} bumpScale={2} /></mesh>
      <mesh position={[0, -0.02, 1.0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.17, 0.17, 70.3, 14]} /><meshStandardMaterial color="#e9f1fb" roughness={0.9} bumpMap={sx4("snowGrain", 8, 1)} bumpScale={2} /></mesh>
      {ice.map((c, i) => <mesh key={i} position={[c.x, -0.1 - c.len / 2 + 0.02, 1.0]}><cylinderGeometry args={[c.rad, 0.004, c.len, 8]} /><meshStandardMaterial color="#e3eefa" roughness={0.45} emissive="#6a8cc0" emissiveIntensity={0.22} /></mesh>)}
      {/* the access tunnel: a lit corridor in perspective */}
      <Lip p={[-3.6, -1.3, 0.8]} w={6.2} h={1.16} />
      <mesh position={[-3.6, -1.3, 0.84]}><planeGeometry args={[6.2, 1.16]} /><meshBasicMaterial map={sx5("tunnelView")} /></mesh>
      {/* the shaft down to the chambers: recess, ladder, lamps */}
      <Lip p={[-0.7, -3.0, 0.8]} w={0.8} h={3.5} />
      <mesh position={[-0.7, -3.0, 0.84]}><planeGeometry args={[0.8, 3.5]} /><meshStandardMaterial color="#0c121a" roughness={0.9} /></mesh>
      {[-0.17, 0.17].map((x) => <Bx key={x} g={[0.035, 3.4, 0.05]} p={[-0.7 + x, -3.0, 0.9]} m={M("#b4c0cc", null, 0.35, undefined, 1, { metalness: 0.8 })} cast={false} />)}
      {Array.from({ length: 11 }, (_, i) => <Bx key={i} g={[0.34, 0.03, 0.04]} p={[-0.7, -1.45 - i * 0.3, 0.9]} m={M("#b4c0cc", null, 0.35, undefined, 1, { metalness: 0.8 })} cast={false} />)}
      {Array.from({ length: 4 }, (_, i) => <mesh key={i} position={[-0.7, -1.55 - i * 0.85, 0.87]}><boxGeometry args={[0.5, 0.05, 0.05]} /><meshStandardMaterial color="#fff2cc" emissive="#ffe6a0" emissiveIntensity={1.6} /></mesh>)}
      {[0, 1, 2].map((k) => <Bay key={k} p={[2.9 + (k % 2) * 0.35, -1.9 - k * 1.3, 0.8]} w={4.6} h={0.95} keys={k} n={9} />)}
      {/* thermometer on a steel plate: printed scale, glass tube, readout, fittings (kept low, clear of the icicles) */}
      <group position={[-8.6, -3.1, 0.9]}>
        <Bx g={[0.7, 2.8, 0.08]} p={[0, 0, 0]} m={M("#6a7482", null, 0.4, undefined, 1, { metalness: 0.7 })} />
        <mesh position={[0, 0, 0.05]}><planeGeometry args={[0.62, 2.7]} /><meshStandardMaterial map={sx5("thermoPlate")} metalness={0.5} roughness={0.4} /></mesh>
        <mesh position={[-0.12, 0.1, 0.1]}><cylinderGeometry args={[0.065, 0.065, 2.1, 16]} /><meshStandardMaterial color="#e8f4ff" transparent opacity={0.4} roughness={0.04} metalness={0.2} /></mesh>
        <mesh position={[-0.12, -0.95 + 0.5 * reveal, 0.1]}><cylinderGeometry args={[0.038, 0.038, 1.0 * reveal, 12]} /><meshStandardMaterial color="#2a8aff" emissive="#2a8aff" emissiveIntensity={0.9} roughness={0.2} /></mesh>
        <mesh position={[-0.12, -1.12, 0.1]}><sphereGeometry args={[0.14, 20, 16]} /><meshStandardMaterial color="#2a8aff" emissive="#2a8aff" emissiveIntensity={0.9} roughness={0.15} /></mesh>
        {[[-0.12, 1.2], [-0.12, -1.1]].map(([x, y], i) => <Cy key={i} r={0.05} h={0.06} p={[x, y, 0.1]} m={M("#9aa4b0", null, 0.3, undefined, 1, { metalness: 0.9 })} rot={[Math.PI / 2, 0, 0]} s={12} />)}
        <Bx g={[1.0, 0.52, 0.08]} p={[0, 1.78, 0]} m={M("#1c2430", null, 0.5, undefined, 1, { metalness: 0.5 })} />
        <mesh position={[0, 1.78, 0.05]}><planeGeometry args={[0.92, 0.46]} /><meshStandardMaterial map={temp} emissive="#7ad8ff" emissiveMap={temp} emissiveIntensity={0.7} roughness={0.4} /></mesh>
      </group>
      <pointLight color="#bfe4ff" intensity={16} distance={9} decay={1.6} position={[2.6, -2.4, 2.8]} /><pointLight color="#ffe9b0" intensity={12} distance={8} decay={1.6} position={[-3.6, -1.0, 2.4]} /><pointLight color="#bfe4ff" intensity={10} distance={8} decay={1.6} position={[-8.0, -3.0, 3]} />
      <hemisphereLight args={["#7a98d8", "#1a2236", 0.85]} />
    </group>
  );
};
export const _unused: V3 = [0, 0, 0]; void THREE;
