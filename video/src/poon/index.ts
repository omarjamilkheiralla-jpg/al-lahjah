import React from "react";
import { Composition, registerRoot } from "remotion";
import { FPS, POON_TOTAL, PoonThumb, PoonVideo } from "./Poon";
registerRoot(() => React.createElement(React.Fragment, null,
  React.createElement(Composition, { id: "PoonVideo", component: PoonVideo, durationInFrames: Math.ceil(POON_TOTAL * FPS), fps: FPS, width: 1080, height: 1920 }),
  React.createElement(Composition, { id: "PoonThumb", component: PoonThumb, durationInFrames: 1, fps: FPS, width: 1080, height: 1920 })));
