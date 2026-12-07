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


const PAL = ["#e0302a", "#f2a62a", "#2f9f93", "#3a6fc0", "#f2d64a", "#8a4aa8", "#4a9a4e", "#f2f0e6", "#d85a8a", "#e8782a"];
const rr = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const mat = (c: string, r = 0.55) => M(c, null, r);
/** real 3D stock on the shelves, counter clutter, wall decor, trim: the shop must never look empty */
const ShopDetails: React.FC = () => (
  <group>
    {/* shelves: 4 units x 4 boards, each board filled with cans / boxes / bottles of varied size */}
    {[-5.5, -1.8, 1.8, 5.5].map((x, u) => <group key={u} position={[x, 0, -4.3]}>
      {[0.55, 1.25, 1.95, 2.65].map((y, b) => <group key={b}>
        <Bx g={[2.9, 0.07, 0.62]} p={[0, y - 0.04, 0]} m={mat("#cdbfa6", 0.7)} />
        {Array.from({ length: 9 }, (_, i) => { const k = u * 40 + b * 10 + i; const kind = Math.floor(rr(k) * 3); const c = PAL[Math.floor(rr(k + 5) * PAL.length)]; const hgt = 0.26 + rr(k + 9) * 0.22; const xx = -1.25 + i * 0.31 + (rr(k + 2) - 0.5) * 0.05;
          return kind === 0 ? <Cy key={i} r={0.1} h={hgt} p={[xx, y + hgt / 2, 0]} m={mat(c, 0.35)} s={12} />
            : kind === 1 ? <Bx key={i} g={[0.24, hgt + 0.06, 0.2]} p={[xx, y + (hgt + 0.06) / 2, 0]} m={mat(c, 0.6)} />
            : <group key={i} position={[xx, y, 0]}><Cy r={0.075} h={hgt * 0.7} p={[0, hgt * 0.35, 0]} m={mat(c, 0.25)} s={12} /><Cy r={0.03} h={hgt * 0.35} p={[0, hgt * 0.85, 0]} m={mat("#f2f0e6", 0.4)} s={8} /></group>; })}
      </group>)}
      <Bx g={[0.08, 3.0, 0.7]} p={[-1.5, 1.5, 0]} m={mat("#cdbfa6", 0.7)} /><Bx g={[0.08, 3.0, 0.7]} p={[1.5, 1.5, 0]} m={mat("#cdbfa6", 0.7)} />
    </group>)}
    {/* counter clutter */}
    <group position={[-1.2, 0.9, 0.05]}>
      <Cy r={0.2} h={0.34} p={[0, 0.17, 0]} m={M("#dff0f0", null, 0.15, undefined, 1, { transparent: true, opacity: 0.55 })} s={18} />
      {Array.from({ length: 14 }, (_, i) => <Sp key={i} r={0.05} p={[Math.cos(i * 2.4) * 0.12 * rr(i), 0.06 + (i % 5) * 0.055, Math.sin(i * 2.4) * 0.12 * rr(i + 3)]} m={mat(PAL[i % PAL.length], 0.3)} />)}
      <Cy r={0.21} h={0.05} p={[0, 0.36, 0]} m={mat("#e0302a", 0.4)} s={18} />
    </group>
    <group position={[0.6, 0.9, 0.1]}>{[0, 1, 2, 3].map((i) => <Bx key={i} g={[0.34, 0.06, 0.2]} p={[0, 0.04 + i * 0.07, 0]} m={mat(PAL[(i * 3) % PAL.length], 0.5)} r={[0, i * 0.18, 0]} />)}</group>
    <group position={[-3.0, 0.9, 0.0]}><Cy r={0.08} h={0.16} p={[0, 0.08, 0]} m={mat("#2a2c34")} s={10} />{[0, 1, 2].map((i) => <Cy key={i} r={0.012} h={0.26} p={[(i - 1) * 0.03, 0.22, 0]} m={mat(PAL[i])} s={5} rot={[0, 0, (i - 1) * 0.25]} />)}</group>
    <group position={[3.0, 0.9, -0.1]}><Cy r={0.11} h={0.16} p={[0, 0.08, 0]} m={mat("#b8552a", 0.8)} s={12} /><Sp r={0.16} p={[0, 0.3, 0]} m={mat("#3f8a3a", 0.8)} sc={[1, 1.2, 1]} /><Sp r={0.12} p={[0.1, 0.26, 0.05]} m={mat("#4fa04a", 0.8)} /></group>
    <group position={[2.8, 0.9, 0.35]}><Cy r={0.14} h={0.05} p={[0, 0.025, 0]} m={M("#d8b040", null, 0.25, undefined, 1, { metalness: 0.6 })} s={16} /><Sp r={0.06} p={[0, 0.1, 0]} m={M("#d8b040", null, 0.25, undefined, 1, { metalness: 0.6 })} /></group>
    {/* scratch-ticket rack on the counter */}
    <group position={[-2.0, 0.9, 0.35]}><Bx g={[0.7, 0.45, 0.06]} p={[0, 0.25, 0]} m={mat("#2a2c34")} r={[-0.2, 0, 0]} />{[0, 1, 2, 3].map((r) => [0, 1, 2].map((c) => <Bx key={`${r}${c}`} g={[0.18, 0.08, 0.02]} p={[(c - 1) * 0.21, 0.1 + r * 0.1, 0.05 + r * 0.01]} m={mat(PAL[(r * 3 + c) % PAL.length], 0.5)} r={[-0.2, 0, 0]} />))}</group>
    {/* posters + wall clock + wall trim */}
    {[[-8.82, 3.2, -1.5, 0], [-8.82, 3.2, 1.0, 1]].map(([x, y, z, k], i) => <mesh key={i} position={[x as number, y as number, z as number]} rotation={[0, Math.PI / 2, 0]}><planeGeometry args={[1.0, 1.4]} /><meshStandardMaterial color={PAL[(Number(k) * 4 + 1) % PAL.length]} roughness={0.6} /></mesh>)}
    <group position={[-3.6, 4.0, -5.0]}><Cy r={0.4} h={0.08} p={[0, 0, 0]} m={mat("#fdfaf0", 0.4)} rot={[Math.PI / 2, 0, 0]} s={28} /><Bx g={[0.025, 0.28, 0.02]} p={[0, 0.13, 0.06]} m={mat("#2a2c34")} /><Bx g={[0.022, 0.2, 0.02]} p={[0.08, 0.0, 0.06]} m={mat("#2a2c34")} r={[0, 0, -1.2]} /></group>
    <Bx g={[18, 0.28, 0.12]} p={[0, 0.14, -5.0]} m={mat("#efe6d4", 0.7)} />
    <Bx g={[0.12, 0.28, 18]} p={[-8.85, 0.14, 0]} m={mat("#efe6d4", 0.7)} />
    {/* door mat, magazine rack, cooler along the right of the counter */}
    <Bx g={[1.7, 0.03, 0.9]} p={[-7.2, 0.015, 3.2]} m={mat("#3a2a24", 0.95)} />
    <group position={[-7.6, 0, -1.0]}><Bx g={[1.3, 1.5, 0.3]} p={[0, 0.75, 0]} m={mat("#c98a3a", 0.7)} />{[0, 1, 2].map((r) => [0, 1, 2, 3].map((c) => <Bx key={`${r}${c}`} g={[0.26, 0.34, 0.03]} p={[-0.45 + c * 0.3, 0.45 + r * 0.42, 0.17]} m={mat(PAL[(r * 4 + c + 2) % PAL.length], 0.4)} r={[-0.15, 0, 0]} />))}</group>
    <group position={[7.0, 0, -3.6]}><Bx g={[2.4, 2.2, 1.0]} p={[0, 1.1, 0]} m={mat("#e8eef0", 0.35)} /><Bx g={[2.0, 1.8, 0.04]} p={[0, 1.1, 0.52]} m={M("#a8d0e0", null, 0.1, "#a8d0e0", 0.35, { transparent: true, opacity: 0.55 })} />{[0, 1, 2].map((r) => Array.from({ length: 6 }, (_, c) => <Cy key={`${r}${c}`} r={0.085} h={0.3} p={[-0.8 + c * 0.32, 0.45 + r * 0.52, 0.2]} m={mat(PAL[(r * 6 + c) % PAL.length], 0.3)} s={10} />))}</group>
    {/* ceiling light panels */}
    {[-4, 0, 4].map((x) => [-3, 1.5].map((z) => <Bx key={`${x}${z}`} g={[1.6, 0.05, 0.7]} p={[x, 5.36, z]} m={M("#fffbe8", null, 0.3, "#fffbe8", 1.1)} cast={false} />))}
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
    <ShopDetails />
    {lamp(-3, 4.6, 0.5, 1)}{lamp(3, 4.6, 0.5, 2)}{lamp(0, 4.6, 4.5, 3)}
    <hemisphereLight args={[daylight ? "#fff4e0" : "#8a9ac8", "#b8aa94", daylight ? 1.1 : 0.5]} />
    <directionalLight color="#fff0d0" intensity={1.3} position={[6, 12, 8]} castShadow shadow-mapSize-width={2048} shadow-mapSize-height={2048} shadow-camera-left={-10} shadow-camera-right={10} shadow-camera-top={10} shadow-camera-bottom={-10} shadow-camera-near={1} shadow-camera-far={40} shadow-bias={-0.0006} />
  </group>
);


