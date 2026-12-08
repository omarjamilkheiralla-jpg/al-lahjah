import * as THREE from "three";
import React from "react";
import { sx5 } from "./tx5";
import type { V3 } from "../eiffel/kit";

/** a majestic night sky: equirect milky way + galaxies + nebulae, a ringed gas giant and a cratered moon, all unlit and fog-free */
export const Cosmos: React.FC<{ r?: number; planets?: boolean; rot?: number; giant?: V3; moon?: V3; giantR?: number; moonR?: number; sphere?: boolean }> = ({ r = 300, planets = true, rot = 0.6, giant = [-0.3 * 300, 0.32 * 300, -0.9 * 300], moon = [0.35 * 300, -0.12 * 300, -0.9 * 300], giantR = 26, moonR = 9, sphere = true }) => (
  <group>
    {sphere ? <mesh rotation={[0, rot, 0]}><sphereGeometry args={[r, 48, 28]} /><meshBasicMaterial map={sx5("cosmos")} side={THREE.BackSide} fog={false} depthWrite={false} /></mesh> : null}
    {planets ? <>
      <group position={giant} rotation={[0.25, 0, -0.3]}>
        <mesh><sphereGeometry args={[giantR, 48, 32]} /><meshBasicMaterial map={sx5("planetBands")} fog={false} /></mesh>
        <mesh scale={1.0}><sphereGeometry args={[giantR * 1.02, 48, 32]} /><meshBasicMaterial color="#000010" transparent opacity={0.0} fog={false} /></mesh>
        {/* night side shade + soft atmosphere */}
        <mesh rotation={[0, 0.9, 0]}><sphereGeometry args={[giantR * 1.01, 48, 32, 0, Math.PI * 1.1]} /><meshBasicMaterial color="#05061a" transparent opacity={0.72} fog={false} side={THREE.FrontSide} /></mesh>
        <mesh scale={1.12}><sphereGeometry args={[giantR, 32, 24]} /><meshBasicMaterial color="#ffcf90" transparent opacity={0.16} side={THREE.BackSide} blending={THREE.AdditiveBlending} depthWrite={false} fog={false} /></mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]}><ringGeometry args={[giantR * 1.35, giantR * 2.3, 96, 1]} /><meshBasicMaterial map={sx5("planetRing")} transparent side={THREE.DoubleSide} depthWrite={false} fog={false} /></mesh>
      </group>
      <group position={moon}>
        <mesh><sphereGeometry args={[moonR, 40, 28]} /><meshBasicMaterial map={sx5("moonRock")} fog={false} /></mesh>
        <mesh rotation={[0, 0.4, 0]}><sphereGeometry args={[moonR * 1.01, 40, 28, 0, Math.PI * 0.95]} /><meshBasicMaterial color="#03040e" transparent opacity={0.7} fog={false} /></mesh>
        <mesh scale={1.1}><sphereGeometry args={[moonR, 24, 18]} /><meshBasicMaterial color="#cfe0ff" transparent opacity={0.12} side={THREE.BackSide} blending={THREE.AdditiveBlending} depthWrite={false} fog={false} /></mesh>
      </group>
    </> : null}
  </group>
);
