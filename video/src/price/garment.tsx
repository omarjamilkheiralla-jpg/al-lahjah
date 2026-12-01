import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { memo } from "../eiffel/kit";
import { knitTex } from "./tex";

/** A smooth sweater (rounded body tapered at the shoulders, capsule sleeves, rolled collar, wire hanger) whose material flows: a vertex-shader sway
 *  that is strongest at the hem and sleeves and grows when the camera is close. One shared material per colour; uniforms are updated every frame. */
const ni = (g: THREE.BufferGeometry) => (g.index ? g.toNonIndexed() : g);
export const sweaterGeo = () => memo("sweaterGeo2", () => {
  const body = new RoundedBoxGeometry(0.6, 0.82, 0.17, 8, 0.075); const pos = body.attributes.position;
  for (let i = 0; i < pos.count; i++) { const y = pos.getY(i), x = pos.getX(i), z = pos.getZ(i); const v = (y + 0.41) / 0.82; const k = 0.8 + 0.26 * (1 - v) ** 0.7; pos.setXYZ(i, x * k, y, z * (0.78 + 0.22 * (1 - v))); }
  body.translate(0, -0.55, 0); body.computeVertexNormals();
  const sl = (sd: number) => { const c = new THREE.CapsuleGeometry(0.078, 0.46, 6, 12); c.rotateZ(sd * 0.38); c.translate(sd * 0.36, -0.42, 0); return c; };
  const collar = new THREE.TorusGeometry(0.1, 0.034, 8, 18); collar.rotateX(Math.PI / 2 - 0.25); collar.translate(0, -0.15, 0.02);
  const g = mergeGeometries([body, sl(-1), sl(1), collar].map(ni))!; g.computeBoundingSphere(); return g;
});
export const knitMat = (c: string, c2: string) => memo(`knitM${c}${c2}`, () => {
  const m = new THREE.MeshStandardMaterial({ map: knitTex(c, c2), roughness: 0.95 });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uT = { value: 0 }; sh.uniforms.uCam = { value: new THREE.Vector3(0, 5, 20) }; (m.userData as any).sh = sh;
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nuniform float uT; uniform vec3 uCam;").replace("#include <begin_vertex>", `#include <begin_vertex>
      vec4 wpS = modelMatrix * vec4(0.0, 0.0, 0.0, 1.0);
      float ph = wpS.x * 1.7 + wpS.z * 0.9;
      float dC = distance(uCam, wpS.xyz);
      float amp = 0.010 + 0.05 * (1.0 - smoothstep(0.6, 6.0, dC));
      float hemF = clamp((-position.y - 0.12) / 0.8, 0.0, 1.0);
      float slvF = smoothstep(0.2, 0.42, abs(position.x));
      transformed.x += sin(uT * 2.5 + ph + position.y * 5.0) * amp * (0.3 + hemF) * (1.0 + slvF);
      transformed.z += cos(uT * 2.0 + ph * 1.3 + position.y * 4.0 + position.x * 3.0) * amp * 0.9 * (0.2 + hemF);
      transformed.y += sin(uT * 3.0 + ph + position.x * 8.0) * amp * 0.3 * slvF;`);
  };
  return m;
});
export const feed = (m: THREE.MeshStandardMaterial, t: number, cam: [number, number, number]) => { const sh = (m.userData as any).sh; if (sh) { sh.uniforms.uT.value = t; sh.uniforms.uCam.value.set(cam[0], cam[1], cam[2]); } };
export const rbox = (w: number, h: number, d: number, r = 0.05) => memo(`rb${w},${h},${d},${r}`, () => new RoundedBoxGeometry(w, h, d, 5, r));
