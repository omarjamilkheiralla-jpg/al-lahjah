import * as THREE from "three";
import React from "react";
import { staticFile } from "remotion";
import { Bx, Cy, Sp, Glow, M, type V3 } from "../eiffel/kit";
import { sx3 } from "./tx3";
import { stx } from "../showcase/tx";
import { T } from "../showcase/tx";
import { Ph } from "../showcase/ph";
import { rnd, memo } from "../eiffel/tex";
import { cv } from "../emu/world";

/* ============================================================ seeds with real shapes and several colours per seed (instance colours), matrices set in a ref callback so nothing pops or goes missing */
type Kind = "rice" | "wheat" | "bean" | "potato";
const SPEC: Record<Kind, { scale: V3; pal: string[]; rough: number; geo: () => THREE.BufferGeometry }> = {
  rice: { scale: [0.034, 0.012, 0.012], pal: ["#fbf6e6", "#efe6cc", "#f4ecd8", "#e6dcc0"], rough: 0.5, geo: () => new THREE.SphereGeometry(1, 12, 8) },
  wheat: { scale: [0.04, 0.016, 0.016], pal: ["#d8a850", "#c89438", "#e4b865", "#b8842e", "#dcb25c"], rough: 0.45, geo: () => new THREE.SphereGeometry(1, 12, 8) },
  bean: { scale: [0.07, 0.044, 0.04], pal: ["#a8321e", "#8a1e14", "#c84a2a", "#6a1410", "#b8402a", "#d8643a"], rough: 0.32, geo: () => { const g = new THREE.SphereGeometry(1, 16, 12); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); p.setY(i, y - 0.18 * x * x + (z > 0.6 ? -0.05 : 0)); p.setZ(i, z * (1 - 0.12 * (x > 0 ? 1 : 0))); } g.computeVertexNormals(); return g; } },
  potato: { scale: [0.17, 0.11, 0.12], pal: ["#b8864a", "#a87a40", "#c89a5a", "#9a6e38", "#d8b070"], rough: 0.8, geo: () => { const g = new THREE.IcosahedronGeometry(1, 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); const n = 1 + 0.16 * Math.sin(x * 5 + y * 3) * Math.cos(z * 4) + 0.08 * Math.sin(y * 9 + z * 7); p.setXYZ(i, x * n, y * n, z * n); } g.computeVertexNormals(); return g; } },
};
export const SeedPile: React.FC<{ kind: Kind; n: number; spread: number; seed: number; p?: V3 }> = ({ kind, n, spread, seed, p = [0, 0, 0] }) => {
  const S = SPEC[kind]; const geo = React.useMemo(() => S.geo(), [kind]);
  const ref = React.useCallback((m: THREE.InstancedMesh | null) => {
    if (!m) return; const r = rnd(seed); const mat = new THREE.Matrix4(); const q = new THREE.Quaternion(); const e = new THREE.Euler(); const col = new THREE.Color();
    for (let i = 0; i < n; i++) { const a = r() * 6.283, rr = Math.sqrt(r()) * spread; const hgt = Math.max(0, 1 - (rr / spread) ** 2) * spread * 0.55 * (0.4 + r() * 0.6); e.set(r() * 3.1, r() * 3.1, r() * 3.1); q.setFromEuler(e); const k = 0.85 + r() * 0.3; mat.compose(new THREE.Vector3(Math.cos(a) * rr, hgt + S.scale[1], Math.sin(a) * rr), q, new THREE.Vector3(S.scale[0] * k, S.scale[1] * k, S.scale[2] * k)); m.setMatrixAt(i, mat); col.set(S.pal[Math.floor(r() * S.pal.length)]); col.offsetHSL((r() - 0.5) * 0.02, (r() - 0.5) * 0.08, (r() - 0.5) * 0.08); m.setColorAt(i, col); }
    m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }, [n, spread, seed, kind]);
  return <group position={p}><instancedMesh ref={ref} args={[geo, undefined, n]} castShadow receiveShadow frustumCulled={false}><meshStandardMaterial roughness={S.rough} metalness={kind === "bean" ? 0.08 : 0} /></instancedMesh></group>;
};

