import * as THREE from "three";
import React, { useLayoutEffect } from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig, useDelayRender } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { PostFX } from "../hotel/PostFX";
import { loadJapanFonts } from "../japan/fonts";
import { loadModels } from "../japan/models";
import { Char, ShotAge, Bx, Cy, Sp, M, Glow, type V3 } from "../eiffel/kit";
import { facePerf, type FaceKey } from "../full/face";
import { SENT, TOTAL, ss, clamp, sm } from "./timeline";
import { Courtyard, Jar, JarCut, Village, MapBoard, ang, type Drops } from "./world";
import { tja } from "./tex";
import timing from "./timing.json";

export const FPS = 30;
export const JAR_TOTAL = TOTAL;
type Cam = { p: V3; l: V3; fov: number; roll?: number };
const lv = (a: number[], b: number[], k: number) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k] as V3;
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const ez = (u: number) => { const k = clamp(u); return 0.55 * k + 0.45 * sm(k); };
const K = (l: [number, string][]): FaceKey[] => l.map(([t, e]) => ({ t, e }));
const TINT = "#fff6e6";
const VOFF = 200; // the village lives at its own x offset
const ch = (id: string, look: string, t: number, p: V3, c: V3, seed: number, keys: FaceKey[], extra: Partial<React.ComponentProps<typeof Char>> = {}) =>
  <Char key={id} look={look} t={t} p={p} cam={c} scale={1.12} tint={TINT} seed={seed} face={facePerf(keys, t, seed)} {...extra} />;
const walk = (t: number, t0: number, t1: number, from: V3, to: V3) => { const u = sm(clamp((t - t0) / (t1 - t0))); return { p: [from[0] + (to[0] - from[0]) * u, from[1], from[2] + (to[2] - from[2]) * u] as V3, moving: t > t0 && t < t1 }; };
const shake = (t: number, t0: number, a = 0.05) => (t < t0 ? 0 : Math.sin((t - t0) * 55) * a * Math.exp(-(t - t0) * 1.2));
const plaque = (n: string) => <mesh position={[0, 0.36, 1.97]}><planeGeometry args={[1.3, 0.65]} /><meshBasicMaterial map={tja(n)} /></mesh>;
const E0 = 1.8, E4 = ss(4) + 3.1, E5 = ss(5) - 0.2, E6 = ss(6) + 1.6, E12 = ss(12) + 0.6;
const drop = (t0: number): Drops => [{ k: 4, t0 }];
const officials = (t: number, c: V3, f: [number, string][]) => <>
  {ch("a", "hanA", t, [1.6, 0, 2.0], c, 11, K(f), {})}{ch("b", "hanB", t, [3.0, 0, 1.2], c, 12, K(f.map(([x, e]) => [x + 0.3, e] as [number, string])))}{ch("c", "hanC", t, [-3.2, 0, 3.0], c, 13, K(f.map(([x, e]) => [x + 0.6, e] as [number, string])))}</>;
const zhang = (t: number, c: V3, p: V3, f: [number, string][], extra: Partial<React.ComponentProps<typeof Char>> = {}) => ch("z", "zhang", t, p, c, 10, K(f), extra);

