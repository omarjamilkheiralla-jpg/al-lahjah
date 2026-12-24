import React from "react";
import { Composition, Sequence, registerRoot } from "remotion";
import { PoonShot } from "./Poon";
/** motion test: three shots, 2 s each (no narration, no sound) */
const CLIP: [string, number][] = [["wide", 0], ["storm", 0.5], ["shark", 0.5]];
const PoonMotion: React.FC = () => React.createElement(React.Fragment, null, ...CLIP.map(([s, t0], i) => React.createElement(Sequence, { key: s, from: i * 50, durationInFrames: 50, children: React.createElement(PoonShot, { shot: s, t0 }) })));
registerRoot(() => React.createElement(React.Fragment, null,
  React.createElement(Composition, { id: "PoonShot", component: PoonShot as any, durationInFrames: 300, fps: 30, width: 1080, height: 1920, defaultProps: { shot: "hook", t0: 1 } }),
  React.createElement(Composition, { id: "PoonMotion", component: PoonMotion, durationInFrames: 150, fps: 25, width: 1080, height: 1920 })));
