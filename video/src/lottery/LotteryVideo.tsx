import * as THREE from "three";
import React, { useLayoutEffect } from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig, useDelayRender } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { PostFX } from "../hotel/PostFX";
import { loadFonts } from "../full/fonts";
import { Char, ShotAge, Bx, Cy, Sp, M, Glow, type V3 } from "../eiffel/kit";
import { facePerf, type FaceKey } from "../full/face";
import { SENT, TOTAL, ss, se, clamp, sm } from "./timeline";
import { Shop, Office, TicketMesh, HeldTicket, Stack } from "./world";
import { ltx } from "./tex";
import timing from "./timing.json";

export const FPS = 30;
export const LOTTERY_TOTAL = TOTAL;
type Cam = { p: V3; l: V3; fov: number; roll?: number };
const lv = (a: number[], b: number[], k: number) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k] as V3;
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const ez = (u: number) => { const k = clamp(u); return 0.55 * k + 0.45 * sm(k); };
const K = (l: [number, string][]): FaceKey[] => l.map(([t, e]) => ({ t, e }));
const TINT = "#fff4e0";
const OFF = 100; // the office lives at its own x offset

type Shot = { id: string; at: number; off?: number; cam: (u: number, t: number) => Cam; render: (t: number, c: V3) => React.ReactNode };
const ch = (id: string, look: string, t: number, p: V3, c: V3, seed: number, keys: FaceKey[], extra: Partial<React.ComponentProps<typeof Char>> = {}) =>
  <Char key={id} look={look} t={t} p={p} cam={c} scale={1.12} tint={TINT} seed={seed} face={facePerf(keys, t, seed)} {...extra} />;
const lerpPath = (t: number, a: number, b: number, from: V3, to: V3) => { const u = sm(clamp((t - a) / (b - a))); return [from[0] + (to[0] - from[0]) * u, 0, from[2] + (to[2] - from[2]) * u] as V3; };

