import React from "react";
import { AbsoluteFill, useDelayRender } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { Person2 } from "./person";
import { PRESETS } from "./face";
import { loadFonts } from "./fonts";

/** Expression sheet for the new face rig: every preset on one frame. Render: npx remotion still src/index.ts FaceTest out\face_test.png */
const NAMES = ["neutral", "deadpan", "happy", "grin", "laugh", "smug", "sad", "worried", "shock", "angry", "annoyed", "jealous", "hopeful", "think", "relieved", "embarrassed", "panic", "determined", "bored", "nervous"];
export const FaceTest: React.FC<{ look?: string; from?: number; big?: boolean }> = ({ look = "kyle", from = 0, big = false }) => {
  const [ok, setOk] = React.useState(false); const { delayRender, continueRender } = useDelayRender();
  React.useEffect(() => { const h = delayRender("fonts"); loadFonts().then(() => { setOk(true); continueRender(h); }); }, [delayRender, continueRender]);
  if (!ok) return <AbsoluteFill style={{ background: "#2a2a30" }} />;
  const cols = 5; const names = big ? NAMES.slice(from, from + 10) : NAMES;
  return (
    <AbsoluteFill style={{ background: "linear-gradient(180deg,#3a3a46,#24242c)" }}>
      <ThreeCanvas width={1500} height={big ? 1000 : 1500} flat camera={{ fov: 40, position: [0, 0, 16], near: 0.1, far: 60 }}>
        {names.map((n, i) => { const c = i % cols, r = Math.floor(i / cols); return big ? <Person2 key={n} look={look as any} t={0} still position={[(c - 2) * 4.7, 3.6 - r * 5.2 - 0.2, 0]} scale={2.0} tint="#fff6e6" pose="idle" face={PRESETS[n]} /> : <Person2 key={n} look={look as any} t={0} still position={[(c - 2) * 2.5, 2.9 - r * 2.55 - 0.7, 0]} scale={0.95} tint="#fff6e6" pose="idle" face={PRESETS[n]} />; })}
      </ThreeCanvas>
      {!big ? NAMES.map((n, i) => { const c = i % cols, r = Math.floor(i / cols); return <div key={n} style={{ position: "absolute", left: 100 + c * 275 - 60, top: 70 + r * 355 + 300, width: 240, textAlign: "center", color: "#fff", fontFamily: "'Lilita One', sans-serif", fontSize: 32, textShadow: "0 3px 0 #000" }}>{n}</div>; }) : null}
    </AbsoluteFill>
  );
};
