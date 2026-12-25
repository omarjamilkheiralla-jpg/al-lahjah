import * as THREE from "three";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, useDelayRender, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useFrame, useThree } from "@react-three/fiber";
import { BloomEffect, BrightnessContrastEffect, DepthOfFieldEffect, Effect, EffectComposer, EffectPass, HueSaturationEffect, NoiseEffect, BlendFunction, RenderPass, ToneMappingEffect, ToneMappingMode, VignetteEffect } from "postprocessing";
import { loadFonts } from "../full/fonts";
import { sfx } from "../sfx";
import { RIM, clamp, loadProps, loadTex, ss } from "./geo";
import { PROPS, TEX } from "./props";
import { Sea } from "./sea";
import { SHOTS } from "./film";
import type { Ctx } from "./shots";
import timing from "./timing.json";

/** one broken pixel (NaN / infinity) would be spread over the whole picture by the glow. Windows (HLSL) removes isnan(), so the raw bits are tested; a bad pixel takes a good neighbour's colour. */
class Clean extends Effect { constructor() { super("Clean", `bool bad(vec3 c){ uvec3 b=floatBitsToUint(c)&uvec3(0x7f800000u); return b.r==0x7f800000u||b.g==0x7f800000u||b.b==0x7f800000u; }
  void mainImage(const in vec4 i, const in vec2 uv, out vec4 o){ vec3 c=i.rgb; if(bad(c)){ c=vec3(0.); for(int k=1;k<4;k++){ vec2 s=texelSize*float(k); vec3 q=texture2D(inputBuffer,uv+vec2(s.x,0.)).rgb; if(!bad(q)){ c=q; break; } q=texture2D(inputBuffer,uv-vec2(s.x,0.)).rgb; if(!bad(q)){ c=q; break; } q=texture2D(inputBuffer,uv+vec2(0.,s.y)).rgb; if(!bad(q)){ c=q; break; } q=texture2D(inputBuffer,uv-vec2(0.,s.y)).rgb; if(!bad(q)){ c=q; break; } } } o=vec4(clamp(c,0.,40.),1.); }`, { blendFunction: BlendFunction.SRC }); } }
export const FPS = 30; export const POON_TOTAL = (timing as any).total as number;
type W = { w: string; t0: number; t1: number }; const SENT = (timing as any).sentences as { text: string; start: number; end: number; words: W[] }[]; const S = (i: number) => SENT[i].start;
const word = (s: number, w: string, nth = 0) => { const l = SENT[s].words.filter((x) => x.w === w || x.w.replace(/[.,]/g, "") === w); if (!l[nth]) throw new Error(`no word "${w}" in sentence ${s}`); return l[nth].t0; };

/* ---------- timeline: a new place on the breath before each sentence ---------- */
type Tr = "wave" | "cut"; const G = 0.22;
export const LINE: { id: string; at: number; tr: Tr }[] = [
  { id: "wide", at: 0, tr: "cut" }, { id: "serve", at: S(1) - G - 0.15, tr: "wave" }, { id: "sink", at: S(2) - G, tr: "cut" }, { id: "board", at: S(3) - G, tr: "cut" }, { id: "pass", at: S(4) - G, tr: "wave" }, { id: "craft", at: S(5) - G, tr: "wave" }, { id: "feast", at: S(7) - G, tr: "cut" },
  { id: "shark", at: word(7, "and") - 0.12, tr: "wave" }, { id: "storm", at: S(8) - G, tr: "wave" }, { id: "plane", at: S(9) - G - 0.1, tr: "wave" }, { id: "moon", at: S(10) - G - 0.1, tr: "wave" }, { id: "rescue", at: S(11) - G, tr: "wave" }, { id: "aboard", at: S(12) - G, tr: "wave" }, { id: "end", at: S(13) - G, tr: "wave" }, { id: "back", at: S(15) - G - 0.1, tr: "wave" }];
export const shotAt = (t: number) => { let k = 0; LINE.forEach((l, i) => { if (t >= l.at - 1e-4) k = i; }); return k; };
const ctxOf = (i: number): Ctx => ({ D: (LINE[i + 1]?.at ?? POON_TOTAL) - LINE[i].at, at: (s, w, n) => word(s, w, n) - LINE[i].at });

