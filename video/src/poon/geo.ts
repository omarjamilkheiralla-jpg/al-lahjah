import * as THREE from "three";
import { staticFile } from "remotion";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { mergeGeometries, mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
export type V3 = [number, number, number];
export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
export const rnd = (seed: number) => { let a = (seed * 2654435761) >>> 0; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const ss = (a: number, b: number, x: number) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };

/* ---------- ink outline (inverted hull, width steady on screen) ---------- */
export const INK = "#1d1418";
const inkCache: Record<string, THREE.ShaderMaterial> = {};
export const inkMat = (w = 1, c = INK) => (inkCache[w + c] ??= new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { uW: { value: w }, uC: { value: new THREE.Color(c) } },
  vertexShader: `uniform float uW; varying float vZ; void main(){ vec4 mv=modelViewMatrix*vec4(position,1.); vec3 n=normalMatrix*normal; n/=max(length(n),1e-5); float d=-mv.z; mv.xyz+=n*uW*(.0042+.0022*min(d,9.)); vZ=d; gl_Position=projectionMatrix*mv; }`,
  fragmentShader: `uniform vec3 uC; void main(){ gl_FragColor=vec4(uC,1.); }` }));
/** hard-edged shapes need one shared normal per corner, or the outline splits open at the edges */
const hull = (geo: THREE.BufferGeometry) => { if (geo.userData.k || geo.userData.live) return geo; if (geo.userData.hull) return geo.userData.hull as THREE.BufferGeometry; const g = new THREE.BufferGeometry(); g.setAttribute("position", (geo.attributes.position as THREE.BufferAttribute).clone()); if (geo.index) g.setIndex(geo.index.clone()); const m = mergeVertices(g, 1e-4); m.computeVertexNormals(); geo.userData.hull = m; return m; };
export const inked = (geo: THREE.BufferGeometry, mat: THREE.Material | THREE.Material[], w = 1) => { const g = new THREE.Group(); const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; g.add(m); if (w > 0) { const o = new THREE.Mesh(hull(geo), inkMat(w)); g.add(o); } return g; };

/* ---------- toon material: soft stepped light, warm terminator, coloured rim ---------- */
const ramp = (() => { let t: THREE.DataTexture | null = null; return () => { if (t) return t; const n = 64; const d = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { const x = i / (n - 1); const v = 0.10 + 0.42 * ss(0.46, 0.58, x) + 0.48 * ss(0.66, 0.84, x); const c = Math.round(v * 255); d.set([c, c, c, 255], i * 4); } t = new THREE.DataTexture(d, n, 1); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; }; })();
export const RIM = { c: new THREE.Color("#ffd9a0"), k: { value: 0.6 }, dir: { value: new THREE.Vector3(0, 0, -1) } };
export const toon = (o: THREE.MeshToonMaterialParameters & { rim?: number; edge?: string } = {}) => {
  const { rim = 1, edge = "#7a3f34", ...rest } = o; const m = new THREE.MeshToonMaterial({ gradientMap: ramp(), ...rest });
  m.onBeforeCompile = (s) => { s.uniforms.uRimC = { value: RIM.c }; s.uniforms.uRimK = RIM.k; s.uniforms.uRimD = RIM.dir; s.uniforms.uEdge = { value: new THREE.Color(edge) };
    s.fragmentShader = s.fragmentShader.replace("void main() {", "uniform vec3 uRimC,uRimD,uEdge; uniform float uRimK;\nvoid main() {").replace("#include <opaque_fragment>", `{ vec3 vd=normalize(vViewPosition); float nv=clamp(dot(normalize(normal),vd),0.,1.); float e=pow(max(1.-nv,1e-4),2.2); outgoingLight*=mix(vec3(1.),uEdge*1.6,e*.55); vec3 rd=normalize((viewMatrix*vec4(uRimD,0.)).xyz); float rl=smoothstep(.62,.80,1.-nv)*smoothstep(-.15,.55,dot(normalize(normal),rd)); outgoingLight+=uRimC*uRimK*rl*${rim.toFixed(2)}*(.35+diffuseColor.rgb); }\n#include <opaque_fragment>`); };
  m.customProgramCacheKey = () => "toon" + rim; return m;
};

