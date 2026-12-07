import * as THREE from "three";
import type { FaceP } from "../full/face";

/** "Rick" character painter: exact copy of the reference style measured from the 12 reference Shorts.
 *  Near-white round head with lavender shade, thick dark outline, tiny oval eyes, brow dashes, dash/grin mouths,
 *  pill torso with printed details, no neck. Everything is drawn on canvases (head 1024, torso 512x768). */
export const RINK = "#2a1a1d";
export type ROutfit = "tee" | "tie" | "suit" | "overalls" | "dress" | "vest" | "robe";
export type RHat = "cap" | "top" | "police" | "bowler" | "crown" | "bandana";
export type RLook = {
  hair: string; hairHi: string; hairStyle: "bowl" | "side" | "bald" | "curly" | "bun" | "tuft";
  hat?: RHat; hatColor?: string; hatTrim?: string;
  shirt: string; shirt2: string; outfit: ROutfit; tie?: string; accent?: string;
  stache?: "curl" | "thin"; stacheColor?: string; glasses?: boolean; skin?: string; pants: string; beard?: boolean;
};
export const RLOOKS: Record<string, RLook> = {
  ray: { hair: "#7a4a2e", hairHi: "#a2704a", hairStyle: "bowl", shirt: "#2f66bd", shirt2: "#1f4687", outfit: "tee", pants: "#2a1a1d" },
  coaster: { hair: "#8b5a34", hairHi: "#b98350", hairStyle: "tuft", hat: "cap", hatColor: "#d7342f", hatTrim: "#f08a7a", shirt: "#e6b43a", shirt2: "#b9892a", outfit: "overalls", accent: "#4d7fc4", pants: "#2a1a1d" },
  rich: { hair: "#3a2418", hairHi: "#5a3a28", hairStyle: "tuft", hat: "top", hatColor: "#f7f2e8", hatTrim: "#201820", shirt: "#f4efe6", shirt2: "#cfc6b8", outfit: "suit", accent: "#d82a3a", stache: "curl", stacheColor: "#3b2418", pants: "#2a1a1d" },
  clerk: { hair: "#2c2220", hairHi: "#524038", hairStyle: "bowl", shirt: "#e9ac31", shirt2: "#b9791f", outfit: "tie", tie: "#8a4a2c", pants: "#2a1a1d" },
  guard: { hair: "#2a2018", hairHi: "#4a3a2a", hairStyle: "bowl", hat: "police", hatColor: "#1e2a4a", hatTrim: "#d8b04a", shirt: "#26324f", shirt2: "#18213a", outfit: "tee", pants: "#2a1a1d" },
  king: { hair: "#8a8f98", hairHi: "#c4c8d0", hairStyle: "side", hat: "crown", hatColor: "#e8b838", shirt: "#c4262e", shirt2: "#8d1a22", outfit: "robe", stache: "thin", stacheColor: "#4a3a30", pants: "#2a1a1d" },
  auditor: { hair: "#7a3c28", hairHi: "#a85c40", hairStyle: "bun", shirt: "#7a4aa8", shirt2: "#55337a", outfit: "dress", glasses: true, pants: "#2a1a1d" },
  clara: { hair: "#c8602a", hairHi: "#e88c4a", hairStyle: "curly", shirt: "#3c9a8a", shirt2: "#276d62", outfit: "vest", accent: "#f2e6c8", pants: "#2a1a1d" },
};

const hash = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const cache = new Map<string, THREE.CanvasTexture>();
const mkTex = (c: HTMLCanvasElement) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };

/** head geometry in the 1024 canvas */
export const HC = { x: 512, y: 650, rx: 300, ry: 292 };

const wob = (a: number, s: number) => 1 + 0.010 * Math.sin(3 * a + s) + 0.007 * Math.sin(5 * a + 2 * s + 1) + 0.004 * Math.sin(9 * a + s * 3);
const headPath = (g: CanvasRenderingContext2D, s: number, grow = 0, cx = HC.x, cy = HC.y) => {
  g.beginPath();
  for (let i = 0; i <= 72; i++) {
    const a = (i / 72) * Math.PI * 2; const w = wob(a, s);
    const sy = Math.sin(a) > 0 ? 1 - 0.035 * Math.sin(a) : 1; // slightly flatter chin
    const x = cx + Math.cos(a) * (HC.rx + grow) * w; const y = cy + Math.sin(a) * (HC.ry + grow) * w * sy;
    if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
  }
  g.closePath();
};
const inkStroke = (g: CanvasRenderingContext2D, w: number, col = RINK) => {
  g.lineJoin = "round"; g.lineCap = "round"; g.strokeStyle = col; g.lineWidth = w; g.stroke();
};
const taper = (g: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, bend: number, w0: number, w1: number, col = RINK) => {
  // tapered brush stroke along a quadratic curve
  const mx = (x0 + x1) / 2, my = (y0 + y1) / 2; const dx = x1 - x0, dy = y1 - y0; const L = Math.hypot(dx, dy) || 1;
  const cx = mx - (dy / L) * bend, cy = my + (dx / L) * bend; const N = 18; const up: [number, number][] = [], dn: [number, number][] = [];
  for (let i = 0; i <= N; i++) {
    const u = i / N; const px = (1 - u) * (1 - u) * x0 + 2 * (1 - u) * u * cx + u * u * x1; const py = (1 - u) * (1 - u) * y0 + 2 * (1 - u) * u * cy + u * u * y1;
    const tx = 2 * (1 - u) * (cx - x0) + 2 * u * (x1 - cx), ty = 2 * (1 - u) * (cy - y0) + 2 * u * (y1 - cy); const tl = Math.hypot(tx, ty) || 1;
    const w = (w0 + (w1 - w0) * u) * (0.55 + 0.45 * Math.sin(Math.PI * Math.min(1, u * 0.9 + 0.1))) / 2;
    up.push([px - (ty / tl) * w, py + (tx / tl) * w]); dn.push([px + (ty / tl) * w, py - (tx / tl) * w]);
  }
  g.beginPath(); up.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); dn.reverse().forEach(([x, y]) => g.lineTo(x, y)); g.closePath(); g.fillStyle = col; g.fill();
};
const shade = (hex: string, k: number) => {
  const c = new THREE.Color(hex); c.offsetHSL(0, 0, k); return "#" + c.getHexString();
};