export const useHold = (load: () => Promise<unknown>): [boolean, () => void] => { const hold = useRef<number | null>(null); const [ok, set] = useState(false); const { delayRender, continueRender } = useDelayRender(); useEffect(() => { hold.current = delayRender("poon assets + first draw"); load().then(() => set(true)); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [delayRender]); return [ok, React.useCallback(() => { if (hold.current !== null) { continueRender(hold.current); hold.current = null; } }, [continueRender])]; };
const loadAll = () => Promise.all([loadFonts(), loadTex(TEX), loadProps(PROPS)]);
const free = (g: THREE.Object3D) => g.traverse((o) => { const m = o as THREE.Mesh; if (m.geometry) { (m.geometry.userData.hull as THREE.BufferGeometry | undefined)?.dispose(); m.geometry.dispose(); } const l = m.material ? (Array.isArray(m.material) ? m.material : [m.material]) : []; l.forEach((x: any) => { for (const k of ["map", "normalMap", "roughnessMap"]) x[k]?.dispose?.(); x.dispose(); }); });

/** the sea, sky, lights and lens stay; each shot brings its own actors. Everything is set from the time alone, once per frame. */
const Stage: React.FC<{ idx: number; t: number; drawn: () => void; soft2?: number }> = ({ idx, t, drawn }) => {
  const { gl, scene, camera, size } = useThree(); const cam = camera as THREE.PerspectiveCamera;
  const B = useMemo(() => {
    const root = new THREE.Group(); const sea = new Sea(); root.add(sea.g);
    const sun = new THREE.DirectionalLight("#fff", 1); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); const c = sun.shadow.camera; c.left = c.bottom = -4.2; c.right = c.top = 4.2; c.near = 1; c.far = 60; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.018; sun.shadow.radius = 3; const fill = new THREE.DirectionalLight("#fff", 1); const hemi = new THREE.HemisphereLight("#fff", "#000", 1); const fire = new THREE.PointLight("#f80", 0, 0, 2); root.add(sun, sun.target, fill, hemi, fire);
    const ctx = gl.getContext(); const soft = /swiftshader/i.test(String(ctx.getParameter((ctx.getExtension("WEBGL_debug_renderer_info") as any)?.UNMASKED_RENDERER_WEBGL ?? 7937))); // the cloud's software GPU cannot multisample float buffers
    const composer = new EffectComposer(gl, { frameBufferType: THREE.HalfFloatType, multisampling: soft ? 0 : 4 }); composer.addPass(new RenderPass(scene, camera)); composer.addPass(new EffectPass(camera, new Clean())); const dof = new DepthOfFieldEffect(cam, { worldFocusDistance: 5, worldFocusRange: 3, bokehScale: 1, resolutionScale: 0.75 }); composer.addPass(new EffectPass(camera, dof));
    const bloom = new BloomEffect({ intensity: 0.75, luminanceThreshold: 0.95, luminanceSmoothing: 0.35, mipmapBlur: true, radius: 0.78 }); const tone = new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }); const ns = new NoiseEffect({ blendFunction: BlendFunction.OVERLAY, premultiply: false }); ns.blendMode.opacity.value = 0.09; composer.addPass(new EffectPass(camera, bloom, tone)); composer.addPass(new EffectPass(camera, new HueSaturationEffect({ saturation: 0.08 }), new BrightnessContrastEffect({ brightness: 0, contrast: 0.13 }), new VignetteEffect({ offset: 0.28, darkness: 0.48 }), ns));
    return { root, sea, sun, fill, hemi, fire, composer, dof };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gl, scene, camera]);
  const A = useMemo(() => SHOTS[LINE[idx].id](), [idx]); useEffect(() => () => free(A.root), [A]);
  useEffect(() => () => B.composer.dispose(), [B]);
  const last = useRef(""); const draw = () => {
    const key = `${idx}|${t.toFixed(4)}|${size.width}`; if (last.current === key) return; last.current = key;
    if (A.root.parent !== B.root) { B.root.children.filter((c) => c.userData.actor).forEach((c) => B.root.remove(c)); A.root.userData.actor = true; B.root.add(A.root); }
    const s = t - LINE[idx].at, c = ctxOf(idx); B.composer.setSize(size.width, size.height, false); gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFShadowMap;
    const f0 = A.tick(s, cam, c); cam.fov = f0.fov; cam.near = 0.08; cam.far = 6000; cam.position.set(...f0.p); cam.up.set(Math.sin(f0.roll ?? 0), Math.cos(f0.roll ?? 0), 0); cam.lookAt(...f0.l); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); const f = A.tick(s, cam, c);
    const e = f.env; B.sea.set(e); B.sea.tick(s); const u = B.sea.seaMat.uniforms; u.uRaft.value.set(...(f.raft ?? [0, 0, 0, 0])); u.uBoat.value.set(...(f.boat ?? [0, 0, 0, 0])); if (f.fire) { u.uFire.value.set(...f.fire.p); u.uFireC.value.set(f.fire.c); B.fire.position.set(...f.fire.p); B.fire.color.set(f.fire.c); B.fire.intensity = f.fire.i; } else { u.uFireC.value.set("#000"); B.fire.intensity = 0; }
    const d = new THREE.Vector3(...e.sun).normalize(); const tg = f.key ? new THREE.Vector3(...f.key) : new THREE.Vector3(f.l[0], 0.4, 0); B.sun.position.copy(tg).addScaledVector(d, 25); B.sun.target.position.copy(tg); B.sun.color.set(e.sunCol); B.sun.intensity = e.sunI; B.fill.position.set(...f.fill.d); B.fill.color.set(f.fill.c); B.fill.intensity = f.fill.i; B.hemi.color.set(e.hemiSky); B.hemi.groundColor.set(e.hemiGnd); B.hemi.intensity = e.hemiI; RIM.c.set(e.rim); RIM.k.value = e.rimI; RIM.dir.value.copy(f.fire ? new THREE.Vector3(...f.fire.p).normalize() : d); gl.toneMappingExposure = e.exposure;
    const cm = (B.dof as any).circleOfConfusionMaterial; cm.worldFocusDistance = f.focus; cm.worldFocusRange = f.range; B.dof.bokehScale = f.bokeh; B.composer.render(); drawn();
  };
  const dr = useRef(draw); dr.current = draw; useFrame(() => dr.current(), 1); useEffect(() => { dr.current(); });
  return <primitive object={B.root} />;
};
const View: React.FC<{ idx: number; t: number; drawn: () => void }> = (p) => { const { width, height } = useVideoConfig(); return <ThreeCanvas width={width} height={height} flat shadows camera={{ fov: 40, position: [0, 2, 6] }} gl={{ antialias: true, preserveDrawingBuffer: true }}><Stage {...p} /></ThreeCanvas>; };

