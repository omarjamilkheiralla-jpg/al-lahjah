import * as THREE from "three";
import React from "react";
import { Bx, Cy, Sp, Glow, M, type V3 } from "../eiffel/kit";
import { sx3, COUNTRY_KEYS } from "./tx3";
import { sx4 } from "./tx4";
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
export const MountainCutaway: React.FC<{ t: number; reveal?: number }> = ({ t, reveal = 1 }) => {
  const r = rnd(8);
  return (
    <group>
      {/* the slab: layered rock face with ice lenses, cracks and crystals */}
      <mesh position={[0, -2.95, 0]} castShadow receiveShadow><boxGeometry args={[16, 6.5, 1.6]} /><meshStandardMaterial map={sx4("strata")} bumpMap={sx4("strata")} bumpScale={2.2} roughness={0.9} /></mesh>
      {/* snow cap with a thick lip, drips and icicles */}
      <mesh position={[0, 0.2, 0.1]}><boxGeometry args={[16.3, 0.55, 1.9]} /><meshStandardMaterial color="#f2f7fd" roughness={0.9} bumpMap={sx4("snowGrain", 8, 1)} bumpScale={2} /></mesh>
      {Array.from({ length: 26 }, (_, i) => <mesh key={i} position={[-7.8 + i * 0.62 + (r() - 0.5) * 0.2, 0.0 - (0.1 + r() * 0.3), 1.06]}><cylinderGeometry args={[0.07 + r() * 0.05, 0.008, 0.2 + r() * 0.7, 6]} /><meshStandardMaterial color="#e0f0ff" transparent opacity={0.85} roughness={0.08} emissive="#5a8ab8" emissiveIntensity={0.35} /></mesh>)}
      {/* the access tunnel: a lit corridor in perspective, frames every metre */}
      <Bay p={[-3.6, -1.3, 0.8]} w={6.2} h={0.9} keys={1} n={0} />
      {Array.from({ length: 12 }, (_, i) => <Bx key={i} g={[0.05, 0.62, 0.04]} p={[-6.3 + i * 0.5, -1.3, 0.93]} m={M("#a8b6c4", null, 0.4, undefined, 1, { metalness: 0.7 })} cast={false} />)}
      {Array.from({ length: 11 }, (_, i) => <Bx key={`l${i}`} g={[0.28, 0.04, 0.04]} p={[-6.0 + i * 0.5, -0.98, 0.94]} m={M("#fff6d8", null, 0.3, "#ffe9b0", 2)} cast={false} />)}
      {/* the shaft down to three chambers */}
      <Bx g={[0.7, 3.5, 0.2]} p={[-0.7, -2.8, 0.82]} m={M("#0e131c", null, 0.9)} />{Array.from({ length: 8 }, (_, i) => <Bx key={i} g={[0.46, 0.03, 0.04]} p={[-0.7, -1.4 - i * 0.42, 0.95]} m={M("#9aa6b4", null, 0.4, undefined, 1, { metalness: 0.7 })} cast={false} />)}
      {[0, 1, 2].map((k) => <Bay key={k} p={[2.9 + (k % 2) * 0.35, -1.9 - k * 1.3, 0.8]} w={4.6} h={0.95} keys={k} n={9} />)}
      {/* thermometer on a bracket: glass tube, tick marks, readout plate, metal fittings */}
      <group position={[-7.1, -2.3, 0.95]}>
        <Bx g={[0.62, 2.7, 0.1]} p={[0, 0, 0]} m={M("#c8cdd6", sx4("steelBrush", 1, 2) as any, 0.35, undefined, 1, { metalness: 0.75 })} />
        <mesh position={[0, 0.1, 0.08]}><cylinderGeometry args={[0.07, 0.07, 2.1, 14]} /><meshStandardMaterial color="#e8f4ff" transparent opacity={0.4} roughness={0.04} metalness={0.2} /></mesh>
        <mesh position={[0, -0.95 + 0.5 * reveal, 0.08]}><cylinderGeometry args={[0.04, 0.04, 1.0 * reveal, 12]} /><meshStandardMaterial color="#2a8aff" emissive="#2a8aff" emissiveIntensity={0.9} roughness={0.2} /></mesh>
        <mesh position={[0, -1.12, 0.08]}><sphereGeometry args={[0.15, 18, 14]} /><meshStandardMaterial color="#2a8aff" emissive="#2a8aff" emissiveIntensity={0.9} roughness={0.15} /></mesh>
        {Array.from({ length: 13 }, (_, i) => <Bx key={i} g={[i % 3 === 0 ? 0.2 : 0.12, 0.012, 0.02]} p={[0.2, -0.9 + i * 0.16, 0.1]} m={M("#2a3038", null, 0.5)} cast={false} />)}
        {[[0.3, 0.9], [-0.3, -0.9]].map(([x, y], i) => <Cy key={i} r={0.05} h={0.08} p={[x * 0.9, y, 0.1]} m={M("#9aa4b0", null, 0.3, undefined, 1, { metalness: 0.9 })} rot={[Math.PI / 2, 0, 0]} s={10} />)}
        <mesh position={[0, 1.55, 0.06]}><planeGeometry args={[0.9, 0.45]} /><meshStandardMaterial map={temp} emissive="#7ad8ff" emissiveMap={temp} emissiveIntensity={0.7} roughness={0.4} /></mesh>
      </group>
      {Array.from({ length: 90 }, (_, i) => <mesh key={i} position={[-7.6 + r() * 15.2, -5.8 + r() * 5.4, 0.82]} rotation={[0, 0, r() * 3]}><planeGeometry args={[0.04 + r() * 0.14, 0.02]} /><meshBasicMaterial color="#e8f6ff" transparent opacity={0.4 + r() * 0.5} /></mesh>)}
      <pointLight color="#bfe4ff" intensity={16} distance={9} decay={1.6} position={[2.6, -2.4, 2.8]} /><pointLight color="#ffe9b0" intensity={12} distance={8} decay={1.6} position={[-3.6, -1.0, 2.4]} />
      <hemisphereLight args={["#7a98d8", "#1a2236", 0.85]} />
    </group>
  );
};
export const _unused: V3 = [0, 0, 0]; void THREE;
