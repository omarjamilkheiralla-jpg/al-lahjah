import * as THREE from "three";
import { cv } from "../emu/world";
import { memo, rnd } from "../eiffel/tex";
import { fit, JP } from "../japan/tex";

type G = CanvasRenderingContext2D;
const LIL = "'Lilita One', sans-serif";
const speck = (g: G, w: number, h: number, seed: number, n: number, a = 0.06) => { const r = rnd(seed); for (let i = 0; i < n; i++) { g.fillStyle = r() < 0.5 ? `rgba(0,0,0,${a})` : `rgba(255,255,255,${a})`; g.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 2); } };
const hexMix = (h: string, k: number) => { const n = parseInt(h.slice(1), 16); const f = (v: number) => Math.max(0, Math.min(255, Math.round(k >= 0 ? v + (255 - v) * k : v * (1 + k)))); return `rgb(${f((n >> 16) & 255)},${f((n >> 8) & 255)},${f(n & 255)})`; };
const board = (g: G, w: number, h: number, bg: string, fg: string, lines: [string, number][]) => {
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, hexMix(bg, 0.22)); gr.addColorStop(0.5, bg); gr.addColorStop(1, hexMix(bg, -0.3)); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  const r = rnd(41); for (let i = 0; i < w * h / 90; i++) { g.fillStyle = r() < 0.5 ? "rgba(255,255,255,.05)" : "rgba(0,0,0,.07)"; g.fillRect(r() * w, r() * h, 2 + r() * 3, 1 + r() * 2); }
  g.fillStyle = "rgba(255,255,255,.12)"; g.fillRect(0, 0, w, h * 0.12);
  g.lineJoin = "round"; g.strokeStyle = "rgba(0,0,0,.45)"; g.lineWidth = 16; g.strokeRect(12, 12, w - 24, h - 24);
  g.strokeStyle = fg; g.lineWidth = 9; g.strokeRect(20, 20, w - 40, h - 40);
  g.strokeStyle = "rgba(255,255,255,.35)"; g.lineWidth = 3; g.strokeRect(34, 34, w - 68, h - 68);
  const gap = (h - 80) / lines.length;
  lines.forEach(([t, sz], i) => {
    const y = 40 + gap * (i + 0.5); const font = i === 0 ? JP : LIL;
    g.textAlign = "center"; g.textBaseline = "middle";
    g.save(); g.shadowColor = "rgba(0,0,0,.55)"; g.shadowBlur = 8; g.shadowOffsetY = 5; g.fillStyle = fg; fit(g, t, w / 2, y, w - 150, sz, font); g.restore();
  });
};
const cal = (year: string, month: string, day: number) => () => cv(512, 640, (g, w, h) => {
  g.fillStyle = "#f6f1e4"; g.fillRect(0, 0, w, h); g.fillStyle = "#c7312a"; g.fillRect(0, 0, w, 170); g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle";
  fit(g, `${month} ${year}`, w / 2, 90, w - 120, 90, LIL);
  g.strokeStyle = "rgba(60,50,50,.45)"; g.lineWidth = 3;
  for (let r = 0; r < 5; r++) for (let c = 0; c < 7; c++) { const n = r * 7 + c + 1; g.strokeRect(24 + c * 66, 200 + r * 80, 62, 74); if (n <= 31) { g.fillStyle = n === day ? "#c7312a" : "#3a3438"; g.font = `30px ${LIL}`; g.textAlign = "left"; g.fillText(String(n), 32 + c * 66, 232 + r * 80); } }
  g.strokeStyle = "#c7312a"; g.lineWidth = 8; const dr = Math.floor((day - 1) / 7), dc = (day - 1) % 7; g.beginPath(); g.ellipse(24 + dc * 66 + 31, 200 + dr * 80 + 37, 34, 38, 0, 0, 7); g.stroke();
}, false);
const calicoTex = (seed: number) => () => cv(1024, 1024, (g, W, H) => { g.scale(4, 4); const w = 256, h = 256;
  g.fillStyle = "#f7f1e4"; g.fillRect(0, 0, w, h); const r = rnd(seed);
  for (let i = 0; i < 12; i++) { g.fillStyle = i % 3 ? "#e8892f" : "#2a2024"; g.beginPath(); g.ellipse(r() * w, r() * h, 10 + r() * 22, 9 + r() * 18, r() * 3, 0, 7); g.fill(); }
  speck(g, w, h, seed, 400, 0.05);
}, false);
const catFace = (mode: "open" | "happy" | "blink") => () => cv(1024, 1024, (g, W, H) => { g.scale(4, 4); const w = 256, h = 256;
  g.clearRect(0, 0, w, h); g.strokeStyle = "#2a1a1e"; g.fillStyle = "#2a1a1e"; g.lineWidth = 9; g.lineCap = "round";
  const eye = (x: number) => {
    if (mode === "open") { g.fillStyle = "#e8d060"; g.beginPath(); g.ellipse(x, 120, 24, 30, 0, 0, 7); g.fill(); g.stroke(); g.fillStyle = "#2a1a1e"; g.beginPath(); g.ellipse(x, 124, 8, 22, 0, 0, 7); g.fill(); g.fillStyle = "#fff"; g.beginPath(); g.arc(x - 7, 108, 6, 0, 7); g.fill(); }
    else if (mode === "happy") { g.beginPath(); g.arc(x, 128, 22, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); }
    else { g.beginPath(); g.moveTo(x - 22, 128); g.lineTo(x + 22, 128); g.stroke(); }
  };
  eye(84); eye(172);
  g.fillStyle = "#e07a8a"; g.beginPath(); g.moveTo(118, 156); g.lineTo(138, 156); g.lineTo(128, 170); g.closePath(); g.fill(); g.stroke();
  g.beginPath(); g.moveTo(128, 170); g.quadraticCurveTo(128, 190, 106, 192); g.moveTo(128, 170); g.quadraticCurveTo(128, 190, 150, 192); g.stroke();
  g.lineWidth = 4; g.strokeStyle = "rgba(42,26,30,.7)"; for (const s of [-1, 1]) for (const k of [0, 1]) { g.beginPath(); g.moveTo(128 + s * 44, 168 + k * 14); g.lineTo(128 + s * 98, 160 + k * 24); g.stroke(); }
}, false);
export const TT: Record<string, () => THREE.CanvasTexture> = {
  grass: () => cv(256, 256, (g, w, h) => { g.fillStyle = "#7fbf5a"; g.fillRect(0, 0, w, h); const r = rnd(4); for (let i = 0; i < 700; i++) { g.fillStyle = r() < 0.5 ? "rgba(60,120,40,.35)" : "rgba(200,240,120,.3)"; g.fillRect(r() * w, r() * h, 2, 5 + r() * 6); } }, true),
  gravel: () => cv(256, 256, (g, w, h) => { g.fillStyle = "#9a948a"; g.fillRect(0, 0, w, h); const r = rnd(8); for (let i = 0; i < 900; i++) { const v = 90 + r() * 90; g.fillStyle = `rgb(${v},${v - 4},${v - 10})`; g.beginPath(); g.arc(r() * w, r() * h, 2 + r() * 3, 0, 7); g.fill(); } }, true),
  platform: () => cv(256, 256, (g, w, h) => { g.fillStyle = "#cfc8bc"; g.fillRect(0, 0, w, h); g.strokeStyle = "rgba(60,50,40,.35)"; g.lineWidth = 3; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, h); g.moveTo(0, i * 64); g.lineTo(w, i * 64); g.stroke(); } speck(g, w, h, 5, 1400, 0.06); }, true),
  wood: () => cv(256, 256, (g, w, h) => { g.fillStyle = "#a8743e"; g.fillRect(0, 0, w, h); const r = rnd(2); for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? "#9a6a38" : "#b8804a"; g.fillRect(i * 32, 0, 30, h); g.fillStyle = "rgba(60,30,10,.4)"; g.fillRect(i * 32 + 30, 0, 2, h); } for (let i = 0; i < 200; i++) { g.fillStyle = "rgba(70,36,12,.18)"; g.fillRect(r() * w, r() * h, 1, 20 + r() * 30); } }, true),
  roof: () => cv(256, 256, (g, w, h) => { g.fillStyle = "#4a5a6a"; g.fillRect(0, 0, w, h); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.fillStyle = (x + y) % 2 ? "#3e4e5e" : "#566878"; g.beginPath(); g.arc(x * 32 + (y % 2) * 16, y * 32, 18, 0, Math.PI); g.fill(); g.strokeStyle = "rgba(20,30,40,.5)"; g.lineWidth = 2; g.stroke(); } }, true),
  stationName: () => cv(1024, 320, (g, w, h) => { g.fillStyle = "#f8f6ee"; g.fillRect(0, 0, w, h); g.fillStyle = "#e0a02a"; g.fillRect(0, 0, w, 36); g.fillRect(0, h - 36, w, 36); g.fillStyle = "#1a1a22"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, "貴志駅", w / 2, 150, w - 240, 170); g.fillStyle = "#c7312a"; fit(g, "KISHI STATION", w / 2, 258, w - 240, 54, LIL); }),
  ticketWin: () => cv(512, 384, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#f2d9a0"); gr.addColorStop(1, "#c8a05e"); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = "#6a8a7a"; g.fillRect(0, 0, w, 120); for (let i = 0; i < 40; i++) { g.fillStyle = "rgba(255,255,255,.06)"; g.fillRect((i * 37) % w, (i * 53) % 120, 40, 3); }
    g.fillStyle = "#e8e0c8"; g.fillRect(40, 20, 90, 100); g.fillStyle = "#c7312a"; g.fillRect(40, 20, 90, 22); g.fillStyle = "#6a6a6a"; for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) g.fillRect(48 + c * 20, 52 + r * 20, 14, 12);
    g.fillStyle = "#f8f4e4"; g.fillRect(330, 28, 120, 70); g.strokeStyle = "#3a2a1a"; g.lineWidth = 5; g.strokeRect(330, 28, 120, 70); g.fillStyle = "#c7312a"; g.font = "34px 'Lilita One', Arial Black, sans-serif"; g.textAlign = "center"; g.fillText("CLOSED", 390, 74);
    g.fillStyle = "#5a3a22"; g.fillRect(190, 180, 120, 14); g.fillRect(200, 194, 12, 90); g.fillRect(288, 194, 12, 90); g.fillStyle = "#3a2a22"; g.fillRect(205, 130, 90, 50); g.fillStyle = "#4a3a30"; g.fillRect(212, 138, 76, 34);
    g.fillStyle = "#ffe6a0"; g.beginPath(); g.arc(70, 190, 26, Math.PI, 0); g.fill(); g.fillStyle = "#6a4a30"; g.fillRect(66, 190, 8, 26);
    g.fillStyle = "#7a4a28"; g.fillRect(0, 290, w, 94); for (let i = 0; i < 6; i++) { g.fillStyle = "rgba(40,20,8,.35)"; g.fillRect(0, 290 + i * 16, w, 2); } g.fillStyle = "#a8743e"; g.fillRect(0, 280, w, 16);
    g.fillStyle = "rgba(255,240,200,.18)"; g.fillRect(0, 0, w, 40);
  }, false),
  noStaff: () => cv(512, 256, (g, w, h) => board(g, w, h, "#2a2a32", "#ffffff", [["無人駅", 110], ["NO STAFF", 56]]), false),
  staff: () => cv(512, 256, (g, w, h) => board(g, w, h, "#1f5fa8", "#ffffff", [["駅員", 120], ["STAFF", 56]]), false),
  banner: () => cv(1024, 256, (g, w, h) => board(g, w, h, "#c7312a", "#fff6d0", [["たま駅長 就任式", 100], ["STATION MASTER", 54]]), false),
  plus17: () => cv(512, 256, (g, w, h) => board(g, w, h, "#2a8a3a", "#ffffff", [["+17%", 130], ["PASSENGERS", 46]]), false),
  sup: () => cv(768, 256, (g, w, h) => board(g, w, h, "#8a1f2a", "#fff6d0", [["スーパー駅長", 96], ["SUPER STATION MASTER", 44]]), false),
  exe: () => cv(768, 256, (g, w, h) => board(g, w, h, "#22305a", "#fff6d0", [["執行役員", 96], ["EXECUTIVE", 48]]), false),
  hon: () => cv(768, 256, (g, w, h) => board(g, w, h, "#d8b030", "#3a2a0a", [["名誉社長", 96], ["HONORARY PRESIDENT", 44]]), false),
  funeral: () => cv(768, 256, (g, w, h) => board(g, w, h, "#16161e", "#f0f0f0", [["たま 永遠に", 100], ["FOREVER TAMA", 48]]), false),
  shrine: () => cv(512, 192, (g, w, h) => board(g, w, h, "#7a2a14", "#ffe8b0", [["たま神社", 110]]), false),
  promo: () => cv(512, 256, (g, w, h) => board(g, w, h, "#2f9f93", "#ffffff", [["ようこそ!", 100], ["WELCOME", 50]]), false),
  coin: () => cv(64, 64, (g) => { g.fillStyle = "#f2c53d"; g.beginPath(); g.arc(32, 32, 30, 0, 7); g.fill(); g.strokeStyle = "#a87a14"; g.lineWidth = 4; g.stroke(); g.fillStyle = "#a87a14"; g.font = `34px ${LIL}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("¥", 32, 34); }, false),
  tag: () => cv(256, 128, (g, w, h) => { g.fillStyle = "#f2c53d"; g.fillRect(0, 0, w, h); g.strokeStyle = "#a87a14"; g.lineWidth = 8; g.strokeRect(8, 8, w - 16, h - 16); g.fillStyle = "#6a4a0a"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, "たま", w / 2, 70, w - 60, 70); }, false),
  cal2006: cal("2006", "APR", 1), cal2007: cal("2007", "JAN", 5),
  skyDusk: () => cv(32, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#7a86c0"); gr.addColorStop(0.65, "#f2c898"); gr.addColorStop(1, "#ffd8a0"); g.fillStyle = gr; g.fillRect(0, 0, w, h); }, false),
  sky: () => cv(32, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#7fc4ee"); gr.addColorStop(0.7, "#f6f0d8"); gr.addColorStop(1, "#ffe6b8"); g.fillStyle = gr; g.fillRect(0, 0, w, h); }, false),
  face_open: catFace("open"), face_happy: catFace("happy"), face_blink: catFace("blink"),
  fur0: calicoTex(11), fur1: calicoTex(23), fur2: calicoTex(37), fur3: calicoTex(51), fur4: calicoTex(67), fur5: calicoTex(83),
};
export const ttx = (n: string, rx = 1, ry = 1) => memo(`tt${n}${rx}${ry}`, () => { const t = TT[n](); t.repeat.set(rx, ry); if (rx !== 1 || ry !== 1) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true; return t; });
