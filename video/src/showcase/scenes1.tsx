import * as THREE from "three";
import React from "react";
import { Bx, Cy, Sp, Glow, M, Blob, Char, type V3 } from "../eiffel/kit";
import { facePerf, type FaceKey } from "../full/face";
import { stx } from "./tx";
import { Ph } from "./ph";
import { rnd } from "../eiffel/tex";

export const K = (l: [number, string][]): FaceKey[] => l.map(([t, e]) => ({ t, e }));
export const face = (e: string, t: number, seed: number) => facePerf(K([[0, e]]), t, seed);
const PAL = ["#b8442f", "#2f5a7a", "#3f7a4a", "#c8962a", "#6a3a6a", "#e0d8c0", "#7a2a2a", "#2a4a5a", "#8a6a3a", "#4a4a6a"];

/** a bookshelf unit filled with books of every height, leaning books, bookends and small objects */
export const Bookcase: React.FC<{ p: V3; w?: number; h?: number; seed?: number; rows?: number }> = ({ p, w = 2.6, h = 3.6, seed = 1, rows = 5 }) => {
  const r = rnd(seed); const wood = M("#6a4426", stx("planks", 0.6, 0.6), 0.6); const d = 0.55;
  return (
    <group position={p}>
      <Bx g={[0.1, h, d]} p={[-w / 2, h / 2, 0]} m={wood} /><Bx g={[0.1, h, d]} p={[w / 2, h / 2, 0]} m={wood} /><Bx g={[w, h, 0.05]} p={[0, h / 2, -d / 2 + 0.02]} m={M("#3a2412", null, 0.9)} />
      <Bx g={[w + 0.2, 0.12, d + 0.1]} p={[0, h + 0.05, 0]} m={wood} /><Bx g={[w + 0.1, 0.18, d + 0.06]} p={[0, 0.09, 0]} m={wood} />
      {Array.from({ length: rows }, (_, k) => {
        const y = 0.3 + (k * (h - 0.4)) / rows; let x = -w / 2 + 0.12; const items: React.ReactNode[] = [];
        let i = 0; while (x < w / 2 - 0.2 && i < 40) {
          const bw = 0.07 + r() * 0.1, bh = 0.32 + r() * 0.22, c = PAL[Math.floor(r() * PAL.length)]; const lean = r() < 0.07 ? 0.25 : 0;
          items.push(<group key={i} position={[x + bw / 2, y, 0]} rotation={[0, 0, lean]}>
            <Bx g={[bw, bh, d - 0.12]} p={[0, bh / 2 + 0.03, 0.02]} m={M(c, null, 0.55)} />
            <Bx g={[bw + 0.002, 0.03, d - 0.1]} p={[0, bh * 0.8 + 0.03, 0.02]} m={M("#e8c878", null, 0.4, undefined, 1, { metalness: 0.5 })} />
            <Bx g={[bw * 0.6, 0.06, 0.01]} p={[0, bh * 0.45 + 0.03, d / 2 - 0.09]} m={M("#f4efd8", null, 0.7)} cast={false} />
          </group>);
          x += bw + 0.004 + (lean ? 0.12 : 0); i++;
        }
        const deco = k % 3 === 0 ? <group position={[w / 2 - 0.35, y, 0.04]}><Cy r={0.07} h={0.04} p={[0, 0.02, 0]} m={M("#c8962a", null, 0.3, undefined, 1, { metalness: 0.7 })} s={14} /><Cy r={0.02} h={0.22} p={[0, 0.15, 0]} m={M("#c8962a", null, 0.3, undefined, 1, { metalness: 0.7 })} s={8} /><Sp r={0.1} p={[0, 0.34, 0]} m={M("#c8962a", null, 0.25, undefined, 1, { metalness: 0.8 })} /></group> : null;
        return <group key={k}><Bx g={[w, 0.06, d]} p={[0, y - 0.0, 0]} m={wood} />{items}{deco}</group>;
      })}
    </group>
  );
};

