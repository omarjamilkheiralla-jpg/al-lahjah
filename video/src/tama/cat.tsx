import * as THREE from "three";
import React from "react";
import { Bx, Cy, Sp, Blob, M, type V3 } from "../eiffel/kit";
import { ttx } from "./tex";
import { memo } from "../eiffel/tex";

const INK = "#2a1a1e";
const ink = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide });
/** a sphere with a thick toon outline (inverted hull) */
const Ball: React.FC<{ r: number; p: V3; sc?: V3; map?: THREE.Texture | null; color?: string; line?: number }> = ({ r, p, sc = [1, 1, 1], map, color = "#ffffff", line = 1.07 }) => (
  <group position={p} scale={sc}>
    <mesh castShadow receiveShadow><sphereGeometry args={[r, 56, 40]} /><meshStandardMaterial map={map ?? null} color={color} roughness={0.85} /></mesh>
    <mesh scale={line}><sphereGeometry args={[r, 40, 28]} /><primitive object={ink} attach="material" /></mesh>
  </group>
);
const Cone: React.FC<{ p: V3; r: number; h: number; rot: V3; color: string }> = ({ p, r, h, rot, color }) => (
  <group position={p} rotation={rot}>
    <group scale={[1, 1, 0.55]}>
      <mesh castShadow><coneGeometry args={[r, h, 24]} /><meshStandardMaterial color={color} roughness={0.8} /></mesh>
      <mesh scale={1.13}><coneGeometry args={[r, h, 24]} /><primitive object={ink} attach="material" /></mesh>
    </group>
    <mesh position={[0, -h * 0.08, r * 0.3]} scale={[0.62, 0.62, 0.25]}><coneGeometry args={[r, h, 24]} /><meshStandardMaterial color="#f0a8a8" roughness={0.8} /></mesh>
  </group>
);
const strandTex = () => memo("furstrand", () => { const c = document.createElement("canvas"); c.width = 128; c.height = 128; const g = c.getContext("2d")!; g.fillStyle = "#000"; g.fillRect(0, 0, 128, 128); for (let i = 0; i < 260; i++) { const x = (i * 53) % 128, y = (i * 97) % 128; g.strokeStyle = `rgba(255,255,255,${0.35 + ((i * 7) % 10) / 16})`; g.lineWidth = 1 + (i % 3); g.beginPath(); g.moveTo(x, y); g.lineTo(x + ((i % 5) - 2), y + 8 + (i % 9)); g.stroke(); } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(10, 3); return t; });
const Tail: React.FC<{ sway: number; fur: THREE.Texture | null }> = ({ sway }) => {
  const key = Math.round(sway * 60);
  const geos = React.useMemo(() => {
    const s = key / 60; const pts = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const k = i / 7; const a = s * k; return new THREE.Vector3(0.05 + Math.sin(a) * k * 0.42, 0.1 + Math.pow(k, 0.85) * 0.52, -0.2 - Math.cos(a) * k * 0.1 - k * 0.05); });
    const c = new THREE.CatmullRomCurve3(pts); const SEG = 40, RAD = 16;
    const tube = (r: number, colored: boolean) => { const g = new THREE.TubeGeometry(c, SEG, 1, RAD, false); const pos = g.attributes.position as THREE.BufferAttribute; const ring = RAD + 1; const col: number[] = [];
      for (let i = 0; i < pos.count; i++) { const k = Math.floor(i / ring) / SEG; const rr = r * (1 - 0.1 * k + 0.07 * Math.sin(k * Math.PI)); const p = c.getPoint(k); const v = new THREE.Vector3(pos.getX(i), pos.getY(i), pos.getZ(i)).sub(p).multiplyScalar(rr).add(p); pos.setXYZ(i, v.x, v.y, v.z);
        const cc = new THREE.Color(k < 0.4 ? "#f6efdf" : k < 0.52 ? "#e8892f" : k < 0.78 ? "#f6efdf" : k < 0.9 ? "#e8892f" : "#2a2024"); col.push(cc.r, cc.g, cc.b); }
      if (colored) g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); return g; };
    return { core: tube(0.027, true), outline: tube(0.036, false), fluff: tube(0.04, true), tip: c.getPoint(1) };
  }, [key]);
  return (
    <group>
      <mesh geometry={geos.core} castShadow><meshStandardMaterial vertexColors roughness={0.9} /></mesh>
      <mesh geometry={geos.fluff}><meshStandardMaterial vertexColors roughness={1} transparent opacity={0.28} depthWrite={false} /></mesh>
      <mesh geometry={geos.outline}><primitive object={ink} attach="material" /></mesh>
      <mesh position={[geos.tip.x, geos.tip.y, geos.tip.z]} scale={[1, 1.15, 1]}><sphereGeometry args={[0.031, 20, 14]} /><meshStandardMaterial color="#2a2024" roughness={0.9} /></mesh>
      <mesh position={[geos.tip.x, geos.tip.y, geos.tip.z]} scale={[1, 1.15, 1]}><sphereGeometry args={[0.04, 20, 14]} /><primitive object={ink} attach="material" /></mesh>
    </group>
  );
};

