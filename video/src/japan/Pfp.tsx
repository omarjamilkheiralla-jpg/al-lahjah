import React from "react";
import { AbsoluteFill, useDelayRender } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { Person2 } from "../full/person";
import { PRESETS } from "../full/face";
import { loadJapanFonts } from "./fonts";

const Look: React.FC = () => { const c = useThree((s) => s.camera); React.useLayoutEffect(() => { c.position.set(0, 1.5, 2.9); c.lookAt(0, 1.42, 0); c.updateMatrixWorld(); }); return null; };
/** Channel profile picture (square 1080x1080): the channel's smug storyteller on a rich spotlight background. Render: npx remotion still src/index.ts ChannelPfp out/pfp.png */
export const ChannelPfp: React.FC = () => {
  const [ok, setOk] = React.useState(false); const { delayRender, continueRender } = useDelayRender();
  React.useEffect(() => { const h = delayRender("fonts"); loadJapanFonts().then(() => { setOk(true); continueRender(h); }); }, [delayRender, continueRender]);
  if (!ok) return <AbsoluteFill style={{ background: "#14202c" }} />;
  return (
    <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 38%, #ffd88a 0%, #f08a4a 22%, #b13f6a 48%, #4a2a6e 74%, #1c1238 100%)" }}>
      <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 40%, rgba(255,246,214,.55) 0%, rgba(255,246,214,0) 46%)" }} />
      <AbsoluteFill style={{ background: "repeating-conic-gradient(from 0deg at 50% 40%, rgba(255,255,255,.07) 0deg 6deg, rgba(255,255,255,0) 6deg 18deg)" }} />
      <ThreeCanvas width={1080} height={1080} flat camera={{ fov: 30, position: [0, 1.5, 2.9], near: 0.1, far: 50 }}>
        <Look /><ambientLight intensity={1} />
        <Person2 look={"kaito" as any} t={0} still position={[0, 0, 0]} scale={1.0} tint="#fff6e6" pose="idle" face={PRESETS.smug} />
      </ThreeCanvas>
      <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 50%, rgba(0,0,0,0) 58%, rgba(10,4,24,.5) 100%)" }} />
    </AbsoluteFill>
  );
};
