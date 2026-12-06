import React from "react";
import { AbsoluteFill, useDelayRender } from "remotion";
import { loadJapanFonts } from "./fonts";

/** Channel logo / profile picture (1080x1080), pure text and shapes so it is razor sharp. Render: npx remotion still src/index.ts ChannelLogo out/logo.png */
export const ChannelLogo: React.FC = () => {
  const [ok, setOk] = React.useState(false); const { delayRender, continueRender } = useDelayRender();
  React.useEffect(() => { const h = delayRender("fonts"); loadJapanFonts().then(() => { setOk(true); continueRender(h); }); }, [delayRender, continueRender]);
  if (!ok) return <AbsoluteFill style={{ background: "#1a1038" }} />;
  const F = "'Lilita One', sans-serif";
  const letter = (ch: string, x: number, y: number, fill: string, rot: number, size = 640) => (
    <div style={{ position: "absolute", left: x, top: y, width: 560, textAlign: "center", fontFamily: F, fontSize: size, lineHeight: 1, transform: `rotate(${rot}deg)` }}>
      <div style={{ position: "absolute", inset: 0, color: "#150a2c", WebkitTextStroke: "64px #150a2c", transform: "translate(0, 20px)" }}>{ch}</div>
      <div style={{ position: "absolute", inset: 0, color: "#150a2c", WebkitTextStroke: "64px #150a2c" }}>{ch}</div>
      <div style={{ position: "relative", background: fill, WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent", WebkitTextStroke: "0px transparent", filter: "drop-shadow(0 6px 0 rgba(255,255,255,.35))" }}>{ch}</div>
    </div>
  );
  return (
    <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 44%, #7a2fd0 0%, #4a1c9a 36%, #25104f 68%, #120a2a 100%)" }}>
      <AbsoluteFill style={{ background: "repeating-conic-gradient(from 8deg at 50% 46%, rgba(255,214,120,.10) 0deg 7deg, rgba(255,214,120,0) 7deg 20deg)" }} />
      <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 46%, rgba(255,196,96,.45) 0%, rgba(255,196,96,0) 42%)" }} />
      <div style={{ position: "absolute", inset: 46, borderRadius: "50%", border: "10px solid rgba(255,214,120,.9)", boxShadow: "0 0 40px rgba(255,190,80,.5), inset 0 0 60px rgba(0,0,0,.4)" }} />
      <div style={{ position: "absolute", inset: 74, borderRadius: "50%", border: "3px solid rgba(255,255,255,.28)" }} />
      {letter("U", 32, 215, "linear-gradient(180deg, #fff3b0 0%, #ffc83a 45%, #ff8a1e 100%)", -4, 560)}
      {letter("T", 492, 245, "linear-gradient(180deg, #e8fbff 0%, #66d8ff 48%, #2a8cff 100%)", 5, 530)}
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 118, textAlign: "center", fontFamily: F, fontSize: 64, letterSpacing: 6, color: "#ffe9a8", textTransform: "uppercase", textShadow: "0 4px 0 #150a2c", WebkitTextStroke: "10px #150a2c", paintOrder: "stroke fill" }}>Unlikely True</div>
    </AbsoluteFill>
  );
};