/* ---------- a wave washes over the lens and drains away: the change of place ---------- */
const UP = 0.30, DN = 0.42;
const Wash: React.FC<{ t: number }> = ({ t }) => {
  const c = LINE.find((l) => l.tr === "wave" && t > l.at - UP && t < l.at + DN); if (!c) return null; const i = LINE.indexOf(c); const q = t < c.at ? ss(0, 1, (t - c.at + UP) / UP) : 1 - Math.pow(clamp((t - c.at) / DN), 1.5); const dir = i % 2 ? 1 : -1;
  const path = (o: number, amp: number, ph: number) => { const y0 = 1920 * (1.10 - 1.32 * q) + o; let d = `M -60 2100 L -60 ${y0}`; for (let x = -60; x <= 1140; x += 20) { const u = x / 1080; d += ` L ${x} ${(y0 + dir * (u - 0.5) * -230 + amp * Math.sin(u * 7 + ph + t * 9 * dir) + amp * 0.42 * Math.sin(u * 17 - ph * 2 - t * 13) + amp * 0.2 * Math.sin(u * 41 + ph)).toFixed(1)}`; } return d + " L 1140 2100 Z"; };
  const dots = Array.from({ length: 34 }, (_, k) => { const h = (n: number) => { const v = Math.sin(k * 91.7 + n * 37.3) * 43758.5; return v - Math.floor(v); }; const u = h(1); const y0 = 1920 * (1.10 - 1.32 * q) + dir * (u - 0.5) * -230; return <circle key={k} cx={u * 1080} cy={y0 - 30 - h(2) * 150 * (t < c.at ? 1 : 0.4)} r={4 + h(3) * 13} fill="#f4fffd" stroke="#0d3a48" strokeWidth={3} opacity={0.95} />; });
  return <AbsoluteFill><svg viewBox="0 0 1080 1920" width="100%" height="100%"><defs><linearGradient id="wg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#5fd6cf" /><stop offset="0.35" stopColor="#1c93a4" /><stop offset="1" stopColor="#06405c" /></linearGradient></defs>{dots}<path d={path(-34, 34, 0.4)} fill="#f4fffd" stroke="#0d3a48" strokeWidth={9} strokeLinejoin="round" /><path d={path(26, 30, 1.7)} fill="#a8ece6" /><path d={path(74, 34, 3.1)} fill="url(#wg)" /><path d={path(230, 26, 5.2)} fill="none" stroke="#bff4ee" strokeWidth={9} opacity={0.55} /><path d={path(470, 30, 0.9)} fill="none" stroke="#7fdcd6" strokeWidth={7} opacity={0.4} /><path d={path(800, 34, 2.4)} fill="none" stroke="#5cc4c6" strokeWidth={7} opacity={0.32} /><path d={path(1200, 34, 4.4)} fill="none" stroke="#3fa4b0" strokeWidth={7} opacity={0.3} /></svg></AbsoluteFill>;
};