const S1 = ss(1), S2 = S1 + 3.6;
const shopBack = (t: number, c: V3, kA: FaceKey[], kB: FaceKey[], ex: { a?: V3; b?: V3; aH?: React.ReactNode; bH?: React.ReactNode; pose?: any } = {}) => (
  <>{ch("clA", "clerkA", t, ex.a ?? [-1.2, 0, -1.5], c, 31, kA, { handR: ex.aH, pose: ex.pose })}{ch("clB", "clerkB", t, ex.b ?? [1.4, 0, -1.5], c, 32, kB, { handL: ex.bH })}</>
);
const SHOTS: Shot[] = [
  { id: "open", at: 0, cam: (u) => ({ p: lv([5, 3.4, 7], [1.6, 1.9, 3.5], ez(u)), l: lv([0, 1.7, -1], [-0.4, 1.7, -1.4], u), fov: 52, roll: 0.05 * (1 - u) }),
    render: (t, c) => <><Shop />{shopBack(t, c, K([[0, "smug"], [2.2, "grin"]]), K([[0, "grin"], [2.5, "smug"]]), { aH: HeldTicket })}<Glow p={[-0.7, 1.9, -1.1]} s={2.2} c="#ffe36a" o={0.45} /></> },
  { id: "enter", at: S1, cam: (u) => ({ p: lv([-7.2, 1.5, 6.2], [-3.2, 1.7, 4.3], ez(u)), l: lv([-2, 1.4, 1.2], [0.4, 1.5, 1.6], u), fov: 54 }),
    render: (t, c) => <><Shop />{ch("bob", "coupon", t, lerpPath(t, S1 + 0.2, S1 + 3.4, [-7.4, 0, 3.4], [0.8, 0, 1.9]), c, 41, K([[0, "happy"], [3, "neutral"]]), { pose: t < S1 + 3.4 ? "walk" : "idle", gait: 1, amp: 1 })}{shopBack(t, c, K([[0, "neutral"]]), K([[0, "neutral"]]))}
      <mesh position={[-8.84, 3.6, 0.2]} rotation={[0, Math.PI / 2, 0]}><planeGeometry args={[1.5, 1.9]} /><meshBasicMaterial map={ltx("cal2001")} /></mesh></> },
  { id: "hand", at: S2, cam: (u) => ({ p: lv([2.4, 1.55, 3.9], [1.2, 1.5, 2.9], ez(u)), l: lv([-0.4, 1.4, -0.8], [-0.2, 1.3, -0.6], u), fov: 50 }),
    render: (t, c) => { const u = ez((t - (S2 + 0.5)) / 1.6); const tp = lv([0.4, 1.2, 1.5], [-0.1, 0.93, -0.2], u); return <><Shop />{ch("bob", "coupon", t, [0.8, 0, 1.9], c, 41, K([[0, "hopeful"]]), { pose: "point" })}{shopBack(t, c, K([[0, "neutral"], [S2 + 2.2, "smug"]]), K([[0, "neutral"]]), { a: [-0.3, 0, -1.0] })}<TicketMesh p={tp} r={[-Math.PI / 2 + 0.3 * (1 - u), 0, 0]} s={1.1} /></>; } },
  { id: "ticket", at: ss(2), cam: (u) => ({ p: lv([0, 4.4, 1.7], [0, 2.5, 0.75], ez(u)), l: lv([0, 0.9, 0], [0, 0.9, 0], u), fov: 42, roll: 0.05 }),
    render: (t, c) => <><Shop /><TicketMesh p={[0, 0.915, 0]} r={[-Math.PI / 2, 0, 0.05]} s={2.4} glow={0.5 + 0.2 * Math.sin(t * 5)} />{shopBack(t, c, K([[0, "shock"]]), K([[0, "shock"]]))}</> },
  { id: "pretend", at: ss(3), cam: (u) => ({ p: lv([0.4, 1.0, 5.4], [0.1, 1.4, 3.2], ez(u)), l: lv([-0.2, 1.7, -1.4], [-0.1, 1.9, -1.4], u), fov: 54 }),
    render: (t, c) => <><Shop />{ch("bob", "coupon", t, lerpPath(t, ss(3) + 0.8, ss(3) + 3.4, [0.8, 0, 1.9], [-7.2, 0, 3.4]), c, 41, K([[0, "neutral"]]), { pose: t > ss(3) + 0.8 ? "walk" : "idle" })}{shopBack(t, c, K([[0, "smug"], [ss(3) + 1.5, "grin"]]), K([[0, "grin"]]), { aH: HeldTicket, pose: "hold" })}</> },
  { id: "ask", at: ss(4), off: OFF, cam: (u) => ({ p: lv([-3.2, 1.7, 6], [-1.2, 1.6, 4.4], ez(u)), l: [0, 1.5, -1.8], fov: 52 }),
    render: (t, c) => <><Office />{ch("bob", "coupon", t, [-0.4, 0, 1.8], c, 41, K([[0, "worried"], [ss(4) + 1.5, "hopeful"]]), { pose: "hold" })}{ch("off", "sam", t, [0.2, 0, -2.9], c, 51, K([[0, "deadpan"], [ss(4) + 1.4, "bored"]]))}</> },
  { id: "refuse", at: ss(5), off: OFF, cam: (u) => ({ p: lv([1.7, 1.8, 0.9], [0.7, 1.55, -0.1], ez(u)), l: lv([0, 1.3, -1.9], [-0.1, 1.1, -1.8], u), fov: 50 }),
    render: (t, c) => { const st = ss(5) + 1.6; const d = clamp((t - st) / 0.12); const y = mix(1.7, 0.93, 1 - (1 - d) * (1 - d)) + (t > st + 0.12 ? Math.max(0, 0.18 * (1 - (t - st - 0.12) * 4)) * 0 : 0); const gv = ss(5) + 3.2; const gd = t > gv ? Math.abs(Math.sin((t - gv) * 9)) * Math.max(0, 1 - (t - gv) * 1.2) : 0;
      return <><Office />{ch("off", "sam", t, [0.2, 0, -2.9], c, 51, K([[0, "annoyed"], [ss(5) + 1.5, "smug"]]))}{ch("bob", "coupon", t, [-1.3, 0, -0.2], c, 41, K([[0, "worried"], [ss(5) + 1.7, "shock"]]), { pose: "idle" })}
        <group position={[-0.5, y, -1.6]}><Bx g={[0.34, 0.07, 0.2]} p={[0, 0.035, 0]} m={M("#c7312a", null, 0.6)} cast={false} /><Bx g={[0.12, 0.05, 0.12]} p={[0, 0.095, 0]} m={M("#4a2a14", null, 0.6)} cast={false} /><Cy r={0.045} h={0.2} p={[0, 0.2, 0]} m={M("#7a4a2a", null, 0.6)} cast={false} /><Sp r={0.085} p={[0, 0.33, 0]} m={M("#7a4a2a", null, 0.5)} /></group>{t > st + 0.1 ? <><mesh position={[-0.5, 0.925, -1.55]} rotation={[-Math.PI / 2, 0, 0.1]}><planeGeometry args={[0.75, 0.375]} /><meshBasicMaterial map={ltx("denied")} /></mesh></> : null}
        <Bx g={[0.28, 0.16, 0.16]} p={[0.9, 1.0 + gd * 0.25, -1.6]} m={wood2} cast={false} /></>; } },
  { id: "calendar", at: ss(6), off: OFF, cam: (u) => ({ p: lv([0, 2.9, 6], [0, 3.1, 3.4], ez(u)), l: [0, 3.2, -4.9], fov: 46 }),
    render: (t) => { const k = Math.min(3, Math.floor((t - ss(6)) / 0.5)); const f = ((t - ss(6)) % 0.5) / 0.5; const names = ["cal2001", "cal2002", "cal2003", "cal2004"]; return <><Office /><mesh position={[0, 3.2, -4.93]}><planeGeometry args={[1.7, 2.18]} /><meshBasicMaterial map={ltx(names[k])} /></mesh>{f < 0.35 && k > 0 ? <mesh position={[0, 3.2 + (1.09 * (f / 0.35)) * 0.5, -4.9]} scale={[1, Math.max(0.02, 1 - f / 0.35), 1]}><planeGeometry args={[1.7, 2.18]} /><meshBasicMaterial map={ltx(names[k - 1])} /></mesh> : null}</>; } },
  { id: "ombud", at: ss(7), off: OFF, cam: (u) => ({ p: [mix(-3.4, 2.8, ez(u)), 1.7, 3.9], l: [0, 1.5, -2.6], fov: 48 }),
    render: (t, c) => <><Office />{ch("om", "ombud", t, [0.2, 0, -2.9], c, 61, K([[0, "think"], [ss(7) + 1.6, "determined"]]), { handR: <mesh position={[0.02, -0.08, 0.1]}><torusGeometry args={[0.1, 0.02, 8, 20]} /><meshBasicMaterial color="#3a2a22" /></mesh> })}<Bx g={[0.7, 0.05, 0.9]} p={[-1.0, 0.93, -1.8]} m={M("#e8d8a0", null, 0.7)} cast={false} /></> },
  { id: "alone", at: ss(8), cam: (u) => ({ p: lv([-0.4, 1.3, 5.8], [3.2, 4.8, 13.8], ez(u)), l: lv([0, 1.5, 1.2], [0, 1.3, 2.0], u), fov: 54 }),
    render: (t, c) => { const looks = ["coupon", "granny", "teen", "sam", "honestC", "clerkB", "clerkA", "mia", "jo"]; return <><Shop />{looks.map((lk, i) => ch(`q${i}`, lk, t, [mix(0.6, 1.0, i % 2) - (i === 0 ? 0 : 0.4), 0, 2.2 + i * 1.5], c, 71 + i, K([[0, i % 3 ? "worried" : "sad"]]), { handR: HeldTicket }))}</>; } },
  { id: "report", at: ss(9), off: OFF, cam: (u) => ({ p: lv([-0.5, 4.4, 0.8], [-0.5, 2.7, -0.1], ez(u)), l: [-0.5, 0.9, -0.9], fov: 42, roll: -0.04 }),
    render: () => <><Office /><mesh position={[-0.5, 0.93, -0.9]} rotation={[-Math.PI / 2, 0, 0.08]}><planeGeometry args={[1.3, 1.78]} /><meshBasicMaterial map={ltx("report")} /></mesh></> },
  { id: "wall", at: ss(9) + 3.0, off: OFF, cam: (u) => ({ p: [mix(-4, 4, ez(u)), 2.6, 3.2], l: [mix(-3.4, 4.6, ez(u)), 2.7, -4.9], fov: 48 }),
    render: () => <><Office /><mesh position={[0, 2.5, -4.9]}><planeGeometry args={[11, 5.5]} /><meshBasicMaterial map={ltx("insiders")} /></mesh></> },
  { id: "money", at: ss(10), off: OFF, cam: (u) => ({ p: lv([-2, 0.9, 5], [1.5, 4.2, 6.4], ez(u)), l: [0, 1.1, 0.5], fov: 54 }),
    render: () => <><Office />{Array.from({ length: 24 }, (_, i) => <Stack key={i} p={[((i % 6) - 2.5) * 0.7, 0, Math.floor(i / 6) * 0.42 - 0.6]} n={4 + ((i * 5) % 9)} r={i * 0.3} />)}<Glow p={[0, 1.2, 0]} s={6} c="#9aff9a" o={0.18} /></> },
  { id: "rules", at: ss(11), cam: (u) => ({ p: lv([3.6, 1.9, 5.4], [1.8, 1.7, 3.6], ez(u)), l: lv([-0.4, 2.0, -1.6], [-0.6, 2.2, -1.8], u), fov: 52 }),
    render: (t, c) => <><Shop /><mesh position={[-1.2, 2.9, -5.03]}><planeGeometry args={[1.5, 2.1]} /><meshBasicMaterial map={ltx("rules")} /></mesh>{shopBack(t, c, K([[0, "neutral"], [ss(11) + 1.6, "happy"]]), K([[0, "neutral"]]), { a: [1.2, 0, -1.5], b: [3.4, 0, -1.5], pose: "point" })}<TicketMesh p={[0.6, 0.93, 0.1]} r={[-Math.PI / 2, 0, 0.2]} s={1.2} /></> },
  { id: "honest", at: ss(12), cam: (u) => ({ p: lv([0, 1.6, 8.6], [0, 1.6, 6.4], ez(u)), l: [0, 1.5, -1.4], fov: 56 }),
    render: (t, c) => <><Shop />{["clerkA", "clerkB", "honestC", "jo"].map((lk, i) => ch(`h${i}`, lk, t, [-2.4 + i * 1.6, 0, -1.5], c, 81 + i, K([[0, "happy"], [ss(12) + 0.5, "grin"]]), { pose: i % 2 ? "cheer" : "idle", power: 0.6 }))}</> },
  { id: "end", at: ss(13), cam: (u) => ({ p: lv([0.3, 1.6, 2.5], [0.1, 1.55, 1.8], ez(u)), l: [0, 0.95, 0], fov: 46 }),
    render: (t, c) => { const u = ez((t - (ss(13) + 0.4)) / 1.8); return <><Shop /><TicketMesh p={[0, 0.915, mix(-0.4, 0.7, u)]} r={[-Math.PI / 2, 0, 0.1]} s={1.5} glow={0.35} />{shopBack(t, c, K([[0, "smug"]]), K([[0, "smug"]]))}</>; } },
];
const wood2 = M("#7a4a2a", null, 0.6);
const shotIdx = (t: number) => { let k = 0; for (let i = 0; i < SHOTS.length; i++) if (t >= SHOTS[i].at) k = i; return k; };
const Rig: React.FC<{ p: number[]; l: number[]; fov: number; roll: number }> = ({ p, l, fov, roll }) => {
  const c = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  useLayoutEffect(() => { c.fov = fov; c.near = 0.1; c.far = 500; c.updateProjectionMatrix(); c.position.set(p[0], p[1], p[2]); c.up.set(0, 1, 0); c.lookAt(l[0], l[1], l[2]); c.rotateZ(roll); c.updateMatrixWorld(); });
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
  for (let i = 1; i < SHOTS.length; i++) { const B = SHOTS[i].at; if (Math.abs(t - B) < 0.14) return <AbsoluteFill style={{ background: `rgba(255,240,210,${0.55 * (1 - Math.abs(t - B) / 0.14)})` }} />; }
  return null;
};
const sfx = (name: string, at: number, vol = 0.6) => <Sequence key={`${name}${at}`} from={Math.max(0, Math.round(at * FPS))} layout="none"><Audio src={staticFile(`lottery/sfx_${name}.wav`)} volume={vol} /></Sequence>;
const BED = 0.14;
const duck = (f: number) => { const t = f / FPS; for (const s of SENT) if (t > s.start - 0.25 && t < s.end + 0.35) return BED * 0.5; return BED; };

