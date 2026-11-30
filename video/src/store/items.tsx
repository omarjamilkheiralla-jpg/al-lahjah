import * as THREE from "three";
import React from "react";
import { Bx, Cy, Sp, M, memo, type V3 } from "../eiffel/kit";
import { cv } from "../emu/world";

const F = "'Lilita One', 'Arial Black', sans-serif";
type G = CanvasRenderingContext2D;
const lab = (key: string, draw: (g: G, w: number, h: number) => void, w = 128, h = 128) => memo(`lab${key}`, () => cv(w, h, draw, false));
const LB = {
  milk: () => lab("milk", (g, w, h) => { g.fillStyle = "#f6faff"; g.fillRect(0, 0, w, h); g.fillStyle = "#2f7fd0"; g.fillRect(0, 34, w, 62); g.fillStyle = "#fff"; g.font = `34px ${F}`; g.textAlign = "center"; g.fillText("MILK", w / 2, 78); g.fillStyle = "#1a1a22"; g.beginPath(); g.ellipse(34, 112, 14, 9, 0, 0, 7); g.ellipse(92, 18, 12, 8, 0, 0, 7); g.fill(); }),
  cereal: () => lab("cereal", (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#ffb02a"); gr.addColorStop(1, "#e8501a"); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = "#fff"; g.beginPath(); g.ellipse(w / 2, 82, 40, 20, 0, 0, Math.PI); g.fill(); for (let i = 0; i < 9; i++) { g.fillStyle = ["#f2c53d", "#c8802a", "#e8d08a"][i % 3]; g.beginPath(); g.arc(30 + i * 8, 66 - (i % 3) * 6, 7, 0, 7); g.fill(); } g.fillStyle = "#fff"; g.font = `26px ${F}`; g.textAlign = "center"; g.fillText("CRUNCH", w / 2, 28); }),
  can: () => lab("can", (g, w, h) => { g.fillStyle = "#d8302a"; g.fillRect(0, 0, w, h); g.fillStyle = "#f6f0e0"; g.fillRect(0, 40, w, 50); g.fillStyle = "#d8302a"; g.font = `30px ${F}`; g.textAlign = "center"; g.fillText("SOUP", w / 2, 76); }),
  chips: () => lab("chips", (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, "#2f6fd0"); gr.addColorStop(1, "#1a3a8a"); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = "#ffd23a"; g.beginPath(); g.ellipse(w / 2, 72, 36, 26, 0.3, 0, 7); g.fill(); g.fillStyle = "#fff"; g.font = `26px ${F}`; g.textAlign = "center"; g.fillText("CHIPS", w / 2, 28); }),
  juice: () => lab("juice", (g, w, h) => { g.fillStyle = "#ffcf3a"; g.fillRect(0, 0, w, h); g.fillStyle = "#f08a1a"; g.beginPath(); g.arc(w / 2, 70, 30, 0, 7); g.fill(); g.fillStyle = "#4a8a2a"; g.fillRect(w / 2 - 3, 36, 6, 12); g.fillStyle = "#fff"; g.font = `24px ${F}`; g.textAlign = "center"; g.fillText("JUICE", w / 2, 24); }),
  jar: () => lab("jar", (g, w, h) => { g.fillStyle = "#8a2a3a"; g.fillRect(0, 0, w, h); g.fillStyle = "#f6f0e0"; g.fillRect(8, 30, w - 16, 64); g.fillStyle = "#8a2a3a"; g.font = `26px ${F}`; g.textAlign = "center"; g.fillText("JAM", w / 2, 72); }),
  bottle: () => lab("bottle", (g, w, h) => { g.fillStyle = "#f6f6ee"; g.fillRect(0, 0, w, h); g.fillStyle = "#2a8a4a"; g.fillRect(0, 44, w, 40); }),
};
const mat = (k: keyof typeof LB, rough = 0.5) => memo(`mat${k}`, () => new THREE.MeshStandardMaterial({ map: LB[k](), roughness: rough }));
const cylMat = (k: keyof typeof LB) => memo(`cm${k}`, () => [new THREE.MeshStandardMaterial({ map: LB[k](), roughness: 0.4, metalness: 0.2 }), new THREE.MeshStandardMaterial({ color: "#c8ccd4", roughness: 0.3, metalness: 0.7 }), new THREE.MeshStandardMaterial({ color: "#c8ccd4", roughness: 0.3, metalness: 0.7 })]);
const ico = () => memo("icoI", () => new THREE.IcosahedronGeometry(1, 1));
export const NKINDS = 11;
/** a small, readable grocery item; origin at its base */
export const Item: React.FC<{ kind: number; p: V3; ry?: number; s?: number }> = ({ kind, p, ry = 0, s = 1 }) => {
  const k = ((kind % NKINDS) + NKINDS) % NKINDS;
  return (
    <group position={p} rotation={[0, ry, 0]} scale={s}>
      {k === 0 ? <><mesh position={[0, 0.115, 0]} castShadow><boxGeometry args={[0.16, 0.23, 0.16]} /><primitive object={mat("milk")} attach="material" /></mesh><Bx g={[0.16, 0.03, 0.16]} p={[0, 0.245, 0]} m={M("#2f7fd0", null, 0.5)} cast={false} /><Bx g={[0.16, 0.03, 0.05]} p={[0, 0.275, 0]} m={M("#2f7fd0", null, 0.5)} cast={false} /></> : null}
      {k === 1 ? <mesh position={[0, 0.07, 0]} castShadow><cylinderGeometry args={[0.055, 0.055, 0.14, 16]} /><primitive object={cylMat("can")} attach="material" /></mesh> : null}
      {k === 2 ? <mesh position={[0, 0.14, 0]} castShadow><boxGeometry args={[0.2, 0.28, 0.07]} /><primitive object={mat("cereal")} attach="material" /></mesh> : null}
      {k === 3 ? <><Cy r={0.05} h={0.17} p={[0, 0.085, 0]} m={M("#4fae6a", null, 0.15, "#1a4a2a", 0.25, { transparent: true, opacity: 0.85 })} s={14} /><Cy r={0.052} h={0.07} p={[0, 0.09, 0]} m={mat("bottle") as any} s={14} /><Cy r={0.026} h={0.06} p={[0, 0.2, 0]} m={M("#4fae6a", null, 0.15)} s={10} /><Cy r={0.03} h={0.03} p={[0, 0.24, 0]} m={M("#f2c53d", null, 0.4)} s={10} /></> : null}
      {k === 4 ? <><Sp r={1} p={[0, 0.08, 0]} m={M("#c8864a", null, 0.7)} sc={[0.16, 0.085, 0.075]} /><Sp r={1} p={[0, 0.075, 0]} m={M("#e8c890", null, 0.8)} sc={[0.14, 0.05, 0.062]} /><Cy r={0.015} h={0.04} p={[0.16, 0.08, 0]} m={M("#d83a2a", null, 0.5)} rot={[0, 0, Math.PI / 2]} s={8} cast={false} /></> : null}
      {k === 5 ? <>{[[0, 0, 0], [0.09, 0, 0.02], [0.04, 0.07, 0.01]].map(([x, y, z], i) => <group key={i} position={[x, 0.055 + y, z]}><Sp r={0.055} p={[0, 0, 0]} m={M("#d83a2a", null, 0.35, "#4a0a08", 0.3)} /><Cy r={0.006} h={0.04} p={[0, 0.06, 0]} m={M("#4a3a1a", null, 0.7)} s={5} cast={false} /></group>)}</> : null}
      {k === 6 ? <>{[-0.04, 0, 0.04].map((x, i) => <group key={i} position={[x, 0.04, 0]} rotation={[0, 0, (i - 1) * 0.35]}><Cy r={0.022} h={0.2} p={[0, 0.1, 0]} m={M("#f2d23a", null, 0.5)} rot={[0, 0, 1.2]} s={8} /><Sp r={0.014} p={[0.08, 0.17, 0]} m={M("#4a3a1a", null, 0.7)} /></group>)}</> : null}
      {k === 7 ? <><mesh position={[0, 0.13, 0]} castShadow><boxGeometry args={[0.2, 0.26, 0.06]} /><primitive object={mat("chips", 0.35)} attach="material" /></mesh><Bx g={[0.21, 0.03, 0.075]} p={[0, 0.265, 0]} m={M("#1a3a8a", null, 0.4)} cast={false} /></> : null}
      {k === 8 ? <><mesh geometry={ico()} position={[0, 0.09, 0]} scale={0.1} castShadow><meshStandardMaterial color="#58b04a" roughness={0.7} flatShading /></mesh><mesh geometry={ico()} position={[0, 0.1, 0.01]} scale={0.07} ><meshStandardMaterial color="#a8e07a" roughness={0.7} flatShading /></mesh></> : null}
      {k === 9 ? <><mesh position={[0, 0.05, 0]} castShadow><cylinderGeometry args={[0.05, 0.05, 0.1, 14]} /><primitive object={cylMat("jar")} attach="material" /></mesh><Cy r={0.052} h={0.03} p={[0, 0.115, 0]} m={M("#f2c53d", null, 0.4)} s={14} /></> : null}
      {k === 10 ? <>{[-0.03, 0, 0.03].map((x, i) => <group key={i} position={[x, 0.03, 0]} rotation={[0, 0, (i - 1) * 0.12]}><mesh position={[0, 0.07, 0]} rotation={[Math.PI, 0, 0]}><coneGeometry args={[0.022, 0.16, 8]} /><meshStandardMaterial color="#f08a2a" roughness={0.6} /></mesh><Cy r={0.012} h={0.06} p={[0, 0.17, 0]} m={M("#58b04a", null, 0.7)} s={5} cast={false} /></group>)}</> : null}
    </group>
  );
};
export const ITEM_KINDS = NKINDS;