const CH = (() => { const out: { t0: number; t1: number; w: W[] }[] = []; SENT.forEach((s) => { let cur: W[] = []; s.words.forEach((w, i) => { cur.push(w); const n = s.words[i + 1]; if (/[.,!?:]$/.test(w.w) || cur.length >= 3 || !n) { out.push({ t0: cur[0].t0, t1: w.t1, w: cur }); cur = []; } }); }); return out; })();
const Captions: React.FC<{ t: number }> = ({ t }) => { let i = -1; CH.forEach((c, k) => { if (c.t0 <= t + 0.03) i = k; }); if (i < 0) return null; const c = CH[i], n = CH[i + 1]; if (t > c.t1 + 0.14 && !(n && n.t0 - c.t1 < 0.15)) return null; let k = 0; c.w.forEach((w, j) => { if (w.t0 <= t + 0.03) k = j; });
  return <div style={{ position: "absolute", left: 60, right: 60, bottom: 372, display: "flex", flexWrap: "wrap", justifyContent: "center", columnGap: 26, fontFamily: "'Lilita One', sans-serif", fontSize: 90, lineHeight: 1.08, WebkitTextStroke: "13px #151018", paintOrder: "stroke fill", textShadow: "0 7px 0 rgba(0,0,0,.45)" } as React.CSSProperties}>{c.w.map((w, j) => <span key={j} style={{ display: "inline-block", whiteSpace: "pre", transformOrigin: "50% 80%", color: j === k ? "#ffd84a" : "#fff", transform: j === k ? `scale(${1 + 0.09 * Math.max(0, 1 - (t - w.t0) / 0.18)})` : "none" }}>{w.w}</span>)}</div>; };

