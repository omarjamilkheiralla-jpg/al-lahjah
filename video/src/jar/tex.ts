import * as THREE from "three";
import { cv } from "../emu/world";
import { memo } from "../eiffel/tex";
import { fit, JP } from "../japan/tex";
type G = CanvasRenderingContext2D;
const LIL = "'Lilita One', sans-serif";
const board = (g: G, w: number, h: number, bg: string, fg: string, lines: [string, number][]) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = fg; g.lineWidth = 10; g.strokeRect(14, 14, w - 28, h - 28); g.fillStyle = fg; g.textAlign = "center"; g.textBaseline = "middle"; const gap = (h - 60) / lines.length; lines.forEach(([t, sz], i) => fit(g, t, w / 2, 30 + gap * (i + 0.5), w - 110, sz, JP)); };
export const TJA: Record<string, () => THREE.CanvasTexture> = {
  plaque: () => cv(512, 256, (g, w, h) => board(g, w, h, "#6a4a1a", "#ffe8b0", [["132", 130], ["EASTERN HAN", 48]]), false),
  plaque138: () => cv(512, 256, (g, w, h) => board(g, w, h, "#6a4a1a", "#ffe8b0", [["138", 130], ["EASTERN HAN", 48]]), false),
  map: () => cv(768, 1024, (g, w, h) => {
    g.fillStyle = "#e8d8a8"; g.fillRect(0, 0, w, h); g.strokeStyle = "#7a5a2a"; g.lineWidth = 12; g.strokeRect(16, 16, w - 32, h - 32);
    g.fillStyle = "#c8b078"; g.beginPath(); g.moveTo(80, 300); g.bezierCurveTo(240, 180, 520, 220, 690, 360); g.bezierCurveTo(740, 560, 640, 800, 440, 880); g.bezierCurveTo(240, 900, 100, 760, 90, 560); g.closePath(); g.fill(); g.stroke();
    g.setLineDash([22, 18]); g.strokeStyle = "#c7312a"; g.lineWidth = 12; g.beginPath(); g.moveTo(520, 520); g.lineTo(190, 470); g.stroke(); g.setLineDash([]);
    g.fillStyle = "#c7312a"; g.beginPath(); g.moveTo(170, 470); g.lineTo(230, 440); g.lineTo(225, 505); g.closePath(); g.fill();
    for (const [x, y] of [[520, 520], [190, 470]]) { g.fillStyle = "#3a2a14"; g.beginPath(); g.arc(x, y, 26, 0, 7); g.fill(); g.fillStyle = "#ffd23a"; g.beginPath(); g.arc(x, y, 14, 0, 7); g.fill(); }
    g.fillStyle = "#3a2a14"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, "洛陽", 520, 590, 220, 90, JP); fit(g, "LUOYANG", 520, 650, 260, 52, LIL); fit(g, "隴西", 200, 400, 200, 90, JP); fit(g, "LONGXI", 200, 345, 240, 52, LIL); fit(g, "HUNDREDS OF MILES", w / 2, 190, w - 120, 56, LIL);
  }, false),
  stone: () => cv(256, 256, (g, w, h) => {
    const R = (a: number) => { let x = a; return () => (x = (x * 16807) % 2147483647) / 2147483647; }; const r = R(7);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const v = 168 + r() * 34; g.fillStyle = `rgb(${v},${v - 6},${v - 18})`; g.fillRect(i * 64, j * 64, 64, 64);
      for (let k = 0; k < 90; k++) { g.fillStyle = r() < 0.5 ? "rgba(255,255,255,.07)" : "rgba(40,30,20,.09)"; g.fillRect(i * 64 + r() * 62, j * 64 + r() * 62, 1 + r() * 4, 1 + r() * 4); }
      if (r() < 0.45) { g.strokeStyle = "rgba(50,40,30,.45)"; g.lineWidth = 1.5; g.beginPath(); let x = i * 64 + r() * 60, y = j * 64 + r() * 60; g.moveTo(x, y); for (let k = 0; k < 5; k++) { x += (r() - 0.5) * 22; y += (r() - 0.3) * 18; g.lineTo(x, y); } g.stroke(); }
      if (r() < 0.4) { g.fillStyle = "rgba(70,100,50,.28)"; g.beginPath(); g.ellipse(i * 64 + r() * 64, j * 64 + 60, 14 + r() * 14, 5 + r() * 6, 0, 0, 7); g.fill(); }
      if (r() < 0.3) { g.fillStyle = "rgba(60,60,70,.18)"; g.beginPath(); g.ellipse(i * 64 + 32, j * 64 + 32, 20 + r() * 12, 14 + r() * 10, r() * 3, 0, 7); g.fill(); } }
    g.strokeStyle = "rgba(40,32,24,.6)"; g.lineWidth = 4; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, h); g.moveTo(0, i * 64); g.lineTo(w, i * 64); g.stroke(); } }, true),
  bronze: () => cv(512, 512, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, "#e0a050"); gr.addColorStop(0.45, "#b27632"); gr.addColorStop(1, "#d09044"); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2600; i++) { const x = (i * 211) % w, y = (i * 137) % h; g.fillStyle = i % 3 ? "rgba(60,30,8,.10)" : "rgba(255,230,160,.10)"; g.fillRect(x, y, 3 + (i % 5), 3 + (i % 4)); }
    for (let i = 0; i < 160; i++) { g.fillStyle = "rgba(70,150,120,.20)"; g.beginPath(); g.arc((i * 53) % w, (i * 97) % h, 3 + (i % 9), 0, 7); g.fill(); }
    g.strokeStyle = "rgba(60,28,8,.75)"; g.lineWidth = 6; g.lineJoin = "round";
    for (let y = 40; y < h; y += 128) { g.beginPath(); for (let x = 0; x <= w; x += 32) g.lineTo(x, y + (x % 64 ? 14 : -14)); g.stroke(); }
    g.strokeStyle = "rgba(255,225,150,.45)"; g.lineWidth = 3; for (let y = 28; y < h; y += 128) { g.beginPath(); for (let x = 0; x <= w; x += 32) g.lineTo(x, y + (x % 64 ? 14 : -14)); g.stroke(); }
    g.strokeStyle = "rgba(60,28,8,.55)"; g.lineWidth = 4; for (let y = 104; y < h; y += 128) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); for (let x = 16; x < w; x += 64) { g.beginPath(); g.arc(x, y + 8, 7, 0, 7); g.stroke(); } }
  }, true),
  toad: () => cv(256, 256, (g, w, h) => {
    g.fillStyle = "#5a8a3a"; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) { g.fillStyle = i % 2 ? "rgba(30,60,20,.45)" : "rgba(150,190,80,.38)"; g.beginPath(); g.ellipse((i * 67) % w, (i * 113) % h, 10 + (i % 6) * 4, 7 + (i % 5) * 3, i, 0, 7); g.fill(); }
    for (let i = 0; i < 200; i++) { g.fillStyle = "rgba(20,40,10,.35)"; g.beginPath(); g.arc((i * 89) % w, (i * 41) % h, 1.5 + (i % 3), 0, 7); g.fill(); }
  }, true),
  dirt: () => cv(256, 256, (g, w, h) => {
    g.fillStyle = "#b89a64"; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 1400; i++) { g.fillStyle = i % 2 ? "rgba(90,60,30,.18)" : "rgba(240,215,160,.18)"; g.fillRect((i * 131) % w, (i * 71) % h, 2 + (i % 5), 2 + (i % 3)); }
    for (let i = 0; i < 40; i++) { g.fillStyle = "rgba(70,50,30,.22)"; g.beginPath(); g.ellipse((i * 97) % w, (i * 53) % h, 12, 4, i, 0, 7); g.fill(); }
  }, true),
  plaster: () => cv(256, 256, (g, w, h) => {
    g.fillStyle = "#e0d2b0"; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) { g.fillStyle = i % 2 ? "rgba(120,90,50,.10)" : "rgba(255,250,230,.14)"; g.fillRect((i * 151) % w, (i * 83) % h, 3 + (i % 6), 2 + (i % 4)); }
    g.fillStyle = "rgba(90,60,30,.35)"; g.fillRect(0, 0, w, 10); g.fillRect(0, h - 14, w, 14);
  }, true),
  redwood: () => cv(128, 256, (g, w, h) => { g.fillStyle = "#b03228"; g.fillRect(0, 0, w, h); for (let i = 0; i < 140; i++) { g.fillStyle = i % 2 ? "rgba(255,200,170,.10)" : "rgba(60,0,0,.16)"; g.fillRect((i * 37) % w, (i * 91) % h, 1 + (i % 3), 18 + (i % 40)); } g.fillStyle = "rgba(255,255,255,.08)"; for (let i = 0; i < 6; i++) g.fillRect(i * 22 + 4, 0, 6, h); g.fillStyle = "#e8b838"; g.fillRect(0, 40, w, 10); g.fillRect(0, h - 50, w, 10); g.fillStyle = "rgba(0,0,0,.2)"; g.fillRect(0, 50, w, 3); }, true),
  stele: () => cv(256, 384, (g, w, h) => { g.fillStyle = "#8a847a"; g.fillRect(0, 0, w, h); g.fillStyle = "#2a2622"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, "張衡", w / 2, 130, w - 60, 110, JP); fit(g, "ZHANG HENG", w / 2, 230, w - 50, 40, LIL); }, false),
};
export const tja = (n: string, rx = 1, ry = 1) => memo(`tja${n}${rx}${ry}`, () => { const t = TJA[n](); t.repeat.set(rx, ry); if (rx !== 1 || ry !== 1) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true; return t; });
