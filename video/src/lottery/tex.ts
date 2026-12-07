import * as THREE from "three";
import { cv } from "../emu/world";
import { memo, rnd } from "../eiffel/tex";

const F = "'Lilita One', 'Arial Black', sans-serif";
type G = CanvasRenderingContext2D;
const speck = (g: G, w: number, h: number, seed: number, n: number, a = 0.05) => {
  const r = rnd(seed);
  for (let i = 0; i < n; i++) { g.fillStyle = r() < 0.5 ? `rgba(0,0,0,${a})` : `rgba(255,255,255,${a})`; g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2); }
};
const txt = (g: G, s: string, x: number, y: number, size: number, col: string, stroke?: string) => {
  g.font = `${size}px ${F}`; g.textAlign = "center"; g.textBaseline = "middle";
  if (stroke) { g.lineWidth = size * 0.14; g.strokeStyle = stroke; g.lineJoin = "round"; g.strokeText(s, x, y); }
  g.fillStyle = col; g.fillText(s, x, y);
};

const calendar = (year: string) => () => cv(512, 640, (g, w, h) => {
  g.fillStyle = "#f6f1e4"; g.fillRect(0, 0, w, h); g.fillStyle = "#c7312a"; g.fillRect(0, 0, w, 150);
  txt(g, year, w / 2, 78, 112, "#fff", "#7a1a14");
  g.strokeStyle = "rgba(60,50,50,.45)"; g.lineWidth = 3;
  for (let r = 0; r < 5; r++) for (let c = 0; c < 7; c++) { g.strokeRect(24 + c * 66, 190 + r * 80, 62, 74); g.fillStyle = "#3a3438"; g.font = `30px ${F}`; g.textAlign = "left"; g.fillText(String(r * 7 + c + 1 > 31 ? "" : r * 7 + c + 1), 30 + c * 66, 222 + r * 80); }
  for (const x of [90, 420]) { g.fillStyle = "#2a2a32"; g.beginPath(); g.arc(x, 24, 12, 0, 7); g.fill(); }
}, false);

