# Unlikely True: Character and World Bible

For any new chat that has to make a video for this channel. Read it top to bottom before touching code. Every section has three parts: **what it must look like**, **how to build it** (copy-paste recipes) and **how to check it**. Pictures are in `video/reference/bible/` and `video/reference/style_lottery/`.

The user is a non-programmer. They get angry when a mistake repeats. They want videos that look like the reference: round cream heads, thick ink outline, brush-stroke hair, small lidded eyes, almost-a-line mouth, thin one-line limbs, soft vivid colours, a world so detailed that no corner is empty.

---

## 0. The ten rules that came from mistakes

1. Every person is a **toon look** (`toon: true`). Never the old grey "ref" look.
2. **Never an empty world.** Every set has real 3D stock, clutter, signs, textures, lights.
3. No floating objects, no people stuck in seats or beds or train doors, no walking through poles, no heads out of windows.
4. No clipped or overlapping text. Every text texture is drawn with `fit(...)` so it shrinks to fit.
5. Faces are never squished or stretched. Do not scale head, eyes or mouth per character (the `hw/hh/eyeSc/eyeGap/mouthSc` fields stay unset). Eyebrows never touch hair.
6. Characters are not miniatures: station video `CH_SCALE = 1.05`, lottery video `scale = 1.12`.
7. Camera moves through one continuous world. No iris, no fade-out, no closing transition. A new view at least every 5 seconds.
8. Sound is soft. Real CC0 sounds only. No rusty or harsh effects.
9. Cover image has **no text**. It is a frame of our own video.
10. Say the myth was false **at the end** of the video, never at the start.

---

## 1. Anatomy of a character

![Cast sheet](reference/bible/ToonPreview.png)

### 1.1 What it looks like
| Part | Spec |
|---|---|
| Head | Big round egg, cream skin `#f6e8d0`, shade `#e2c6a2` (rim shading on the lower and shadow side). Face texture is a **1024 px** canvas so it stays sharp in close-ups. |
| Outline | Ink `#2a1a1e` (`INKD`). Head outline stroke about **27 px** on the 1024 canvas, hair outline 14 to 20 px, hand-inked wobble (width varies along the stroke, round caps). Thick, never thin. |
| Eyes | Reference style: simple lidded eyes (half-open ellipse with a small dark pupil and tiny white highlight), no circle-with-big-pupil. |
| Brows | One thick curved stroke per brow, sits clearly **below** the hairline, never touching hair. |
| Mouth | Simple dark mouth, almost a line when neutral. Opens into a red-lined shape when talking or laughing. A tapered smirk on one side for `smug`. |
| Nose, ears, lashes | None (`nose=false, ears=false, lash=false`). |
| Cheeks | Soft blush that fades in for happy or embarrassed. Sweat drop, tear, anger vein are separate marks. |
| Hair | Brush strokes with highlight (`hairHi`) and a darker band near the hairline. Styles below. |
| Body | Shirt in a pattern with shade and highlight, small collar or badge. Soft top light on the left, shadow on the right and bottom. |
| Limbs | **Thin one-line arms and legs**, soft curves, round hand blobs, round shoes. No sausages. |
| Shadow | A soft blob under the feet (`Blob`). |

### 1.2 How to make a new character (recipe)
All looks live in `video/src/full/paint.ts`. Add at the **end of the file**, after the `LOT` block:

```ts
const NEW: Record<string, Partial<Look>> = {
  maria: { hair: "#2a1c18", hairStyle: "pony", hairHi: "#6a4a3a", bow: "#ffd23a",
           shirt: "#d8586a", shirtShade: "#901f2e", shirtHi: "#ffaab8", pattern: "stripes", skirt: "#3a2a5a" },
};
for (const k of Object.keys(NEW)) {
  // start from an existing toon look so every required field exists
  LOOKS[k] = { ...LOOKS.kaito, ...NEW[k] } as Look;
  const L = LOOKS[k]; L.toon = true; L.skin = "#f6e8d0"; L.skinShade = "#e2c6a2"; L.nose = false; L.ears = false; L.lash = false;
}
```
Fields you can set: `hairStyle` (`side fringe bald bun bob long twin pony`), `hair`, `hairHi`, `bow`, `skirt`, `shirt`, `shirtShade`, `shirtHi`, `pattern` (`stripes dots check hoodie` or none), `collar`, `tie`, `bowtie`, `vest`, `pants`, `hat` (`cap conical bowler top slouch nightcap pith diver balaclava`), `hatColor`, `hatBand`, `glasses`, `mustache`, `curl`.

Rules for a good cast: every person needs a **different hair colour or style AND a different shirt colour AND pattern**. Girls need hair that reads as girl at once (long, pony, twin, bob) plus a bow or a skirt. Old people: grey hair `#e6e6ee` plus glasses or moustache. Staff: a badge or apron.

Use in a scene:
```tsx
<Char look="maria" t={t} p={[0, 0, 2]} cam={camPos} scale={1.12} tint="#fff4e0" seed={7}
      face={facePerf(K([[0, "neutral"], [2.2, "happy"]]), t, 7)} pose="idle" />
```
`Char` is in `video/src/eiffel/kit.tsx`. It turns the person towards the camera (`yawK`), adds the shadow blob and handles the bird's-eye view.

### 1.3 Hair, caps, glasses
![Hair and accessories](reference/bible/BibleHair.png)

| Option | How |
|---|---|
| `side`, `fringe`, `bald`, `bun`, `bob`, `long`, `twin`, `pony` | `hairStyle: "..."`. Drawn by `toonHair()` in `paint.ts`. |
| Cap | `hat: "cap", hatColor: "#2a6a4a"`. Always a **complete** cap (crown, peak, button). Never cut off. |
| Glasses | `glasses: true`. Moustache: `mustache: true`. |
| Bow / skirt | `bow: "#d8304a"`, `skirt: "#232f62"`. |

**To add a new hair style:** edit `toonHair` in `paint.ts` (it receives `look, cx, cy, rx, ry` = head centre and radii). Draw fill, highlight, then outline with `inkStroke(...)`. Keep the hairline above the brows. Add the style name to the `hairStyle` union in the `Look` type. Render `BibleHair` to check.

### 1.4 Outfits and patterns
![Outfits](reference/bible/BibleOutfits.png)

Patterns are drawn in `torsoTexture()`: `stripes` (wavy horizontal bands), `dots`, `check`, `hoodie` (hood curve plus pocket). To add a pattern, add one more `else if (look.pattern === "...")` branch next to them, using `shirtShade` for lines and `shirtHi` for highlights.

**Current looks** (hair style, hair colour, shirt colour, pattern, hat, extras):

Station cast (V table):

| look | hair style | hair | shirt | pattern | hat | extras |
|---|---|---|---|---|---|---|
| `yui` | - | - | #e8a838 | stripes | - |     |
| `aoi` | - | - | #2fa89a | dots | - |     |
| `mio` | - | - | #d8404a | check | - |     |
| `kaito` | - | - | #4a9a4e | hoodie | - |     |
| `riku` | - | - | #7a8aa8 | stripes | - |     |
| `sora` | - | - | #e8782a | hoodie | - |     |
| `tomo` | - | - | #8a6ad0 | check | - |     |
| `kid` | - | - | - | - | - |     |
| `obaa` | - | - | #a85a8a | dots | - |     |
| `master` | - | - | - | - | - |     |
| `conductor` | - | - | - | - | - |     |
| `salary` | - | - | #5a6270 | stripes | - |     |
| `noufu` | - | - | #2a68b8 | check | - |     |

Girls (G table, set on top of the station looks):

