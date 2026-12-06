import React from "react";
import { AbsoluteFill, useDelayRender } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { Person2 } from "../full/person";
import { PRESETS } from "../full/face";
import { LOOKS } from "../full/paint";
import { loadJapanFonts } from "./../japan/fonts";

/** Reference sheets for the character bible. Render: npx remotion still src/index.ts BibleFaces out/bible_faces.png (also BibleHair, BibleOutfits) */
const Sheet: React.FC<{ items: { look: string; face: string; label?: string }[]; cols: number; w: number; h: number; scale?: number; camZ?: number }> = ({ items, cols, w, h, scale = 2, camZ = 26 }) => {
  const [ok, setOk] = React.useState(false); const { delayRender, continueRender } = useDelayRender();
  React.useEffect(() => { const hd = delayRender("fonts"); loadJapanFonts().then(() => { setOk(true); continueRender(hd); }); }, [delayRender, continueRender]);
  if (!ok) return <AbsoluteFill style={{ background: "#12201c" }} />;
  const rows = Math.ceil(items.length / cols); const dx = (cols > 5 ? 4.6 : 5.4) * (scale / 2 > 0.9 ? 1 : 1), dy = 5.4 * (scale / 2);
  const vis = 2 * camZ * Math.tan((40 / 2) * Math.PI / 180); const ppu = h / vis;
  const feetY = (r: number) => ((rows - 1) / 2 - r) * dy - dy * 0.42; // world y of the feet
  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 20%, #3a5a4c 0%, #1a2c26 55%, #0c1614 100%)" }}>
      <ThreeCanvas width={w} height={h} flat camera={{ fov: 40, position: [0, 0, camZ], near: 0.1, far: 80 }}>
        <ambientLight intensity={1} />
        {items.map((it, i) => { const c = i % cols, r = Math.floor(i / cols); return <Person2 key={i} look={it.look as any} t={0} still position={[(c - (cols - 1) / 2) * dx, feetY(r), 0]} scale={scale} tint="#fff6e6" pose="idle" face={PRESETS[it.face]} />; })}
      </ThreeCanvas>
      <AbsoluteFill style={{ pointerEvents: "none" }}>
        {items.map((it, i) => { const c = i % cols, r = Math.floor(i / cols); const x = w / 2 + (c - (cols - 1) / 2) * dx * ppu; const y = h / 2 - feetY(r) * ppu + 18; return it.label ? <div key={i} style={{ position: "absolute", left: x - 140, width: 280, top: y, textAlign: "center", fontFamily: "'Lilita One', sans-serif", fontSize: 30, color: "#fff", textShadow: "0 2px 4px #000" }}>{it.label}</div> : null; })}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
const FACES = ["neutral", "deadpan", "bored", "happy", "grin", "laugh", "smug", "sad", "worried", "nervous", "shock", "angry", "annoyed", "jealous", "smile", "hopeful", "think", "relieved", "embarrassed", "panic", "determined", "sleepy"];
export const BibleFaces: React.FC = () => <Sheet cols={6} w={1800} h={1500} scale={1.5} camZ={30} items={FACES.map((f) => ({ look: "haru", face: f, label: f }))} />;
const HAIR = ["side", "fringe", "bald", "bun", "bob", "long", "twin", "pony"];
for (const h of HAIR) LOOKS["bh_" + h] = { ...LOOKS.kaito, hairStyle: h as any, bow: h === "twin" || h === "pony" ? "#d8304a" : undefined, skirt: undefined } as any;
LOOKS.bh_cap = { ...LOOKS.kaito, hat: "cap", hatColor: "#2a6a4a" } as any; LOOKS.bh_glasses = { ...LOOKS.kaito, glasses: true } as any; LOOKS.bh_must = { ...LOOKS.kaito, glasses: true, mustache: true, hair: "#9a9aa2", hairHi: "#eaeaf2" } as any;
LOOKS.bh_skirt = { ...LOOKS.yui, skirt: "#6a2a3a" } as any;
export const BibleHair: React.FC = () => <Sheet cols={4} w={1600} h={1500} scale={1.9} camZ={26} items={[...HAIR.map((h) => ({ look: "bh_" + h, face: "smile", label: h })), { look: "bh_cap", face: "smug", label: "cap" }, { look: "bh_glasses", face: "think", label: "glasses" }, { look: "bh_must", face: "worried", label: "glasses + moustache" }, { look: "bh_skirt", face: "happy", label: "bow + skirt" }]} />;
const OUT = ["yui", "aoi", "mio", "kaito", "riku", "sora", "tomo", "obaa", "salary", "noufu", "clerkA", "clerkB"];
export const BibleOutfits: React.FC = () => <Sheet cols={4} w={1600} h={1500} scale={1.9} camZ={26} items={OUT.map((o) => ({ look: o, face: "smile", label: `${o}: ${(LOOKS[o] as any).pattern ?? "plain"}` }))} />;