/* ---------------------------------------------------------------- HEAD */
const drawHair = (g: CanvasRenderingContext2D, L: RLook, s: number) => {
  if (L.hairStyle === "bald") return;
  const { x, y, rx, ry } = HC;
  const top = y - ry * 1.04;
  g.save();
  g.beginPath();
  // outer dome slightly bigger than the head
  g.moveTo(x - rx * 1.0, y - 40);
  g.bezierCurveTo(x - rx * 1.12, y - ry * 0.95, x - rx * 0.7, top - 14, x, top - 18);
  g.bezierCurveTo(x + rx * 0.72, top - 14, x + rx * 1.12, y - ry * 0.95, x + rx * 1.0, y - 28);
  // sideburn flick on the right
  g.lineTo(x + rx * 0.93, y + 4);
  g.lineTo(x + rx * 0.86, y - 52);
  // fringe line back to the left (gentle arc, a little lower on the right)
  const fr = L.hairStyle === "side" ? 30 : 0;
  g.bezierCurveTo(x + rx * 0.5, y - ry * 0.52 + fr, x - rx * 0.18, y - ry * 0.72 - fr, x - rx * 0.78, y - ry * 0.38);
  g.lineTo(x - rx * 0.9, y - 6);
  g.lineTo(x - rx * 1.0, y - 40);
  g.closePath();
  const gr = g.createLinearGradient(0, top - 20, 0, y - 20);
  gr.addColorStop(0, shade(L.hair, 0.04)); gr.addColorStop(0.55, L.hair); gr.addColorStop(1, shade(L.hair, -0.06));
  g.fillStyle = gr; g.fill();
  g.clip();
  // sheen + strand strokes
  g.globalAlpha = 0.4; g.fillStyle = L.hairHi;
  g.beginPath(); g.ellipse(x - rx * 0.28, top + 70, rx * 0.5, 34, -0.28, 0, Math.PI * 2); g.fill();
  g.globalAlpha = 0.22;
  for (let i = 0; i < 16; i++) {
    const a = -Math.PI + (i + 0.5) / 16 * Math.PI; const r0 = 0.3 + 0.15 * hash(i + s), r1 = 0.78 + 0.1 * hash(i * 3 + s);
    g.strokeStyle = i % 2 ? shade(L.hair, -0.09) : L.hairHi; g.lineWidth = 5 + 3 * hash(i + 9); g.lineCap = "round";
    g.beginPath(); g.moveTo(x + Math.cos(a) * rx * r0, y - 50 + Math.sin(a) * ry * r0 * 0.9); g.lineTo(x + Math.cos(a + 0.05) * rx * r1, y - 50 + Math.sin(a + 0.05) * ry * r1 * 0.9); g.stroke();
  }
  g.globalAlpha = 1;
  g.restore();
  // outline of the hair mass
  g.beginPath();
  g.moveTo(x - rx * 1.0, y - 40);
  g.bezierCurveTo(x - rx * 1.12, y - ry * 0.95, x - rx * 0.7, top - 14, x, top - 18);
  g.bezierCurveTo(x + rx * 0.72, top - 14, x + rx * 1.12, y - ry * 0.95, x + rx * 1.0, y - 28);
  g.lineTo(x + rx * 0.93, y + 4); g.lineTo(x + rx * 0.86, y - 52);
  g.bezierCurveTo(x + rx * 0.5, y - ry * 0.52 + fr, x - rx * 0.18, y - ry * 0.72 - fr, x - rx * 0.78, y - ry * 0.38);
  g.lineTo(x - rx * 0.9, y - 6); g.lineTo(x - rx * 1.0, y - 40); g.closePath();
  inkStroke(g, 24);
  // parting line
  g.beginPath(); g.moveTo(x + 8, top - 6); g.quadraticCurveTo(x + 14, y - ry * 0.85, x + 4, y - ry * 0.66); inkStroke(g, 11);
  if (L.hairStyle === "bun") { g.beginPath(); g.arc(x + rx * 0.05, top - 52, 62, 0, Math.PI * 2); g.fillStyle = L.hair; g.fill(); inkStroke(g, 22); }
  if (L.hairStyle === "curly") for (let i = 0; i < 9; i++) { const a = -Math.PI + (i + 0.5) / 9 * Math.PI; const px = x + Math.cos(a) * rx * 1.02, py = y - 30 + Math.sin(a) * ry * 1.0; g.beginPath(); g.arc(px, py, 54, 0, Math.PI * 2); g.fillStyle = L.hair; g.fill(); inkStroke(g, 18); }
  if (L.hairStyle === "tuft") { g.beginPath(); g.moveTo(x - 10, top - 14); g.quadraticCurveTo(x - 20, top - 80, x + 36, top - 70); g.quadraticCurveTo(x + 20, top - 40, x + 44, top - 8); g.closePath(); g.fillStyle = L.hair; g.fill(); inkStroke(g, 16); }
};