/* ---------- sound ---------- */
const at = (id: string) => LINE.find((l) => l.id === id)!.at; const en = (id: string) => LINE[LINE.findIndex((l) => l.id === id) + 1]?.at ?? POON_TOTAL;
const One: React.FC<{ src: string; t: number; v: number; len?: number; rate?: number }> = ({ src, t, v, len, rate }) => <Sequence from={Math.max(0, Math.round(t * FPS))} durationInFrames={len ? Math.round(len * FPS) : undefined} layout="none"><Audio src={staticFile(src)} playbackRate={rate ?? 1} volume={(f) => v * (len ? clamp((len - f / FPS) / 0.4) : 1)} /></Sequence>;
/** a bed that belongs to some places, with short fades */
const Bed: React.FC<{ src: string; ids: Record<string, number> }> = ({ src, ids }) => { const rs = Object.entries(ids).map(([k, v]) => [at(k), en(k), v] as const); return <Audio src={staticFile(src)} loop volume={(f) => { const t = f / FPS; let v = 0; for (const [a, b, k] of rs) v = Math.max(v, k * clamp((t - a) / 0.25 + 0.5) * clamp((b - t) / 0.25 + 0.5)); return v; }} />; };
const P = "poon/sfx/";
const Sound: React.FC = () => <>
  <Audio src={staticFile("poon/narration_mix.wav")} volume={1} />
  <Audio src={staticFile("music_cc0/snowfall.mp3")} loop volume={(f) => { const t = f / FPS; const talk = SENT.some((s) => t > s.start - 0.2 && t < s.end + 0.25); return (talk ? 0.075 : 0.13) * clamp(t / 0.6) * clamp((POON_TOTAL - t) / 0.8) * (shotAt(t) === LINE.findIndex((l) => l.id === "storm") ? 0.4 : 1); }} />
  <Bed src={P + "lap.mp3"} ids={{ wide: 0.22, craft: 0.26, moon: 0.24, rescue: 0.2, aboard: 0.24, end: 0.26 }} />
  <Bed src={sfx("sea_waves", 1)} ids={{ sink: 0.22, board: 0.16, pass: 0.16, feast: 0.16, plane: 0.2, storm: 0.3, serve: 0.08, back: 0.1 }} />
  <Bed src={P + "under.wav"} ids={{ shark: 0.5 }} /><Bed src={sfx("rain_loop", 0)} ids={{ storm: 0.3 }} /><Bed src={sfx("wind_howl", 0)} ids={{ storm: 0.2, plane: 0.06, sink: 0.05 }} /><Bed src={sfx("fire_crackle", 0)} ids={{ sink: 0.12 }} /><Bed src={P + "engine.mp3"} ids={{ serve: 0.07, back: 0.07 }} />
  <One src={sfx("footsteps_wood", 0)} t={at("serve") + 0.1} v={0.22} len={1.6} /><One src={P + "dishes.mp3"} t={at("serve") + 0.5} v={0.09} len={3} /><One src={P + "dishes.mp3"} t={at("back") + 0.2} v={0.07} len={2} />
  <One src={sfx("explosion", 0)} t={at("sink") - 0.04} v={0.34} len={3} /><One src={sfx("rumble_earthquake", 0)} t={at("sink") + 0.3} v={0.16} len={2.6} /><One src={P + "groan.mp3"} t={at("sink") + 0.9} v={0.1} rate={0.55} len={2.4} />
  <One src={P + "splash.mp3"} t={at("board") + 0.2} v={0.12} /><One src={sfx("ship_horn", 0)} t={at("pass") + 0.5} v={0.09} len={2.6} /><One src={sfx("fire_crackle", 1)} t={word(4, "sent")} v={0.12} len={2} /><One src={sfx("whoosh", 2)} t={word(4, "sent")} v={0.1} />
  <One src={sfx("metal_clang_soft", 0)} t={word(6, "bent")} v={0.05} len={1} /><One src={sfx("cloth_rustle", 0)} t={at("craft") + 0.3} v={0.1} /><One src={P + "splash.mp3"} t={at("feast") + 0.9} v={0.34} /><One src={P + "splash.mp3"} t={at("feast") + 1.5} v={0.16} rate={0.8} />
  <One src={sfx("stinger_suspense", 1)} t={at("shark")} v={0.13} len={2.2} /><One src={sfx("thunder", 0)} t={at("storm") + 0.5} v={0.33} len={3} /><One src={P + "plane.mp3"} t={at("plane") - 0.2} v={0.26} len={5.6} />
  {["pass", "feast", "rescue", "aboard", "end"].map((k, i) => <One key={k} src={P + "gulls.wav"} t={at(k) + 0.4 + 0.3 * i} v={k === "end" ? 0.07 : 0.09} rate={1 - 0.05 * i} />)}
  <One src={sfx("footsteps_grass", 0)} t={at("aboard") + 0.35} v={0.1} len={2.6} /><One src={sfx("footsteps_wood", 1)} t={word(4, "turned")} v={0.1} len={0.9} /><One src={sfx("sigh_sad", 0)} t={word(9, "too.") + 0.35} v={0.1} />
  {LINE.filter((l) => l.tr === "wave").map((l, i) => <One key={l.id} src={sfx(i % 2 ? "whoosh" : "whoosh", i)} t={l.at - 0.28} v={0.11} />)}{LINE.filter((l) => l.tr === "wave").map((l) => <One key={"w" + l.id} src={P + "splash.mp3"} t={l.at - 0.12} v={0.1} rate={0.7} />)}
</>;

export const PoonVideo: React.FC = () => { const t = useCurrentFrame() / FPS; const [ok, drawn] = useHold(loadAll); if (!ok) return <AbsoluteFill style={{ background: "#0a2a3a" }} />; return <AbsoluteFill style={{ background: "#0a2a3a" }}><View idx={shotAt(t)} t={t} drawn={drawn} /><Wash t={t} /><Captions t={t} /><Sound /></AbsoluteFill>; };
/** cover: one frame of the film, no text */
export const PoonThumb: React.FC = () => { const [ok, drawn] = useHold(loadAll); if (!ok) return <AbsoluteFill style={{ background: "#0a2a3a" }} />; const i = LINE.findIndex((l) => l.id === "wide"); return <AbsoluteFill><View idx={i} t={3.4} drawn={drawn} /></AbsoluteFill>; };