| look | hair style | hair | shirt | pattern | hat | extras |
|---|---|---|---|---|---|---|
| `haru` | long | - | - | - | - |   bow #d8304a skirt #232f62 |
| `yui` | pony | - | - | - | - |   bow #f2c030 skirt #6a2a3a |
| `aoi` | twin | - | - | - | - |   bow #2fa89a skirt #1f5a5a |
| `mio` | bob | - | - | - | - |   bow #ffffff skirt #7a3a2a |
| `ayu` | long | - | - | - | - |   bow #6ac2f2 skirt #3a3a6a |
| `nana` | twin | - | - | - | - |   bow #ffd23a skirt #2a4a7a |

Lottery cast (LOT table):

| look | hair style | hair | shirt | pattern | hat | extras |
|---|---|---|---|---|---|---|
| `clerkA` | fringe | #7a4a2a | #e0302a | stripes | - |     |
| `clerkB` | bob | #2a1c18 | #2f9f93 | dots | - |   bow #ffd23a  |
| `honestC` | side | #5a3a26 | #7a8a2a | check | - |     |
| `jo` | side | #6a4a32 | #4a9a4e | hoodie | cap |     |
| `mia` | twin | #3a2220 | #d8586a | stripes | - |   bow #ff7aa8 skirt #3a2a5a |
| `teen` | fringe | #d85a2a | #8a6ad0 | check | cap |     |
| `granny` | bun | #e6e6ee | #a85a8a | dots | - | glasses   skirt #4a3a56 |
| `sam` | fringe | #2f2a3a | #2f6fb8 | stripes | - |     |
| `coupon` | side | #9a9aa2 | #b8903a | check | - | glasses moustache   |
| `ombud` | side | #8a8a92 | #2f3a5a | stripes | - | glasses    |

---

## 2. Faces and acting

![22 expressions](reference/bible/BibleFaces.png)

### 2.1 How a face works
A face is a set of numbers (`FaceP` in `video/src/full/face.ts`): `browL/R` height, `tiltL/R` brow slope, `openL/R` eye opening (0.78 normal, 1.3 shocked, 0.12 asleep), `smile` (-1 to 1), `mouthOpen`, `mouthW`, `teeth`, `tongue`, `blush`, `sweat`, `tear`, `vein`, `lookX/lookY`, `tilt` (head roll), `pop` (head scale pop), `squint`, `smirk`. Ready presets live in `PRESETS`:

`neutral deadpan bored happy grin laugh smug sad worried nervous shock angry annoyed jealous smile hopeful think relieved embarrassed panic determined sleepy`

### 2.2 How to animate a person's face (recipe)
```tsx
const K = (l: [number, string][]) => l.map(([t, e]) => ({ t, e }));
// expression changes at the listed times (seconds in the video); facePerf blends between them,
// adds blinks, small eye wander and (if you pass talk) lip movement while the narrator speaks
face={facePerf(K([[0, "neutral"], [2.2, "worried"], [4.0, "shock"]]), t, seed)}
```
Rules: change expression **at least every 2 to 3 seconds**; big feelings (shock, panic, laugh) get a `pop`; the person who is being talked about reacts. Start with open eyes (never closed black eyes). Use `seed` different for every person so blinks do not sync.

To add a new expression: add a line in `PRESETS` with `mk({...})`; keep every field you set within the ranges used by existing presets.

### 2.3 Poses
`pose` is one of `idle walk cross cheer hold point shake sleep salute crank`. Walking: pass `pose="walk"` plus `gait` and `amp`, and move `p` each frame (`lerpPath`). Sitting: pass `sit` (drops the body) and `sitPose` (bends the legs forward at the hip). Holding something: `handR={<mesh .../>}` or `handL`. Pointing: `pose="point"`.

**Checks:** a seated person must have thighs forward and shins down, not a solid block. A walking person must have feet that stay clear of poles. Every hand holding an object must have the object in the hand, not in the air.

### 2.4 Known problem to fix later
**Necks:** in close-ups the head sits on the shirt without a proper neck join. User said: remember it, fix it after the current videos. Look in `person.tsx` and the torso texture.

