import { staticFile } from "remotion";
import { loadFonts } from "../full/fonts";
let p: Promise<void> | null = null;
/** Lilita One (captions) + M PLUS Rounded 1c (Japanese signs). Both are SIL OFL fonts shipped in /public/fonts. */
export const loadJapanFonts = (): Promise<void> => {
  if (!p) p = Promise.all([loadFonts(), (async () => { const f = new FontFace("MPLUS", `url(${staticFile("fonts/MPLUSRounded1c-Bold.ttf")})`, { weight: "700" }); await f.load(); (document as any).fonts.add(f); })().catch(() => undefined)]).then(() => undefined);
  return p;
};
