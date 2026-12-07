import * as THREE from "three";
import { FBXLoader } from "three/examples/jsm/loaders/FBXLoader.js";
import { staticFile } from "remotion";
import { memo } from "../eiffel/kit";

/** Real 3D nature models: Quaternius "Ultimate Stylized Nature" (CC0, public domain). Files live in public/models. */
export const NAMES = ["MapleTree_1", "MapleTree_2", "MapleTree_3", "BirchTree_1", "BirchTree_2", "NormalTree_1", "NormalTree_2", "NormalTree_3", "PineTree_1", "PineTree_2", "PineTree_3", "Bush_Flowers", "Bush_Large", "Flower_3_Clump", "Flower_4_Clump", "Grass_Large", "Rock_1", "Rock_2", "Rock_3", "HighSpeed_Front", "HighSpeed_Wagon"];
const TEX = ["MapleTree_Bark.jpg", "MapleTree_Leaves.png", "BirchTree_Bark.jpg", "BirchTree_Leaves.png", "Leaves_BW.png", "MapleTree_Leaves_BW.png", "PineTree_Bark.jpg", "PineTree_Leaves.png", "Bush_Leaves.png", "Flowers.png", "Grass.png", "Rocks.jpg"];
const cache: Record<string, THREE.Group> = {}; const tex: Record<string, THREE.Texture> = {};
let ready: Promise<void> | null = null;
export const loadModels = (): Promise<void> => (ready ??= (async () => {
  const L = new FBXLoader(); const T = new THREE.TextureLoader();
  await Promise.all([
    ...NAMES.map(async (n) => { try { cache[n] = await L.loadAsync(staticFile(`models/${n}.fbx`)); } catch (e) { console.error("model", n, e); } }),
    ...TEX.map(async (n) => { try { const t = await T.loadAsync(staticFile(`models/${n}`)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; tex[n] = t; } catch (e) { console.error("tex", n, e); } }),
  ]);
})());
export type Kind = "bark" | "leaf" | "rock" | "flower" | "grass";
export type Part = { geo: THREE.BufferGeometry; kinds: Kind[] };
const kindOf = (matName: string, species: string): Kind => { const m = matName.toLowerCase(); if (species.startsWith("Rock")) return "rock"; if (species.startsWith("Grass")) return "grass"; if (m.includes("flower") || m.includes("petal")) return "flower"; if (m.includes("leaf") || m.includes("leaves")) return "leaf"; return species.startsWith("Bush") || species.startsWith("Flower") ? "leaf" : "bark"; };
/** baked geometry of a model, scaled to `height` metres, feet on y=0, centred on x/z */
export const bake = (name: string, height: number): Part[] => memo(`bake${name}${height}`, () => {
  const g = cache[name]; if (!g) return [];
  g.updateMatrixWorld(true); const box = new THREE.Box3().setFromObject(g); const s = height / Math.max(0.001, box.max.y - box.min.y); const cx = (box.min.x + box.max.x) / 2, cz = (box.min.z + box.max.z) / 2;
  const out: Part[] = [];
  g.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; const geo = m.geometry.clone(); geo.applyMatrix4(m.matrixWorld); geo.translate(-cx, -box.min.y, -cz); geo.scale(s, s, s); geo.computeVertexNormals(); const mats = Array.isArray(m.material) ? m.material : [m.material]; out.push({ geo, kinds: mats.map((x) => kindOf(x.name, name)) }); });
  return out;
});
export const getModel = (n: string) => cache[n];
export const texOf = (n: string) => tex[n];