---

## 3. Worlds

![Station world](reference/bible/worlds_station.jpg)
![Lottery shop and office](reference/bible/worlds_lottery.jpg)
Style reference the user loves: `video/reference/style_lottery/` (checkered floor, colourful stocked shelves, bold captions).

### 3.1 What a finished world must have
A place is finished when **every camera angle you use** shows: a floor with texture, walls with trim and decoration, a ceiling with lights if indoors, at least **15 different props**, readable signs, depth (things near, middle, far), a light source you can see, and some small life (plants, papers, jars, posters, a clock). Checklist per place type:

| Place | Must contain |
|---|---|
| Shop | stocked shelves (3D cans, bottles, boxes in rows), counter with register, candy jar, ticket or magazine rack, clock, posters, door with mat, cooler, hanging sign, ceiling light panels, baseboard trim, checkered floor |
| Office | desk with monitor, lamp, papers, nameplate, cabinets with drawers and handles, plant, water cooler, certificates, window blinds, rug, ceiling lights |
| Train station | platform with yellow tactile strip, name sign, benches, vending machine, timetable, poles with wires, bikes, crossing, shelter roof, rails with sleepers and gravel, trees around, mountains in the distance |
| Street or village | houses with roofs, doors, windows and chimneys (never beige boxes), poles, signs, vehicles, plants, fences, textured road |
| Nature | **real tree models** (Quaternius), grass tufts, bushes, flowers, rocks, river, mountains, sky dome |
| Home or bedroom | bed with pillow and blanket, shelves, window, rug, lamp, desk, posters |

### 3.2 The kit (helpers)
`video/src/eiffel/kit.tsx`: `Bx` box, `Cy` cylinder, `Sp` sphere, `Pl` plane, `Glow` soft light sprite, `Blob` shadow, `M(colour, map, roughness, emissive, emissiveIntensity, extra)` material, `memo`, `tx`, `rnd`. Position order is `[x, y, z]`; y is up; floor at y = 0.

Recipe to fill a shelf with real stock (from `ShopDetails` in `video/src/lottery/world.tsx`):
```tsx
{[0.55, 1.25, 1.95, 2.65].map((y, b) => (            // four boards
  <group key={b}>
    <Bx g={[2.9, 0.07, 0.62]} p={[0, y - 0.04, 0]} m={mat("#cdbfa6", 0.7)} />      // the board
    {Array.from({ length: 9 }, (_, i) => {                                          // nine items per board
      const h = 0.26 + rr(i + b * 10) * 0.22, x = -1.25 + i * 0.31;
      const c = PAL[Math.floor(rr(i + 5) * PAL.length)];
      return i % 2 ? <Cy key={i} r={0.1} h={h} p={[x, y + h / 2, 0]} m={mat(c, 0.35)} s={12} />
                   : <Bx key={i} g={[0.24, h, 0.2]} p={[x, y + h / 2, 0]} m={mat(c, 0.6)} />;
    })}
  </group>))}
```
`rr(n)` is a deterministic random number, `PAL` a list of ten vivid colours. Use the same trick for books, bottles, jars, crates, tools.

### 3.3 Textures: how to make one
Textures are drawn on a canvas, so they are crisp and fit the story. Pattern (see `video/src/japan/tex.ts`, `video/src/lottery/tex.ts`):
```ts
export const TXT: Record<string, () => THREE.CanvasTexture> = {
  sign: () => cv(1024, 384, (g, w, h) => {
    g.fillStyle = "#f8f6ee"; g.fillRect(0, 0, w, h);                    // background
    g.fillStyle = "#1a1a22"; g.textAlign = "center"; g.textBaseline = "middle";
    fit(g, "GENERAL STORE", w / 2, h / 2, w - 120, 150, "'Lilita One', sans-serif");  // fit() shrinks so it never clips
    speck(g, w, h, 7, 400);                                              // tiny dirt specks for realism
  }),
};
export const ltx = (name: string, rx = 1, ry = 1) => /* cached texture with repeat rx, ry */;
```
Use `<meshBasicMaterial map={ltx("sign")} />` on a plane. Floors and walls: `M("#ffffff", ltx("floor", 9, 9), 0.35)` repeats the texture 9 times. Always add `speck()` or noise so surfaces are not flat.