const drawHat = (g: CanvasRenderingContext2D, L: RLook, s: number) => {
  if (!L.hat) return;
  const { x, y, rx, ry } = HC; const top = y - ry; const c = L.hatColor ?? "#444"; const tr = L.hatTrim ?? shade(c, 0.2);
  const fill = (path: () => void, col: string, lw = 22, hi?: string) => { path(); const gr = g.createLinearGradient(0, top - 300, 0, y); gr.addColorStop(0, shade(col, 0.07)); gr.addColorStop(1, shade(col, -0.08)); g.fillStyle = gr; g.fill(); if (hi) { g.save(); g.clip(); g.globalAlpha = 0.4; g.fillStyle = hi; g.fillRect(x - rx * 1.2, top - 300, rx * 0.55, 600); g.restore(); } inkStroke(g, lw); };
  if (L.hat === "cap") {
    // dome
    fill(() => { g.beginPath(); g.moveTo(x - rx * 1.02, y - ry * 0.42); g.bezierCurveTo(x - rx * 1.05, top - 80, x + rx * 0.9, top - 96, x + rx * 1.04, y - ry * 0.4); g.quadraticCurveTo(x, y - ry * 0.5, x - rx * 1.02, y - ry * 0.42); g.closePath(); }, c, 24, tr);
    // seams + stitches (clipped to the dome)
    g.save(); g.beginPath(); g.moveTo(x - rx * 1.02, y - ry * 0.42); g.bezierCurveTo(x - rx * 1.05, top - 80, x + rx * 0.9, top - 96, x + rx * 1.04, y - ry * 0.4); g.quadraticCurveTo(x, y - ry * 0.5, x - rx * 1.02, y - ry * 0.42); g.closePath(); g.clip();
    g.strokeStyle = shade(c, -0.14); g.lineWidth = 8; g.beginPath(); g.moveTo(x, top - 60); g.quadraticCurveTo(x - 20, top - 20, x - 24, y - ry * 0.48); g.moveTo(x, top - 60); g.quadraticCurveTo(x + 140, top - 30, x + 190, y - ry * 0.46); g.moveTo(x, top - 60); g.quadraticCurveTo(x - 160, top - 30, x - 210, y - ry * 0.46); g.stroke();
    g.setLineDash([12, 12]); g.strokeStyle = tr; g.lineWidth = 5; g.beginPath(); g.moveTo(x - rx * 0.98, y - ry * 0.5); g.quadraticCurveTo(x, y - ry * 0.58, x + rx * 1.0, y - ry * 0.5); g.stroke(); g.setLineDash([]); g.restore();
    g.beginPath(); g.arc(x - 2, top - 58, 15, 0, Math.PI * 2); g.fillStyle = shade(c, -0.1); g.fill(); inkStroke(g, 8);
    // brim sticking out to the left
    fill(() => { g.beginPath(); g.moveTo(x - rx * 1.05, y - ry * 0.5); g.quadraticCurveTo(x - rx * 1.32, y - ry * 0.45, x - rx * 1.26, y - ry * 0.34); g.quadraticCurveTo(x - rx * 0.8, y - ry * 0.28, x - rx * 0.1, y - ry * 0.38); g.lineTo(x - rx * 0.1, y - ry * 0.5); g.closePath(); }, shade(c, -0.05), 20);
  } else if (L.hat === "top") {
    const bw = rx * 1.2, hh = 300;
    // brim
    g.beginPath(); g.ellipse(x, y - ry * 0.8, bw, 40, -0.03, 0, Math.PI * 2); g.fillStyle = "#f4eee2"; g.fill(); inkStroke(g, 20);
    // body
    fill(() => { g.beginPath(); g.moveTo(x - rx * 0.78, y - ry * 0.8); g.lineTo(x - rx * 0.72, top - hh + 40); g.quadraticCurveTo(x, top - hh - 4, x + rx * 0.72, top - hh + 40); g.lineTo(x + rx * 0.78, y - ry * 0.8); g.quadraticCurveTo(x, y - ry * 0.6, x - rx * 0.78, y - ry * 0.8); g.closePath(); }, c, 22, "#ffffff");
    g.beginPath(); g.ellipse(x, top - hh + 30, rx * 0.72, 22, 0, 0, Math.PI * 2); g.fillStyle = shade(c, -0.04); g.fill(); inkStroke(g, 12);
    // black band
    g.beginPath(); g.moveTo(x - rx * 0.77, y - ry * 0.92); g.quadraticCurveTo(x, y - ry * 0.72, x + rx * 0.77, y - ry * 0.92); g.lineTo(x + rx * 0.78, y - ry * 0.8); g.quadraticCurveTo(x, y - ry * 0.6, x - rx * 0.78, y - ry * 0.8); g.closePath(); g.fillStyle = tr; g.fill(); inkStroke(g, 8);
  } else if (L.hat === "police" || L.hat === "bowler") {
    fill(() => { g.beginPath(); g.moveTo(x - rx * 1.0, y - ry * 0.46); g.bezierCurveTo(x - rx * 1.0, top - 100, x + rx * 1.0, top - 100, x + rx * 1.0, y - ry * 0.46); g.closePath(); }, c, 24, shade(c, 0.2));
    g.beginPath(); g.moveTo(x - rx * 1.0, y - ry * 0.46); g.quadraticCurveTo(x, y - ry * 0.34, x + rx * 1.0, y - ry * 0.46); g.lineTo(x + rx * 1.0, y - ry * 0.56); g.quadraticCurveTo(x, y - ry * 0.44, x - rx * 1.0, y - ry * 0.56); g.closePath(); g.fillStyle = tr; g.fill(); inkStroke(g, 10);
    if (L.hat === "police") { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5; const r = i % 2 ? 14 : 30; g.lineTo(x + Math.cos(a) * r, top - 12 + Math.sin(a) * r); } g.closePath(); g.fillStyle = tr; g.fill(); inkStroke(g, 7); }
  } else if (L.hat === "crown") {
    fill(() => { g.beginPath(); g.moveTo(x - rx * 0.62, y - ry * 0.72); g.lineTo(x - rx * 0.7, top - 120); g.lineTo(x - rx * 0.34, top - 40); g.lineTo(x - rx * 0.1, top - 150); g.lineTo(x + rx * 0.16, top - 40); g.lineTo(x + rx * 0.44, top - 138); g.lineTo(x + rx * 0.66, top - 20); g.lineTo(x + rx * 0.66, y - ry * 0.7); g.quadraticCurveTo(x, y - ry * 0.55, x - rx * 0.62, y - ry * 0.72); g.closePath(); }, c, 20, "#fff2b0");
    for (const [cx2, cy2, col] of [[-0.3, 0.64, "#d82a3a"], [0.1, 0.66, "#3a7ad8"], [0.45, 0.64, "#2aa86a"]] as [number, number, string][]) { g.beginPath(); g.arc(x + rx * cx2, y - ry * cy2, 17, 0, Math.PI * 2); g.fillStyle = col; g.fill(); inkStroke(g, 6); }
  } else if (L.hat === "bandana") {
    fill(() => { g.beginPath(); g.moveTo(x - rx * 1.03, y - ry * 0.44); g.bezierCurveTo(x - rx * 1.05, top - 60, x + rx * 1.05, top - 60, x + rx * 1.03, y - ry * 0.44); g.quadraticCurveTo(x, y - ry * 0.6, x - rx * 1.03, y - ry * 0.44); g.closePath(); }, c, 22, tr);
  }
};