export const LotteryVideo: React.FC = () => {
  const f = useCurrentFrame(); const { width, height } = useVideoConfig(); const t = f / FPS;
  const [ok, setOk] = React.useState(false); const { delayRender, continueRender } = useDelayRender();
  React.useEffect(() => { const h = delayRender("fonts"); loadFonts().then(() => { setOk(true); continueRender(h); }); }, [delayRender, continueRender]);
  if (!ok) return <AbsoluteFill style={{ background: "#120c0a" }} />;
  const si = shotIdx(t); const S = SHOTS[si]; const d = (SHOTS[si + 1]?.at ?? TOTAL) - S.at; const s = t - S.at; const u = clamp(s / d);
  const ox = S.off ?? 0; const cam = S.cam(u, t);
  const jit = (a: number) => Math.sin(t * 0.9 + a) * 0.012 + Math.sin(t * 2.3 + a * 2) * 0.005;
  const p: V3 = [cam.p[0] + ox + jit(0), cam.p[1] + jit(1), cam.p[2] + jit(2)]; const l: V3 = [cam.l[0] + ox, cam.l[1] + jit(3) * 0.5, cam.l[2]];
  const focus = new THREE.Vector3(...p).distanceTo(new THREE.Vector3(...l)); const local: V3 = [p[0] - ox, p[1], p[2]];
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <ThreeCanvas width={width} height={height} flat shadows camera={{ fov: cam.fov, position: p }} gl={{ antialias: true }}>
        <fog attach="fog" args={["#efe6d4", 22, 60]} /><color attach="background" args={["#efe6d4"]} />
        <Rig p={p} l={l} fov={cam.fov} roll={(cam.roll ?? 0) + Math.sin(t * 0.6) * 0.004} />
        <ShotAge.Provider value={s}><group position={[ox, 0, 0]} key={S.id}>{S.render(t, local)}</group></ShotAge.Provider>
        <PostFX focus={Math.min(focus, 30)} range={Math.max(1.8, focus * 0.55)} bokeh={2.6} frame={f} grain={0.2} />
      </ThreeCanvas>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 42%, rgba(0,0,0,0) 50%, rgba(8,5,6,.38) 100%)" }} />
      <Captions t={t} /><Flash t={t} />
      {!(timing as any).estimate ? <Audio src={staticFile("lottery/narration.wav")} volume={1} /> : null}
      <Audio src={staticFile("lottery/bed.wav")} volume={duck} />
      {[0, 12, 24, 36, 48].map((a) => sfx("amb", a, 0.4))}
      {SHOTS.slice(1).map((x) => sfx("whoosh", x.at - 0.12, 0.3))}
      {sfx("chime", S1 + 3.2, 0.45)}{sfx("cha", ss(2) + 0.1, 0.5)}{sfx("click", ss(5) + 1.6, 0.7)}{sfx("click", ss(5) + 3.2, 0.6)}
      {[0, 1, 2, 3].map((i) => sfx("tick", ss(6) + i * 0.5, 0.4))}{sfx("sigh", ss(4) + 1.4, 0.4)}
      {sfx("tading", TOTAL - 2.4, 0.8)}
    </AbsoluteFill>
  );
};
/** vertical cover, NO text. Render: npx remotion still src/index.ts LotteryThumb out\lottery_thumb.png */
export const LotteryThumb: React.FC = () => {
  const { width, height } = useVideoConfig(); const t = 3;
  const [ok, setOk] = React.useState(false); const { delayRender, continueRender } = useDelayRender();
  React.useEffect(() => { const h = delayRender("fonts"); loadFonts().then(() => { setOk(true); continueRender(h); }); }, [delayRender, continueRender]);
  if (!ok) return <AbsoluteFill style={{ background: "#120c0a" }} />;
  const p: V3 = [1.2, 1.6, 3.4]; const l: V3 = [-0.3, 1.7, -1.4];
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <ThreeCanvas width={width} height={height} flat shadows camera={{ fov: 52, position: p }} gl={{ antialias: true }}>
        <fog attach="fog" args={["#efe6d4", 22, 60]} /><color attach="background" args={["#efe6d4"]} />
        <Rig p={p} l={l} fov={52} roll={0.05} />
        <Shop />{shopBack(t, p, K([[0, "smug"]]), K([[0, "grin"]]), { aH: HeldTicket })}<Glow p={[-0.7, 1.9, -1.1]} s={2.4} c="#ffe36a" o={0.5} />
        <PostFX focus={5.2} range={4} bokeh={2.2} frame={0} grain={0.16} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