type Shot = { id: string; at: number; off?: number; cam: (u: number, t: number) => Cam; render: (t: number, c: V3) => React.ReactNode };
const SHOTS: Shot[] = [
  { id: "dragon", at: 0, cam: (u) => ({ p: lv([-6.8, 2.0, 1.6], [-5.6, 1.8, 1.0], ez(u)), l: [-1.7, 1.15, 0], fov: mix(38, 34, u), roll: 0.04 * (1 - u) }), render: (t) => <><Courtyard /><Jar t={t} drops={drop(E0)} /></> },
  { id: "hall", at: 2.6, cam: (u) => ({ p: lv([-14, 6, 14], [-8, 3.2, 9], ez(u)), l: [0, 1.4, 0], fov: mix(48, 44, u) }), render: (t, c) => <><Courtyard /><Jar t={t} />{zhang(t, c, [2.6, 0, 2.4], [[0, "think"]])}{officials(t, c, [[0, "neutral"]])}</> },
  { id: "zhang", at: ss(1), cam: (u) => ({ p: lv([3.5, 1.4, 4.2], [1.6, 1.5, 4.5], ez(u)), l: [0.4, 1.6, 1], fov: 42 }), render: (t, c) => <><Courtyard /><Jar t={t} />{plaque("plaque")}{zhang(t, c, [2.0, 0, 2.6], [[0, "proud"], [ss(1) + 2, "smile"]], { pose: "hold" })}</> },
  { id: "scale", at: ss(1) + 3.0, cam: (u) => ({ p: lv([6, 1.2, 0.5], [5, 1.4, 1.0], ez(u)), l: [0.4, 1.3, 0], fov: 46 }), render: (t, c) => <><Courtyard /><Jar t={t} />{zhang(t, c, [2.9, 0, 0.4], [[0, "smile"]], { pose: "point" })}</> },
  { id: "orbit", at: ss(2), cam: (u) => { const a = mix(0.3, 1.3, ez(u)) * Math.PI; return { p: [Math.cos(a) * 4.4, 2.9, Math.sin(a) * 4.4], l: [0, 1.5, 0], fov: 46 }; }, render: (t) => <><Courtyard /><Jar t={t} /></> },
  { id: "pend", at: ss(3), cam: (u) => ({ p: lv([0, 2.0, 4.8], [0, 1.8, 3.6], ez(u)), l: [0, 1.4, 0], fov: 42 }), render: (t) => <><Courtyard /><JarCut t={t} t0={ss(3) + 1.7} /></> },
  { id: "lever", at: ss(4), cam: (u) => ({ p: lv([-1.0, 1.4, 3.0], [-1.7, 1.35, 2.2], ez(u)), l: [-0.8, 1.0, 0], fov: 40 }), render: (t) => <><Courtyard /><JarCut t={t} t0={ss(4) + 0.3} /></> },
  { id: "clang", at: ss(4) + 2.3, cam: (u) => ({ p: lv([-6.2, 1.9, 1.4], [-5.4, 1.7, 1.0], ez(u)), l: [-1.7, 1.1, 0], fov: 36 }), render: (t) => <><Courtyard /><Jar t={t} drops={drop(E4)} /></> },
  { id: "arrow", at: ss(5), cam: (u) => ({ p: lv([0, 9, 1.5], [0, 6.5, 1.2], ez(u)), l: [0, 0, 0], fov: 46 }), render: (t) => { const k = sm(clamp((t - ss(5) - 0.6) / 0.8)); return <><Courtyard /><Jar t={t} drops={drop(E5)} /><group position={[-2.6 - k * 1.2, 0.33, 0]} rotation={[0, Math.PI / 2, 0]} scale={k + 0.001}><Bx g={[0.5, 0.06, 1.6]} p={[0, 0, 0]} m={M("#ffd23a", null, 0.4, "#ffb000", 0.8)} cast={false} /><mesh position={[0, 0.0, 1.1]} rotation={[Math.PI / 2, 0, 0]}><coneGeometry args={[0.55, 0.9, 4]} /><meshStandardMaterial color="#ffd23a" emissive="#ffb000" emissiveIntensity={0.8} /></mesh></group></>; } },
  { id: "capital", at: ss(6), cam: (u) => ({ p: lv([-6, 1.8, 6.5], [-4.4, 1.7, 5.0], ez(u)), l: [-0.5, 1.5, 0.5], fov: 46 }), render: (t, c) => <><Courtyard /><Jar t={t} drops={drop(E6)} />{officials(t, c, [[0, "neutral"], [E6, "worried"]])}{zhang(t, c, [-2.6, 0, -1.2], [[0, "think"], [E6, "shock"]])}</> },
  { id: "doubt", at: ss(7), cam: (u) => ({ p: lv([0.8, 1.9, 4.5], [1.2, 1.9, 4.0], ez(u)), l: [2.2, 1.9, 1.4], fov: 34 }), render: (t, c) => <><Courtyard /><Jar t={t} />{ch("a", "hanA", t, [1.6, 0, 2.0], c, 11, K([[0, "annoyed"], [ss(7) + 0.8, "smug"]]), { pose: "cross" })}{ch("b", "hanB", t, [3.0, 0, 1.2], c, 12, K([[0, "smug"], [ss(7) + 0.7, "laugh"]]))}</> },
  { id: "map", at: ss(8), cam: (u) => ({ p: lv([-3, 2.4, 11.5], [-3, 2.5, 9.8], ez(u)), l: [-3, 2.4, 3], fov: 40 }), render: (t) => <><Courtyard /><MapBoard p={[-3, 0, 3]} /></> },
  { id: "rider", at: ss(8) + 2.1, cam: (u) => ({ p: lv([3, 1.3, 9], [2.5, 1.5, 7.5], ez(u)), l: lv([0.5, 1.6, 5], [1.2, 1.6, 3], ez(u)), fov: 46 }), render: (t, c) => { const w = walk(t, ss(8) + 2.1, ss(8) + 4.0, [0, 0, 14.5], [1.0, 0, 3.4]); return <><Courtyard dusk={0} /><Jar t={t} />{ch("r", "rider", t, w.p, c, 21, K([[0, "panic"], [ss(8) + 4, "shock"]]), { pose: w.moving ? "walk" : "point", gait: 2, amp: 1.5 })}{officials(t, c, [[0, "neutral"], [ss(8) + 3.6, "shock"]])}</>; } },
  { id: "village", at: ss(8) + 4.1, off: VOFF, cam: (u, t) => ({ p: lv([0 + shake(t, ss(8) + 4.3), 2.5, 9], [0, 2.2, 7], ez(u)), l: [0, 1.4, -1], fov: 50 }), render: (t, c) => <><Village t={t} t0={ss(8) + 4.3} />{["obaa", "kid", "kaito"].map((lk, i) => { const w = walk(t, ss(8) + 4.6, ss(8) + 6.0, [-2 + i * 2.2, 0, 1 - i * 0.5], [-5 + i * 5, 0, 5]); return ch(`v${i}`, lk, t, w.p, c, 30 + i, K([[0, "neutral"], [ss(8) + 4.5, "panic"]]), { pose: w.moving ? "walk" : "idle", gait: 1.8, amp: 1.4 }); })}</> },
  { id: "first", at: ss(9), cam: (u) => ({ p: lv([-5, 1.0, 5], [-7, 5.5, 9], ez(u)), l: [0, 1.6, 0], fov: 48 }), render: (t, c) => <><Courtyard dusk={1} /><Jar t={t} />{zhang(t, c, [2.4, 0, 2.2], [[0, "proud"], [ss(9) + 1, "grin"]], { pose: "cheer", power: 0.5 })}<Glow p={[0, 1.6, 0]} s={7} c="#ffd890" o={0.3} /></> },
  { id: "army", at: ss(10), cam: (u) => ({ p: lv([-6, 2.2, 4], [-3, 2.0, 3], ez(u)), l: [0, 1.5, 8], fov: 46 }), render: (t, c) => <><Courtyard dusk={1} /><Jar t={t} />{["riku", "sora", "tomo", "kaito", "kid"].map((lk, i) => { const w = walk(t, ss(10) + 0.2 + i * 0.25, ss(10) + 3.6 + i * 0.25, [-3 + i * 1.5, 0, 17], [-3 + i * 1.5, 0, 9.5]); return ch(`s${i}`, lk, t, w.p, c, 40 + i, K([[0, "determined"]]), { pose: w.moving ? "walk" : "idle" }); })}{officials(t, c, [[0, "worried"], [ss(10) + 2.4, "think"]])}</> },
  { id: "lost", at: ss(11), cam: (u) => ({ p: lv([3, 1.4, 5], [1.8, 1.2, 3.2], ez(u)), l: [0, 0.6, 0], fov: 44 }), render: (t) => <><Courtyard dusk={1} /><Bx g={[3.8, 0.3, 3.8]} p={[0, 0.15, 0]} m={M("#ffffff", tja("stone", 3, 3), 0.9)} /><Bx g={[1.0, 0.5, 0.8]} p={[0.8, 0.5, 0.6]} r={[0, 0.5, 0.3]} m={M("#9a948a", null, 0.9)} /><Bx g={[0.7, 0.3, 0.6]} p={[-1.0, 0.45, 0.9]} r={[0.2, 0.2, 0]} m={M("#9a948a", null, 0.9)} />{Array.from({ length: 12 }, (_, i) => <Sp key={i} r={0.07} p={[-1.4 + (i % 6) * 0.55 + Math.sin(t * 1.2 + i) * 0.15, 0.45 + ((t * 0.3 + i * 0.37) % 1.6), 0.2 + Math.cos(t + i) * 0.4]} m={M(["#c8782a", "#e8a838", "#a8582a"][i % 3], null, 0.9)} />)}<Glow p={[0, 1.2, 0]} s={6} c="#ffb070" o={0.3} /></> },
  { id: "truth", at: ss(12), cam: (u) => ({ p: lv([-5, 1.3, 4.2], [-3.0, 1.5, 2.8], ez(u)), l: [-1.4, 1.3, 0], fov: 38 }), render: (t, c) => <><Courtyard dusk={1} /><Jar t={t} drops={drop(E12)} />{zhang(t, c, [-2.6, 0, 1.2], [[0, "smile"], [E12, "grin"]], { pose: "idle" })}<Glow p={[0, 1.6, 0]} s={6} c="#ffd890" o={0.35} /></> },
];
const shotIdx = (t: number) => { let k = 0; for (let i = 0; i < SHOTS.length; i++) if (t >= SHOTS[i].at) k = i; return k; };
const Rig: React.FC<{ p: number[]; l: number[]; fov: number; roll: number }> = ({ p, l, fov, roll }) => {
  const c = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  useLayoutEffect(() => { c.fov = fov; c.near = 0.1; c.far = 900; c.updateProjectionMatrix(); c.position.set(p[0], p[1], p[2]); c.up.set(0, 1, 0); c.lookAt(l[0], l[1], l[2]); c.rotateZ(roll); c.updateMatrixWorld(); });
  return null;
};
const chunks = SENT.flatMap((s) => { const out: { t0: number; t1: number; words: { w: string; t0: number }[] }[] = []; let cur: { w: string; t0: number; t1: number }[] = [];
  s.words.forEach((w, i) => { cur.push(w); const end = /[.,!?]$/.test(w.w) || cur.length >= 3 || i === s.words.length - 1; if (end) { out.push({ t0: cur[0].t0, t1: w.t1, words: cur.map((c) => ({ w: c.w, t0: c.t0 })) }); cur = []; } }); return out; });