export const FilingCabinet: React.FC<{ p: V3; seed?: number }> = ({ p, seed = 1 }) => {
  const body = M("#8b9aa6", null, 0.45, undefined, 1, { metalness: 0.5 }); const r = rnd(seed);
  return (
    <group position={p}>
      <Bx g={[0.9, 1.9, 0.75]} p={[0, 0.95, 0]} m={body} />
      {[0, 1, 2, 3].map((k) => <group key={k} position={[0, 0.25 + k * 0.45, 0.38]}>
        <Bx g={[0.8, 0.4, 0.04]} p={[0, 0, 0]} m={M("#a2b0bc", null, 0.4, undefined, 1, { metalness: 0.5 })} />
        <Bx g={[0.3, 0.035, 0.05]} p={[0, 0.07, 0.04]} m={M("#2a2e36", null, 0.3, undefined, 1, { metalness: 0.8 })} />
        <Bx g={[0.22, 0.09, 0.012]} p={[0, -0.02, 0.026]} m={M("#f6f1e4", null, 0.7)} cast={false} />
        <Bx g={[0.14, 0.012, 0.014]} p={[0, -0.02, 0.034]} m={M("#4a4a5a", null, 0.7)} cast={false} />
      </group>)}
      {Array.from({ length: 6 }, (_, i) => <Bx key={i} g={[0.25 + r() * 0.1, 0.012, 0.2]} p={[(r() - 0.5) * 0.4, 1.915 + i * 0.012, (r() - 0.5) * 0.2]} m={M(i % 2 ? "#f4efe0" : "#e8e0c8", null, 0.8)} r={[0, r() * 3, 0]} />)}
    </group>
  );
};

const Frame: React.FC<{ p: V3; w: number; h: number; tex: string; rot?: number }> = ({ p, w, h, tex, rot = 0 }) => (
  <group position={p} rotation={[0, 0, rot]}>
    <Bx g={[w + 0.14, h + 0.14, 0.07]} p={[0, 0, 0]} m={M("#5a3a1a", null, 0.5)} cast={false} />
    <Bx g={[w + 0.04, h + 0.04, 0.05]} p={[0, 0, 0.02]} m={M("#c8962a", null, 0.35, undefined, 1, { metalness: 0.6 })} cast={false} />
    <mesh position={[0, 0, 0.05]}><planeGeometry args={[w, h]} /><meshStandardMaterial map={stx(tex)} roughness={0.5} /></mesh>
    <mesh position={[0, 0, 0.06]}><planeGeometry args={[w, h]} /><meshStandardMaterial transparent opacity={0.08} color="#ffffff" roughness={0.05} metalness={0.2} /></mesh>
  </group>
);