const drawFace = (g: CanvasRenderingContext2D, L: RLook, P: FaceP) => {
  const { x, y, rx, ry } = HC;
  const ex = rx * 0.35, ey = y - ry * 0.02; // eye centres
  const lx = P.lookX * 14, ly = -P.lookY * 10;
  const eye = (sx: number, open: number, browLift: number, tilt: number) => {
    const cx = x + sx * ex; const cy = ey;
    g.fillStyle = RINK; g.strokeStyle = RINK;
    if (P.arc > 0.5) { g.beginPath(); g.arc(cx, cy + 12, 34, Math.PI * 1.1, Math.PI * 1.9); g.lineWidth = 15; g.lineCap = "round"; g.stroke(); }
    else if (open < 0.32) { g.beginPath(); g.moveTo(cx - 38, cy + 6); g.quadraticCurveTo(cx, cy + 12, cx + 38, cy + 6); g.lineWidth = 19; g.lineCap = "round"; g.stroke(); }
    else if (open < 0.62) { // almond eye with a pupil touching the lid (reference "deadpan")
      const ry2 = 14 + open * 22; g.beginPath(); g.ellipse(cx, cy + 6, 40, ry2, 0, 0, Math.PI * 2); g.fillStyle = "#fffefd"; g.fill(); g.lineWidth = 11; g.stroke();
      g.save(); g.beginPath(); g.ellipse(cx, cy + 6, 40, ry2, 0, 0, Math.PI * 2); g.clip(); g.beginPath(); g.arc(cx + lx * 1.2, cy + 6 - ry2 * 0.2 + ly * 0.4, 17, 0, Math.PI * 2); g.fillStyle = RINK; g.fill(); g.restore();
      g.beginPath(); g.moveTo(cx - 46, cy + 6 - ry2 * 0.9); g.quadraticCurveTo(cx, cy + 6 - ry2 * 1.25, cx + 46, cy + 6 - ry2 * 0.9); g.lineWidth = 14; g.lineCap = "round"; g.stroke();
    } else if (open < 0.95) { g.beginPath(); g.ellipse(cx + lx * 0.5, cy + ly * 0.5, 20 + open * 6, 30 + open * 14, 0, 0, Math.PI * 2); g.fill(); }
    else { // wide ring eye with pupil
      const r = 40 + (open - 0.95) * 30; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fillStyle = "#fffefd"; g.fill(); g.lineWidth = 11; g.stroke();
      g.beginPath(); g.arc(cx + lx * 1.6, cy + ly * 1.4, 14, 0, Math.PI * 2); g.fillStyle = RINK; g.fill();
    }
    // brow: tapered dash, inner end lower when angry (tilt<0), higher when worried (tilt>0)
    const bx = x + sx * ex * 1.04; const by = ey - 78 - browLift * 1.5; const inner = sx > 0 ? -1 : 1; const len = 52 + (open > 0.95 ? 6 : 0);
    const tl = tilt * 0.9;
    const x0 = bx + inner * len, y0 = by - tl, x1 = bx - inner * len, y1 = by + tl * 0.2;
    if (open >= 0.95 && P.browL > 10) taper(g, x0, y0, x1, y1 - 8, -sx * 14, 19, 11); else taper(g, x0, y0, x1, y1, -sx * 10, 20, 13);
  };
  eye(-1, P.openL, P.browL, P.tiltL); eye(1, P.openR, P.browR, P.tiltR);
  // blush
  if (P.blush > 0.05) { g.save(); g.globalAlpha = 0.14 * P.blush; g.fillStyle = "#f08a86"; for (const sx of [-1, 1]) { g.beginPath(); g.ellipse(x + sx * rx * 0.62, y + ry * 0.2, 46, 26, 0, 0, Math.PI * 2); g.fill(); } g.restore(); }
  // mustache (behind mouth)
  const mx = x + P.smirk * 16, my = y + ry * 0.42;
  if (L.stache) {
    const sc = L.stacheColor ?? "#3b2418"; g.fillStyle = sc;
    if (L.stache === "curl") { for (const sg of [-1, 1]) { g.beginPath(); g.moveTo(x, y + ry * 0.2); g.bezierCurveTo(x + sg * 60, y + ry * 0.12, x + sg * 130, y + ry * 0.2, x + sg * 150, y + ry * 0.34); g.bezierCurveTo(x + sg * 168, y + ry * 0.3, x + sg * 160, y + ry * 0.2, x + sg * 142, y + ry * 0.22); g.bezierCurveTo(x + sg * 110, y + ry * 0.3, x + sg * 50, y + ry * 0.34, x, y + ry * 0.3); g.closePath(); g.fill(); inkStroke(g, 7); } g.strokeStyle = "#7a5238"; g.lineWidth = 4; g.beginPath(); g.moveTo(x - 90, y + ry * 0.23); g.quadraticCurveTo(x - 40, y + ry * 0.21, x - 6, y + ry * 0.25); g.moveTo(x + 90, y + ry * 0.23); g.quadraticCurveTo(x + 40, y + ry * 0.21, x + 6, y + ry * 0.25); g.stroke(); }
    else { g.beginPath(); g.moveTo(x - 90, y + ry * 0.3); g.quadraticCurveTo(x, y + ry * 0.16, x + 90, y + ry * 0.3); g.quadraticCurveTo(x, y + ry * 0.26, x - 90, y + ry * 0.3); g.fill(); inkStroke(g, 6); }
  }
  // mouth
  const w = 40 * P.mouthW; const open = P.mouthOpen; const sm = P.smile;
  g.fillStyle = RINK; g.strokeStyle = RINK; g.lineCap = "round"; g.lineJoin = "round";
  if (open < 0.14 && P.teeth < 0.25) {
    const curve = sm * 34; g.lineWidth = 12; g.beginPath(); g.moveTo(mx - w, my - curve * 0.1 + P.smirk * 4 + 5); g.quadraticCurveTo(mx, my + curve + (sm < 0 ? 0 : 6), mx + w, my - curve * 0.1 - P.smirk * 16); g.stroke();
    if (P.smirk > 0.4) { g.beginPath(); g.moveTo(mx + w, my - P.smirk * 16); g.quadraticCurveTo(mx + w + 14, my - P.smirk * 16 - 6, mx + w + 22, my - P.smirk * 16 - 24); g.lineWidth = 8; g.stroke(); }
  } else {
    const ww = (92 + 48 * P.mouthW) * (0.9 + 0.2 * sm); const depth = 22 + 96 * open + Math.max(0, sm) * 36;
    const topCurve = -sm * 12;
    g.beginPath(); g.moveTo(mx - ww, my + topCurve); g.quadraticCurveTo(mx, my + topCurve - 18, mx + ww, my + topCurve);
    g.quadraticCurveTo(mx + ww * 0.8, my + depth * 1.1, mx, my + depth * 1.18); g.quadraticCurveTo(mx - ww * 0.8, my + depth * 1.1, mx - ww, my + topCurve); g.closePath();
    g.fillStyle = "#3c1219"; g.fill();
    g.save(); g.clip();
    if (P.tongue > 0.1 || open > 0.5) { g.fillStyle = "#e0707a"; g.beginPath(); g.ellipse(mx, my + depth * 1.05, ww * 0.55, depth * 0.38, 0, 0, Math.PI * 2); g.fill(); }
    if (P.teeth > 0.2) { const th = 34 + 8 * P.teeth; g.fillStyle = "#fffdf6"; g.fillRect(mx - ww, my + topCurve - 20, ww * 2, th + 14); g.strokeStyle = "#7a6a62"; g.lineWidth = 4; for (let i = -3; i <= 3; i++) { g.beginPath(); g.moveTo(mx + i * ww * 0.27, my + topCurve - 14); g.lineTo(mx + i * ww * 0.27, my + topCurve + th); g.stroke(); } }
    g.restore();
    g.beginPath(); g.moveTo(mx - ww, my + topCurve); g.quadraticCurveTo(mx, my + topCurve - 18, mx + ww, my + topCurve); g.quadraticCurveTo(mx + ww * 0.8, my + depth * 1.1, mx, my + depth * 1.18); g.quadraticCurveTo(mx - ww * 0.8, my + depth * 1.1, mx - ww, my + topCurve); g.closePath(); inkStroke(g, 14);
  }
  // glasses
  if (L.glasses) { g.strokeStyle = RINK; g.lineWidth = 10; for (const sx of [-1, 1]) { g.beginPath(); g.arc(x + sx * ex, ey, 62, 0, Math.PI * 2); g.stroke(); } g.beginPath(); g.moveTo(x - ex + 60, ey - 6); g.lineTo(x + ex - 60, ey - 6); g.stroke(); }
  // sweat drop, tear, vein
  if (P.sweat > 0.1) { const dx = x + rx * 0.82, dy = y - ry * 0.55 + (1 - Math.min(1, P.sweat)) * 20; g.beginPath(); g.moveTo(dx, dy - 52); g.bezierCurveTo(dx + 38, dy - 4, dx + 34, dy + 34, dx, dy + 34); g.bezierCurveTo(dx - 34, dy + 34, dx - 38, dy - 4, dx, dy - 52); g.closePath(); const gr = g.createLinearGradient(dx - 30, dy - 40, dx + 30, dy + 34); gr.addColorStop(0, "#d5f2ff"); gr.addColorStop(1, "#5bb4e6"); g.fillStyle = gr; g.fill(); inkStroke(g, 9); g.beginPath(); g.ellipse(dx - 10, dy - 6, 6, 12, 0.3, 0, Math.PI * 2); g.fillStyle = "#ffffff"; g.fill(); }
  if (P.tear > 0.2) { const dx = x - ex, dy = ey + 70; g.beginPath(); g.moveTo(dx, dy); g.bezierCurveTo(dx + 24, dy + 40, dx + 20, dy + 70, dx, dy + 70); g.bezierCurveTo(dx - 20, dy + 70, dx - 24, dy + 40, dx, dy); g.fillStyle = "#8fd2f6"; g.fill(); inkStroke(g, 7); }
  if (P.vein > 0.4) { g.strokeStyle = "#d02a2e"; g.lineWidth = 9; const vx = x + rx * 0.55, vy = y - ry * 0.62; for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { g.beginPath(); g.moveTo(vx + a * 8, vy + b * 8); g.quadraticCurveTo(vx + a * 26, vy + b * 6, vx + a * 30, vy + b * 28); g.stroke(); } }
};

