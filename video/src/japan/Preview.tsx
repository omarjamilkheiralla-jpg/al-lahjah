import React from "react";
import { AbsoluteFill, useDelayRender } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { Person2 } from "../full/person";
import { PRESETS } from "../full/face";
import { loadJapanFonts } from "./fonts";

/** Character approval sheet: the Japanese cast in the reference style. Render: npx remotion still src/index.ts ToonPreview out/toon_preview.png */
const CAST: [string, string][] = [["haru", "smug"], ["aoi", "happy"], ["mio", "grin"], ["kaito", "think"], ["riku", "deadpan"], ["sora", "laugh"], ["kid", "shock"], ["obaa", "relieved"], ["master", "annoyed"], ["conductor", "smug"], ["salary", "worried"], ["noufu", "happy"]];
export const ToonPreview: React.FC = () => {
  const [ok, setOk] = React.useState(false); const { delayRender, continueRender } = useDelayRender();
  React.useEffect(() => { const h = delayRender("fonts"); loadJapanFonts().then(() => { setOk(true); continueRender(h); }); }, [delayRender, continueRender]);
  if (!ok) return <AbsoluteFill style={{ background: "#12201c" }} />;
  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 20%, #3a5a4c 0%, #1a2c26 55%, #0c1614 100%)" }}>
      <ThreeCanvas width={1600} height={1500} flat camera={{ fov: 40, position: [0, 0, 26], near: 0.1, far: 60 }}>
        <ambientLight intensity={1} />
        {CAST.map(([n, e], i) => { const c = i % 4, r = Math.floor(i / 4); return <Person2 key={n} look={n as any} t={0} still position={[(c - 1.5) * 5.4, 4.4 - r * 5.4, 0]} scale={2.0} tint="#fff6e6" pose="idle" face={PRESETS[e]} />; })}
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