/** the accounting office: warm wallpaper over teal wainscot, tall window with venetian blinds throwing real stripes of light, packed shelves, desk covered in props */
export const DetailedOffice: React.FC<{ t: number; char?: boolean; desk?: boolean }> = ({ t, char = true, desk = true }) => {
  const wallM = M("#ffffff", stx("wallpaper", 4, 1.4), 0.9); const wain = M("#ffffff", stx("wainscot", 6, 1), 0.7); const trim = M("#4a2c14", null, 0.5);
  const deskM = M("#ffffff", stx("planks", 1.2, 0.5), 0.45);
  const slats = Array.from({ length: 30 }, (_, i) => i);
  const papers = Array.from({ length: 9 }, (_, i) => i);
  return (
    <group>
      {/* floor, rug, ceiling */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow><planeGeometry args={[16, 16]} /><meshStandardMaterial map={stx("planks", 4, 4)} roughness={0.42} metalness={0.05} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, -1.6]} receiveShadow><planeGeometry args={[6.2, 4.7]} /><meshStandardMaterial map={stx("rug")} roughness={0.95} /></mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 5.2, 0]}><planeGeometry args={[16, 16]} /><meshStandardMaterial color="#efe6d0" roughness={0.9} /></mesh>
      {/* back wall with window opening */}
      <Bx g={[1.6, 5.2, 0.3]} p={[-6.2, 2.6, -5.15]} m={wallM} /><Bx g={[8.6, 5.2, 0.3]} p={[2.7, 2.6, -5.15]} m={wallM} />
      <Bx g={[3.8, 1.2, 0.3]} p={[-3.5, 0.6, -5.15]} m={wallM} /><Bx g={[3.8, 1.3, 0.3]} p={[-3.5, 4.55, -5.15]} m={wallM} />
      <Bx g={[0.3, 5.2, 16]} p={[-7, 2.6, 0]} m={wallM} /><Bx g={[0.3, 5.2, 16]} p={[7, 2.6, 0]} m={wallM} />
      {/* wainscot + rails + baseboard */}
      <Bx g={[3.4, 1.3, 0.1]} p={[-6.3, 0.65, -4.95]} m={wain} /><Bx g={[8.6, 1.3, 0.1]} p={[2.7, 0.65, -4.95]} m={wain} />
      <Bx g={[12.4, 0.1, 0.16]} p={[0, 1.34, -4.94]} m={trim} /><Bx g={[12.6, 0.16, 0.14]} p={[0, 0.08, -4.93]} m={trim} /><Bx g={[12.4, 0.12, 0.2]} p={[0, 5.12, -4.95]} m={trim} />
      {/* window: frame, sky, blinds */}
      <mesh position={[-3.5, 2.55, -5.22]}><planeGeometry args={[3.8, 2.7]} /><meshBasicMaterial map={stx("skyWin")} /></mesh>
      <Bx g={[4.0, 0.14, 0.26]} p={[-3.5, 1.13, -4.98]} m={M("#f0e6d0", null, 0.5)} /><Bx g={[4.0, 0.14, 0.26]} p={[-3.5, 3.97, -4.98]} m={M("#f0e6d0", null, 0.5)} />
      <Bx g={[0.14, 2.9, 0.26]} p={[-5.5, 2.55, -4.98]} m={M("#f0e6d0", null, 0.5)} /><Bx g={[0.14, 2.9, 0.26]} p={[-1.5, 2.55, -4.98]} m={M("#f0e6d0", null, 0.5)} /><Bx g={[3.8, 0.08, 0.1]} p={[-3.5, 2.55, -5.0]} m={M("#f0e6d0", null, 0.5)} />
      <Bx g={[3.9, 0.16, 0.14]} p={[-3.5, 3.88, -4.7]} m={M("#e8e0cc", null, 0.5)} />
      {slats.map((i) => <Bx key={i} g={[3.8, 0.075, 0.012]} p={[-3.5, 3.78 - i * 0.092, -4.7]} m={M("#f1ead8", null, 0.5)} r={[0.95, 0, 0]} />)}
      <Cy r={0.008} h={2.9} p={[-5.3, 2.4, -4.68]} m={M("#c8c0a8", null, 0.5)} s={5} /><Cy r={0.008} h={2.9} p={[-1.7, 2.4, -4.68]} m={M("#c8c0a8", null, 0.5)} s={5} /><Sp r={0.035} p={[-5.3, 0.95, -4.68]} m={M("#e8e0cc", null, 0.5)} />
      {/* shelves, cabinets, plants, pictures */}
      <Bookcase p={[5.0, 0, -4.6]} seed={3} /><Bookcase p={[1.5, 0, -4.62]} w={1.7} h={2.6} seed={9} rows={4} />
      <FilingCabinet p={[-1.0, 0, -4.5]} seed={2} />
      <Frame p={[-0.1, 3.4, -4.93]} w={1.0} h={1.3} tex="poster" />
      <Frame p={[1.45, 3.7, -4.93]} w={1.1} h={0.82} tex="cert" rot={0.02} /><Frame p={[3.0, 3.85, -4.93]} w={0.9} h={0.68} tex="cert" rot={-0.03} />
      <mesh position={[-6.3, 3.5, -4.93]}><planeGeometry args={[1.3, 0.98]} /><meshStandardMaterial map={stx("cork")} roughness={0.95} /></mesh><Bx g={[1.44, 1.12, 0.05]} p={[-6.3, 3.5, -4.96]} m={M("#5a3a1a", null, 0.5)} cast={false} />
      <group position={[-1.0, 3.2, -4.9]}><mesh><circleGeometry args={[0.42, 36]} /><meshStandardMaterial map={stx("clock")} roughness={0.35} /></mesh><Cy r={0.46} h={0.08} p={[0, 0, -0.07]} m={M("#3a2412", null, 0.5)} rot={[Math.PI / 2, 0, 0]} s={30} /></group>
      <Ph id="potted_plant_02" p={[6.2, 0, -3.2]} h={1.9} /><Ph id="potted_plant_04" p={[-6.4, 0, -3.9]} h={1.5} />
      <Ph id="modern_ceiling_lamp_01" p={[0.2, 4.3, -1.6]} h={0.9} emissive={0.8} />
      {/* ceiling light panels */}
      {[-3, 3].map((x) => [-3, 1].map((z) => <Bx key={`${x}${z}`} g={[1.8, 0.05, 0.8]} p={[x, 5.15, z]} m={M("#fffbe8", null, 0.3, "#fffbe8", 1.1)} cast={false} />))}
      {/* the desk */}
      {desk ? <group position={[0, 0, -2.1]}>
        <Bx g={[4.8, 0.12, 1.9]} p={[0, 0.84, 0]} m={deskM} /><Bx g={[4.9, 0.05, 2.0]} p={[0, 0.79, 0]} m={trim} />
        <Bx g={[0.1, 0.78, 1.7]} p={[-2.3, 0.39, 0]} m={trim} /><Bx g={[0.1, 0.78, 1.7]} p={[2.3, 0.39, 0]} m={trim} /><Bx g={[4.5, 0.78, 0.08]} p={[0, 0.39, 0.85]} m={deskM} />
        {[-1.55, 1.55].map((x) => <group key={x} position={[x, 0, 0.86]}>{[0, 1, 2].map((k) => <group key={k} position={[0, 0.2 + k * 0.23, 0]}><Bx g={[1.2, 0.2, 0.04]} p={[0, 0, 0.0]} m={M("#7a4a26", stx("planks", 0.4, 0.2), 0.5)} /><Bx g={[0.28, 0.04, 0.05]} p={[0, 0, 0.04]} m={M("#d8b050", null, 0.3, undefined, 1, { metalness: 0.8 })} /></group>)}</group>)}
        {/* items on the desk */}
        <mesh position={[0.1, 0.905, 0.28]} rotation={[-Math.PI / 2, 0, 0.1]}><planeGeometry args={[0.95, 0.67]} /><meshStandardMaterial map={stx("paperDoc")} roughness={0.9} color="#d8d2c0" /></mesh>
        {papers.map((i) => <Bx key={i} g={[0.5, 0.008, 0.36]} p={[-1.6 + (i % 3) * 0.04, 0.9 + i * 0.009, 0.1]} m={M(i % 2 ? "#f4efe0" : "#ebe3cc", null, 0.85)} r={[0, i * 0.17, 0]} />)}
        <group position={[-1.0, 0.9, -0.15]}><Bx g={[0.7, 0.08, 0.14]} p={[0, 0.04, 0]} m={M("#2a2e36", null, 0.4)} /><Bx g={[0.7, 0.035, 0.34]} p={[0, 0.13, 0.04]} m={M("#f6efe0", null, 0.8)} /><Bx g={[0.72, 0.1, 0.34]} p={[0, 0.05, 0.04]} m={M("#c8962a", null, 0.3, undefined, 1, { metalness: 0.6 })} /></group>
        <group position={[1.6, 0.9, -0.2]}><Bx g={[0.7, 0.55, 0.55]} p={[0, 0.3, 0]} m={M("#d8cfb8", null, 0.6)} /><mesh position={[0, 0.32, 0.282]}><planeGeometry args={[0.52, 0.4]} /><meshBasicMaterial map={stx("screen")} /></mesh><Bx g={[0.9, 0.04, 0.4]} p={[0, 0.02, 0.35]} m={M("#c8c0a8", null, 0.6)} /></group>
        <group position={[-1.9, 0.9, -0.4]}><Cy r={0.14} h={0.05} p={[0, 0.025, 0]} m={M("#2a2e36", null, 0.3, undefined, 1, { metalness: 0.6 })} s={18} /><Cy r={0.014} h={0.5} p={[0, 0.3, 0]} m={M("#2a2e36", null, 0.3, undefined, 1, { metalness: 0.6 })} s={6} /><mesh position={[0.1, 0.58, 0]} rotation={[0, 0, -0.5]}><coneGeometry args={[0.2, 0.26, 20, 1, true]} /><meshStandardMaterial color="#2f8f6a" emissive="#2f8f6a" emissiveIntensity={0.2} side={THREE.DoubleSide} roughness={0.4} /></mesh><Sp r={0.06} p={[0.12, 0.52, 0]} m={M("#fff2c0", null, 0.3, "#fff2c0", 2)} /><pointLight color="#ffd890" intensity={7} distance={5} decay={1.7} position={[0.15, 0.5, 0.1]} /></group>
        <group position={[-1.15, 0.9, 0.78]}><Bx g={[0.9, 0.03, 0.2]} p={[0, 0.02, 0]} m={M("#c8962a", null, 0.3, undefined, 1, { metalness: 0.5 })} /><mesh position={[0, 0.14, 0.012]}><planeGeometry args={[0.8, 0.14]} /><meshStandardMaterial map={stx("nameplate")} roughness={0.3} metalness={0.4} /></mesh></group>
        <group position={[1.1, 0.9, 0.5]}><Cy r={0.07} h={0.13} p={[0, 0.065, 0]} m={M("#f4efe0", null, 0.4)} s={14} /><Cy r={0.06} h={0.012} p={[0, 0.125, 0]} m={M("#4a2a14", null, 0.2)} s={14} /></group>
        <group position={[2.0, 0.9, 0.35]}>{[0, 1, 2, 3].map((k) => <Cy key={k} r={0.012} h={0.2} p={[(k - 1.5) * 0.026, 0.12, 0]} m={M(["#2a4a8a", "#c7312a", "#2a2a2a", "#2f8f6a"][k], null, 0.4)} s={5} rot={[0, 0, (k - 1.5) * 0.12]} />)}<Cy r={0.07} h={0.15} p={[0, 0.075, 0]} m={M("#6a4a8a", null, 0.4)} s={12} /></group>
        {/* magnifier lying flat on the desk: gold rim, clear glass, handle joined to the rim */}
        <group position={[1.15, 0.915, 0.85]} rotation={[0, 2.5, 0]}>
          <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}><torusGeometry args={[0.24, 0.03, 16, 48]} /><meshStandardMaterial color="#c8962a" metalness={0.85} roughness={0.25} /></mesh>
          <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.235, 40]} /><meshPhysicalMaterial color="#e6f6ff" transparent opacity={0.22} roughness={0.02} metalness={0} clearcoat={1} /></mesh>
          <mesh position={[-0.07, 0.036, -0.07]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[0.2, 0.03]} /><meshBasicMaterial color="#ffffff" transparent opacity={0.45} /></mesh>
          <Cy r={0.035} h={0.1} p={[0.3, 0.03, 0]} m={M("#c8962a", null, 0.25, undefined, 1, { metalness: 0.85 })} rot={[0, 0, Math.PI / 2]} s={14} />
          <Cy r={0.028} h={0.36} p={[0.51, 0.03, 0]} m={M("#4a2a14", null, 0.4)} rot={[0, 0, Math.PI / 2]} s={14} />
          <Cy r={0.03} h={0.04} p={[0.7, 0.03, 0]} m={M("#c8962a", null, 0.25, undefined, 1, { metalness: 0.85 })} rot={[0, 0, Math.PI / 2]} s={14} />
        </group>
      </group> : null}

      {/* chairs: the clerk's chair casts its own shadow on the wall, a visitor chair waits in front */}
      <Ph id="modern_arm_chair_01" p={[0.15, 0, -3.75]} h={1.5} r={0} />
      <Ph id="modern_arm_chair_01" p={[-1.7, 0, -0.3]} h={1.2} r={Math.PI - 0.5} />
      <Ph id="CoffeeCart_01" p={[5.6, 0, -1.2]} h={1.5} r={-0.6} />
      <Ph id="wooden_table_02" p={[-5.6, 0, -2.6]} h={0.8} r={0.3} />
      <Ph id="tea_set_01" p={[-5.6, 0.8, -2.6]} h={0.2} /><Ph id="ceramic_vase_01" p={[-6.3, 0, -4.2]} h={0.9} /><Ph id="brass_vase_02" p={[2.9, 0.0, -4.4]} h={0.7} />
      {/* wastebasket with paper, box stack, coat stand, floor lamp */}
      <group position={[-2.6, 0, -3.3]}><Cy r={0.2} rb={0.16} h={0.42} p={[0, 0.21, 0]} m={M("#4a5a6a", null, 0.4, undefined, 1, { metalness: 0.4 })} s={18} />{[0, 1, 2, 3].map((i) => <mesh key={i} position={[Math.cos(i * 1.7) * 0.08, 0.46 + (i % 2) * 0.04, Math.sin(i * 1.7) * 0.08]} rotation={[i, i * 2, 0]}><icosahedronGeometry args={[0.08, 0]} /><meshStandardMaterial color="#f6f1e4" roughness={0.9} flatShading /></mesh>)}</group>
      <group position={[-5.9, 0, -0.6]}>{[0, 1, 2].map((i) => <group key={i} position={[0, i * 0.42, 0]} rotation={[0, i * 0.2, 0]}><Bx g={[0.9 - i * 0.1, 0.4, 0.7]} p={[0, 0.21, 0]} m={M(["#b8864a", "#c8965a", "#a8763a"][i], null, 0.85)} /><Bx g={[0.94 - i * 0.1, 0.02, 0.2]} p={[0, 0.41, 0]} m={M("#d8c898", null, 0.7)} cast={false} /><Bx g={[0.42, 0.18, 0.01]} p={[0, 0.2, 0.355]} m={M("#f6efe0", null, 0.8)} cast={false} /></group>)}</group>
      <group position={[6.4, 0, 0.9]}><Cy r={0.03} h={1.9} p={[0, 0.95, 0]} m={M("#3a2412", null, 0.5)} s={8} /><Cy r={0.2} h={0.05} p={[0, 0.025, 0]} m={M("#3a2412", null, 0.5)} s={18} />{[0, 1, 2, 3].map((i) => <Bx key={i} g={[0.34, 0.03, 0.03]} p={[Math.cos(i * 1.57) * 0.14, 1.85, Math.sin(i * 1.57) * 0.14]} m={M("#3a2412", null, 0.5)} r={[0, -i * 1.57, 0.3]} />)}<Bx g={[0.5, 0.62, 0.12]} p={[0.04, 1.4, 0.08]} m={M("#3a4a6a", null, 0.9)} r={[0, 0, 0.08]} /><Cy r={0.16} h={0.05} p={[0.0, 1.92, 0.0]} m={M("#6a4a2a", null, 0.8)} s={20} /></group>
      <group position={[3.6, 0, 1.2]}><Cy r={0.2} h={0.06} p={[0, 0.03, 0]} m={M("#3a3a42", null, 0.4, undefined, 1, { metalness: 0.6 })} s={20} /><Cy r={0.018} h={1.7} p={[0, 0.9, 0]} m={M("#3a3a42", null, 0.4, undefined, 1, { metalness: 0.6 })} s={8} /><Cy r={0.26} rb={0.18} h={0.34} p={[0, 1.8, 0]} m={M("#f2e2b0", null, 0.8, "#ffe9a0", 0.9)} s={20} /><pointLight color="#ffdc98" intensity={9} distance={5} decay={1.7} position={[0, 1.7, 0]} /></group>
      <group position={[-3.2, 0.0, 1.8]}>{[0, 1, 2, 3].map((i) => <Cy key={i} r={0.015} h={0.9} p={[(i - 1.5) * 0.07, 0.45, 0]} m={M(["#2a3a6a", "#7a2a2a", "#2a2a2a", "#3a6a4a"][i], null, 0.5)} s={6} rot={[0, 0, (i - 1.5) * 0.04]} />)}<Cy r={0.14} rb={0.11} h={0.45} p={[0, 0.22, 0]} m={M("#6a4a8a", null, 0.45)} s={16} /></group>
      {/* the clerk, a visitor, shadow blobs */}
      {char ? <>
      <Blob p={[0.1, 0.02, -3.0]} s={1.8} o={0.8} />
      <Char look="sam" t={t} p={[0.15, 0, -3.15]} cam={[1.7, 1.62, 0.7]} scale={1.2} tint="#fff0dc" seed={12} face={face("worried", t, 12)} pose="idle" handR={<group />} />
      </> : null}
    </group>
  );
};