export type CapKind = "none" | "master" | "super" | "exec";
/** A calico cat (sitting, faces +z). seed picks the patches; cap picks the hat; t drives breathing, tail, blinks. */
export const Cat: React.FC<{ t: number; p?: V3; ry?: number; scale?: number; seed?: number; cap?: CapKind; face?: "open" | "happy"; tag?: boolean; capLift?: number; shadow?: boolean }> = ({ t, p = [0, 0, 0], ry = 0, scale = 1, seed = 0, cap = "none", face = "open", tag = false, capLift = 0, shadow = true }) => {
  const fur = ttx(`fur${seed % 6}`); const ph = seed * 1.7;
  const breathe = 1 + Math.sin(t * 2.2 + ph) * 0.018; const tail = Math.sin(t * 1.6 + ph) * 0.35;
  const blink = Math.sin(t * 0.9 + ph * 2) > 0.985 || ((t + ph) % 3.6) < 0.12; const mode = blink ? "blink" : face === "happy" ? "happy" : "open";
  const head = Math.sin(t * 0.7 + ph) * 0.18; const ear = Math.max(0, Math.sin(t * 3.1 + ph)) > 0.97 ? 0.25 : 0;
  const capC = cap === "master" ? "#3a58b0" : cap === "super" ? "#a82a38" : "#4a4a68";
  const capBand = cap === "exec" ? "#d8b030" : "#f2c53d";
  return (
    <group position={p} rotation={[0, ry, 0]} scale={scale}>
      {shadow ? <Blob p={[0, 0, 0.02]} s={1.3} o={0.7} /> : null}
      <group scale={[1, breathe, 1]}>
        <Ball r={0.27} p={[0, 0.3, 0]} sc={[1, 1.12, 0.95]} map={fur} />
        <Ball r={0.17} p={[0, 0.27, 0.19]} sc={[1, 1.1, 0.7]} color="#fffaf0" line={1.09} />
        {[-0.1, 0.1].map((x) => <group key={x}><Cy r={0.052} h={0.22} p={[x, 0.11, 0.2]} m={M("#fffaf0", null, 0.8)} /><Ball r={0.062} p={[x, 0.04, 0.24]} sc={[1, 0.65, 1.2]} color="#fffaf0" line={1.12} /></group>)}
        {tag ? <mesh position={[0, 0.36, 0.265]} rotation={[-0.15, 0, 0]}><planeGeometry args={[0.13, 0.065]} /><meshBasicMaterial map={ttx("tag")} /></mesh> : null}
      </group>
      {/* tail: one smooth tube that sways */}
      <Tail sway={tail} fur={fur} />
      {/* head */}
      <group position={[0, 0.7, 0.05]} rotation={[0, head, 0]}>
        <Ball r={0.21} p={[0, 0, 0]} sc={[1.12, 0.95, 1]} map={fur} />
        <mesh scale={[1.12 * 1.012, 0.95 * 1.012, 1.012]}><sphereGeometry args={[0.21, 48, 36, Math.PI / 2 - 0.9, 1.8, Math.PI / 2 - 1.05, 2.1]} /><meshBasicMaterial map={ttx(`face_${mode}`)} transparent alphaTest={0.04} polygonOffset polygonOffsetFactor={-3} polygonOffsetUnits={-3} /></mesh>
        <Cone p={[-0.17, 0.18 + ear * 0.02, 0.0]} r={0.085} h={0.17} rot={[0, 0, 0.42 + ear]} color={seed % 2 ? "#e8892f" : "#2a2024"} />
        <Cone p={[0.17, 0.18, 0.0]} r={0.085} h={0.17} rot={[0, 0, -0.42]} color="#f7f1e4" />
        {cap !== "none" ? (
          <group position={[0, 0.2 + capLift, 0.01]} rotation={[-0.08, 0, 0.06]}>
            <Cy r={cap === "exec" ? 0.12 : 0.15} h={cap === "exec" ? 0.2 : 0.1} p={[0, cap === "exec" ? 0.1 : 0.04, 0]} m={M(capC, null, 0.45, cap === "exec" ? "#3a3a5a" : cap === "super" ? "#5a1018" : "#18285a", 0.45)} s={28} />
            <Cy r={cap === "exec" ? 0.125 : 0.158} h={0.035} p={[0, 0.0, 0]} m={M(capBand, null, 0.4)} s={20} />
            {cap !== "exec" ? <mesh position={[0, -0.002, 0.02]} rotation={[0.12, 0, 0]} castShadow><cylinderGeometry args={[0.165, 0.165, 0.016, 28, 1, false, -Math.PI / 2, Math.PI]} /><meshStandardMaterial color="#20222e" roughness={0.45} metalness={0.2} /></mesh> : null}
            <Sp r={0.025} p={[0, 0.04, 0.15]} m={M(capBand, null, 0.3, capBand, 0.4)} />
          </group>
        ) : null}
      </group>
    </group>
  );
};
