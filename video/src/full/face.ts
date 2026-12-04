import * as THREE from "three";
import { INKD, inkStroke, type Look } from "./paint";

/** Expressive face rig for the painted heads: continuous parameters (brows, lids, pupils, mouth, cheeks, effects) drawn per frame
 *  onto an overlay canvas that sits on the blank head. Presets blend with a springy overshoot, plus blinks, eye darts and talking. */
export type FaceP = {
  browL: number; browR: number;   // lift in px (+ up)
  tiltL: number; tiltR: number;   // inner end raised (+ worried/sad) or lowered (- angry), px
  openL: number; openR: number;   // eye openness 0..1.25 (1 = wide round, 0.5 = lidded)
  arc: number;                    // 0..1 happy closed eyes ^ ^
  lookX: number; lookY: number;   // pupil direction -1..1
  smile: number;                  // -1 frown .. 1 big smile (corner lift)
  mouthOpen: number;              // 0..1
  mouthW: number;                 // width scale
  teeth: number;                  // 0..1
  tongue: number;
  blush: number;
  sweat: number; vein: number; tear: number;
  tilt: number;                   // head roll (radians)
  pop: number;                    // head scale pop
  squint: number;                 // lower lid raise 0..1 (cheeks pushing up)
  smirk: number;                  // one corner higher (right), 0..1
};
export const P0: FaceP = { browL: 0, browR: 0, tiltL: 0, tiltR: 0, openL: 0.78, openR: 0.78, arc: 0, lookX: 0, lookY: 0, smile: 0, mouthOpen: 0, mouthW: 1, teeth: 0, tongue: 0, blush: 0, sweat: 0, vein: 0, tear: 0, tilt: 0, pop: 0, squint: 0, smirk: 0 };
const mk = (o: Partial<FaceP>): FaceP => ({ ...P0, ...o });
export const PRESETS: Record<string, FaceP> = {
  neutral: mk({}),
  deadpan: mk({ openL: 0.55, openR: 0.55, browL: -2, browR: -2, smile: -0.05 }),
  bored: mk({ openL: 0.42, openR: 0.42, browL: -6, browR: -6, smile: -0.25, lookY: -0.2, tilt: 0.05 }),
  happy: mk({ openL: 0.8, openR: 0.8, browL: 8, browR: 8, smile: 0.65, mouthOpen: 0.15, squint: 0.35, blush: 0.4 }),
  grin: mk({ openL: 0.7, openR: 0.7, browL: 12, browR: 12, smile: 0.9, mouthOpen: 0.45, teeth: 1, squint: 0.55, blush: 0.5, mouthW: 1.2 }),
  laugh: mk({ arc: 1, browL: 14, browR: 14, smile: 1, mouthOpen: 0.85, teeth: 1, tongue: 1, mouthW: 1.25, blush: 0.6, tilt: -0.06, pop: 0.05 }),
  smug: mk({ openL: 0.5, openR: 0.5, browL: 6, browR: -4, tiltR: -5, smile: 0.35, smirk: 1, mouthW: 0.9, squint: 0.15, lookX: 0.4 }),
  sad: mk({ openL: 0.65, openR: 0.65, browL: 4, browR: 4, tiltL: 22, tiltR: 22, smile: -0.7, lookY: -0.5, tear: 1, tilt: 0.04 }),
  worried: mk({ openL: 1.05, openR: 1.05, browL: 16, browR: 16, tiltL: 20, tiltR: 20, smile: -0.35, mouthOpen: 0.1, sweat: 1, mouthW: 0.85 }),
  nervous: mk({ openL: 1.1, openR: 1.1, browL: 14, browR: 14, tiltL: 18, tiltR: 18, smile: 0.1, mouthOpen: 0.1, teeth: 0.7, mouthW: 1.1, sweat: 1, lookX: 0.6 }),
  shock: mk({ openL: 1.28, openR: 1.28, browL: 28, browR: 28, tiltL: 6, tiltR: 6, smile: -0.1, mouthOpen: 0.9, mouthW: 0.65, pop: 0.09, sweat: 1 }),
  angry: mk({ openL: 0.62, openR: 0.62, browL: -2, browR: -2, tiltL: -26, tiltR: -26, smile: -0.8, mouthOpen: 0.25, teeth: 0.9, mouthW: 1.1, vein: 1, pop: 0.03 }),
  annoyed: mk({ openL: 0.45, openR: 0.45, browL: -6, browR: -6, tiltL: -14, tiltR: -14, smile: -0.5, lookX: -0.5, tilt: -0.04 }),
  jealous: mk({ openL: 0.6, openR: 0.6, browL: -2, browR: -2, tiltL: -12, tiltR: -12, smile: -0.4, lookX: 1, lookY: 0.1, mouthW: 0.9 }),
  smile: mk({ openL: 0.78, openR: 0.78, browL: 5, browR: 5, smile: 0.5, mouthOpen: 0, blush: 0.3, squint: 0.15 }),
  hopeful: mk({ openL: 1.0, openR: 1.0, browL: 14, browR: 14, tiltL: 16, tiltR: 16, smile: 0.35, mouthOpen: 0.12, lookY: 0.4, blush: 0.2 }),
  think: mk({ openL: 0.7, openR: 0.7, browL: 10, browR: -2, tiltR: -6, smile: -0.1, lookX: 0.7, lookY: 0.6, mouthW: 0.8, tilt: 0.07 }),
  relieved: mk({ openL: 0.4, openR: 0.4, browL: 10, browR: 10, tiltL: 10, tiltR: 10, smile: 0.5, mouthOpen: 0.3, mouthW: 1.0, blush: 0.3, tilt: 0.05 }),
  embarrassed: mk({ openL: 0.7, openR: 0.7, browL: 6, browR: 6, tiltL: 14, tiltR: 14, smile: 0.1, lookX: -0.8, lookY: -0.4, blush: 1, sweat: 1, mouthW: 0.8 }),
  panic: mk({ openL: 1.3, openR: 1.3, browL: 30, browR: 30, tiltL: 24, tiltR: 24, smile: -0.6, mouthOpen: 1, teeth: 0.6, mouthW: 1.05, sweat: 1, pop: 0.1, lookX: 0.3 }),
  determined: mk({ openL: 0.75, openR: 0.75, browL: -4, browR: -4, tiltL: -16, tiltR: -16, smile: 0.1, mouthW: 0.95, squint: 0.1 }),
  sleepy: mk({ openL: 0.12, openR: 0.12, browL: -4, browR: -4, smile: -0.1, mouthOpen: 0.2, tilt: 0.1 }),
};
const keys = Object.keys(P0) as (keyof FaceP)[];
const lerpP = (a: FaceP, b: FaceP, k: number): FaceP => { const o = { ...a }; for (const key of keys) (o as any)[key] = a[key] + (b[key] - a[key]) * k; return o; };
const outBack = (x: number) => { const c1 = 2.2, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
const hash = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

export type FaceKey = { t: number; e: string; hold?: boolean };
export type Talk = { t0: number; t1: number }[];
/** blend between timed expression keys (springy), add blinks, eye darts, breathing and optional talking */
export const facePerf = (keysList: FaceKey[], t: number, seed = 1, talk?: Talk): FaceP => {
  let i = 0; for (let k = 0; k < keysList.length; k++) if (keysList[k].t <= t) i = k;
  const cur = PRESETS[keysList[i].e] ?? P0; const prev = PRESETS[keysList[Math.max(0, i - 1)].e] ?? P0;
  const u = Math.min(1, Math.max(0, (t - keysList[i].t) / 0.26)); const p = i === 0 ? cur : lerpP(prev, cur, outBack(u));
  const o = { ...p };
  // blink every ~3.4 s (double blink sometimes)
  const per = 3.2 + hash(seed) * 1.6; const bt = ((t + hash(seed + 3) * per) % per); let bl = 1;
  if (bt < 0.14) bl = Math.abs(bt - 0.07) / 0.07; else if (hash(Math.floor((t + 1) / per) + seed) > 0.7 && bt > 0.26 && bt < 0.4) bl = Math.abs(bt - 0.33) / 0.07;
  if (o.arc < 0.5) { o.openL *= bl; o.openR *= bl; }
  // eye darts
  const slot = Math.floor(t * 1.25 + seed * 3); const dx = (hash(slot) - 0.5) * 0.36, dy = (hash(slot + 9) - 0.5) * 0.2; const dk = 0.5 - 0.5 * Math.cos(Math.min(1, (t * 1.25 + seed * 3 - slot) * 6) * Math.PI);
  o.lookX = Math.max(-1, Math.min(1, o.lookX + dx * dk)); o.lookY = Math.max(-1, Math.min(1, o.lookY + dy * dk));
  // idle life: brows and breathing
  const fl = Math.sin(t * 1.3 + seed) * 0.9; o.browL += fl; o.browR -= fl * 0.6; o.tilt += Math.sin(t * 0.8 + seed) * 0.012; o.pop += Math.sin(t * 2.4 + seed) * 0.006;
  if (talk) for (const w of talk) if (t >= w.t0 && t <= w.t1) { const x = (t - w.t0) * 7.5 + hash(w.t0) * 6; o.mouthOpen = Math.max(o.mouthOpen, 0.25 + 0.55 * Math.abs(Math.sin(x))); o.mouthW = o.mouthW * (0.85 + 0.3 * Math.abs(Math.sin(x * 0.5 + 1))); o.browL += 3 * Math.abs(Math.sin(x * 0.4)); o.pop += 0.012; }
  return o;
};

const makeCanvas = () => { const c = document.createElement("canvas"); c.width = 1024; c.height = 1024; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return { c, g: c.getContext("2d")!, t }; };
export const newFaceSurface = makeCanvas;

/** draw the face onto the transparent overlay canvas (same head frame as paint.ts: 512, head at 78%, chin anchored) */
export const drawFace = (g: CanvasRenderingContext2D, look: Look, P: FaceP) => {
  const S = 512; g.setTransform(2, 0, 0, 2, 0, 0); g.clearRect(0, 0, S, S);
  const HK = look.hat ? 0.66 : 0.78; g.save(); g.translate(S / 2, S * 0.9); g.scale(HK, HK); g.translate(-S / 2, -S * 0.905);
  const cx = S / 2, cy = S * 0.5, rx = S * 0.41, ry = S * 0.405, ex = rx * 0.36 * (look.eyeGap ?? 1), ey = cy + ry * (look.toon ? 0.12 : 0.02);
  const skin = look.skin; const INK = INKD; g.lineCap = "round"; g.lineJoin = "round";
  // depth: soft forehead shadow under the fringe, cheek light, ears, nose, lashes
  if (look.hairStyle !== "bald") { g.save(); g.filter = "blur(14px)"; const fg = g.createLinearGradient(0, cy - ry * 0.62, 0, cy - ry * 0.2); fg.addColorStop(0, "rgba(60,40,40,.34)"); fg.addColorStop(1, "rgba(60,40,40,0)"); g.fillStyle = fg; g.beginPath(); g.ellipse(cx, cy - ry * 0.4, rx * 0.85, ry * 0.22, 0, 0, 7); g.fill(); g.restore(); }
  if (look.ears && !look.toon && look.hairStyle !== "bob") { for (const sd of [-1, 1]) { g.fillStyle = look.skin; g.strokeStyle = INK; g.lineWidth = 8; g.beginPath(); g.ellipse(cx + sd * (rx * 0.99), cy + ry * 0.06, 20, 32, sd * 0.15, 0, 7); g.fill(); g.stroke(); g.lineWidth = 4; g.beginPath(); g.arc(cx + sd * (rx * 0.99 + 3), cy + ry * 0.06, 9, -1, 1.6); g.stroke(); } }
  g.save(); g.filter = "blur(10px)"; g.fillStyle = "rgba(255,255,255,.22)"; for (const sd of [-1, 1]) { g.beginPath(); g.ellipse(cx + sd * rx * 0.52, cy + ry * 0.28, 40, 20, 0, 0, 7); g.fill(); } g.fillStyle = "rgba(120,90,80,.12)"; g.beginPath(); g.ellipse(cx, cy + ry * 0.92, rx * 0.5, 26, 0, 0, 7); g.fill(); g.restore();
  if (look.nose) { inkStroke(g, [[cx - 7, cy + ry * 0.22], [cx - 3, cy + ry * 0.3], [cx + 8, cy + ry * 0.31]], 5, 77); g.fillStyle = "rgba(255,255,255,.35)"; g.beginPath(); g.ellipse(cx - 2, cy + ry * 0.14, 6, 10, 0, 0, 7); g.fill(); }
  // blush
  if (P.blush > 0.02 && !look.toon) { g.save(); g.filter = "blur(10px)"; g.fillStyle = `rgba(240,110,120,${0.5 * P.blush})`; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(cx + s * rx * 0.58, cy + ry * 0.3, 44, 24, 0, 0, 7); g.fill(); } g.restore(); }
  const eye = (side: number, open: number, brow: number, tilt: number) => {
    const x = cx + side * ex; const wide = Math.min(1.3, Math.max(0.0, open));
    if (look.toon) {
      // reference eye: flat thick lid bar over a dark-brown D-shaped eye with a small white highlight
      g.save(); g.lineCap = "round"; const EB = "#4a3426", LB = "#33231a";
      const top = ey - 8 - (tilt * side) * 0.12; const px = x + P.lookX * 5; const hgt = 54 * (look.eyeSc ?? 1) * Math.min(1.15, Math.max(0, wide));
      if (P.arc > 0.5) { g.strokeStyle = LB; g.lineWidth = 15; g.beginPath(); g.moveTo(x - 30, top + 22); g.quadraticCurveTo(x, top - 14, x + 30, top + 22); g.stroke(); }
      else if (hgt < 9) { g.strokeStyle = LB; g.lineWidth = 15; g.beginPath(); g.moveTo(x - 30, top + 6); g.quadraticCurveTo(x, top + 16, x + 30, top + 6); g.stroke(); }
      else {
        const es = look.eyeSc ?? 1; const rw = 27 * es; g.fillStyle = EB; g.beginPath(); g.moveTo(px - rw, top); g.lineTo(px + rw, top); g.bezierCurveTo(px + rw, top + hgt * 0.55, px + rw * 0.55, top + hgt, px, top + hgt); g.bezierCurveTo(px - rw * 0.55, top + hgt, px - rw, top + hgt * 0.55, px - rw, top); g.closePath(); g.fill();
        g.fillStyle = "#ffffff"; g.beginPath(); g.arc(px - rw * 0.3 + P.lookX * 2, top + hgt * 0.3 + P.lookY * 3, 6.5, 0, 7); g.fill();
        g.strokeStyle = LB; g.lineWidth = 14; g.beginPath(); g.moveTo(x - 36, top - 1 + tilt * side * 0.15); g.lineTo(x + 36, top - 1 - tilt * side * 0.15); g.stroke();
      }
      g.restore(); return;
    }
    g.save(); g.translate(x, ey); g.scale(1.22, 1.22); g.translate(-x, -ey);
    if (P.arc > 0.5) { inkStroke(g, [[x - 42, ey + 14], [x - 22, ey - 8], [x, ey - 16], [x + 22, ey - 8], [x + 42, ey + 14]], 13, 60 + side); }
    else {
      const rw = 40, rh = 46 * (0.55 + 0.45 * Math.min(1.2, wide)); const lidFrac = 1 - Math.min(1, wide);
      g.save(); g.beginPath(); g.ellipse(x, ey, rw, rh, 0, 0, 7); g.clip();
      g.fillStyle = "#fffdf6"; g.fillRect(x - rw, ey - rh, rw * 2, rh * 2);
      const px = x + P.lookX * 17, py = ey + P.lookY * 15 + 2;
      g.fillStyle = INK; g.beginPath(); g.ellipse(px, py, 19, 22, 0, 0, 7); g.fill();
      g.fillStyle = "#7a5a46"; g.beginPath(); g.ellipse(px, py + 5, 11, 11, 0, 0, 7); g.fill(); g.fillStyle = INK; g.beginPath(); g.ellipse(px, py + 2, 9, 9, 0, 0, 7); g.fill();
      g.fillStyle = "#fff"; g.beginPath(); g.arc(px - 7, py - 8, 6, 0, 7); g.fill(); g.beginPath(); g.arc(px + 7, py + 8, 3, 0, 7); g.fill();
      // upper lid (skin colour) with angle from brow tilt
      const lidY = ey - rh + lidFrac * rh * 2 * 0.98; const slant = -tilt * 0.9 * side;
      g.fillStyle = skin; g.beginPath(); g.moveTo(x - rw - 6, ey - rh - 8); g.lineTo(x + rw + 6, ey - rh - 8); g.lineTo(x + rw + 6, lidY + slant * 0.5); g.quadraticCurveTo(x, lidY - 7 - slant * 0.1, x - rw - 6, lidY - slant * 0.5); g.closePath(); g.fill();
      // lower lid push (cheek squint)
      if (P.squint > 0.02) { const ly = ey + rh - P.squint * rh * 0.7; g.fillStyle = skin; g.beginPath(); g.moveTo(x - rw - 6, ey + rh + 8); g.lineTo(x + rw + 6, ey + rh + 8); g.lineTo(x + rw + 6, ly + 6); g.quadraticCurveTo(x, ly - 10, x - rw - 6, ly + 6); g.closePath(); g.fill(); }
      g.restore();
      g.lineWidth = 7; g.strokeStyle = INK; g.beginPath(); g.ellipse(x, ey, rw, rh, 0, Math.PI * 1.02, Math.PI * 1.98); if (lidFrac < 0.9) g.stroke();
      // lid line
      const lidLine = ey - rh + lidFrac * rh * 2 * 0.98; const sl = -tilt * 0.9 * side; inkStroke(g, [[x - rw - 2, lidLine - sl * 0.5 + 2], [x, lidLine - 7 - sl * 0.1], [x + rw + 2, lidLine + sl * 0.5 + 2]], 11, 31 + side);
      if (P.squint > 0.3) inkStroke(g, [[x - 34, ey + rh - P.squint * rh * 0.7 + 8], [x, ey + rh - P.squint * rh * 0.7 - 2], [x + 34, ey + rh - P.squint * rh * 0.7 + 8]], 8, 80 + side);
      if (P.tear > 0.5) { const ty = (Date.now() % 1) * 0; void ty; g.fillStyle = "#a8d8f2"; g.beginPath(); g.moveTo(x + side * 18, ey + rh * 0.8); g.quadraticCurveTo(x + side * 34, ey + rh * 1.7, x + side * 20, ey + rh * 1.9); g.quadraticCurveTo(x + side * 6, ey + rh * 1.7, x + side * 18, ey + rh * 0.8); g.fill(); g.lineWidth = 6; g.strokeStyle = INK; g.stroke(); }
    }
    g.restore();
  };
  const browF = (side: number, brow: number, tilt: number) => {
    const by = ey - (look.toon ? 70 + Math.min(brow, 12) : 84 + brow); const xin = cx + side * (ex - 36), xout = cx + side * (ex + 46);
    if (look.toon) {
      const a: [number, number] = [xout, by + 14 + tilt * 0.35], c: [number, number] = [(xin + xout) / 2 + side * 4, by - 16], b: [number, number] = [xin, by + 4 - tilt]; const N = 14; g.strokeStyle = INK; g.lineCap = "round";
      let px0 = a[0], py0 = a[1]; for (let k = 1; k <= N; k++) { const u = k / N; const x = (1 - u) * (1 - u) * a[0] + 2 * u * (1 - u) * c[0] + u * u * b[0]; const y = (1 - u) * (1 - u) * a[1] + 2 * u * (1 - u) * c[1] + u * u * b[1]; g.lineWidth = 7 + 21 * Math.pow(Math.sin(Math.PI * Math.min(1, u * 0.95 + 0.04)), 0.7); g.beginPath(); g.moveTo(px0, py0); g.lineTo(x, y); g.stroke(); px0 = x; py0 = y; }
      return;
    }
    inkStroke(g, [[xout, by + 6 + tilt * 0.35], [(xin + xout) / 2, by - 8], [xin, by + 2 - tilt]], 17, 41 + side);
  };
  eye(-1, P.openL, P.browL, P.tiltL); eye(1, P.openR, P.browR, P.tiltR);
  if (look.lash && P.arc < 0.5) { for (const sd of [-1, 1]) { const lx = cx + sd * ex; const open = sd < 0 ? P.openL : P.openR; if (open > 0.15) for (let k = 0; k < 3; k++) inkStroke(g, [[lx + sd * (44 + k * 2), ey - 8 + k * 8 - 22 * (open > 0.6 ? 1 : 0.4)], [lx + sd * (62 + k * 3), ey - 20 + k * 10 - 22 * (open > 0.6 ? 1 : 0.4)]], 6, 90 + k + sd); } }
  if (look.glasses) { g.strokeStyle = INK; g.lineWidth = 8; for (const sd of [-1, 1]) { g.beginPath(); g.ellipse(cx + sd * ex, ey, 66, 62, 0, 0, 7); g.stroke(); } inkStroke(g, [[cx - ex + 66, ey - 4], [cx + ex - 66, ey - 4]], 8, 71); g.fillStyle = "rgba(255,255,255,0.16)"; for (const sd of [-1, 1]) { g.beginPath(); g.ellipse(cx + sd * ex - 18, ey - 22, 20, 9, -0.6, 0, 7); g.fill(); } }
  browF(-1, P.browL, P.tiltL); browF(1, P.browR, P.tiltR);
  // mouth
  const my = cy + ry * 0.52 + (look.mustache ? 30 : 0); g.save(); g.translate(cx, my); g.scale(1.18, 1.18); g.translate(-cx, -my); const w = 56 * P.mouthW; const lift = P.smile * 30; const open = P.mouthOpen * 52;
  g.lineWidth = 11; g.strokeStyle = INK;
  if (look.toon) {
    const tw = w * 0.62 * (look.mouthSc ?? 1); const ly = my - 4;
    if (open < 6) { const sm0 = Math.max(0.25, P.smile + 0.35); const N = 14; const pts: [number, number][] = []; for (let k = 0; k <= N; k++) { const u = k / N * 2 - 1; pts.push([cx + u * tw * 1.15, ly + 10 - sm0 * 22 * Math.pow(Math.max(0, u + 0.25), 1.6) + sm0 * 6 * (1 - u * u) * 0 + (P.smile < -0.05 ? -P.smile * -16 * (1 - u * u) : 0)]); }
      g.strokeStyle = INK; g.lineCap = "round"; for (let k = 0; k < N; k++) { const u = k / N; g.lineWidth = 4 + 12 * Math.pow(Math.sin(Math.PI * (0.12 + 0.8 * u)), 0.7); g.beginPath(); g.moveTo(pts[k][0], pts[k][1]); g.lineTo(pts[k + 1][0], pts[k + 1][1]); g.stroke(); }
      if (P.smile > 0.3) { const e = pts[N]; inkStroke(g, [[e[0] + 2, e[1] - 4], [e[0] + 10, e[1] - 12], [e[0] + 8, e[1] - 22]], 6, 57); } }
    else { const oh = Math.min(46, open * 0.7); g.fillStyle = INK; g.beginPath(); g.moveTo(cx - tw * 0.8, ly - lift * 0.2); g.quadraticCurveTo(cx, ly - lift * 0.1 - 4, cx + tw * 0.8, ly - lift * 0.2); g.quadraticCurveTo(cx + tw * 0.7, ly + oh, cx, ly + oh + 4); g.quadraticCurveTo(cx - tw * 0.7, ly + oh, cx - tw * 0.8, ly - lift * 0.2); g.fill(); }
  } else if (open < 5) { // closed: a clean parabola, corners up for a smile, down for a frown, one corner higher for a smirk
    const pts: [number, number][] = []; for (let i = 0; i <= 8; i++) { const u = i / 4 - 1; pts.push([cx + u * w, my + lift * 0.45 - lift * 0.9 * u * u - P.smirk * 16 * Math.max(0, u) + P.smirk * 4 * Math.min(0, u)]); }
    inkStroke(g, pts, 11, 55);
    if (P.smile > 0.75) { for (const sd of [-1, 1]) { const ex2 = cx + sd * w, ey2 = my + lift * 0.45 - lift * 0.9 - (sd > 0 ? P.smirk * 16 : 0); inkStroke(g, [[ex2 + sd * 9, ey2 - 9], [ex2 + sd * 15, ey2 + 2], [ex2 + sd * 8, ey2 + 11]], 6, 56 + sd); } }
  } else {
    const topY = my - lift * 0.6; const botY = my + open * 0.9 + lift * 0.25;
    g.beginPath(); g.moveTo(cx - w, topY); g.quadraticCurveTo(cx, topY - 6 - lift * 0.15, cx + w, topY); g.quadraticCurveTo(cx + w * 0.9, botY + 14, cx, botY + 18); g.quadraticCurveTo(cx - w * 0.9, botY + 14, cx - w, topY); g.closePath();
    g.save(); g.clip(); g.fillStyle = "#5a1a24"; g.fillRect(cx - w - 4, topY - 8, w * 2 + 8, 200);
    if (P.tongue > 0.1) { g.fillStyle = "#e0707a"; g.beginPath(); g.ellipse(cx, botY + 6, w * 0.55, open * 0.38 + 6, 0, 0, 7); g.fill(); }
    if (P.teeth > 0.1) { g.fillStyle = "#fffdf4"; g.fillRect(cx - w, topY - 4, w * 2, 8 + P.teeth * (10 + open * 0.28)); }
    g.restore(); g.stroke();
  }
  g.restore();
  if (look.mustache) {
    g.fillStyle = look.hair; g.beginPath(); g.moveTo(cx, cy + ry * 0.4); g.quadraticCurveTo(cx - 70, cy + ry * 0.28, cx - 96, cy + ry * 0.5); g.quadraticCurveTo(cx - 40, cy + ry * 0.56, cx, cy + ry * 0.46);
    g.quadraticCurveTo(cx + 40, cy + ry * 0.56, cx + 96, cy + ry * 0.5); g.quadraticCurveTo(cx + 70, cy + ry * 0.28, cx, cy + ry * 0.4); g.fill(); g.lineWidth = 9; g.strokeStyle = INK; g.stroke();
  }
  // effects
  if (P.sweat > 0.3) { g.fillStyle = "#a8d8f2"; g.beginPath(); g.moveTo(cx + rx * 0.78, cy - ry * 0.56); g.quadraticCurveTo(cx + rx * 0.98, cy - ry * 0.24, cx + rx * 0.78, cy - ry * 0.12); g.quadraticCurveTo(cx + rx * 0.58, cy - ry * 0.24, cx + rx * 0.78, cy - ry * 0.56); g.fill(); g.lineWidth = 7; g.strokeStyle = INK; g.stroke(); }
  if (P.vein > 0.3) { g.strokeStyle = "#d8302a"; g.lineWidth = 9; const vx = cx - rx * 0.66, vy = cy - ry * 0.62; for (const d of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { g.beginPath(); g.moveTo(vx + d[0] * 6, vy + d[1] * 6); g.quadraticCurveTo(vx + d[0] * 18, vy + d[1] * 4, vx + d[0] * 24, vy + d[1] * 20); g.stroke(); } }
  g.restore();
};