export const TXT: Record<string, () => THREE.CanvasTexture> = {
  floor: () => cv(256, 256, (g, w, h) => { for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = (x + y) % 2 ? "#2f9f93" : "#f2eadb"; g.fillRect(x * 64, y * 64, 64, 64); } speck(g, w, h, 3, 1200, 0.05); }, true),
  wood: () => cv(256, 256, (g, w, h) => { g.fillStyle = "#b07a46"; g.fillRect(0, 0, w, h); const r = rnd(4); for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? "#a06c3c" : "#be8650"; g.fillRect(0, i * 32, w, 30); g.fillStyle = "rgba(60,30,10,.35)"; g.fillRect(0, i * 32 + 30, w, 2); } for (let i = 0; i < 260; i++) { g.fillStyle = "rgba(70,36,12,.18)"; g.fillRect(r() * w, r() * h, 20 + r() * 40, 1); } }, true),
  wallGreen: () => cv(256, 256, (g, w, h) => { g.fillStyle = "#7fbf7a"; g.fillRect(0, 0, w, h); g.fillStyle = "#c98a3a"; g.fillRect(0, h - 70, w, 70); g.fillStyle = "rgba(0,0,0,.14)"; g.fillRect(0, h - 72, w, 4); speck(g, w, h, 5, 1500, 0.04); }, true),
  wallTeal: () => cv(256, 256, (g, w, h) => { g.fillStyle = "#69c4c0"; g.fillRect(0, 0, w, h); g.fillStyle = "#f2eadb"; g.fillRect(0, h - 70, w, 70); g.fillStyle = "rgba(0,0,0,.14)"; g.fillRect(0, h - 72, w, 4); speck(g, w, h, 6, 1500, 0.04); }, true),
  ceil: () => cv(64, 64, (g, w, h) => { g.fillStyle = "#e8e2d2"; g.fillRect(0, 0, w, h); }, true),
  signLotto: () => cv(768, 256, (g, w, h) => { g.fillStyle = "#1a1228"; g.beginPath(); g.roundRect(6, 6, w - 12, h - 12, 28); g.fill(); g.lineWidth = 10; g.strokeStyle = "#ffd23a"; g.stroke(); txt(g, "LOTTO", w / 2, h / 2 + 4, 150, "#ffe36a", "#c7312a"); }, false),
  signStore: () => cv(768, 192, (g, w, h) => { g.fillStyle = "#2c6f9f"; g.fillRect(0, 0, w, h); g.strokeStyle = "#fff"; g.lineWidth = 10; g.strokeRect(10, 10, w - 20, h - 20); txt(g, "GENERAL STORE", w / 2, h / 2 + 4, 104, "#fff"); }, false),
  ticket: () => cv(512, 320, (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, "#ffd23a"); gr.addColorStop(1, "#f08a2a"); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.strokeStyle = "#7a2a14"; g.lineWidth = 8; g.strokeRect(10, 10, w - 20, h - 20); txt(g, "LUCKY TICKET", w / 2, 78, 54, "#fff", "#7a2a14"); txt(g, "$250,000", w / 2, 172, 84, "#2a8a3a", "#fff"); for (let i = 0; i < 6; i++) { g.fillStyle = "#fff"; g.beginPath(); g.arc(70 + i * 74, 262, 24, 0, 7); g.fill(); g.fillStyle = "#7a2a14"; g.font = `30px ${F}`; g.textAlign = "center"; g.fillText(String((i * 7 + 3) % 40), 70 + i * 74, 264); } }, false),
  denied: () => cv(512, 256, (g, w, h) => { g.fillStyle = "#f6f1e4"; g.fillRect(0, 0, w, h); g.save(); g.translate(w / 2, h / 2); g.rotate(-0.16); g.strokeStyle = "#c7312a"; g.lineWidth = 12; g.strokeRect(-190, -62, 380, 124); txt(g, "DENIED", 0, 4, 92, "#c7312a"); g.restore(); }, false),
  report: () => cv(512, 700, (g, w, h) => { g.fillStyle = "#23406e"; g.fillRect(0, 0, w, h); g.strokeStyle = "#ffd23a"; g.lineWidth = 8; g.strokeRect(20, 20, w - 40, h - 40); txt(g, "A GAME", w / 2, 220, 92, "#ffe36a"); txt(g, "OF TRUST", w / 2, 340, 92, "#ffe36a"); txt(g, "OMBUDSMAN REPORT", w / 2, 470, 38, "#cfe0f6"); txt(g, "2007", w / 2, 560, 64, "#fff"); }, false),
  insiders: () => cv(1024, 512, (g, w, h) => { g.fillStyle = "#8a5a34"; g.fillRect(0, 0, w, h); speck(g, w, h, 8, 3000, 0.07); txt(g, "INSIDER WINS", w / 2, 60, 64, "#fff", "#4a2a14"); const r = rnd(12); for (let i = 0; i < 10; i++) { const x = 70 + (i % 5) * 190, y = 130 + Math.floor(i / 5) * 180; g.save(); g.translate(x + 70, y + 70); g.rotate((r() - 0.5) * 0.2); g.fillStyle = "#fffdf4"; g.fillRect(-64, -64, 128, 140); g.fillStyle = ["#e0302a", "#2f9f93", "#f3d36a", "#7a8a2a", "#8a4aa8"][i % 5]; g.beginPath(); g.arc(0, -16, 34, 0, 7); g.fill(); g.fillStyle = "#2a8a3a"; g.font = `34px ${F}`; g.textAlign = "center"; g.fillText("$$$", 0, 52); g.fillStyle = "#c7312a"; g.beginPath(); g.arc(0, -70, 8, 0, 7); g.fill(); g.restore(); } }, false),
  rules: () => cv(512, 700, (g, w, h) => { g.fillStyle = "#f6f1e4"; g.fillRect(0, 0, w, h); g.fillStyle = "#23406e"; g.fillRect(0, 0, w, 170); txt(g, "NEW RULES", w / 2, 88, 100, "#fff"); for (let i = 0; i < 4; i++) { g.fillStyle = "#2a8a3a"; g.beginPath(); g.arc(70, 260 + i * 100, 26, 0, 7); g.fill(); g.fillStyle = "#fff"; g.font = `40px ${F}`; g.textAlign = "center"; g.fillText("✓", 70, 262 + i * 100); g.fillStyle = "#7a746e"; g.fillRect(130, 244 + i * 100, 320 - (i % 2) * 60, 14); g.fillRect(130, 272 + i * 100, 220, 14); } }, false),
  cash: () => cv(128, 64, (g, w, h) => { g.fillStyle = "#4a9a56"; g.fillRect(0, 0, w, h); g.strokeStyle = "#2a6a36"; g.lineWidth = 4; g.strokeRect(5, 5, w - 10, h - 10); g.fillStyle = "#2a6a36"; g.font = `34px ${F}`; g.textAlign = "center"; g.fillText("$", w / 2, 40); }, false),
  outside: () => cv(256, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#9ad4f5"); gr.addColorStop(0.62, "#e6f4fb"); gr.addColorStop(0.63, "#6aaa5a"); gr.addColorStop(1, "#4a8a44"); g.fillStyle = gr; g.fillRect(0, 0, w, h); const r = rnd(2); for (let i = 0; i < 9; i++) { g.fillStyle = `rgba(40,100,50,${0.5 + r() * 0.4})`; g.beginPath(); g.arc(20 + i * 28, 150 + r() * 14, 30 + r() * 20, 0, 7); g.fill(); } }, false),
  paper: () => cv(256, 340, (g, w, h) => { g.fillStyle = "#f8f4e6"; g.fillRect(0, 0, w, h); g.fillStyle = "#2a3a6a"; g.fillRect(20, 20, 120, 14); for (let i = 0; i < 16; i++) { g.fillStyle = i % 5 === 4 ? "rgba(60,60,70,.5)" : "rgba(60,60,70,.75)"; g.fillRect(20, 58 + i * 17, 216 - (i % 3) * 40, 5); } g.strokeStyle = "rgba(0,0,0,.15)"; g.lineWidth = 3; g.strokeRect(2, 2, w - 4, h - 4); speck(g, w, h, 9, 300, 0.05); g.fillStyle = "#c7312a"; g.beginPath(); g.arc(200, 290, 20, 0, 7); g.fill(); }, false),
  book: () => cv(64, 64, (g) => { g.fillStyle = "#23406e"; g.fillRect(0, 0, 64, 64); }, false),
  cal2001: calendar("2001"), cal2002: calendar("2002"), cal2003: calendar("2003"), cal2004: calendar("2004"),
};
export const ltx = (n: string, rx = 1, ry = 1) => memo(`lt${n}${rx}${ry}`, () => { const t = TXT[n](); t.repeat.set(rx, ry); if (rx !== 1 || ry !== 1) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true; return t; });
