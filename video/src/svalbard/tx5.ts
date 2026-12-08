import * as THREE from "three";
import { cv } from "../emu/world";
import { memo, rnd } from "../eiffel/tex";
import { T } from "../showcase/tx";
import "./tx3";

type G = CanvasRenderingContext2D;
const soft = (g: G, x: number, y: number, r: number, col: string, a: number) => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, col.replace("A", String(a))); gr.addColorStop(1, col.replace("A", "0")); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); };
const flat = (g: G, w: number, h: number, seed: number, n: number, a = 0.05) => { const r = rnd(seed); for (let i = 0; i < n; i++) { g.fillStyle = r() < 0.5 ? `rgba(0,0,0,${a})` : `rgba(255,255,255,${a})`; g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2); } };

Object.assign(T, {
  // smooth sedimentary rock face: flat horizontal bands, fine grain, a few thin cracks and ice veins (no blobs)
  rockFace: () => cv(1024, 1024, (g, w, h) => {
    const bands: [number, string][] = [[0, "#8c8a86"], [0.12, "#6f6c68"], [0.26, "#7e8590"], [0.4, "#5f636b"], [0.55, "#77706a"], [0.7, "#555a63"], [0.84, "#6a6e76"], [1, "#4a4e56"]];
    for (let i = 0; i < bands.length - 1; i++) { const y0 = bands[i][0] * h, y1 = bands[i + 1][0] * h; const gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, bands[i][1]); gr.addColorStop(1, bands[i + 1][1]); g.fillStyle = gr; g.fillRect(0, y0, w, y1 - y0 + 1); g.fillStyle = "rgba(0,0,0,.28)"; g.fillRect(0, y1 - 2, w, 3); g.fillStyle = "rgba(255,255,255,.1)"; g.fillRect(0, y0 + 1, w, 2); }
    const r = rnd(33);
    for (let i = 0; i < 140; i++) { const y = r() * h, x = r() * w, len = 60 + r() * 260; g.strokeStyle = `rgba(${r() < 0.5 ? "0,0,0" : "255,255,255"},${0.05 + r() * 0.09})`; g.lineWidth = 1 + r() * 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + len, y + (r() - 0.5) * 6); g.stroke(); }
    for (let i = 0; i < 9; i++) { g.strokeStyle = "rgba(14,18,26,.55)"; g.lineWidth = 1.5 + r(); let x = r() * w, y = r() * h * 0.7; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (r() - 0.5) * 36; y += 22 + r() * 30; g.lineTo(x, y); } g.stroke(); }
    for (let i = 0; i < 5; i++) { const y = r() * h; const gl = g.createLinearGradient(0, y - 5, 0, y + 5); gl.addColorStop(0, "rgba(170,220,255,0)"); gl.addColorStop(0.5, "rgba(170,220,255,.4)"); gl.addColorStop(1, "rgba(170,220,255,0)"); g.fillStyle = gl; g.fillRect(r() * 200, y - 5, 400 + r() * 500, 10); }
    flat(g, w, h, 4, 14000, 0.06);
  }, true),
  // a lit service corridor seen in perspective: ribs, ceiling lamps, a far door
  tunnelView: () => cv(1024, 192, (g, w, h) => {
    g.fillStyle = "#0b1016"; g.fillRect(0, 0, w, h);
    const vx = w * 0.92, vy = h * 0.5;
    const wall = g.createLinearGradient(0, 0, 0, h); wall.addColorStop(0, "#3a424e"); wall.addColorStop(0.5, "#1c222a"); wall.addColorStop(1, "#2a303a"); g.fillStyle = wall; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 16; i++) { const k = Math.pow(0.8, i); const x = vx - (vx) * k; const hh = h * 0.5 * (0.15 + 0.85 * k); g.fillStyle = `rgba(150,165,185,${0.22 + 0.3 * k})`; g.fillRect(x, vy - hh, Math.max(2, 10 * k), hh * 2); g.fillStyle = `rgba(255,244,214,${0.45 + 0.5 * k})`; g.fillRect(x - 6 * k, vy - hh + 2, 36 * k + 3, Math.max(2, 5 * k)); g.fillStyle = `rgba(255,244,214,${0.1 + 0.15 * k})`; g.fillRect(x - 6 * k, vy - hh + 6, 36 * k + 3, 16 * k); }
    g.fillStyle = "#e8f4ff"; g.fillRect(vx - 6, vy - 12, 18, 24);
    const fl = g.createLinearGradient(0, h * 0.8, 0, h); fl.addColorStop(0, "rgba(120,140,160,0)"); fl.addColorStop(1, "rgba(180,200,220,.35)"); g.fillStyle = fl; g.fillRect(0, h * 0.8, w, h * 0.2);
    flat(g, w, h, 6, 3000, 0.05);
  }, false),
  // thermometer plate: brushed steel with printed scale (tall 0.62 x 2.7)
  thermoPlate: () => cv(256, 1112, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, "#9aa4b0"); gr.addColorStop(0.45, "#dfe5ec"); gr.addColorStop(1, "#8a94a0"); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.strokeStyle = "#4a5460"; g.lineWidth = 8; g.strokeRect(4, 4, w - 8, h - 8);
    g.fillStyle = "#2a3038"; g.font = "bold 30px 'Arial Black', sans-serif"; g.textAlign = "left"; g.textBaseline = "middle";
    for (let i = 0; i <= 12; i++) { const y = h - 150 - i * ((h - 330) / 12); const major = i % 3 === 0; g.fillRect(150, y - 2, major ? 70 : 40, 4); if (major) g.fillText(String(-40 + (i / 3) * 10), 26, y); }
    flat(g, w, h, 9, 2500, 0.05);
  }, false),
  // gas-giant with bands and a lit side (baked shading)
  planetBands: () => cv(512, 512, (g, w, h) => {
    const cols = ["#e8c890", "#c89a5e", "#f0dcb0", "#b8825a", "#e0b078", "#d8c098", "#a8744c"];
    for (let i = 0; i < 24; i++) { g.fillStyle = cols[i % cols.length]; g.globalAlpha = 0.85; g.fillRect(0, (i / 24) * h, w, h / 24 + 1); }
    g.globalAlpha = 1; const r = rnd(3); for (let i = 0; i < 60; i++) { g.strokeStyle = `rgba(${r() < 0.5 ? "90,50,30" : "255,240,210"},.25)`; g.lineWidth = 2 + r() * 4; const y = r() * h; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= w; x += 20) g.lineTo(x, y + Math.sin(x * 0.03 + i) * 5); g.stroke(); }
    g.fillStyle = "#b8502a"; g.beginPath(); g.ellipse(340, 330, 40, 22, 0, 0, 7); g.fill(); g.strokeStyle = "rgba(255,230,190,.6)"; g.lineWidth = 4; g.stroke();
    flat(g, w, h, 5, 6000, 0.04);
  }, false),
  planetRing: () => cv(512, 32, (g, w, h) => { for (let x = 0; x < w; x++) { const r = rnd(x + 4)(); const a = 0.25 + 0.6 * Math.abs(Math.sin(x * 0.09)) * (x % 53 < 6 ? 0.1 : 1) * (0.6 + r * 0.4); g.fillStyle = `rgba(${220 - x * 0.1 | 0},${196 - x * 0.1 | 0},${150},${a})`; g.fillRect(x, 0, 1, h); } }, false),
  moonRock: () => cv(512, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#d8d6d0"); gr.addColorStop(1, "#aaa8a2"); g.fillStyle = gr; g.fillRect(0, 0, w, h); const r = rnd(12);
    for (let i = 0; i < 70; i++) { const x = r() * w, y = r() * h, s = 4 + r() * 22; g.fillStyle = "rgba(60,58,54,.35)"; g.beginPath(); g.arc(x, y, s, 0, 7); g.fill(); g.fillStyle = "rgba(255,255,250,.35)"; g.beginPath(); g.arc(x - s * 0.15, y - s * 0.15, s * 0.8, 0, 7); g.fill(); }
    for (let i = 0; i < 5; i++) { g.fillStyle = "rgba(70,70,76,.3)"; g.beginPath(); g.ellipse(r() * w, r() * h, 40 + r() * 50, 24 + r() * 20, r() * 3, 0, 7); g.fill(); }
    flat(g, w, h, 8, 5000, 0.06);
  }, false),
  // full equirect night sky: milky way band, dust lanes, nebulae, two spiral galaxies, thousands of coloured stars
  cosmos: () => cv(2048, 1024, (g, w, h) => {
    const bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, "#02030c"); bg.addColorStop(0.5, "#060a1e"); bg.addColorStop(1, "#13224a"); g.fillStyle = bg; g.fillRect(0, 0, w, h);
    const r = rnd(77); const path = (x: number) => h * 0.36 + Math.sin(x / w * 6.283 * 1.0 + 0.6) * h * 0.2;
    for (let i = 0; i < 260; i++) { const x = r() * w; const y = path(x) + (r() - 0.5) * h * 0.26 * (0.4 + r()); const col = r() < 0.5 ? "rgba(150,170,255,A)" : r() < 0.6 ? "rgba(255,200,170,A)" : "rgba(190,150,255,A)"; soft(g, x, y, 60 + r() * 140, col, 0.05 + r() * 0.07); }
    for (let i = 0; i < 70; i++) { const x = r() * w; const y = path(x) + (r() - 0.5) * h * 0.16; g.fillStyle = `rgba(4,6,16,${0.1 + r() * 0.16})`; g.beginPath(); g.ellipse(x, y, 40 + r() * 110, 6 + r() * 18, Math.sin(x / w * 6.283 + 0.6) * 0.3, 0, 7); g.fill(); }
    soft(g, w * 0.22, h * 0.7, 260, "rgba(220,60,160,A)", 0.16); soft(g, w * 0.7, h * 0.18, 300, "rgba(40,180,200,A)", 0.14); soft(g, w * 0.86, h * 0.62, 220, "rgba(120,80,240,A)", 0.16);
    const gal = (cx: number, cy: number, s: number, rot: number) => { g.save(); g.translate(cx, cy); g.rotate(rot); g.scale(1, 0.38); soft(g, 0, 0, s, "rgba(255,226,170,A)", 0.9); for (let arm = 0; arm < 2; arm++) for (let i = 0; i < 380; i++) { const t2 = i / 380; const a = arm * Math.PI + t2 * 9; const rr = 8 + t2 * s * 0.95; g.fillStyle = `rgba(${170 + 80 * (1 - t2) | 0},${190 + 40 * (1 - t2) | 0},255,${0.25 + 0.45 * (1 - t2)})`; g.beginPath(); g.arc(Math.cos(a) * rr + (r() - 0.5) * 16, Math.sin(a) * rr + (r() - 0.5) * 16, 0.8 + r() * 2, 0, 7); g.fill(); } g.restore(); };
    gal(w * 0.12, h * 0.16, 90, -0.5); gal(w * 0.58, h * 0.62, 60, 0.4);
    for (let i = 0; i < 4200; i++) { const x = r() * w, y = r() * h * 0.92; const nearBand = Math.abs(y - path(x)) < h * 0.15; if (!nearBand && r() < 0.35) continue; const m = Math.pow(r(), 3); const s = 0.5 + m * 2.4; const col = r() < 0.7 ? "255,255,255" : r() < 0.5 ? "170,200,255" : "255,215,170"; g.fillStyle = `rgba(${col},${0.35 + 0.65 * (m + 0.2)})`; g.beginPath(); g.arc(x, y, s, 0, 7); g.fill(); }
    for (let i = 0; i < 40; i++) { const x = r() * w, y = r() * h * 0.8; soft(g, x, y, 14, "rgba(255,255,255,A)", 0.9); g.strokeStyle = "rgba(255,255,255,.55)"; g.lineWidth = 1; g.beginPath(); g.moveTo(x - 13, y); g.lineTo(x + 13, y); g.moveTo(x, y - 13); g.lineTo(x, y + 13); g.stroke(); }
  }, false),
});
export const sx5 = (n: string, rx = 1, ry = 1) => memo(`sx5${n}${rx}${ry}`, () => { const t = T[n](); t.repeat.set(rx, ry); if (rx !== 1 || ry !== 1) { t.wrapS = t.wrapT = THREE.RepeatWrapping; } t.needsUpdate = true; return t; });
