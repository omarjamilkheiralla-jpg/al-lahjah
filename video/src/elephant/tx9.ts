import * as THREE from "three";
import { cv } from "../emu/world";
import { memo, rnd } from "../eiffel/tex";
import { T } from "../showcase/tx";

type G = CanvasRenderingContext2D;
const grain = (g: G, w: number, h: number, seed: number, n: number, a = 0.06, s = 2) => { const r = rnd(seed); for (let i = 0; i < n; i++) { g.fillStyle = r() < 0.5 ? `rgba(0,0,0,${a})` : `rgba(255,255,255,${a})`; g.fillRect(r() * w, r() * h, 1 + r() * s, 1 + r() * s); } };
const FONT = "'Lilita One', 'Arial Black', sans-serif";
const outlined = (g: G, txt: string, x: number, y: number, size: number, fill: string, ink: string) => { g.font = `${size}px ${FONT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.lineWidth = size * 0.16; g.strokeStyle = ink; g.strokeText(txt, x, y); g.fillStyle = fill; g.fillText(txt, x, y); };
const sign = (bg0: string, bg1: string, edge: string, ink: string, lines: [string, number][], w = 768, h = 320) => () => cv(w, h, (g, W, H) => {
  const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, bg0); gr.addColorStop(1, bg1); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  const r = rnd(7); for (let i = 0; i < 90; i++) { g.strokeStyle = `rgba(0,0,0,${0.03 + r() * 0.06})`; g.lineWidth = 1 + r() * 2; g.beginPath(); const y = r() * H; g.moveTo(0, y); g.lineTo(W, y + (r() - 0.5) * 6); g.stroke(); }
  g.strokeStyle = edge; g.lineWidth = 18; g.strokeRect(12, 12, W - 24, H - 24); g.lineWidth = 4; g.strokeRect(30, 30, W - 60, H - 60);
  const n = lines.length; lines.forEach(([t, s], i) => outlined(g, t, W / 2, H * ((i + 1) / (n + 1)), s, ink, "rgba(255,255,255,.55)"));
  grain(g, W, H, 9, 3000, 0.07, 2);
}, false);
/** the throat board: human head with a short tube vs elephant head with a long tube (aspect 1.6) */
const throat = () => cv(1024, 640, (g, W, H) => {
  const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, "#f8f6ee"); gr.addColorStop(1, "#e4e0d2"); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  g.strokeStyle = "#8a8a8a"; g.lineWidth = 16; g.strokeRect(8, 8, W - 16, H - 16); grain(g, W, H, 3, 4000, 0.05, 2);
  const head = (cx: number, cy: number, sc: number, col: string, trunk: boolean) => {
    g.save(); g.translate(cx, cy); g.scale(sc, sc); g.fillStyle = col; g.strokeStyle = "#1c1c26"; g.lineWidth = 8;
    g.beginPath(); g.ellipse(0, 0, 90, 110, 0, 0, Math.PI * 2); g.fill(); g.stroke();
    if (trunk) { g.beginPath(); g.moveTo(40, 40); g.quadraticCurveTo(120, 100, 90, 220); g.lineTo(60, 215); g.quadraticCurveTo(80, 120, 20, 70); g.closePath(); g.fill(); g.stroke(); }
    g.fillStyle = "#1c1c26"; g.beginPath(); g.arc(25, -25, 9, 0, 7); g.fill();
    // throat tube
    g.strokeStyle = "#d8402e"; g.lineWidth = 16; g.lineCap = "round"; g.beginPath(); g.moveTo(-10, 40); g.quadraticCurveTo(-40, trunk ? 30 : 10, -50, trunk ? 150 : 70); g.stroke();
    g.restore();
  };
  head(270, 260, 1.15, "#f2d8b8", false); head(740, 250, 1.3, "#9a96a4", true);
  outlined(g, "HUMAN", 270, 80, 70, "#2a2a30", "rgba(255,255,255,.7)"); outlined(g, "ELEPHANT", 740, 70, 70, "#2a2a30", "rgba(255,255,255,.7)");
  outlined(g, "SHORT", 270, 560, 56, "#d8402e", "rgba(255,255,255,.7)"); outlined(g, "LONG", 740, 590, 56, "#d8402e", "rgba(255,255,255,.7)");
}, false);
/** vowels clear, consonants hard: two bars (no numbers) */
const bars = () => cv(1024, 640, (g, W, H) => {
  const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, "#f8f6ee"); gr.addColorStop(1, "#e4e0d2"); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  g.strokeStyle = "#8a8a8a"; g.lineWidth = 16; g.strokeRect(8, 8, W - 16, H - 16); grain(g, W, H, 4, 4000, 0.05, 2);
  const bar = (x: number, h: number, c0: string, c1: string, label: string) => { const gg = g.createLinearGradient(0, H - 130 - h, 0, H - 130); gg.addColorStop(0, c0); gg.addColorStop(1, c1); g.fillStyle = gg; g.strokeStyle = "#1c1c26"; g.lineWidth = 8; g.fillRect(x, H - 130 - h, 240, h); g.strokeRect(x, H - 130 - h, 240, h); g.fillStyle = "rgba(255,255,255,.35)"; g.fillRect(x + 14, H - 130 - h + 10, 40, h - 20); outlined(g, label, x + 120, H - 70, 52, "#2a2a30", "rgba(255,255,255,.7)"); };
  bar(160, 380, "#7ad070", "#3a9a48", "VOWELS"); bar(560, 120, "#f0a070", "#c8542e", "CONSONANTS");
  g.strokeStyle = "#1c1c26"; g.lineWidth = 6; g.beginPath(); g.moveTo(110, 60); g.lineTo(110, H - 130); g.lineTo(W - 80, H - 130); g.stroke();
}, false);
const bubble = (txt: string, w = 640, h = 300) => () => cv(w, h, (g, W, H) => {
  g.clearRect(0, 0, W, H); g.fillStyle = "#ffffff"; g.strokeStyle = "#1c1c26"; g.lineWidth = 12; g.lineJoin = "round";
  const r = 60, x = 14, y = 14, bw = W - 28, bh = H - 90; g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + bw, y, x + bw, y + bh, r); g.arcTo(x + bw, y + bh, x, y + bh, r); g.arcTo(x, y + bh, x, y, r); g.arcTo(x, y, x + bw, y, r);
  g.moveTo(W * 0.26, y + bh - 2); g.lineTo(W * 0.2, H - 12); g.lineTo(W * 0.4, y + bh - 2); g.fill(); g.stroke();
  g.fillStyle = "#ffffff"; g.fillRect(W * 0.27, y + bh - 14, W * 0.12, 22);
  outlined(g, txt, W / 2, y + bh / 2 + 4, txt.length > 8 ? 84 : 112, "#2a2a30", "rgba(255,255,255,0)");
}, false);
const daySky = () => cv(2048, 1024, (g, W, H) => {
  const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, "#3f86d0"); gr.addColorStop(0.35, "#7ab4e6"); gr.addColorStop(0.5, "#cfe6f4"); gr.addColorStop(0.52, "#dcecdc"); gr.addColorStop(1, "#9cb890"); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  const r = rnd(77); for (let i = 0; i < 46; i++) { const x = r() * W, y = H * (0.18 + r() * 0.3), s = 80 + r() * 190; for (let k = 0; k < 9; k++) { const gx = x + (r() - 0.5) * s * 1.4, gy = y + (r() - 0.5) * s * 0.25, rr = s * (0.25 + r() * 0.3); const rg = g.createRadialGradient(gx, gy, 0, gx, gy, rr); rg.addColorStop(0, "rgba(255,255,255,0.55)"); rg.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = rg; g.beginPath(); g.ellipse(gx, gy, rr * 1.5, rr * 0.55, 0, 0, 7); g.fill(); } }
}, false);
const WORDS = ["ANNYONG", "HELLO", "SIT", "NO", "GOOD", "LIE DOWN", "?"];
Object.assign(T, {
  signZoo: sign("#2c6a4a", "#1c4a34", "#f2d060", "#fff4d0", [["ZOO", 190]], 768, 340),
  signKoshik: sign("#f2ecd8", "#d8ccaa", "#2a6a4a", "#2a4a34", [["KOSHIK", 130], ["ASIAN ELEPHANT", 54]], 768, 360),
  signLab: sign("#e8eef4", "#c8d4e0", "#3a5a80", "#2a4a6a", [["SOUND LAB", 110]], 768, 280),
  daySky, boardThroat: throat, boardBars: bars,
  ...Object.fromEntries(WORDS.map((w) => ["bub" + w.replace(/[^A-Z?]/g, ""), bubble(w)])),
});
export const bubKey = (w: string) => "bub" + w.replace(/[^A-Z?]/g, "");
export const sx9 = (n: string, rx = 1, ry = 1) => memo(`sx9${n}${rx}${ry}`, () => { const t = T[n](); t.repeat.set(rx, ry); if (rx !== 1 || ry !== 1) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true; return t; });