/* ---------- textures ---------- */
const TX: Record<string, THREE.Texture> = {}; const PH: Record<string, THREE.Group> = {};
export const loadTex = (ids: string[]) => Promise.all(ids.flatMap((id) => (["diff", "nor", "rough"] as const).map(async (k) => { const key = `${id}_${k}`; if (TX[key]) return; const t = await new THREE.TextureLoader().loadAsync(staticFile(`ph_tex/${id}/${id}_${k}_1k.jpg`)); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (k === "diff") t.colorSpace = THREE.SRGBColorSpace; TX[key] = t; })));
export const loadProps = (ids: string[]) => Promise.all(ids.map(async (id) => { if (!PH[id]) PH[id] = (await new GLTFLoader().loadAsync(staticFile(`ph_models/${id}/${id}_1k.gltf`))).scene; }));
export const pbr = (id: string, rx = 1, ry = 1, o: THREE.MeshStandardMaterialParameters = {}) => { const c = (k: string) => { const t = TX[`${id}_${k}`].clone(); t.repeat.set(rx, ry); t.needsUpdate = true; return t; }; return new THREE.MeshStandardMaterial({ map: c("diff"), normalMap: c("nor"), roughnessMap: c("rough"), ...o }); };
export const prop = (id: string, h: number, only?: number) => { const c = PH[id].clone(true); if (only !== undefined) { const ms: THREE.Object3D[] = []; c.traverse((o) => { if ((o as THREE.Mesh).isMesh) ms.push(o); }); ms.forEach((m, i) => { if (i !== only) m.visible = false; }); const k = ms[only]; if (k) { const g = new THREE.Group(); k.position.set(0, 0, 0); g.add(k); return fit(g, h); } } return fit(c, h); };
const fit = (c: THREE.Object3D, h: number) => { c.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) m.castShadow = m.receiveShadow = true; }); const b = new THREE.Box3().setFromObject(c); const k = h / (b.max.y - b.min.y); c.scale.multiplyScalar(k); const b2 = new THREE.Box3().setFromObject(c); c.position.x -= (b2.min.x + b2.max.x) / 2; c.position.y -= b2.min.y; c.position.z -= (b2.min.z + b2.max.z) / 2; const g = new THREE.Group(); g.add(c); return g; };
export const paint = (w: number, h: number, f: (g: CanvasRenderingContext2D, w: number, h: number) => void) => { const c = document.createElement("canvas"); c.width = w; c.height = h; f(c.getContext("2d")!, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
/** woven cloth with stains, seams and wear */
export const cloth = (base: string, o: { seed?: number; weave?: number; stain?: string; patches?: number; stripe?: string; seams?: boolean; dirt?: number } = {}) => paint(1024, 1024, (g, w, h) => {
  const r = rnd(o.seed ?? 1); g.fillStyle = base; g.fillRect(0, 0, w, h); const st = o.weave ?? 6;
  if (o.stripe) { g.fillStyle = o.stripe; for (let x = 0; x < w; x += 128) g.fillRect(x, 0, 52, h); }
  for (let y = 0; y < h; y += st) for (let x = 0; x < w; x += st) { const k = ((x / st + y / st) & 1) ? 1 : -1; const v = k * 0.05 + (r() - 0.5) * 0.10; g.fillStyle = v > 0 ? `rgba(255,250,235,${v})` : `rgba(40,20,10,${-v * 1.3})`; g.fillRect(x, y, st, st); }
  for (let i = 0; i < 26 * (o.dirt ?? 1); i++) { const x = r() * w, y = r() * h, R = 30 + r() * 170; const gr = g.createRadialGradient(x, y, 0, x, y, R); const c = o.stain ?? "90,60,40"; gr.addColorStop(0, `rgba(${c},${0.05 + r() * 0.13})`); gr.addColorStop(0.8, `rgba(${c},${0.02 + r() * 0.08})`); gr.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gr; g.fillRect(x - R, y - R, R * 2, R * 2); }
  for (let i = 0; i < (o.patches ?? 0); i++) { const x = 80 + r() * (w - 300), y = 80 + r() * (h - 300), a = 90 + r() * 110, b = 80 + r() * 100; g.save(); g.translate(x, y); g.rotate((r() - 0.5) * 0.5); g.fillStyle = ["rgba(150,120,80,.55)", "rgba(110,120,120,.5)", "rgba(190,170,130,.6)"][i % 3]; g.fillRect(0, 0, a, b); g.strokeStyle = "rgba(50,30,20,.75)"; g.lineWidth = 4; g.setLineDash([12, 9]); g.strokeRect(6, 6, a - 12, b - 12); g.restore(); }
  if (o.seams) { g.strokeStyle = "rgba(60,40,25,.5)"; g.lineWidth = 4; for (const x of [w * 0.33, w * 0.67]) { g.setLineDash([]); g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); g.setLineDash([10, 8]); g.beginPath(); g.moveTo(x + 12, 0); g.lineTo(x + 12, h); g.stroke(); } }
});

/* ---------- geometry helpers ---------- */
/** a tube along points with a varying radius; can be rebuilt every frame */
export const tubeGeo = (pts: THREE.Vector3[], rad: (u: number) => number, seg = 18, ring = 12, flat = 1, geo?: THREE.BufferGeometry) => {
  const cv = new THREE.CatmullRomCurve3(pts, false, "centripetal"); const N = (seg + 1) * (ring + 1); const g = geo ?? new THREE.BufferGeometry(); const pos = new Float32Array((N + 2) * 3), nor = new Float32Array((N + 2) * 3), uv = new Float32Array((N + 2) * 2);
  const T = cv.getTangent(0).normalize(); let n = Math.abs(T.y) < 0.9 ? V(0, 1, 0) : V(1, 0, 0); n = n.sub(T.clone().multiplyScalar(n.dot(T))).normalize(); let k = 0;
  for (let i = 0; i <= seg; i++) { const u = i / seg; const p = cv.getPoint(u); const t = cv.getTangent(u).normalize(); n.sub(t.clone().multiplyScalar(n.dot(t))); if (n.lengthSq() < 1e-8) n.set(Math.abs(t.y) < 0.9 ? 0 : 1, Math.abs(t.y) < 0.9 ? 1 : 0, 0).sub(t.clone().multiplyScalar(Math.abs(t.y) < 0.9 ? t.y : t.x)); n.normalize(); const b = new THREE.Vector3().crossVectors(t, n); const r = rad(u);
    for (let j = 0; j <= ring; j++) { const a = (j / ring) * Math.PI * 2; const c = Math.cos(a), s = Math.sin(a) * flat; const d = n.clone().multiplyScalar(c).add(b.clone().multiplyScalar(s)); pos.set([p.x + d.x * r, p.y + d.y * r, p.z + d.z * r], k * 3); const nn = n.clone().multiplyScalar(c).add(b.clone().multiplyScalar(Math.sin(a) / flat)).normalize(); nor.set([nn.x, nn.y, nn.z], k * 3); uv.set([j / ring, u], k * 2); k++; } }
  const e0 = cv.getPoint(0), e1 = cv.getPoint(1), t0 = cv.getTangent(0), t1 = cv.getTangent(1); pos.set([e0.x, e0.y, e0.z], k * 3); nor.set([-t0.x, -t0.y, -t0.z], k * 3); pos.set([e1.x, e1.y, e1.z], (k + 1) * 3); nor.set([t1.x, t1.y, t1.z], (k + 1) * 3);
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.BufferAttribute(nor, 3)); g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  if (!g.index || g.userData.k !== seg * 100 + ring) { g.userData.k = seg * 100 + ring; const idx: number[] = []; const R = ring + 1; for (let i = 0; i < seg; i++) for (let j = 0; j < ring; j++) { const a = i * R + j, b = a + R; idx.push(a, a + 1, b, a + 1, b + 1, b); } for (let j = 0; j < ring; j++) { idx.push(k, j + 1, j); idx.push(k + 1, seg * R + j, seg * R + j + 1); } g.setIndex(idx); }
  g.computeBoundingSphere(); return g;
};
/** loft: ellipse-ish sections along z. pow < 1 = boxier. top/bottom radius can differ */
export type Sec = { z: number; y?: number; rx: number; top: number; bot: number; pow?: number; x?: number };
export const loft = (secs: Sec[], ring = 28, colour?: (a: number, u: number, s: Sec) => THREE.Color, open = false) => {
  const pos: number[] = [], idx: number[] = [], col: number[] = [], uv: number[] = []; const R = ring + 1;
  secs.forEach((s, i) => { for (let j = 0; j <= ring; j++) { const a = (j / ring) * Math.PI * 2; const c = Math.cos(a), n = Math.sin(a); const p = s.pow ?? 1; const cx = Math.sign(c) * Math.pow(Math.abs(c), p), sy = Math.sign(n) * Math.pow(Math.abs(n), p); pos.push((s.x ?? 0) + cx * s.rx, (s.y ?? 0) + sy * (n > 0 ? s.top : s.bot), s.z); uv.push(j / ring, i / (secs.length - 1)); if (colour) { const k = colour(a, i / (secs.length - 1), s); col.push(k.r, k.g, k.b); } } });
  for (let i = 0; i < secs.length - 1; i++) for (let j = open ? ring / 2 : 0; j < ring; j++) { const a = i * R + j, b = a + R; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); if (colour) g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  const nn = g.attributes.normal as THREE.BufferAttribute; for (let i = 0; i < secs.length; i++) { const a = i * R, b = a + ring; const x = nn.getX(a) + nn.getX(b), y = nn.getY(a) + nn.getY(b), z = nn.getZ(a) + nn.getZ(b); const l = Math.hypot(x, y, z) || 1; nn.setXYZ(a, x / l, y / l, z / l); nn.setXYZ(b, x / l, y / l, z / l); } return g;
};
export const at = (g: THREE.BufferGeometry, p: V3 = [0, 0, 0], r: V3 = [0, 0, 0], s: V3 = [1, 1, 1]) => { g.applyMatrix4(new THREE.Matrix4().compose(V(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), V(...s))); return g; };
export const merge = (l: THREE.BufferGeometry[]) => { const names = ["position", "normal", "uv"]; const c = l.map((g) => { const q = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(q.attributes)) if (!names.includes(k)) q.deleteAttribute(k); return q; }); return mergeGeometries(c, false)!; };