const Captions: React.FC<{ t: number }> = ({ t }) => {
  let ci = -1; for (let i = 0; i < chunks.length; i++) if (chunks[i].t0 <= t + 0.02) ci = i;
  if (ci < 0) return null; const c = chunks[ci]; const nxt = chunks[ci + 1]; const hold = c.t1 + 0.28; if (t > hold && !(nxt && nxt.t0 - c.t1 < 0.1)) return null;
  const cur = c.words.reduce((a, w, i) => (w.t0 <= t + 0.02 ? i : a), 0);
  return (
    <div style={{ position: "absolute", left: 40, right: 40, bottom: 330, textAlign: "center", fontFamily: "'Lilita One', sans-serif", fontSize: 88, lineHeight: 1.05, color: "#fff", WebkitTextStroke: "11px #1a1014", paintOrder: "stroke fill", textShadow: "0 8px 0 rgba(0,0,0,.4)" }}>
      {c.words.map((w, i) => <span key={i} style={{ display: "inline-block", marginRight: 20, color: i === cur ? "#ffd84a" : "#fff", transform: i === cur ? `scale(${1 + 0.1 * Math.max(0, 1 - (t - w.t0) / 0.18)})` : "none" }}>{w.w.replace(/[“”"]/g, "")}</span>)}
    </div>
  );
};
const Flash: React.FC<{ t: number }> = ({ t }) => {
  for (let i = 1; i < SHOTS.length; i++) { const B = SHOTS[i].at; if (Math.abs(t - B) < 0.14) return <AbsoluteFill style={{ background: `rgba(255,240,210,${0.5 * (1 - Math.abs(t - B) / 0.14)})` }} />; }
  return null;
};
const sfx = (name: string, at: number, vol = 0.6, dir = "tama") => <Sequence key={`${name}${at}`} from={Math.max(0, Math.round(at * FPS))} layout="none"><Audio src={staticFile(`${dir}/sfx_${name}.wav`)} volume={vol} /></Sequence>;
const BED = 0.14;
const duck = (f: number) => { const t = f / FPS; for (const s of SENT) if (t > s.start - 0.25 && t < s.end + 0.35) return BED * 0.5; return BED; };

export const JarVideo: React.FC = () => {
  const f = useCurrentFrame(); const { width, height } = useVideoConfig(); const t = f / FPS;
  const [ok, setOk] = React.useState(false); const { delayRender, continueRender } = useDelayRender();
  React.useEffect(() => { const h = delayRender("fonts+models"); Promise.all([loadJapanFonts(), loadModels()]).then(() => { setOk(true); continueRender(h); }); }, [delayRender, continueRender]);
  if (!ok) return <AbsoluteFill style={{ background: "#120c0a" }} />;
  const si = shotIdx(t); const S = SHOTS[si]; const d = (SHOTS[si + 1]?.at ?? TOTAL) - S.at; const s = t - S.at; const u = clamp(s / d);
  const ox = S.off ?? 0; const cam = S.cam(u, t);
  const jit = (a: number) => Math.sin(t * 0.9 + a) * 0.012 + Math.sin(t * 2.3 + a * 2) * 0.005;
  const p: V3 = [cam.p[0] + ox + jit(0), cam.p[1] + jit(1), cam.p[2] + jit(2)]; const l: V3 = [cam.l[0] + ox, cam.l[1] + jit(3) * 0.5, cam.l[2]];
  const focus = new THREE.Vector3(...p).distanceTo(new THREE.Vector3(...l)); const local: V3 = [p[0] - ox, p[1], p[2]];
  const bang = (at: number, vol = 0.4) => <Sequence key={`bang${at}`} from={Math.round(at * FPS)} layout="none"><Audio src={staticFile("japan/sfx_bell.wav")} volume={vol} /></Sequence>;
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <ThreeCanvas width={width} height={height} flat shadows camera={{ fov: cam.fov, position: p }} gl={{ antialias: true }}>
        <Rig p={p} l={l} fov={cam.fov} roll={(cam.roll ?? 0) + Math.sin(t * 0.6) * 0.004} />
        <ShotAge.Provider value={s}><group position={[ox, 0, 0]} key={S.id}>{S.render(t, local)}</group></ShotAge.Provider>
        <PostFX focus={Math.min(focus, 40)} range={Math.max(2.2, focus * 0.55)} bokeh={2.6} frame={f} grain={0.2} sat={0.25} />
      </ThreeCanvas>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 42%, rgba(0,0,0,0) 52%, rgba(8,5,6,.38) 100%)" }} />
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(255,200,120,0.06), rgba(90,120,200,0.06))", mixBlendMode: "soft-light" }} />
      <Captions t={t} /><Flash t={t} />
      {!(timing as any).estimate ? <Audio src={staticFile("jar/narration.wav")} volume={1} /> : null}
      <Audio src={staticFile("jar/bed.wav")} volume={duck} />
      {[0, 12, 24, 36, 48].map((a) => <Sequence key={a} from={a * FPS} layout="none"><Audio src={staticFile("japan/sfx_wind.wav")} volume={0.1} /></Sequence>)}
      {SHOTS.slice(1).map((x) => sfx("whoosh", x.at - 0.12, 0.28))}
      {bang(E0 + 0.45, 0.45)}{bang(E4 + 0.45, 0.5)}{bang(E6 + 0.45, 0.5)}{bang(E12 + 0.45, 0.5)}{bang(ss(4) + 0.8, 0.25)}
      {sfx("tick", ss(3) + 1.7, 0.3)}{sfx("sigh", ss(7) + 0.4, 0.35)}{sfx("chime", ss(9) + 0.3, 0.4)}{sfx("tading", TOTAL - 2.4, 0.8)}
    </AbsoluteFill>
  );
};
/** vertical cover, NO text. Render: npx remotion still src/index.ts JarThumb out\jar_thumb.png */
export const JarThumb: React.FC = () => {
  const { width, height } = useVideoConfig(); const t = 3;
  const [ok, setOk] = React.useState(false); const { delayRender, continueRender } = useDelayRender();
  React.useEffect(() => { const h = delayRender("fonts+models"); Promise.all([loadJapanFonts(), loadModels()]).then(() => { setOk(true); continueRender(h); }); }, [delayRender, continueRender]);
  if (!ok) return <AbsoluteFill style={{ background: "#120c0a" }} />;
  const p: V3 = [-4.0, 1.7, 1.2]; const l: V3 = [-1.6, 1.3, 0];
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <ThreeCanvas width={width} height={height} flat shadows camera={{ fov: 38, position: p }} gl={{ antialias: true }}>
        <Rig p={p} l={l} fov={38} roll={0.03} />
        <Courtyard dusk={1} /><Jar t={t} drops={drop(1.2)} /><Glow p={[-1.7, 1.6, 0]} s={3} c="#ffd890" o={0.4} />
        <PostFX focus={3.2} range={3.4} bokeh={2.4} frame={0} grain={0.16} sat={0.3} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