/** office clutter: files, monitor, lamp, plant, certificates, rug, water cooler, blinds */
const OfficeDetails: React.FC = () => (
  <group>
    <Bx g={[5.2, 0.02, 3.4]} p={[0, 0.011, -0.8]} m={mat("#8a2f3a", 0.95)} />
    {/* desk items */}
    <Bx g={[0.6, 0.4, 0.05]} p={[-1.75, 1.2, -2.25]} m={mat("#1c1e26", 0.3)} r={[-0.08, 0.35, 0]} /><Bx g={[0.52, 0.32, 0.02]} p={[-1.73, 1.21, -2.22]} m={M("#5a86b8", null, 0.3, "#5a86b8", 0.25)} r={[-0.08, 0.35, 0]} /><Bx g={[0.1, 0.22, 0.1]} p={[-1.75, 0.98, -2.28]} m={mat("#1c1e26", 0.3)} />
    <Cy r={0.12} rb={0.14} h={0.05} p={[1.7, 0.9, -2.3]} m={M("#2a2c34", null, 0.3, undefined, 1, { metalness: 0.6 })} s={20} /><Cy r={0.014} h={0.4} p={[1.7, 1.12, -2.3]} m={M("#b8a060", null, 0.3, undefined, 1, { metalness: 0.7 })} s={8} /><Cy r={0.012} h={0.34} p={[1.78, 1.3, -2.3]} m={M("#b8a060", null, 0.3, undefined, 1, { metalness: 0.7 })} rot={[0, 0, -0.9]} s={8} />
    <mesh position={[1.9, 1.42, -2.3]} rotation={[0, 0, -0.3]}><sphereGeometry args={[0.15, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color="#2f9f93" roughness={0.35} metalness={0.2} side={THREE.DoubleSide} emissive="#1a6a60" emissiveIntensity={0.3} /></mesh><Glow p={[1.9, 1.34, -2.3]} s={0.9} c="#ffe8b0" o={0.5} />
    {/* paper with text lines, pen cup, phone, nameplate, tea cup */}
    <mesh position={[0.15, 0.895, -1.6]} rotation={[-Math.PI / 2, 0, 0.2]}><planeGeometry args={[0.55, 0.75]} /><meshStandardMaterial map={ltx("paper")} roughness={0.8} /></mesh>
    <Bx g={[0.32, 0.07, 0.1]} p={[-0.8, 0.9, -2.5]} m={M("#7a5a30", null, 0.5)} /><Cy r={0.07} h={0.17} p={[-0.2, 0.98, -2.45]} m={M("#c8553a", null, 0.4)} s={14} />{[0, 1, 2].map((i) => <Cy key={i} r={0.007} h={0.24} p={[-0.22 + i * 0.03, 1.12, -2.45]} m={M(["#2a3a8a", "#c7312a", "#222"][i], null, 0.4)} rot={[0, 0, (i - 1) * 0.15]} s={5} />)}
    <Bx g={[0.28, 0.1, 0.2]} p={[0.55, 0.92, -2.4]} m={M("#1c1e26", null, 0.3, undefined, 1, { metalness: 0.3 })} /><Bx g={[0.2, 0.02, 0.1]} p={[0.55, 0.985, -2.4]} m={M("#4a90c8", null, 0.3, "#4a90c8", 0.4)} />
    <Cy r={0.07} rb={0.05} h={0.09} p={[-1.2, 0.95, -1.5]} m={M("#fdfaf0", null, 0.2)} s={16} /><Cy r={0.06} h={0.01} p={[-1.2, 0.995, -1.5]} m={M("#8a4a1a", null, 0.3, "#5a2a0a", 0.2)} s={16} />
    <Bx g={[0.5, 0.08, 0.14]} p={[0.9, 0.94, -1.3]} m={M("#d8b040", null, 0.3, undefined, 1, { metalness: 0.6 })} />
    <Cy r={0.09} h={0.16} p={[-1.8, 0.96, -2.2]} m={mat("#fdfaf0", 0.4)} s={12} />
    {[0, 1, 2, 3, 4].map((i) => <Bx key={i} g={[0.45, 0.03, 0.6]} p={[1.0 - i * 0.02, 0.92 + i * 0.03, -2.2]} m={mat("#f6f1e4", 0.8)} r={[0, i * 0.12, 0]} />)}
    {/* cabinets: drawers and handles */}
    {[3.2, 5.2].map((x) => [0, 1, 2].map((d) => <group key={`${x}${d}`}><Bx g={[1.5, 0.9, 0.04]} p={[x, 0.55 + d * 0.95, -4.02]} m={mat("#b4c0cc", 0.5)} /><Bx g={[0.5, 0.06, 0.06]} p={[x, 0.8 + d * 0.95, -3.98]} m={M("#6a7078", null, 0.3, undefined, 1, { metalness: 0.6 })} /></group>))}
    {/* bookshelf on the right wall: four shelves of many differently coloured books */}
    <group position={[8.5, 0, -2.0]} rotation={[0, -Math.PI / 2, 0]}>
      <Bx g={[3.4, 3.6, 0.5]} p={[0, 1.8, -0.1]} m={M("#6a4a2a", null, 0.7)} />
      {[0, 1, 2, 3].map((r) => <group key={r}><Bx g={[3.2, 0.06, 0.55]} p={[0, 0.4 + r * 0.85, 0.1]} m={M("#8a5a30", null, 0.6)} />{Array.from({ length: 14 }, (_, i) => <Bx key={i} g={[0.14 + (i % 3) * 0.04, 0.5 + ((i * 7 + r) % 4) * 0.07, 0.34]} p={[-1.45 + i * 0.22, 0.7 + r * 0.85 + ((i * 7 + r) % 4) * 0.035 - 0.06, 0.1]} m={M(["#c7312a", "#2a5a8a", "#e8b838", "#2f7a4a", "#6a2a7a", "#d8d0b8", "#8a4a2a"][(i * 3 + r * 2) % 7], null, 0.6)} />)}</group>)}
    </group>
    <Bx g={[5.6, 0.015, 3.8]} p={[0, 0.006, -0.8]} m={mat("#d8b858", 0.9)} />
    <mesh position={[8.82, 3.6, 3.0]} rotation={[0, -Math.PI / 2, 0]}><circleGeometry args={[0.55, 32]} /><meshStandardMaterial color="#f6f1e4" roughness={0.5} /></mesh><Bx g={[0.04, 0.4, 0.04]} p={[8.8, 3.7, 3.0]} m={mat("#2a2c34")} /><Bx g={[0.04, 0.04, 0.3]} p={[8.8, 3.6, 3.12]} m={mat("#2a2c34")} />
    {/* tall plant + water cooler */}
    <group position={[-7.5, 0, -4.0]}><Cy r={0.3} rb={0.22} h={0.55} p={[0, 0.27, 0]} m={M("#b8552a", null, 0.7, undefined, 1, { metalness: 0.05 })} s={20} /><Cy r={0.31} h={0.06} p={[0, 0.56, 0]} m={mat("#8a3a1a", 0.6)} s={20} />{[0, 1, 2, 3, 4, 5].map((i) => <Sp key={i} r={0.35} p={[Math.cos(i) * 0.25, 1.0 + (i % 3) * 0.35, Math.sin(i) * 0.25]} m={mat(i % 2 ? "#3f8a3a" : "#4fa04a", 0.8)} sc={[1, 1.3, 1]} />)}</group>
    <group position={[-6.2, 0, -4.4]}><Bx g={[0.7, 1.0, 0.6]} p={[0, 0.5, 0]} m={mat("#e8eef0", 0.4)} /><Cy r={0.26} h={0.55} p={[0, 1.3, 0]} m={M("#9ad0ff", null, 0.1, undefined, 1, { transparent: true, opacity: 0.6 })} s={16} /></group>
    {/* certificates + blinds */}
    {[-1.7, 1.7].map((x, i) => <group key={i}><Bx g={[1.0, 1.3, 0.05]} p={[x, 3.2, -5.0]} m={mat("#3a2a24", 0.6)} /><mesh position={[x, 3.2, -4.97]}><planeGeometry args={[0.85, 1.15]} /><meshStandardMaterial color="#f8f2dc" roughness={0.8} /></mesh></group>)}
    {[0, 1, 2, 3, 4, 5, 6].map((i) => <Bx key={i} g={[3.0, 0.07, 0.04]} p={[-5, 3.85 - i * 0.28, -4.88]} m={mat("#e8e0cc", 0.6)} />)}
    <Bx g={[18, 0.28, 0.12]} p={[0, 0.14, -5.0]} m={mat("#efe6d4", 0.7)} />
    {[-4, 0, 4].map((x) => <Bx key={x} g={[1.6, 0.05, 0.7]} p={[x, 5.36, -1]} m={M("#fffbe8", null, 0.3, "#fffbe8", 1.1)} cast={false} />)}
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
    <OfficeDetails />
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
