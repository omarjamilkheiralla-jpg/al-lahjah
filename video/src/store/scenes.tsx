import * as THREE from "three";
import React from "react";
import { Bx, Cy, Sp, Glow, M, memo, rnd, Sky } from "../eiffel/kit";
import { tx } from "../eiffel/tex";
import { wt, sm, clamp } from "./timeline";

/** First-person from a car dashboard waiting at red lights; they turn green and nobody notices */
const Light: React.FC<{ p: [number, number, number]; green: number }> = ({ p, green }) => (
  <group position={p}>
    <Cy r={0.12} h={7} p={[0, -3.5, 0]} m={M("#2a2a30", null, 0.5)} s={8} />
    <Bx g={[0.8, 2.2, 0.6]} p={[0, 0, 0]} m={M("#1a1a1e", null, 0.5)} />
    <Sp r={0.28} p={[0, 0.65, 0.34]} m={M(green < 0.5 ? "#ff3a30" : "#3a1010", null, 0.2, green < 0.5 ? "#ff2a20" : "#000", green < 0.5 ? 2.4 : 0)} />
    <Sp r={0.28} p={[0, 0, 0.34]} m={M("#4a3a10", null, 0.3)} />
    <Sp r={0.28} p={[0, -0.65, 0.34]} m={M(green >= 0.5 ? "#40ff70" : "#103a18", null, 0.2, green >= 0.5 ? "#30ff60" : "#000", green >= 0.5 ? 2.4 : 0)} />
    <Glow p={[0, green < 0.5 ? 0.65 : -0.65, 0.5]} s={3.6} c={green < 0.5 ? "#ff3a30" : "#40ff70"} o={0.85} />
  </group>
);
export const RedLights: React.FC<{ t: number }> = ({ t }) => {
  const tg = wt(10, 10); const g = t > tg ? 1 : 0;
  const bld = React.useMemo(() => { const r = rnd(4); return Array.from({ length: 16 }, (_, i) => ({ x: (i % 2 ? 1 : -1) * (9 + r() * 3), z: -6 - Math.floor(i / 2) * 11, h: 8 + r() * 10 })); }, []);
  return (
    <group>
      <Sky p={[0, 0, 0]} r={200} />
      <fog attach="fog" args={["#caa890", 30, 150]} /><color attach="background" args={["#caa890"]} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -60]}><planeGeometry args={[14, 200]} /><meshStandardMaterial color="#3a3a42" roughness={0.9} /></mesh>
      {Array.from({ length: 12 }, (_, i) => <Bx key={i} g={[0.25, 0.02, 3]} p={[0, 0.02, -4 - i * 9]} m={M("#f2f2e8", null, 0.7)} cast={false} />)}
      {bld.map((b, i) => <mesh key={i} position={[b.x, b.h / 2, b.z]}><boxGeometry args={[8, b.h, 8]} /><meshStandardMaterial map={tx(["facade", "facade2", "facade3"][i % 3])} roughness={0.9} emissive="#ffd8a0" emissiveMap={tx(["facade", "facade2", "facade3"][i % 3])} emissiveIntensity={0.3} /></mesh>)}
      {[-10, -26, -44].map((z, i) => <Light key={z} p={[3.2 - i * 0.2, 6.2, z]} green={g} />)}
      {/* cars ahead with tail lights */}
      {[[-3, -7], [3, -12]].map(([x, z], i) => <group key={i} position={[x, 0, z]}><Bx g={[1.8, 0.8, 4]} p={[0, 0.7, 0]} m={M(i ? "#3a6ab0" : "#c0453a", null, 0.4)} /><Bx g={[1.5, 0.6, 2]} p={[0, 1.3, 0.2]} m={M("#a0b4c8", null, 0.2)} />{[-0.6, 0.6].map((tx2) => <Glow key={tx2} p={[tx2, 0.75, 2.05]} s={1.4} c="#ff3030" o={g ? 0.2 : 0.9} />)}</group>)}
      {/* dashboard, wheel, hands, mirror */}
      <Bx g={[4.2, 0.8, 1.6]} p={[0, 0.2, 0.6]} m={M("#1c1a22", null, 0.5)} />
      <mesh position={[0, 0.75, 0.3]} rotation={[-1.0, 0, 0]}><torusGeometry args={[0.62, 0.075, 10, 36]} /><meshStandardMaterial color="#0e0e12" roughness={0.45} /></mesh>
      {[-0.52, 0.52].map((x) => <Sp key={x} r={0.12} p={[x, 0.86, 0.12]} m={M("#f0c8a0", null, 0.7)} sc={[1.1, 0.8, 1]} />)}
      <Bx g={[0.22, 3.6, 0.3]} p={[-1.55, 1.9, -0.7]} m={M("#14121a", null, 0.5)} r={[0, 0, 0.12]} /><Bx g={[0.22, 3.6, 0.3]} p={[1.55, 1.9, -0.7]} m={M("#14121a", null, 0.5)} r={[0, 0, -0.12]} />
      <Bx g={[3.8, 0.2, 0.3]} p={[0, 3.7, -0.7]} m={M("#14121a", null, 0.5)} />
      <Bx g={[0.7, 0.22, 0.1]} p={[0, 3.3, -0.55]} m={M("#0e0e12", null, 0.2)} />
      {Math.floor(t * 2.5) % 2 === 0 ? <Glow p={[-0.55, 0.62, 0.55]} s={0.5} c="#40ff70" o={0.9} /> : null}
      <hemisphereLight args={["#ffe2c0", "#6a5a50", 1.1]} /><directionalLight color="#ffc890" intensity={1.6} position={[-10, 14, -20]} />
    </group>
  );
};