export const rickHead = (look: string, P: FaceP, seedN = 1, boil = 0) => {
  const L = RLOOKS[look] ?? RLOOKS.ray;
  // quantise face so cache stays small
  const q = (n: number, k = 8) => Math.round(n * k) / k;
  const key = `${look}|${seedN}|${boil}|${[P.openL, P.openR, P.browL / 4, P.browR / 4, P.tiltL / 4, P.tiltR / 4, P.arc, P.lookX, P.lookY, P.smile, P.mouthOpen, P.mouthW, P.teeth, P.tongue, P.blush, P.sweat, P.vein, P.tear, P.smirk].map((n) => q(n)).join(",")}`;
  const hit = cache.get(key); if (hit) return hit;
  const c = document.createElement("canvas"); c.width = 1024; c.height = 1024; const g = c.getContext("2d")!;
  const s = seedN * 1.7 + boil * 0.35;
  // head base
  headPath(g, s); const gr = g.createRadialGradient(HC.x - 70, HC.y - 110, 30, HC.x, HC.y + 20, HC.rx * 1.12);
  const sk = L.skin ?? "#fffdfb"; gr.addColorStop(0, sk); gr.addColorStop(0.62, shade(sk, -0.025)); gr.addColorStop(0.9, "#ece2ee"); gr.addColorStop(1, "#d6c8e0");
  g.fillStyle = gr; g.fill();
  // soft shadow of hair/hat on forehead + chin shade
  g.save(); headPath(g, s); g.clip(); const sh = g.createLinearGradient(0, HC.y - HC.ry, 0, HC.y - HC.ry * 0.2); sh.addColorStop(0, "rgba(120,90,110,0.30)"); sh.addColorStop(1, "rgba(120,90,110,0)"); g.fillStyle = sh; g.fillRect(0, 0, 1024, 1024);
  const sh2 = g.createLinearGradient(0, HC.y + HC.ry * 0.55, 0, HC.y + HC.ry); sh2.addColorStop(0, "rgba(140,110,170,0)"); sh2.addColorStop(1, "rgba(140,110,170,0.28)"); g.fillStyle = sh2; g.fillRect(0, 0, 1024, 1024); g.restore();
  headPath(g, s); inkStroke(g, 30);
  headPath(g, s + 0.4, -3); g.globalAlpha = 0.5; inkStroke(g, 9); g.globalAlpha = 1;
  drawFace(g, L, P);
  drawHair(g, L, s);
  drawHat(g, L, s);
  const t = mkTex(c); cache.set(key, t); return t;
};