const labelTex = (name: string) => memo("bowl" + name, () => cv(512, 160, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#f8f2e0"); gr.addColorStop(1, "#dcd2b6"); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.strokeStyle = "#3a2a1a"; g.lineWidth = 8; g.strokeRect(6, 6, w - 12, h - 12); g.font = "92px 'Arial Black', sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#2a1c10"; g.fillText(name, w / 2, h / 2 + 6); for (let i = 0; i < 800; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * 0.05})`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); } }, false));
export const SeedTable: React.FC = () => {
  const items: { x: number; name: string; kind: Kind; n: number; sp: number; bowl: string }[] = [
    { x: -1.8, name: "RICE", kind: "rice", n: 900, sp: 0.46, bowl: "#d8c8a8" }, { x: -0.6, name: "WHEAT", kind: "wheat", n: 800, sp: 0.46, bowl: "#c8b890" },
    { x: 0.6, name: "BEANS", kind: "bean", n: 360, sp: 0.46, bowl: "#e0d0b0" }, { x: 1.8, name: "POTATO", kind: "potato", n: 26, sp: 0.4, bowl: "#bfae88" },
  ];
  return (
    <group>
      <Bx g={[6.2, 0.14, 2.2]} p={[0, 0.85, 0]} m={M("#ffffff", stx("planks", 1.4, 0.5), 0.45)} /><Bx g={[6.3, 0.05, 2.3]} p={[0, 0.79, 0]} m={M("#4a2c14", null, 0.5)} />
      {[-2.8, 2.8].map((x) => [-0.9, 0.9].map((z) => <Bx key={`${x}${z}`} g={[0.14, 0.85, 0.14]} p={[x, 0.42, z]} m={M("#5a3a1a", stx("planks", 0.2, 0.6), 0.6)} />))}
      {items.map((it, i) => <group key={it.name} position={[it.x, 0.92, 0.1]}>
        <Cy r={0.56} rb={0.4} h={0.24} p={[0, 0.12, 0]} m={M(it.bowl, null, 0.4, undefined, 1, { metalness: i % 2 ? 0.6 : 0.1 })} s={30} />
        <Cy r={0.58} h={0.03} p={[0, 0.245, 0]} m={M("#a89870", null, 0.3, undefined, 1, { metalness: 0.7 })} s={30} />
        <SeedPile kind={it.kind} n={it.n} spread={it.sp} seed={i + 3} p={[0, 0.2, 0]} />
        <mesh position={[0, 0.1, 0.57]} rotation={[-0.12, 0, 0]}><planeGeometry args={[0.62, 0.19]} /><meshStandardMaterial map={labelTex(it.name)} roughness={0.6} /></mesh>
      </group>)}
      <Ph id="brass_pan_01" p={[-2.4, 0.92, -0.7]} h={0.18} /><Ph id="jug_01" p={[2.5, 0.92, -0.6]} h={0.4} />
      {/* a magnifier, tweezers, a notebook with a pencil: so the table is a real work table */}
      <group position={[0, 0.92, -0.75]}><mesh position={[0, 0.3, 0.1]} rotation={[-Math.PI / 2 + 0.7, 0, 0]}><torusGeometry args={[0.2, 0.025, 12, 32]} /><meshStandardMaterial color="#c8962a" metalness={0.85} roughness={0.25} /></mesh><mesh position={[0, 0.3, 0.1]} rotation={[-Math.PI / 2 + 0.7, 0, 0]}><circleGeometry args={[0.19, 28]} /><meshStandardMaterial color="#d8f0ff" transparent opacity={0.3} roughness={0.02} /></mesh><Cy r={0.02} h={0.4} p={[0.1, 0.12, 0.3]} m={M("#4a2a14", null, 0.4)} rot={[0.8, 0, 0.4]} s={8} /></group>
      <Bx g={[0.7, 0.04, 0.5]} p={[-2.2, 0.94, 0.7]} m={M("#f4efe0", null, 0.8)} r={[0, 0.3, 0]} /><Cy r={0.012} h={0.3} p={[-2.0, 0.97, 0.7]} m={M("#c82a2a", null, 0.4)} rot={[0, 0, 1.4]} s={6} />
    </group>
  );
};
export const JarPair: React.FC = () => (
  <group>
    <Bx g={[7, 0.14, 2.6]} p={[0, 0.85, 0]} m={M("#ffffff", stx("planks", 1.6, 0.5), 0.45)} /><Bx g={[7.1, 0.05, 2.7]} p={[0, 0.79, 0]} m={M("#4a2c14", null, 0.5)} />
    <group position={[-1.3, 0.92, 0]}>{Array.from({ length: 11 }, (_, i) => <mesh key={i} position={[Math.cos(i * 1.7) * 0.45, 0.05, Math.sin(i * 1.7) * 0.45]} rotation={[0.4 + i * 0.2, i * 1.3, 0.3]}><planeGeometry args={[0.32, 0.26]} /><meshStandardMaterial color="#cfe6ee" transparent opacity={0.6} roughness={0.08} metalness={0.2} side={THREE.DoubleSide} /></mesh>)}<SeedPile kind="wheat" n={520} spread={0.6} seed={5} /></group>
    <group position={[1.3, 0.92, 0]}><Cy r={0.5} h={0.95} p={[0, 0.48, 0]} m={M("#d8eef4", null, 0.06, undefined, 1, { transparent: true, opacity: 0.35 })} s={28} /><Cy r={0.52} h={0.14} p={[0, 1.0, 0]} m={M("#c8a050", null, 0.3, undefined, 1, { metalness: 0.7 })} s={28} /><SeedPile kind="wheat" n={620} spread={0.4} seed={6} /><mesh position={[0, 0.5, 0.505]}><planeGeometry args={[0.7, 0.3]} /><meshStandardMaterial map={labelTex("COPY")} roughness={0.6} /></mesh></group>
  </group>
);

/* ============================================================ flip counter with undistorted digits */
export const NumBoard: React.FC<{ value: number; digits?: number; p?: V3; s?: number }> = ({ value, digits = 1, p = [0, 0, 0], s = 1 }) => {
  const str = String(Math.max(0, Math.round(value))).padStart(digits, "0");
  return (
    <group position={p} scale={s}>
      <Bx g={[digits * 0.95 + 0.5, 1.6, 0.3]} p={[0, 0, 0]} m={M("#3a2a1a", stx("planks", 0.6, 0.3), 0.5)} />
      <Bx g={[digits * 0.95 + 0.3, 1.4, 0.1]} p={[0, 0, 0.16]} m={M("#c8a050", null, 0.3, undefined, 1, { metalness: 0.8 })} />
      {str.split("").map((d, i) => <group key={i} position={[(i - (digits - 1) / 2) * 0.95, 0, 0.23]}><mesh><planeGeometry args={[0.85, 1.15]} /><meshStandardMaterial map={sx3("dig" + d)} roughness={0.4} emissive="#ffffff" emissiveMap={sx3("dig" + d)} emissiveIntensity={0.7} /></mesh><Cy r={0.035} h={0.12} p={[-0.42, 0, 0.02]} m={M("#8a8a92", null, 0.3, undefined, 1, { metalness: 0.9 })} rot={[Math.PI / 2, 0, Math.PI / 2]} s={8} /><Cy r={0.035} h={0.12} p={[0.42, 0, 0.02]} m={M("#8a8a92", null, 0.3, undefined, 1, { metalness: 0.9 })} rot={[Math.PI / 2, 0, Math.PI / 2]} s={8} /></group>)}
    </group>
  );
};

/* ============================================================ a real globe (NASA texture) with the vault pin and glowing arcs from trouble spots */
const ll = (lat: number, lon: number, r: number) => { const phi = ((90 - lat) * Math.PI) / 180, th = ((lon + 180) * Math.PI) / 180; return new THREE.Vector3(-r * Math.sin(phi) * Math.cos(th), r * Math.cos(phi), r * Math.sin(phi) * Math.sin(th)); };
const Arc: React.FC<{ a: THREE.Vector3; b: THREE.Vector3; k: number; color: string }> = ({ a, b, k, color }) => {
  const geo = React.useMemo(() => { const pts: THREE.Vector3[] = []; const qa = a.clone().normalize(), qb = b.clone().normalize(); const ang = qa.angleTo(qb); for (let i = 0; i <= 40; i++) { const u = i / 40; const v = qa.clone().multiplyScalar(Math.sin((1 - u) * ang) / Math.sin(ang)).add(qb.clone().multiplyScalar(Math.sin(u * ang) / Math.sin(ang))); pts.push(v.normalize().multiplyScalar(3.04 + Math.sin(u * Math.PI) * 0.55)); } return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.028, 8); }, [a, b]);
  const total = (geo.index?.count ?? 0); geo.setDrawRange(0, Math.floor(total * Math.min(1, Math.max(0, k))));
  return <mesh geometry={geo}><meshStandardMaterial color={color} emissive={color} emissiveIntensity={1.4} roughness={0.3} /></mesh>;
};
let EARTH: { earth: THREE.Texture; nrm: THREE.Texture; clouds: THREE.Texture } | null = null;
/** preload the globe textures before the first frame (called from the asset loader, so the globe is never black) */
export const loadEarth = async () => { if (EARTH) return; const l = new THREE.TextureLoader(); const [earth, nrm, clouds] = await Promise.all([l.loadAsync(staticFile("svalbard-vault/earth.jpg")), l.loadAsync(staticFile("svalbard-vault/earth_normal.jpg")), l.loadAsync(staticFile("svalbard-vault/earth_clouds.png"))]); earth.colorSpace = THREE.SRGBColorSpace; earth.anisotropy = 8; EARTH = { earth, nrm, clouds }; };
export const Globe: React.FC<{ t: number; arcs?: number; labelK?: number }> = ({ t, arcs = 0 }) => {
  const earth = EARTH!.earth; const nrm = EARTH!.nrm; const clouds = EARTH!.clouds;
  const pin = ll(78.2, 15.6, 3); const spots = [{ p: ll(30.4, 70.0, 3), c: "#4ab0ff", icon: "iconFlood" }, { p: ll(38.0, 24.0, 3), c: "#ff8a2a", icon: "iconFire" }, { p: ll(36.2, 37.2, 3), c: "#ff4a3a", icon: "iconWar" }];
  const q = React.useMemo(() => new THREE.Quaternion().setFromUnitVectors(pin.clone().normalize(), new THREE.Vector3(0.08, 0.5, 1).normalize()), []);
  const pulse = 1 + 0.25 * Math.sin(t * 4);
  return (
    <group>
      {Array.from({ length: 420 }, (_, i) => { const a = (i * 2.399) % 6.283, b = Math.acos(1 - 2 * ((i * 0.618) % 1)); const r = 36 + (i % 5) * 3; return <mesh key={i} position={[r * Math.sin(b) * Math.cos(a), r * Math.cos(b) * 0.7, -Math.abs(r * Math.sin(b) * Math.sin(a)) - 8]}><sphereGeometry args={[0.06 + (i % 4) * 0.03, 5, 4]} /><meshBasicMaterial color="#e8f0ff" /></mesh>; })}
      <group quaternion={q} rotation-y={0}>
        <mesh castShadow><sphereGeometry args={[3, 96, 64]} /><meshStandardMaterial map={earth} normalMap={nrm} normalScale={new THREE.Vector2(1.2, 1.2)} roughness={0.75} metalness={0.05} /></mesh>
        <mesh scale={1.012} rotation={[0, t * 0.01, 0]}><sphereGeometry args={[3, 64, 48]} /><meshStandardMaterial map={clouds} transparent opacity={0.55} depthWrite={false} roughness={1} /></mesh>
        <mesh scale={1.06}><sphereGeometry args={[3, 48, 32]} /><meshBasicMaterial color="#4a9aff" transparent opacity={0.16} side={THREE.BackSide} blending={THREE.AdditiveBlending} depthWrite={false} /></mesh>
        {/* the vault pin: beam, pulsing rings and a gold marker */}
        <group position={pin.clone().multiplyScalar(1.0)} quaternion={new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), pin.clone().normalize())}>
          <mesh position={[0, 0.5, 0]}><cylinderGeometry args={[0.012, 0.05, 1.0, 10]} /><meshBasicMaterial color="#ffe9a0" transparent opacity={0.85} /></mesh>
          <Sp r={0.1} p={[0, 1.02, 0]} m={M("#fff0c0", null, 0.3, "#ffd36a", 3)} />
          <mesh rotation={[Math.PI / 2, 0, 0]} scale={pulse}><torusGeometry args={[0.2, 0.012, 8, 40]} /><meshBasicMaterial color="#ffe08a" transparent opacity={0.8} /></mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]} scale={pulse * 1.7}><torusGeometry args={[0.2, 0.008, 8, 40]} /><meshBasicMaterial color="#ffe08a" transparent opacity={0.4} /></mesh>
          <Glow p={[0, 1.0, 0]} s={1.8} c="#ffd890" o={0.8} />
        </group>
        {spots.map((sp, i) => <group key={i}><Arc a={sp.p} b={pin} k={arcs * 3 - i * 0.9} color={sp.c} /><sprite position={sp.p.clone().normalize().multiplyScalar(3.35)} scale={[0.95, 0.95, 1]}><spriteMaterial map={sx3(sp.icon)} /></sprite><mesh position={sp.p.clone().multiplyScalar(1.006)} quaternion={new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), sp.p.clone().normalize())}><circleGeometry args={[0.1, 20]} /><meshBasicMaterial color={sp.c} /></mesh></group>)}
      </group>
      <directionalLight color="#fff4e0" intensity={2.6} position={[-6, 6, 9]} /><hemisphereLight args={["#5a78c8", "#0a0e22", 0.9]} />
    </group>
  );
};
export const labelFor = labelTex;
void T;
