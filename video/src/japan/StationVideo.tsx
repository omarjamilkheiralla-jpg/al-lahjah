import * as THREE from "three";
import React, { useLayoutEffect } from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig, useDelayRender } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { PostFX } from "../hotel/PostFX";
import { ShotAge } from "../eiffel/kit";
import { loadJapanFonts } from "./fonts";
import { SENT, TOTAL, ss, se, clamp, sm } from "./timeline";
import { StationWorld, season, trainX, BED, T_WIN, T_SPR } from "./world";
import timing from "./timing.json";

export const FPS = 30;
export const STATION_TOTAL = TOTAL;
type V3 = [number, number, number];
type Cam = { p: V3; l: V3; fov: number; roll?: number };
const lv = (a: number[], b: number[], k: number) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k] as V3;
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const ez = (u: number) => { const k = clamp(u); return 0.5 * k + 0.5 * sm(k); };
const at = (i: number, f: number) => ss(i) + f * (se(i) - ss(i));
type Shot = { id: string; at: number; cam: (t: number, u: number) => Cam };
const A_ = ss(4) + 1.3, B_ = T_SPR + 0.3;
const xA = (t: number) => trainX("A", t), xB = (t: number) => trainX("B", t), xC = (t: number) => trainX("C", t);
const SHOTS: Shot[] = [
  { id: "estab", at: 0, cam: (t, u) => ({ p: lv([-58, 26, 60], [-24, 14, 32], ez(u)), l: lv([-5, 3, 0], [0, 1.5, 2], ez(u)), fov: mix(44, 48, u) }) },
  { id: "lowHaru", at: 2.4, cam: (t, u) => ({ p: lv([-5.8, 1.0, 1.5], [-3.7, 1.35, 1.9], ez(u)), l: [-1.2, 1.6, 3.1], fov: mix(38, 30, u) }) },
  { id: "sign", at: ss(1), cam: (t, u) => ({ p: lv([-3.0, 2.9, 1.5], [-1.0, 2.3, -7.0], ez(u)), l: lv([-3.4, 2.75, 3.3], [-3.4, 2.4, 3.3], ez(u)), fov: mix(40, 52, u) }) },
  { id: "bird", at: ss(1) + 2.3, cam: (t, u) => ({ p: lv([-9, 21, 10], [-1.6, 18.5, 8], ez(u)), l: [-1.2, 0.5, 3.2], fov: mix(52, 44, u), roll: 0.04 * (1 - u) }) },
  { id: "behind", at: ss(2), cam: (t, u) => ({ p: lv([5.4, 1.5, 4.2], [3.6, 1.55, 3.9], ez(u)), l: lv([-30, 1.2, 0.4], [-34, 1.3, 0.5], ez(u)), fov: mix(48, 42, u) }) },
  { id: "trackLvl", at: ss(2) + 1.9, cam: (t, u) => ({ p: lv([-14, 0.65, 0.0], [-16.5, 0.7, 0.0], ez(u)), l: lv([-60, 1.8, 0], [-70, 2.0, 0], u), fov: mix(30, 24, u) }) },
  { id: "aisle", at: ss(3), cam: (t, u) => { const x = xA(t); return { p: [x - 3.8 + u * 5.2, 2.5, 0.05], l: [x + 7, 2.2, 0.25], fov: mix(66, 58, u) }; } },
  { id: "side", at: ss(3) + 2.1, cam: (t, u) => { const x = xA(t); return { p: [x + 5 - u * 2, 1.9, -9.0], l: [x - 1.0, 2.2, 0], fov: 42 }; } },
  { id: "board", at: ss(4), cam: (t, u) => ({ p: lv([-3.8, 1.55, 3.7], [-0.6, 1.75, 3.2], ez(u)), l: lv([5.0, 1.3, 2.6], [5.4, 1.5, 2.2], ez(u)), fov: mix(46, 40, u) }) },
  { id: "bed", at: ss(4) + 2.2, cam: (t, u) => { const k = ez(u); const p = k < 0.55 ? lv([-39.8, 1.9, 8.5], [-40, 2.0, 15.2], ez(k / 0.55)) : lv([-40, 2.0, 15.2], [-40.9, 2.35, 17.3], ez((k - 0.55) / 0.45)); return { p, l: lv([-40, 1.9, 19], [-40, 1.25, 18.7], ez(u)), fov: mix(58, 38, u), roll: 0.03 * (1 - u) }; } },
  { id: "notice", at: ss(5), cam: (t, u) => ({ p: lv([4.6, 1.9, 3.4], [3.6, 2.0, 4.3], ez(u)), l: [2.2, 2.1, 6.0], fov: mix(40, 27, u) }) },
  { id: "haruSad", at: ss(5) + 1.5, cam: (t, u) => ({ p: lv([1.9, 1.6, 0.3], [1.7, 1.6, 0.9], ez(u)), l: [1.3, 1.68, 3.9], fov: mix(32, 26, u) }) },
  { id: "winter", at: ss(5) + 2.9, cam: (t, u) => ({ p: lv([-38, 26, -36], [-26, 24, -32], ez(u)), l: lv([-6, 1, 3], [4, 1, 3], ez(u)), fov: mix(36, 32, u) }) },
  { id: "doorway", at: ss(6), cam: (t, u) => ({ p: lv([5.0, 2.6, 0.2], [5.25, 2.45, 0.55], ez(u)), l: [5.55, 1.55, 3.4], fov: mix(60, 50, u) }) },
  { id: "school", at: ss(6) + 2.2, cam: (t, u) => ({ p: lv([35, 12.5, 4.0], [38.5, 11.0, 14.0], ez(u)), l: lv([41, 1.2, 25], [41, 2.6, 30], ez(u)), fov: mix(52, 46, u) }) },
  { id: "dusk", at: ss(6) + 4.4, cam: (t, u) => ({ p: lv([-14, 1.5, 2.8], [-4.5, 1.4, 3.0], ez(u)), l: lv([8, 1.6, 3.0], [7, 1.8, 3.0], ez(u)), fov: mix(42, 36, u) }) },
  { id: "number", at: ss(7), cam: (t, u) => ({ p: lv([-7.0, 1.9, -3.0], [-5.2, 2.0, -1.2], ez(u)), l: lv([-1.4, 2.0, 3.2], [-1.8, 2.1, 3.2], ez(u)), fov: mix(48, 40, u) }) },
  { id: "shop", at: ss(7) + 3.4, cam: (t, u) => ({ p: lv([-20, 1.7, 10.5], [-13.8, 1.75, 15.9], ez(u)), l: lv([-12, 1.4, 21.0], [-11.8, 1.4, 21.6], ez(u)), fov: mix(52, 40, u) }) },
  { id: "phone", at: ss(8), cam: (t, u) => ({ p: lv([0.0, 1.75, 2.4], [1.0, 1.7, 3.0], ez(u)), l: [2.9, 1.2, 5.3], fov: mix(36, 30, u) }) },
  { id: "timeline", at: ss(8) + 2.8, cam: (t, u) => ({ p: [-1.4, 1.9, -7.0], l: [-6.4 + 5.5 * sm(clamp((u - 0.18) / 0.26)) + 4.6 * sm(clamp((u - 0.6) / 0.26)), 2.1, 2.9], fov: 36 }) },
  { id: "calendar", at: ss(8) + 5.6, cam: (t, u) => ({ p: lv([3.5, 1.9, 3.5], [3.2, 2.0, 4.7], ez(u)), l: [3.2, 2.0, 6.0], fov: mix(36, 26, u) }) },
  { id: "aerial", at: ss(8) + 8.5, cam: (t, u) => ({ p: lv([-42, 9, -12], [12, 15, -14], ez(u)), l: lv([-12, 2, 3], [3, 1.5, 3], ez(u)), fov: 46, roll: 0.03 * Math.sin(u * 3) }) },
  { id: "sleep", at: ss(9), cam: (t, u) => { const x = xC(t); return { p: [x - 3.4, 2.15, -1.3], l: [x - 2.4, 2.0, 1.0], fov: mix(40, 34, u) }; } },
  { id: "outro", at: ss(9) + 2.6, cam: (t, u) => { const x = xC(t); return { p: [x + 9 - u * 2, 1.8, -9.5], l: [x, 2.5, 0], fov: 40 }; } },
  { id: "end", at: se(9) - 0.2, cam: (t, u) => ({ p: lv([7.8, 1.6, 2.9], [6.0, 1.6, 2.9], ez(u)), l: lv([-6, 1.7, 2.0], [-4, 1.8, 2.5], ez(u)), fov: mix(40, 34, u) }) },
];
const END = TOTAL;
const idx = (t: number) => { let k = 0; for (let i = 0; i < SHOTS.length; i++) if (t >= SHOTS[i].at) k = i; return k; };
const shotU = (i: number, t: number) => clamp((t - SHOTS[i].at) / Math.max(0.01, (SHOTS[i + 1]?.at ?? END) - SHOTS[i].at));
const pose = (i: number, t: number) => SHOTS[i].cam(t, shotU(i, t));
const BLEND = 0.55;
const camAt = (t: number): { c: Cam; b: number } => {
  const i = idx(t); const cur = pose(i, t); const s = t - SHOTS[i].at;
  if (i === 0 || s >= BLEND) return { c: cur, b: 0 };
  const prev = pose(i - 1, t); const k = sm(s / BLEND); const c: Cam = { p: lv(prev.p, cur.p, k), l: lv(prev.l, cur.l, k), fov: mix(prev.fov, cur.fov, k), roll: mix(prev.roll ?? 0, cur.roll ?? 0, k) };
  return { c, b: Math.sin(Math.PI * k) };
};
const EVENTS = [{ t: A_ - 0.9, a: 0.03 }, { t: A_ + 0.4, a: 0.025 }, { t: ss(4) + 4.2, a: 0.06 }, { t: T_WIN + 0.2, a: 0.04 }, { t: B_ + 0.1, a: 0.03 }, { t: ss(7) + 0.1, a: 0.035 }, { t: ss(8) + 0.1, a: 0.045 }, { t: se(9) + 1.8, a: 0.03 }];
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
    <div style={{ position: "absolute", left: 40, right: 40, bottom: 330, textAlign: "center", fontFamily: "'Lilita One', sans-serif", fontSize: 92, lineHeight: 1.05, color: "#fff", textTransform: "uppercase", letterSpacing: 1, WebkitTextStroke: "11px #1a1014", paintOrder: "stroke fill", textShadow: "0 8px 0 rgba(0,0,0,.4), 0 0 22px rgba(0,0,0,.45)" }}>
      {c.words.map((w, i) => <span key={i} style={{ display: "inline-block", marginRight: 22, color: i === cur ? "#ffd84a" : "#fff", transform: i === cur ? `scale(${1 + 0.1 * Math.max(0, 1 - (t - w.t0) / 0.18)})` : "none" }}>{w.w.replace(/[“”"]/g, "")}</span>)}
    </div>
  );
};
const BED_VOL = 0.15;
const duck = (f: number) => { const t = f / FPS; for (const s of SENT) if (t > s.start - 0.25 && t < s.end + 0.35) return BED_VOL * 0.5; return BED_VOL; };
const sfx = (name: string, atT: number, vol = 0.6) => (<Sequence key={`${name}${atT}`} from={Math.max(0, Math.round(atT * FPS))} layout="none"><Audio src={staticFile(`japan/sfx_${name}.wav`)} volume={vol} /></Sequence>);
const gradeOf = (t: number) => { const s = season(t); const a = `rgba(255,190,110,${0.1 * s.aut})`, w = `rgba(150,190,255,${0.1 * s.win})`, p = `rgba(255,200,220,${0.08 * s.spr})`; return `linear-gradient(180deg, ${a}, ${w}), linear-gradient(0deg, ${p}, rgba(0,0,0,0))`; };

export const StationVideo: React.FC = () => {
  const f = useCurrentFrame(); const { width, height } = useVideoConfig(); const t = f / FPS;
  const [ok, setOk] = React.useState(false); const { delayRender, continueRender } = useDelayRender();
  React.useEffect(() => { const h = delayRender("fonts"); loadJapanFonts().then(() => { setOk(true); continueRender(h); }); }, [delayRender, continueRender]);
  if (!ok) return <AbsoluteFill style={{ background: "#0c0a08" }} />;
  const si = idx(t); const sAge = t - SHOTS[si].at; const { c: cam, b } = camAt(t);
  let wob = 0; for (const e of EVENTS) { const tau = t - e.t; if (tau > 0 && tau < 1.6) wob += e.a * Math.exp(-3.2 * tau) * Math.sin(17 * tau); }
  const onTrain = SHOTS[si].id === "aisle" || SHOTS[si].id === "sleep"; const rattle = onTrain ? Math.sin(t * 23) * 0.012 + Math.sin(t * 11) * 0.01 : 0;
  const jit = (a: number) => Math.sin(t * 0.9 + a) * 0.012 + Math.sin(t * 2.3 + a * 2) * 0.005;
  const p: V3 = [cam.p[0] + jit(0), cam.p[1] + jit(1) + rattle, cam.p[2] + jit(2)]; const l: V3 = [cam.l[0], cam.l[1] + jit(3) * 0.5, cam.l[2]];
  const fov = cam.fov + 12 * b; const roll = (cam.roll ?? 0) + wob + 0.05 * b * Math.sin(si * 2.1) + Math.sin(t * 0.6) * 0.004 + rattle * 0.5;
  const focus = new THREE.Vector3(...p).distanceTo(new THREE.Vector3(...l));
  const bounds = SHOTS.slice(1).map((x) => x.at);
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <AbsoluteFill style={{ filter: b > 0.02 ? `blur(${(b * 3.2).toFixed(2)}px)` : "none" }}>
        <ThreeCanvas width={width} height={height} flat shadows camera={{ fov, position: p }} gl={{ antialias: true }}>
          <Rig p={p} l={l} fov={fov} roll={roll} />
          <ShotAge.Provider value={sAge}><StationWorld t={t} cam={p} /></ShotAge.Provider>
          <PostFX focus={Math.min(focus, 60)} range={Math.max(2.4, focus * 0.55)} bokeh={2.8} frame={f} grain={0.18} />
        </ThreeCanvas>
      </AbsoluteFill>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 42%, rgba(0,0,0,0) 52%, rgba(8,6,10,.4) 100%)" }} />
      <AbsoluteFill style={{ background: gradeOf(t), mixBlendMode: "soft-light" }} />
      <Captions t={t} />
      {t < 0.4 ? <AbsoluteFill style={{ background: `rgba(10,8,6,${1 - t / 0.4})` }} /> : null}
      {!(timing as any).estimate ? <Audio src={staticFile("japan/narration.wav")} volume={1} /> : null}
      <Audio src={staticFile("japan/bed.wav")} volume={duck} />
      {[0, 12, 24, 36, 48].map((a) => sfx("wind", a, a < 22 ? 0.3 : a < 34 ? 0.55 : 0.3))}{sfx("insects", 0, 0.35)}{sfx("insects", 10.4, 0.3)}{sfx("insects", 20.8, 0.2)}
      {bounds.map((x) => sfx("whoosh", x - 0.15, 0.25))}
      {sfx("jingle", 0.6, 0.35)}
      {sfx("horn", A_ - 5.2, 0.5)}{sfx("bell", A_ - 5.0, 0.4)}{sfx("bell", A_ - 1.6, 0.35)}{sfx("clack", ss(3), 0.4)}{sfx("idle", ss(3) - 0.5, 0.35)}
      {sfx("brake", A_ - 2.3, 0.5)}{sfx("pass", A_ - 6.5, 0.4)}{sfx("door", A_ + 0.1, 0.5)}{sfx("step", A_ + 0.5, 0.4)}{sfx("tick", ss(4) + 3.6, 0.5)}{sfx("tick", ss(4) + 3.9, 0.5)}{sfx("tick", ss(4) + 4.2, 0.6)}{sfx("breath", ss(4) + 2.4, 0.4)}
      {sfx("snowstep", ss(5) + 2.6, 0.5)}{sfx("horn", B_ - 3.0, 0.4)}{sfx("bell", B_ - 3.0, 0.35)}{sfx("brake", B_ - 1.5, 0.5)}
      {sfx("door", B_ + 0.1, 0.5)}{sfx("sakura", ss(6) + 0.4, 0.5)}{sfx("step", B_ + 1.0, 0.4)}{sfx("school", ss(6) + 2.3, 0.45)}{sfx("jingle", se(6) - 1.4, 0.3)}
      {sfx("tick", ss(7), 0.5)}{sfx("jingle", ss(8) + 0.1, 0.3)}{sfx("sakura", ss(8) + 6.2, 0.4)}
      {sfx("clack", ss(9) - 0.2, 0.4)}{sfx("idle", ss(9), 0.3)}{sfx("breath", ss(9) + 0.9, 0.35)}{sfx("pass", ss(9) + 2.2, 0.35)}{sfx("horn", se(9) - 0.6, 0.45)}{sfx("brake", se(9) - 0.2, 0.4)}{sfx("tading", se(9) + 0.6, 0.7)}
    </AbsoluteFill>
  );
};

/** Shorts cover (1080x1920). Render: npx remotion still src/index.ts StationThumb out\station_thumb.png */
export const StationThumb: React.FC = () => {
  const { width, height } = useVideoConfig();
  const [ok, setOk] = React.useState(false); const { delayRender, continueRender } = useDelayRender();
  React.useEffect(() => { const h = delayRender("fonts"); loadJapanFonts().then(() => { setOk(true); continueRender(h); }); }, [delayRender, continueRender]);
  if (!ok) return <AbsoluteFill style={{ background: "#0c0a08" }} />;
  const t = 18.1; const p: V3 = [10.5, 0.95, 1.6]; const l: V3 = [3.0, 1.5, 3.0];
  const stroke: React.CSSProperties = { fontFamily: "'Lilita One', sans-serif", textTransform: "uppercase", WebkitTextStroke: "20px #140a0c", paintOrder: "stroke fill", textShadow: "0 14px 0 rgba(0,0,0,.5), 0 0 60px rgba(0,0,0,.7)", lineHeight: 0.88, position: "absolute", left: 0, right: 0, textAlign: "center" };
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <ThreeCanvas width={width} height={height} flat shadows camera={{ fov: 46, position: p }} gl={{ antialias: true }}>
        <Rig p={p} l={l} fov={46} roll={-0.03} />
        <StationWorld t={t} cam={p} />
        <PostFX focus={7} range={16} bokeh={2.6} frame={0} grain={0.14} />
      </ThreeCanvas>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 40% 48%, rgba(255,230,170,.22) 0%, rgba(0,0,0,0) 45%)", mixBlendMode: "screen" }} />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0) 38%, rgba(6,4,14,.7) 100%)" }} />
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(10,8,20,.85) 0%, rgba(10,8,20,0) 34%, rgba(10,8,20,0) 58%, rgba(10,8,20,.9) 100%)" }} />
      <div style={{ ...stroke, top: 70, fontSize: 330, color: "#ffd84a", WebkitTextStroke: "28px #140a0c" }}>1</div>
      <div style={{ ...stroke, top: 400, fontSize: 150, color: "#fff" }}>passenger.</div>
      <div style={{ ...stroke, bottom: 190, fontSize: 118, color: "#fff" }}>A whole station</div>
      <div style={{ ...stroke, bottom: 40, fontSize: 150, color: "#ff4a3a" }}>why?</div>
    </AbsoluteFill>
  );
};