Real photographic textures: `video/blender/fetch_hdri_textures.py` downloads Poly Haven (CC0) diffuse, normal and roughness maps into `video/blender/library/`. Copy the jpg you need into `video/public/` and load with `useTexture(staticFile(...))`.

### 3.4 Real 3D models (the downloaded assets)
| Library | Where | Use |
|---|---|---|
| Quaternius nature: maple, birch, normal, pine trees, bushes, flowers, grass, rocks (FBX + textures) | `video/public/models/` | every outdoor scene: trees must come from here |
| Quaternius buildings, furniture, trains, vehicles, animated people (FBX) | `video/blender/assets/` | copy the FBX you need into `video/public/models/` |
| Real sounds (21 CC0 Freesound files with credits) | `video/public/japan/real_sfx/` | trains, doors, steps, wind, crossing bell |

Recipe to load and place a model (pattern from `video/src/japan/models.ts`):
```ts
await new FBXLoader().loadAsync(staticFile("models/MapleTree_1.fbx"));   // load once, inside delayRender
const parts = bake("MapleTree_1", 7);   // geometry scaled to 7 metres tall, feet at y = 0
// then render parts with <instancedMesh> and the matching textures (texOf("MapleTree_Bark.jpg"))
```
Scatter with a seeded random so it never changes between frames; cluster trees in groups of 3 to 7, mix species and heights (5 to 11 m), keep a clear lane for the camera.

### 3.5 Build a new world (step by step)
1. List the real place and its 15 key props (look at a photo or description).
2. Make `video/src/<name>/world.tsx` with one component per room or area, using the kit helpers.
3. Make `tex.ts` with the signs, calendars, posters, screens the story needs (fit-text, readable at phone size).
4. Add 3 to 4 light sources (see section 4) and some hanging or glowing props.
5. Make the shots (section 5), render stills, compare with the checklist in 3.1.

---

## 4. Lighting, texture finish and colour

### 4.1 Scene lights (what the working scenes use)
| Light | Setting |
|---|---|
| Hemisphere (sky and ground bounce) | shop `["#fff4e0", "#b8aa94", 1.1]`, office `["#fff2dc", "#b8aa94", 1.0]`, outdoors autumn sky `#ffe6c4` over ground `#6a5a40` |
| Key directional light | colour `#fff0d0`, intensity 1.1 to 1.3, position high and to the side e.g. `[6, 12, 8]`, `castShadow`, shadow map 2048, `shadow-bias -0.0015`, `normalBias 0.06` |
| Practical lamps | `pointLight` colour `#ffe6b8`, intensity about 14, distance 11, decay 1.6, plus a `Glow` sprite and an emissive bulb so you see the source |
| Warm sunset | extra directional `#ff9a5a` intensity 2.4 and hemisphere `#ffb48a` |
| Screens and signs | `emissive` colour with `emissiveIntensity` 0.25 to 2 |
| Fog and background | `<fog>` and `<color attach="background">` the same warm colour, e.g. `#efe6d4`, from 22 to 60 units indoors; station: autumn `#e9d6b8`, winter `#c9d4e0`, spring `#d8e6ea`, start 50 end 300 |
| Character tint | pass `tint="#fff4e0"` so people match the light |

