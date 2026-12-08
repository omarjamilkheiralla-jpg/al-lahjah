import * as THREE from "three";
import { cv } from "../emu/world";
import { memo, rnd } from "../eiffel/tex";
import { T } from "../showcase/tx";
import "./tx3";

type G = CanvasRenderingContext2D;
const txt = (g: G, s: string, x: number, y: number, size: number, col: string, stroke?: string, font = "'Arial Black', 'Lilita One', sans-serif") => { g.font = `${size}px ${font}`; g.textAlign = "center"; g.textBaseline = "middle"; if (stroke) { g.lineWidth = size * 0.14; g.strokeStyle = stroke; g.lineJoin = "round"; g.strokeText(s, x, y); } g.fillStyle = col; g.fillText(s, x, y); };
const grain = (g: G, w: number, h: number, seed: number, n: number, a = 0.06, s = 3) => { const r = rnd(seed); for (let i = 0; i < n; i++) { g.fillStyle = r() < 0.5 ? `rgba(0,0,0,${a})` : `rgba(255,255,255,${a})`; g.fillRect(r() * w, r() * h, 1 + r() * s, 1 + r() * s); } };

Object.assign(T, {
  // big cast-concrete panels: joints, tie-holes, water stains, rust streaks, frost near the ground
  concretePanel: () => cv(1024, 1024, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#a4abb4"); gr.addColorStop(1, "#8a919a"); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const r = rnd(41);
    for (let py = 0; py < 2; py++) for (let px = 0; px < 2; px++) { const x = px * 512, y = py * 512; const tone = 0.92 + r() * 0.16; g.fillStyle = `rgba(${200 * tone | 0},${206 * tone | 0},${214 * tone | 0},.18)`; g.fillRect(x + 6, y + 6, 500, 500); g.fillStyle = "rgba(20,26,34,.55)"; g.fillRect(x, y, 512, 6); g.fillRect(x, y, 6, 512); g.fillStyle = "rgba(255,255,255,.18)"; g.fillRect(x + 6, y + 6, 500, 3); for (const [hx, hy] of [[60, 60], [450, 60], [60, 450], [450, 450]]) { g.fillStyle = "rgba(30,36,44,.6)"; g.beginPath(); g.arc(x + hx, y + hy, 9, 0, 7); g.fill(); g.fillStyle = "rgba(255,255,255,.25)"; g.beginPath(); g.arc(x + hx - 2, y + hy - 2, 4, 0, 7); g.fill(); } }
    for (let i = 0; i < 30; i++) { const x = r() * w, y0 = r() * h * 0.5, len = 80 + r() * 300; const sg = g.createLinearGradient(0, y0, 0, y0 + len); sg.addColorStop(0, "rgba(40,50,64,.0)"); sg.addColorStop(0.4, `rgba(40,50,64,${0.1 + r() * 0.15})`); sg.addColorStop(1, "rgba(40,50,64,0)"); g.fillStyle = sg; g.fillRect(x, y0, 6 + r() * 22, len); }
    for (let i = 0; i < 9; i++) { const x = r() * w, y0 = r() * h * 0.4, len = 60 + r() * 200; const sg = g.createLinearGradient(0, y0, 0, y0 + len); sg.addColorStop(0, "rgba(150,80,40,0)"); sg.addColorStop(0.5, "rgba(150,80,40,.25)"); sg.addColorStop(1, "rgba(150,80,40,0)"); g.fillStyle = sg; g.fillRect(x, y0, 4 + r() * 6, len); }
    const fr = g.createLinearGradient(0, h * 0.78, 0, h); fr.addColorStop(0, "rgba(235,246,255,0)"); fr.addColorStop(1, "rgba(235,246,255,.6)"); g.fillStyle = fr; g.fillRect(0, h * 0.78, w, h * 0.22);
    grain(g, w, h, 12, 9000, 0.06, 3);
  }, true),
  // fine snow grain bump with wind ripples
  snowGrain: () => cv(512, 512, (g, w, h) => { g.fillStyle = "#808080"; g.fillRect(0, 0, w, h); const r = rnd(5); for (let i = 0; i < 90; i++) { const y = r() * h; g.strokeStyle = r() < 0.5 ? "rgba(255,255,255,.12)" : "rgba(0,0,0,.12)"; g.lineWidth = 2 + r() * 5; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= w; x += 16) g.lineTo(x, y + Math.sin(x * 0.04 + y) * 6); g.stroke(); } grain(g, w, h, 6, 12000, 0.18, 2); }, true),
  // mountain cutaway face: ice cap, frozen soil, fractured rock layers, ice lenses; never one flat colour
  strata: () => cv(1024, 1024, (g, w, h) => {
    const layers: [number, string, string][] = [[0, "#e9f2fb", "#c8d8ea"], [90, "#8b8470", "#6a6252"], [260, "#8a98a8", "#6c7a8c"], [470, "#6e6c68", "#524f4c"], [700, "#5a626e", "#3e444e"], [880, "#40464e", "#2a2e36"]];
    layers.forEach(([y, c0, c1], i) => { const y2 = layers[i + 1]?.[0] ?? h; const gr = g.createLinearGradient(0, y, 0, y2); gr.addColorStop(0, c0); gr.addColorStop(1, c1); g.fillStyle = gr; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= w; x += 24) g.lineTo(x, y + Math.sin(x * 0.012 + i * 2) * 9 + Math.sin(x * 0.05 + i) * 3); g.lineTo(w, y2 + 12); g.lineTo(0, y2 + 12); g.closePath(); g.fill(); });
    const r = rnd(22);
    for (let i = 0; i < 520; i++) { const x = r() * w, y = 90 + r() * (h - 90), s = 10 + r() * 38; const t = 0.5 + r() * 0.5; g.fillStyle = `rgba(${96 * t | 0},${100 * t | 0},${108 * t | 0},.55)`; g.beginPath(); g.ellipse(x, y, s, s * 0.6, r() * 3, 0, 7); g.fill(); g.strokeStyle = "rgba(10,14,20,.3)"; g.lineWidth = 2; g.stroke(); g.fillStyle = "rgba(235,245,255,.18)"; g.beginPath(); g.ellipse(x - s * 0.2, y - s * 0.25, s * 0.55, s * 0.16, 0, 0, 7); g.fill(); }
    for (let i = 0; i < 26; i++) { g.strokeStyle = "rgba(10,14,20,.5)"; g.lineWidth = 2 + r() * 2; const x = r() * w, y = 120 + r() * 700; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 120, y + 40 + r() * 100); g.lineTo(x + (r() - 0.5) * 160, y + 120 + r() * 120); g.stroke(); }
    for (let i = 0; i < 8; i++) { const y = 140 + r() * 600; const gl = g.createLinearGradient(0, y - 12, 0, y + 12); gl.addColorStop(0, "rgba(160,215,255,0)"); gl.addColorStop(0.5, "rgba(160,215,255,.5)"); gl.addColorStop(1, "rgba(160,215,255,0)"); g.fillStyle = gl; g.fillRect(r() * 300, y - 12, 300 + r() * 500, 24); }
    for (let i = 0; i < 18; i++) { g.strokeStyle = "rgba(255,255,255,.7)"; g.lineWidth = 1.5; const x = r() * w, y = 120 + r() * 760; for (let k = 0; k < 5; k++) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(k * 1.256) * 9, y + Math.sin(k * 1.256) * 9); g.stroke(); } }
    grain(g, w, h, 7, 9000, 0.07, 3);
  }, false),
  // window glare: a soft diagonal reflection streak over dark glass
  glassGlare: () => cv(256, 256, (g, w, h) => { g.clearRect(0, 0, w, h); const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, "rgba(255,255,255,.0)"); gr.addColorStop(0.35, "rgba(255,255,255,.5)"); gr.addColorStop(0.45, "rgba(255,255,255,.08)"); gr.addColorStop(0.62, "rgba(255,255,255,.35)"); gr.addColorStop(0.7, "rgba(255,255,255,0)"); gr.addColorStop(1, "rgba(120,170,255,.12)"); g.fillStyle = gr; g.fillRect(0, 0, w, h); }, false),
  vaultSign: () => cv(1024, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#f2f5f8"); gr.addColorStop(1, "#c4ccd6"); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.strokeStyle = "#2a3444"; g.lineWidth = 10; g.strokeRect(8, 8, w - 16, h - 16); txt(g, "SVALBARD", w / 2, 92, 96, "#1c2a44", undefined, "'Arial Black', sans-serif"); txt(g, "GLOBAL SEED VAULT", w / 2, 190, 66, "#2a3a5c", undefined, "'Arial Black', sans-serif"); grain(g, w, h, 3, 2500, 0.05); }, false),
  steelBrush: () => cv(256, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, "#9aa4b0"); gr.addColorStop(0.5, "#d4dae2"); gr.addColorStop(1, "#8a94a0"); g.fillStyle = gr; g.fillRect(0, 0, w, h); const r = rnd(8); for (let i = 0; i < 700; i++) { g.strokeStyle = r() < 0.5 ? "rgba(255,255,255,.18)" : "rgba(0,0,0,.12)"; g.lineWidth = 1; const y = r() * h; g.beginPath(); g.moveTo(0, y); g.lineTo(w, y + (r() - 0.5) * 3); g.stroke(); } }, true),
});
export const sx4 = (n: string, rx = 1, ry = 1) => memo(`sx4${n}${rx}${ry}`, () => { const t = T[n](); t.repeat.set(rx, ry); if (rx !== 1 || ry !== 1) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true; return t; });