/* ---------------------------------------------------------------- TORSO */
export const rickTorso = (look: string, boil = 0) => {
  const L = RLOOKS[look] ?? RLOOKS.ray; const key = `T|${look}|${boil}`; const hit = cache.get(key); if (hit) return hit;
  const c = document.createElement("canvas"); c.width = 512; c.height = 768; const g = c.getContext("2d")!;
  const cx = 256; const top = 40, bot = 724; const hw = 205;
  const pill = (grow = 0) => {
    g.beginPath(); const N = 80;
    for (let i = 0; i <= N; i++) {
      const u = i / N; const a = u * Math.PI * 2; const py = (top + bot) / 2 + Math.sin(a) * ((bot - top) / 2 + grow);
      const sq = Math.pow(Math.abs(Math.cos(a)), 0.78) * Math.sign(Math.cos(a));
      const waist = L.outfit === "dress" ? 0.85 + 0.2 * ((py - top) / (bot - top)) : 0.96 + 0.04 * Math.sin(((py - top) / (bot - top)) * Math.PI);
      const px = cx + sq * (hw + grow) * waist * (0.9 + 0.1 * Math.min(1, (py - top) / 140));
      if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
    }
    g.closePath();
  };
  pill(); const gr = g.createLinearGradient(cx - hw, 0, cx + hw, 0); gr.addColorStop(0, shade(L.shirt, 0.08)); gr.addColorStop(0.5, L.shirt); gr.addColorStop(1, L.shirt2);
  g.fillStyle = gr; g.fill();
  g.save(); pill(); g.clip();
  const gv = g.createLinearGradient(0, top, 0, bot); gv.addColorStop(0, "rgba(255,255,255,0.12)"); gv.addColorStop(0.7, "rgba(0,0,0,0)"); gv.addColorStop(1, "rgba(30,10,40,0.2)"); g.fillStyle = gv; g.fillRect(0, 0, 512, 768);
  // outfit prints
  const dot = (x: number, y: number, r: number, col: string, st = true) => { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fillStyle = col; g.fill(); if (st) inkStroke(g, 4, "#3a2a2a"); };
  if (L.outfit === "tee") { g.strokeStyle = shade(L.shirt2, -0.06); g.lineWidth = 6; g.lineCap = "round"; g.beginPath(); g.moveTo(cx - 90, 330); g.quadraticCurveTo(cx - 70, 380, cx - 100, 430); g.moveTo(cx + 80, 300); g.quadraticCurveTo(cx + 100, 350, cx + 70, 400); g.stroke(); }
  if (L.outfit === "tie") {
    g.fillStyle = "#fbf6ea"; g.beginPath(); g.moveTo(cx - 70, top + 10); g.lineTo(cx, 250); g.lineTo(cx + 70, top + 10); g.closePath(); g.fill(); inkStroke(g, 8);
    const tc = L.tie ?? "#8a4a2c"; g.beginPath(); g.moveTo(cx - 24, 120); g.lineTo(cx + 24, 120); g.lineTo(cx + 34, 330); g.lineTo(cx, 372); g.lineTo(cx - 34, 330); g.closePath(); g.fillStyle = tc; g.fill(); inkStroke(g, 7);
    g.save(); g.clip(); g.strokeStyle = shade(tc, 0.2); g.lineWidth = 8; for (let i = 0; i < 7; i++) { g.beginPath(); g.moveTo(cx - 40, 150 + i * 36); g.lineTo(cx + 40, 176 + i * 36); g.stroke(); } g.restore();
    g.beginPath(); g.rect(cx + 70, 330, 74, 80); g.fillStyle = shade(L.shirt, -0.03); g.fill(); inkStroke(g, 5); g.beginPath(); g.moveTo(cx + 120, 300); g.lineTo(cx + 120, 356); g.lineWidth = 12; g.strokeStyle = "#3a6ad0"; g.stroke();
  }
  if (L.outfit === "suit") {
    g.fillStyle = "#f9f6ee"; g.fillRect(cx - 30, top, 60, 700); g.strokeStyle = "#9a9080"; g.lineWidth = 6; g.beginPath(); g.moveTo(cx - 52, top + 20); g.lineTo(cx - 12, 360); g.lineTo(cx - 12, 680); g.moveTo(cx + 52, top + 20); g.lineTo(cx + 12, 360); g.lineTo(cx + 12, 680); g.stroke();
    for (const [by] of [[290], [390], [490]]) for (const sx of [-1, 1]) { dot(cx + sx * 42, by, 14, "#2a2024"); dot(cx + sx * 42 - 4, by - 4, 4, "#8a7a80", false); }
    g.beginPath(); g.arc(cx - 108, 150, 26, 0, Math.PI * 2); g.fillStyle = L.accent ?? "#d82a3a"; g.fill(); inkStroke(g, 6); g.beginPath(); g.arc(cx - 108, 150, 12, 0, Math.PI * 2); g.strokeStyle = "#8a141e"; g.lineWidth = 5; g.stroke(); g.fillStyle = "#3a8a4a"; g.beginPath(); g.ellipse(cx - 134, 188, 22, 11, 0.7, 0, Math.PI * 2); g.fill(); inkStroke(g, 4);
  }
  if (L.outfit === "overalls") {
    const dn = L.accent ?? "#4d7fc4"; g.fillStyle = dn; g.beginPath(); g.moveTo(cx - 120, 200); g.lineTo(cx + 120, 200); g.lineTo(cx + 170, 724); g.lineTo(cx - 170, 724); g.closePath(); g.fill(); inkStroke(g, 8);
    g.fillRect(cx - 120, 90, 36, 120); g.fillRect(cx + 84, 90, 36, 120); g.strokeStyle = "#2a1a1d"; g.lineWidth = 6; g.strokeRect(cx - 120, 90, 36, 120); g.strokeRect(cx + 84, 90, 36, 120);
    dot(cx - 100, 214, 18, "#f0c040"); dot(cx + 102, 214, 18, "#f0c040");
    g.beginPath(); g.rect(cx - 70, 300, 140, 100); g.fillStyle = shade(dn, 0.07); g.fill(); inkStroke(g, 5); g.setLineDash([8, 8]); g.strokeStyle = "#f0e0b0"; g.lineWidth = 3; g.strokeRect(cx - 62, 308, 124, 84); g.setLineDash([]);
    g.beginPath(); g.rect(cx + 8, 470, 88, 80); g.fillStyle = "#cc3a30"; g.fill(); inkStroke(g, 5); g.strokeStyle = "#f0e0b0"; g.lineWidth = 4; g.beginPath(); g.moveTo(cx + 8, 470); g.lineTo(cx + 96, 550); g.moveTo(cx + 96, 470); g.lineTo(cx + 8, 550); g.stroke();
  }
  if (L.outfit === "dress") { g.strokeStyle = shade(L.shirt2, -0.05); g.lineWidth = 6; g.beginPath(); g.moveTo(cx - 60, 300); g.quadraticCurveTo(cx - 90, 500, cx - 130, 700); g.moveTo(cx + 60, 300); g.quadraticCurveTo(cx + 90, 500, cx + 130, 700); g.stroke(); g.fillStyle = "#fbf6ea"; g.beginPath(); g.moveTo(cx - 60, top + 8); g.lineTo(cx, 170); g.lineTo(cx + 60, top + 8); g.closePath(); g.fill(); inkStroke(g, 7); dot(cx, 210, 8, "#f0c040"); }
  if (L.outfit === "vest") { g.fillStyle = L.accent ?? "#f2e6c8"; g.beginPath(); g.moveTo(cx - 64, top + 10); g.lineTo(cx - 64, 724); g.lineTo(cx + 64, 724); g.lineTo(cx + 64, top + 10); g.lineTo(cx, 220); g.closePath(); g.fill(); inkStroke(g, 7); for (let i = 0; i < 4; i++) dot(cx, 300 + i * 90, 12, "#6a4a30"); }
  if (L.outfit === "robe") { g.fillStyle = "#f4efe6"; g.beginPath(); g.moveTo(cx - 110, top + 8); g.lineTo(cx - 70, 160); g.lineTo(cx + 70, 160); g.lineTo(cx + 110, top + 8); g.closePath(); g.fill(); inkStroke(g, 6); for (let i = 0; i < 6; i++) { dot(cx - 90 + (i % 3) * 14 + i * 28, 90 + (i % 2) * 20, 6, "#2a1a1d", false); } g.fillStyle = "#e8b838"; g.fillRect(cx - 205, 470, 410, 46); g.strokeStyle = RINK; g.lineWidth = 6; g.strokeRect(cx - 205, 470, 410, 46); dot(cx, 493, 20, "#c4262e"); }
  g.restore();
  pill(); inkStroke(g, 30);
  const t = mkTex(c); cache.set(key, t); return t;
};