### 4.2 Post-processing (always on)
`PostFX` in `video/src/hotel/PostFX.tsx` adds depth of field, bloom (intensity 0.5, threshold 0.86), colour grade (saturation `sat`, contrast +0.08), vignette (offset 0.3, darkness 0.5) and film grain (opacity `grain`).
```tsx
<PostFX focus={Math.min(distToTarget, 60)} range={Math.max(2.4, distToTarget * 0.55)} bokeh={2.8} frame={f} grain={0.18} sat={0.3} />
```
On top of the canvas: a CSS vignette `radial-gradient(ellipse at 50% 42%, rgba(0,0,0,0) 52%, rgba(8,6,10,.4) 100%)` and a season or mood grade as a `soft-light` blend (autumn `rgba(255,190,110,.1)`, winter `rgba(150,190,255,.1)`, spring `rgba(255,200,220,.08)`).

### 4.3 Finishing ideas from the Blender alley video (apply on top)
Steps that made the biggest jump there: a visible lamp, haze around it, wet shiny ground with reflections, glow around bulbs and windows, light shafts, film grain. In our scenes: add `Glow` sprites at every lamp and window, a ground plane with `roughness 0.2` and `metalness 0.1` when it rains, additive `Shafts` planes through windows, and raise `grain` to 0.2.

### 4.4 Colour
Soft and vivid, never grey. Warm key, cool shadow. Use the `PAL` colours in the shop (`#e0302a #f2a62a #2f9f93 #3a6fc0 #f2d64a #8a4aa8 #4a9a4e #f2f0e6 #d85a8a #e8782a`). Floors and walls get a second tone (green and orange stripe wall, teal and cream checker floor). Keep skin cream and let clothes carry the colour.

---

## 5. Camera and shots

### 5.1 Rules
* Vertical 1080 x 1920, 30 fps. Field of view 42 to 56 degrees (low fov for object close-ups, 52 to 56 for rooms).
* A new shot every 3 to 5 seconds, aligned to the sentences of the narration. Never longer than 6 s without something changing.
* Move the camera slowly in every shot: push in, drift sideways, tilt a few degrees (`roll` 0.04 to 0.05 that settles to 0). Add a tiny hand-held wobble.
* The camera may touch the story: a glass hits it, a hand reaches into it.
* Show what the narrator says in the same moment: when the line says "a ticket", the ticket is on screen.
* Cut by moving the camera to the next place in the same world. No iris, no fade-out, no "closing" transitions.

### 5.2 Recipe for a shot (pattern from `video/src/lottery/LotteryVideo.tsx`)
```tsx
{ id: "enter", at: ss(1),                       // start time = start of sentence 1 from timing.json
  cam: (u) => ({ p: lv([-7.2, 1.5, 6.2], [-3.2, 1.7, 4.3], ez(u)),   // camera position, eased from A to B
                 l: lv([-2, 1.4, 1.2], [0.4, 1.5, 1.6], u),           // look-at target
                 fov: 54 }),
  render: (t, c) => <><Shop />{ch("bob", "coupon", t, pathPos, c, 41, K([[0, "happy"], [3, "neutral"]]), { pose: "walk" })}</> }
```
`u` goes 0 to 1 across the shot; `ez(u)` eases it. Depth of field focuses on the distance camera-to-target, so put the story subject at the look-at point.

### 5.3 Framing
Subject in the middle third, eyes about 40 % from the top, captions in the bottom 25 % (kept free). Close-up on faces for emotion (head fills about 60 % of the width), wide shot to show the place every few shots. Check that **no hat or head is cut off** and no sign is cropped.

---

## 6. Captions

Bold, big, uppercase or sentence case, **one to three words at a time**, the spoken word turns **yellow**.
| Property | Value |
|---|---|
| Font | `'Lilita One'` (loaded by `loadFonts()`), station video uses `'MPLUS'` for Japanese |
| Size | 88 to 104 px (1080 px wide), line height 1.05 |
| Colour | white `#fff`, current word `#ffd84a`, current word pops to scale 1.1 and settles in 0.18 s |
| Outline | `WebkitTextStroke: "11px #1a1014"`, `paintOrder: "stroke fill"`, soft drop shadow |
| Position | `left 40, right 40, bottom 330`, centred |
| Chunking | break at . , ! ? or after 3 words; hold 0.28 s after the last word |

