import * as THREE from "three";
import { cv } from "../emu/world";
import { memo, rnd } from "../eiffel/tex";
import { T } from "../showcase/tx";

type G = CanvasRenderingContext2D;
const grain = (g: G, w: number, h: number, seed: number, n: number, a = 0.06, s = 2) => { const r = rnd(seed); for (let i = 0; i < n; i++) { g.fillStyle = r() < 0.5 ? `rgba(0,0,0,${a})` : `rgba(255,255,255,${a})`; g.fillRect(r() * w, r() * h, 1 + r() * s, 1 + r() * s); } };
const sign = (bg0: string, bg1: string, edge: string, ink: string, lines: [string, number][], w = 768, h = 320) => () => cv(w, h, (g, W, H) => {
  const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, bg0); gr.addColorStop(1, bg1); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  const r = rnd(7); for (let i = 0; i < 90; i++) { g.strokeStyle = `rgba(0,0,0,${0.03 + r() * 0.06})`; g.lineWidth = 1 + r() * 2; g.beginPath(); const y = r() * H; g.moveTo(0, y); g.lineTo(W, y + (r() - 0.5) * 6); g.stroke(); }
  g.strokeStyle = edge; g.lineWidth = 18; g.strokeRect(12, 12, W - 24, H - 24); g.lineWidth = 4; g.strokeRect(30, 30, W - 60, H - 60);
  g.textAlign = "center"; g.textBaseline = "middle"; const n = lines.length; lines.forEach(([t, s], i) => { const y = H * ((i + 1) / (n + 1)); g.font = `${s}px 'Lilita One', 'Arial Black', sans-serif`; g.lineJoin = "round"; g.lineWidth = s * 0.14; g.strokeStyle = "rgba(0,0,0,.35)"; g.strokeText(t, W / 2 + 3, y + 4); g.fillStyle = ink; g.fillText(t, W / 2, y); });
  grain(g, W, H, 9, 3000, 0.07, 2);
}, false);
const fur = (b0: string, b1: string, stripe: string, belly: string, seed: number) => () => cv(512, 512, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, b0); gr.addColorStop(0.62, b1); gr.addColorStop(1, belly); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  const r = rnd(seed);
  for (let i = 0; i < 16; i++) { const y = 20 + i * 28 + r() * 8; g.strokeStyle = stripe; g.globalAlpha = 0.5; g.lineWidth = 10 + r() * 8; g.lineCap = "round"; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w * 0.3, y - 14 + r() * 28, w * 0.7, y - 14 + r() * 28, w, y + (r() - 0.5) * 10); g.stroke(); }
  g.globalAlpha = 1;
  for (let i = 0; i < 2600; i++) { const x = r() * w, y = r() * h, len = 8 + r() * 22, a = 1.5 + (r() - 0.5) * 0.7; g.strokeStyle = r() < 0.5 ? "rgba(255,225,170,.5)" : "rgba(90,40,10,.4)"; g.globalAlpha = 0.1 + r() * 0.3; g.lineWidth = 1 + r() * 1.6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * len * 0.3, y + Math.sin(a) * len); g.stroke(); }
  g.globalAlpha = 1; grain(g, w, h, seed + 1, 5000, 0.06, 2);
}, true);
Object.assign(T, {
  catFur: fur("#d98a3c", "#c27228", "#8e4a16", "#f2dcb4", 41),
  catFurKit: fur("#e09a50", "#cc7e34", "#9a5a22", "#f6e6c4", 43),
  signStore: sign("#e8d8a8", "#c8b078", "#6a3a1a", "#5a2410", [["GENERAL", 112], ["STORE", 112]]),
  signCafe: sign("#2a4a3a", "#1c3428", "#d8c070", "#f6e8b0", [["CAFE", 120], ["& PUB", 70]]),
  signTown: sign("#5a3a22", "#3e2614", "#e8cc88", "#f6e8b8", [["WELCOME TO", 58], ["TALKEETNA", 100]], 1024, 360),
  signMayor: sign("#f2ecd8", "#d8ccaa", "#7a1a16", "#7a1a16", [["MAYOR", 150], ["STUBBS", 76]], 768, 360),
  signVet: sign("#e8f0ec", "#c8d8d0", "#2a6a5a", "#1c5a4a", [["VET", 150], ["CLINIC", 80]], 768, 360),
  signMyth: sign("#f4e8e0", "#e0ccc0", "#a01818", "#a01818", [["MYTH", 190]], 768, 320),
  sash: () => cv(512, 128, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#d8342c"); gr.addColorStop(1, "#8a1a16"); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = "#f2d060"; g.font = "bold 74px 'Lilita One', sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("MAYOR", w / 2, h / 2 + 4); grain(g, w, h, 5, 600, 0.08, 2); }, false),
  envelope: () => cv(256, 176, (g, w, h) => { g.fillStyle = "#f2ead4"; g.fillRect(0, 0, w, h); g.strokeStyle = "#b8a878"; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 0); g.lineTo(w / 2, h * 0.58); g.lineTo(w, 0); g.stroke(); g.strokeRect(2, 2, w - 4, h - 4); g.fillStyle = "#c8403a"; g.fillRect(w - 62, h - 52, 46, 36); g.fillStyle = "#3a5aa8"; g.fillRect(14, h - 30, 70, 5); g.fillRect(14, h - 20, 50, 5); grain(g, w, h, 6, 500, 0.06, 2); }, false),
  ballot: () => cv(256, 256, (g, w, h) => { g.fillStyle = "#f6f2e4"; g.fillRect(0, 0, w, h); g.strokeStyle = "#8a8a8a"; g.lineWidth = 4; g.strokeRect(10, 10, w - 20, h - 20); g.fillStyle = "#2a2a2a"; for (let i = 0; i < 4; i++) { g.fillRect(34, 40 + i * 48, 22, 22); g.fillRect(74, 46 + i * 48, 120 - (i % 2) * 30, 8); } g.strokeStyle = "#c01818"; g.lineWidth = 9; g.beginPath(); g.moveTo(36, 134); g.lineTo(46, 148); g.lineTo(64, 120); g.stroke(); grain(g, w, h, 3, 500, 0.05, 2); }, false),
  coins: () => cv(256, 256, (g, w, h) => { g.fillStyle = "#b88a2a"; g.fillRect(0, 0, w, h); const r = rnd(8); for (let i = 0; i < 90; i++) { const x = r() * w, y = r() * h, rr = 14 + r() * 10; const gg = g.createRadialGradient(x - 4, y - 4, 2, x, y, rr); gg.addColorStop(0, "#fff0a8"); gg.addColorStop(0.6, "#d8a830"); gg.addColorStop(1, "#7a5a14"); g.fillStyle = gg; g.beginPath(); g.arc(x, y, rr, 0, 7); g.fill(); g.strokeStyle = "rgba(60,36,6,.6)"; g.lineWidth = 2; g.stroke(); } }, true),
  asphaltWet: () => cv(512, 512, (g, w, h) => { g.fillStyle = "#6e6a62"; g.fillRect(0, 0, w, h); grain(g, w, h, 12, 14000, 0.12, 3); const r = rnd(3); for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "40,36,30" : "190,180,160"},.12)`; g.beginPath(); g.ellipse(r() * w, r() * h, 6 + r() * 20, 3 + r() * 9, r() * 3, 0, 7); g.fill(); } }, true),
  xray: () => cv(256, 256, (g, w, h) => { g.fillStyle = "#0a1a24"; g.fillRect(0, 0, w, h); g.strokeStyle = "#8ad0f0"; g.lineWidth = 7; g.lineCap = "round"; for (let i = 0; i < 6; i++) { g.beginPath(); g.ellipse(w / 2, 150, 50 + i * 4, 80 - i * 6, 0, Math.PI * 1.15, Math.PI * 1.85); g.stroke(); } g.beginPath(); g.moveTo(w / 2, 40); g.lineTo(w / 2, 220); g.stroke(); g.fillStyle = "rgba(140,210,240,.35)"; g.beginPath(); g.ellipse(w / 2 - 38, 150, 30, 54, 0.1, 0, 7); g.ellipse(w / 2 + 38, 150, 30, 54, -0.1, 0, 7); g.fill(); }, false),
  windowGlass: () => cv(256, 320, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#f6d8a0"); gr.addColorStop(0.55, "#e8b068"); gr.addColorStop(1, "#b87a40"); g.fillStyle = gr; g.fillRect(0, 0, w, h); const r = rnd(5); const hl = g.createLinearGradient(0, 0, w, h); hl.addColorStop(0.1, "rgba(255,255,255,0)"); hl.addColorStop(0.3, "rgba(255,250,235,.45)"); hl.addColorStop(0.42, "rgba(255,255,255,0)"); hl.addColorStop(0.62, "rgba(255,250,235,.22)"); hl.addColorStop(0.7, "rgba(255,255,255,0)"); g.fillStyle = hl; g.fillRect(0, 0, w, h); g.fillStyle = "rgba(90,50,30,.35)"; g.fillRect(0, 0, 26, h); g.fillRect(w - 26, 0, 26, h); for (let i = 0; i < 400; i++) { g.fillStyle = r() < 0.5 ? "rgba(255,255,255,.05)" : "rgba(60,30,10,.06)"; g.fillRect(r() * w, r() * h, 2, 2); } }, false),
  windowDark: () => cv(256, 320, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#52687a"); gr.addColorStop(1, "#2a3844"); g.fillStyle = gr; g.fillRect(0, 0, w, h); const hl = g.createLinearGradient(0, 0, w, h); hl.addColorStop(0.2, "rgba(255,255,255,0)"); hl.addColorStop(0.35, "rgba(220,235,250,.35)"); hl.addColorStop(0.5, "rgba(255,255,255,0)"); g.fillStyle = hl; g.fillRect(0, 0, w, h); }, false),
  tagOff: () => cv(256, 160, (g, w, h) => { g.fillStyle = "#e8e4d8"; g.fillRect(0, 0, w, h); g.strokeStyle = "#8a1a16"; g.lineWidth = 10; g.strokeRect(8, 8, w - 16, h - 16); g.fillStyle = "#8a1a16"; g.font = "bold 92px 'Lilita One', 'Arial Black', sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("OFF", w / 2, h / 2 + 6); }, false),
  catnip: () => cv(128, 128, (g, w, h) => { g.fillStyle = "#6aa04a"; g.fillRect(0, 0, w, h); grain(g, w, h, 4, 800, 0.1, 2); }, true),
});
export const sx8 = (n: string, rx = 1, ry = 1) => memo(`sx8${n}${rx}${ry}`, () => { const t = T[n](); t.repeat.set(rx, ry); if (rx !== 1 || ry !== 1) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true; return t; });