The word timings come from `timing.json` (made by `make_voice.py` with faster-whisper). Never let captions overlap characters' faces: bottom 330 px is reserved.

---

## 7. Sound

* **Voice:** Kokoro `am_liam`, speed about 0.9 to 1.0, **no processing**, no pitch shifting. Script: `projects/<name>/make_voice.py <models>`; it writes `narration.wav` and `timing.json`. Pronounce names by respelling ("Hokkaido" becomes "Hock-eye-doh"). "You see," is its own beat with a 0.42 s pause and no sound effect.
* **Bed music:** very quiet; volume 0.14, ducked to 0.07 while the narrator speaks (`duck()`).
* **Effects:** real CC0 files only, volume 0.3 to 0.7, one effect per event (door, step, train horn, bell, tick, whoosh on a cut at volume 0.3). Ending: the "ta-ding" at the end (volume 0.8).
* **Ambience:** loop low (0.18 to 0.4) under the whole video.
* **Check:** `python3 tools/qa.py audio narration.wav final.mp4` (no clipping, no long silences, length matches).

---

## 8. Cover (thumbnail)

1080 x 1920, **no text**, a frame of our own video with our characters, simple but best quality, exciting or mysterious but true. A separate still composition (`StationThumb`, `LotteryThumb`) with a clean composition, strong light on the main character, a visible prop that hints at the story. Check it at phone size.

---

## 9. From idea to scheduled video (the pipeline)

1. **Idea and facts.** True story. Write `projects/<name>/SOURCES.md` with URLs. The myth is corrected at the end.
2. **Script.** `script_lines.json`, 90 to 220 words, hook (max 16 words) in line 1, plain words, no dashes or "...". Run `python3 tools/qa.py script projects/<name>`. **User approves the script.**
3. **Voice.** Run `make_voice.py` (needs the Kokoro model folder) to get `narration.wav` and `timing.json`.
4. **Build.** World + characters + shots following sections 1 to 6.
5. **Stills.** Render a frame every 3 to 4 seconds: `npx remotion still src/index.ts <Comp> out.png --frame=N --gl=swangle --scale=0.4`. Make a contact sheet and look at **every** shot against the checklists. Run `python3 tools/qa.py frames <stills folder>`. **User approves the stills.**
6. **Render on the user's PC** with the project's `.bat` (GPU). The cloud cannot render the full video. Use a new output filename if the old one is open.
7. **Final checks.** `python3 tools/qa.py video final.mp4 --shorts` and `audio`. **User watches and approves.**
8. **Upload text.** `UPLOAD.md`: title, description (facts, sources, "made with AI animation" disclosure), tags, pinned comment, cover.
9. **Queue and schedule.** `python3 video/engine/engine.py add projects/<name>`; one Short per day; the user types the approvals; Buffer schedules at the publish time.

The user's PowerShell opens in `C:\Users\jamil`. Every command for the user starts with `cd C:\Users\jamil\al-lahjah`, one command per block.

---

## 10. Final checklist before showing the user anything

- [ ] Every character is `toon`, each different in hair, colour and pattern
- [ ] Faces natural: eyes open, brows below the hair, mouth simple, expression changes every 2 to 3 s
- [ ] No floating objects, no stuck or overlapping people, no cut-off caps or heads
- [ ] World passes the 3.1 checklist from every camera angle used
- [ ] Textures have detail (specks or noise), no flat colour walls
- [ ] At least three visible light sources, glow, fog, grain, vignette
- [ ] Real tree models outdoors; no balls or cones
- [ ] Captions big, one to three words, yellow current word, not covering faces
- [ ] Camera moves in every shot, new view at least every 5 s, no fade or iris
- [ ] Sounds are real and soft; narration has no processing
- [ ] Cover has no text
- [ ] You looked at the stills yourself first; you say what you did not check (audio, motion)
