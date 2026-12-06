# Unlikely True: Motion, Camera and Pacing Guide

The second guide for new chats (the first is `CHARACTER_AND_WORLD_BIBLE.md`: how things **look**; this one is how things **move**). It covers character motion, object and world motion, camera positions and moves, shot order and timing, captions, sound sync, the transitions between shots, and everything that makes a video feel alive instead of like cardboard. Each section: the rule, **how to build it** (code that works in this project), and **how to check it**.

All numbers come from the working videos (`video/src/japan/StationVideo.tsx`, `video/src/lottery/LotteryVideo.tsx`, `video/src/full/person.tsx`, `video/src/eiffel/timeline.ts`). Charts are in `video/reference/motion/` (made by `python3 tools/make_motion_figs.py`).

---

## 0. The golden rules of movement

1. **Something moves in every frame.** Camera, characters, props, leaves, light. A frozen frame looks like a slideshow. Even a "still" shot has breathing, blinking, a slow camera drift and a floating dust or petal.
2. **Nothing moves linearly.** Always ease (section 1). Linear motion is what makes it look robotic.
3. **Motion follows the narration.** The thing the voice says is on screen at that moment (the line "a ticket" lands with the ticket in shot).
4. **One idea per shot, 3 to 5 seconds.** A new view at least every 5 seconds.
5. **The camera lives inside one continuous world.** Cut by travelling to the next place. No iris, no fade-out, no closing transition.
6. **Anticipate, act, settle.** Before a big move, a tiny opposite move. After it, a small overshoot that settles.
7. **Nobody is ever stuck.** Not in seats, doors, beds, poles or each other (check every shot).
8. **Sound lands on the motion** (door slam on the frame the door closes, tick on each calendar flip).

---

## 1. Time and easing (the foundation)

![easing](reference/motion/easing.png)

From `video/src/eiffel/timeline.ts`:
```ts
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const sm  = (x) => { const k = clamp(x); return k * k * (3 - 2 * k); };          // smoothstep: soft start and stop
export const pop = (x) => { const k = clamp(x); return k < 0.6 ? sm(k / 0.6) * 1.18 : 1.18 - 0.18 * sm((k - 0.6) / 0.4); }; // grows to 118 % then settles to 100 %
export const ss = (i) => SENT[i].start;     // seconds when sentence i starts (from timing.json)
export const se = (i) => SENT[i].end;
export const wt = (i, w) => SENT[i].words[w].t0;   // seconds when word w of sentence i is spoken
// camera easing used in every shot file:
const ez = (u) => 0.55 * clamp(u) + 0.45 * sm(u);   // gentle start, never fully stops
```
| Use | Function |
|---|---|
| Camera moves | `ez(u)` |
| Props that slide, doors, UI, calendar pages | `sm((t - t0) / duration)` |
| Something pops in (stamp, price tag, number) | `pop((t - t0) / 0.35)` as the scale |
| Looping (wobble, bob, flicker) | `Math.sin(t * speed + phase)`; give every object its own `phase` so they do not move in sync |
| Sudden hit (slam, click) | `1 - Math.pow(1 - clamp(d), 2)` falling to the end, then a tiny bounce `0.18 * (1 - 4 * dt)` |

**Time is always absolute seconds `t = frame / 30`.** Never use random numbers per frame (it flickers); use a seeded random (`rr(n)`) or `Math.sin`.

**Sync to the narration:** take every start time from `timing.json` (`ss(i)`, `se(i)`, `wt(i, w)`), never from guessing. When the voice changes, `timing.json` changes, and the shots follow.

---

## 2. Character motion

### 2.1 What the engine already does for free (`Person2` in `video/src/full/person.tsx`)
![walk and idle](reference/motion/walk_idle.png)

| Layer | Behaviour |
|---|---|
| Breathing | body scale +/-2 % on `sin(t x 2.4)` |
| Bob | body rises and falls about 1 cm on the same wave |
| Head nod | slow nod `sin(t x 1.3)` plus short "gesture" nods (`pow(sin, 6)`: a quiet pause, then a quick nod) |
| Head turn | slow sway `sin(t x 0.8) x 0.24` rad so nobody is a statue |
| Arms | tiny swing `sin(t x 1.3)`; every few seconds one arm lifts in a small **gesture** (the "pulse" curve in the chart) |
| Blinks | automatic blink about every 3 to 4 s (only for calm expressions) |
| Walk | `pose="walk"`: legs swing `sin(t x 7 x gait) x 0.17 x amp`, foot lift 0.07, torso rocks 0.03, arm swing 0.35 opposite the legs |
| Face | `face={facePerf(...)}` adds blinks, eye wander and mouth movement |

Every person must be given their own `seed` so the cycles are out of phase.

### 2.2 Poses and when to use them
`idle` default standing. `walk` going somewhere. `cross` arms crossed (angry, stubborn, bored). `hold` holding something at the chest (reading a paper, a ticket). `point` pointing right. `shake` waving a fist or a "no" gesture. `cheer` both arms up with a wobble (win, joy). `salute` salute (conductor, officials). `sleep` slumped. `crank` turning a handle.

Pose list is in `type Pose`; arm angles come from `angles()` in `person.tsx`. To add a pose: add a `case` returning `{as, ae, bs, be}` (shoulder and elbow angles for each arm, radians) and add the name to the `Pose` type.

### 2.3 Moving a character through the world (recipe)
```tsx
// walk from A to B between t0 and t1, eased, then stand
const lerpPath = (t, a, b, from, to) => { const u = sm(clamp((t - a) / (b - a))); return [from[0] + (to[0] - from[0]) * u, 0, from[2] + (to[2] - from[2]) * u]; };
<Char look="coupon" t={t} p={lerpPath(t, 5.3, 8.5, [-7.4, 0, 3.4], [0.8, 0, 1.9])} cam={c} seed={41}
      pose={t < 8.5 ? "walk" : "idle"} gait={1} amp={1} />
```
Rules: the walk speed is about 1 to 1.5 m per second (so a 3 m walk takes 2 to 3 s); switch to `idle` on the exact frame they arrive; walk along a clear lane (no poles, people, props in the way); do not teleport; turn the person toward their direction with `yawOverride` if the camera is behind them.

### 2.4 Acting: emotion beats
A person reacts, they do not just stand. Rules from the working videos:
* Change expression **every 2 to 3 seconds** (see the 22 expressions in the Bible).
* The **order** of a reaction: eyes first (look at the thing), then brows, then mouth, then body. Delay by 0.1 to 0.2 s between steps.
* Big moments get the head `pop` (shock, panic, laugh) and a short **hold** (0.5 s) before the next expression.
* The one who is spoken about reacts; the others react a beat later.
* Pair expressions with body pose: `shock` + `cheer` raised arms for joy, `worried` + `hold`, `angry` + `cross`.
* `emph` (0 to 1) adds a fast head shake or nod while the person is emphatic.

### 2.5 Sitting, leaning, holding
* Sit: `sit={0.45}` lowers the body, `sitPose={1}` bends the thighs forward and hangs the shins. Place the person **on** the seat, facing the camera or the direction of travel, never inside a seat block.
* Lean: `lean={0.15}` tilts the body (towards a counter, towards someone).
* Hold an object: `handR={<mesh/>}` places it in the right hand (screen right), `handL` the left. The object must have a believable size and orientation (ticket flat, phone upright).

### 2.6 Crowds and background people
Background characters keep moving: their own seed, a different expression, a `pose` of `idle` with slight lean, a few walk past. A queue of 8 to 10 people: each a different look, staggered 0.4 m apart, all with a small `lean` forward and different faces (sweat, sigh, bored). Never put the same face on two people.

---

## 3. Object and world motion

| Thing | How it moves |
|---|---|
| Sliding object (ticket, paper, money) | `sm()` from start to end position over 0.5 to 1.5 s; add a tiny rotation wobble `0.05 x sin` |
| Falling object | `y = y0 - 0.5 * 9.8 * dt^2`, stop at the surface, add a small bounce |
| Stamp, button, door | fast down (0.12 s), tiny rebound (0.18 height, 4x decay), sound on the hit frame |
| Calendar page flip | every 0.5 s switch the texture, plus a quick scale or rotate; a **tick** sound per flip (`sfx("tick", ...)`) |
| Door | rotate around the hinge 0 to 1.6 rad in 0.5 s with `sm` |
| Trains | move in x with `sm` start and a long brake; add the wheel sound and horn at fixed times; keep passengers inside (they move with the train group) |
| Money stacks | appear in a wave: `scale.y = pop((t - t0 - i * 0.04) / 0.3)` |
| Wind and leaves | many small instanced leaves or blossoms drifting `y -= speed`, `x += sin`; autumn red, spring pink, winter flakes |
| Water | scrolling texture offset `t x 0.05` |
| Lamps | steady glow with a very slight flicker `1 + 0.03 sin(t x 30)` only when the story wants it |
| Weather | particles around the camera (follow the camera so they never run out) |
| Clouds and sky | the sky dome follows the camera and rotates a hair per second |
| Light | a sunset: `warm` goes 0 to 1 over 4 seconds, fog colour and key light colour change with it |

**Seasons** (station video): `season(t)` returns weights `aut/win/spr` that fade over about 1.2 s; every material takes its colour from `blendS(...)`. Change the world by blending, never by popping.

---

## 4. The camera

### 4.1 The rig (copy this)
```tsx
const Rig = ({ p, l, fov, roll }) => {
  const c = useThree((s) => s.camera);
  useLayoutEffect(() => { c.fov = fov; c.near = 0.1; c.far = 900; c.updateProjectionMatrix();
    c.position.set(p[0], p[1], p[2]); c.up.set(0, 1, 0); c.lookAt(l[0], l[1], l[2]); c.rotateZ(roll); c.updateMatrixWorld(); });
  return null;
};
```
A camera is four things: **position `p`**, **look-at target `l`**, **field of view `fov`** and **roll** (tilt in radians). Everything below is just changing these four over the shot time `u` (0 to 1).

### 4.2 Shot sizes (what to point at, how big)
![shot sizes](reference/motion/shot_sizes.png)

| Shot | Use | Camera height | fov | Distance |
|---|---|---|---|---|
| Establishing / aerial | show the whole place once at the start of a story or location | 14 to 30 m | 44 to 50 | 40 to 80 m |
| Wide | people in their place | 1.5 to 4 m (or 10 m high) | 48 to 56 | 6 to 9 m |
| Medium | one or two people, waist up | 1.5 to 2 m | 44 to 52 | 3 to 4 m |
| Close-up | emotion, reactions | eye level 1.6 to 2.0 | 34 to 40 | 1.2 to 2 m |
| Extreme close / low | tension, tiny details | 0.6 to 1 m | 24 to 30 | 0.5 to 1 m |
| Insert | object that matters (ticket, phone, sign, calendar) | looking down 70 to 85 deg or straight on | 26 to 42 | 1 to 2 m |
| Bird's-eye | maps, lists, crowds | 9 to 26 m | 36 to 52 | looks down 30 to 45 deg |

The frame is **vertical**: keep the subject in the middle third, eyes about 40 % from the top, leave the bottom 25 % for captions.

### 4.3 Moves (choose one per shot, always subtle)
![camera moves](reference/motion/camera_moves.png)

| Move | How | When |
|---|---|---|
| Push in | `p` goes toward the subject by 1 to 3 m while `fov` narrows (52 to 44) | default, builds attention |
| Pull back | `p` away, `fov` widens | a reveal or the end |
| Side dolly | `p` slides sideways 3 to 8 m with `l` fixed on the subject | walking, passing shelves, showing a room |
| Orbit | `p` moves along an arc 15 to 40 degrees around the subject | a person in a room, a prop reveal |
| Pan or tilt | `p` fixed, `l` moves | follow a walker, read a sign, look at a calendar |
| Crane / drop | `p.y` changes by 3 to 20 m while moving in | from the sky to the street, or up for the aerial |
| Low track | camera 0.6 to 1 m high, long `l` along the rails or road | trains, runs, tension |
| Roll | `roll` starts at 0.03 to 0.05 and settles to 0 | surprise, a tilted dramatic start |
| Rack focus | `focus` of `PostFX` slides from one object to another | a look from person A to prop B |

Recipe (copy from the working shots):
```tsx
{ id: "enter", at: ss(1),
  cam: (u) => ({ p: lv([-7.2, 1.5, 6.2], [-3.2, 1.7, 4.3], ez(u)),   // from A to B, eased
                 l: lv([-2, 1.4, 1.2], [0.4, 1.5, 1.6], u),           // look-at drifts
                 fov: mix(54, 48, u), roll: 0.05 * (1 - u) }) }
// lv(a, b, k) = linear interpolation of two 3-vectors; mix(a, b, k) for numbers
```
Follow a moving subject: compute its position `x = xA(t)` inside `cam` and set `p: [x - 4.6 + u * 4.6, 2.9, 0]`, `l: [x + 7, 2.7, 0.2]`.

### 4.4 Positions that always work
Camera positions (x, y, z) in the world units used so far (1 unit about 1 metre; floor is y = 0):
| Goal | Position | Look-at | fov |
|---|---|---|---|
| Hero close-up, slightly below | 1.5 m in front of the face, y 1.4 | face (y 1.7) | 36 |
| Over-the-shoulder | behind person A, y 1.6, 1 m to one side | person B's face | 40 |
| Counter two-shot | 3.5 m in front of the counter, y 1.7 | middle of the two people | 48 |
| Reading an insert on a table | straight above, y 2.5 to 4.4, looking down | the object (y 0.9) | 42 |
| Walking tracking shot | 4 to 5 m ahead of the walker, y 1.9, moving with them | their face | 42 |
| Low rail shot | y 0.65, looks along the track | far end of the rails | 24 to 30 |
| Wide aisle | y 2.9, at the end of the aisle | far end | 64 to 72 |
| Aerial | y 9 to 26, 30 to 60 m back | the town centre | 44 to 50 |

### 4.5 Never do
* Camera inside a wall or a character, or looking out at the empty edge of the set (a world edge must never be visible).
* A look-at that cuts a head or hat off at the top.
* A shot where nothing moves (camera still and nobody animated).
* Fast whip moves and spinning (the user does not want chaos): moves are slow and smooth.

### 4.6 Extra life: hand-held drift, shake events, depth of field
* **Drift** (in every shot): add `jit(a) = sin(t x 0.9 + a) x 0.012 + sin(t x 2.3 + 2a) x 0.005` to the camera position per axis, and a tiny roll `sin(t x 0.6) x 0.004`.
* **Shake events** (for impacts: train arrives, door slams, number reveal): a short shake at a list of times, amplitude 0.025 to 0.06, decaying in 0.3 s (the station video has an `EVENTS` array of `{ t, a }`).
* **Depth of field**: `PostFX focus` = distance from camera to the look-at point, `range = max(2.4, focus x 0.55)`, `bokeh 2.6 to 2.8`. Keep the story subject at the look-at point so it stays sharp and the background blurs softly.

---

## 5. Shots: how they change

### 5.1 The blend between two shots (no cuts to black)
The station video interpolates the camera **for 0.55 s** from the last pose of the old shot to the first pose of the new shot, with `sm` easing, and adds a 1 to 3 px blur at the middle of the blend (`blur = sin(PI x k) x 3.2 px`):
```tsx
const BLEND = 0.55;
const camAt = (t) => { const i = idx(t); const cur = pose(i, t); const s = t - SHOTS[i].at;
  if (i === 0 || s >= BLEND) return { c: cur, b: 0 };
  const prev = pose(i - 1, t); const k = sm(s / BLEND);
  return { c: { p: lv(prev.p, cur.p, k), l: lv(prev.l, cur.l, k), fov: mix(prev.fov, cur.fov, k), roll: mix(prev.roll ?? 0, cur.roll ?? 0, k) }, b: Math.sin(Math.PI * k) }; };
```
The camera physically travels from one view to the next inside the same world. That is the "continuous world" rule.

The lottery video instead uses hard cuts with a soft 0.14 s warm flash and a quiet "whoosh" sound. Pick one style per video and keep it. **Never** use iris, a fade to black in the middle, or a "closing" transition.

For a cut between two **different locations** (shop to office), put the second location at an x offset in the same scene (`OFF = 100`) and travel or cut there; keep the light and grade consistent.

### 5.2 Order of shots in a story (works for every video)
1. **Hook shot (0 to 3 s):** the most intriguing image that matches the first line; already moving.
2. **Establishing (3 to 8 s):** wide shot of the place, then the main character.
3. **Setup shots:** medium and close on the people who matter; inserts of key objects.
4. **Turn / twist:** a push-in, a reveal (pull back), or an insert of the number or object that changes everything.
5. **Consequence shots:** reactions, faces, crowds, the effect on the world.
6. **Payoff:** a calm wide or low shot, the final line, the "ta-ding".
7. **Last image:** the cover frame is similar; leave 0.5 s of calm.

### 5.3 Pacing
![pacing](reference/motion/pacing.png)

* 16 shots in 58 s: **3.2 s on average, none over 5.1 s**.
* Alternate size: wide, close, insert, medium. Never three close-ups in a row.
* Vary the camera direction: if shot 4 pushes in from the left, shot 5 drifts from the right.
* Put a **visible change on every spoken sentence** (new angle, new prop, new expression) and a smaller change (expression, prop movement) on every comma.
* The longest a viewer should see the same angle: 5 seconds.

---

## 6. Text and graphics motion

* **Captions:** appear on the first word of a chunk, the current word turns yellow `#ffd84a` and scales to 1.1 settling in 0.18 s, the chunk holds 0.28 s after the last word, then disappears (see Bible section 6).
* **Signs and numbers inside the world** (`$250,000`, calendars, reports, timetables): drawn as textures on real objects, so they move with the camera; they must be readable at phone size (letter height at least 5 % of the frame when on screen).
* **Insert reveals:** a document or sign enters with `sm` slide plus 0.05 rad rotation, holds 1.5 s, leaves.
* **Floating UI** (progress bars, step counters like in the reference alley video): top of the frame at y = 90 px, small, never over a face.
* **Never** animate text letter by letter faster than the voice; never let text glitch or jitter.

---

## 7. Sound on motion

| Event | Sound | Volume |
|---|---|---|
| Camera cut or fast move | soft `whoosh`, 0.12 s before the cut | 0.3 |
| Door | `door`, on the frame the door closes | 0.5 |
| Footsteps | `step` for each walk segment start, `snowstep` in snow | 0.4 to 0.5 |
| Train arrival | `pass` 6.5 s before, `horn`, `bell`, `brake` for the last 2 s, `door` | 0.35 to 0.5 |
| Counting or flipping | `tick`, once per flip | 0.4 |
| Number reveal | `chime` or `cha` | 0.45 to 0.5 |
| Mood hit (shock, sigh) | `sigh`, `click` | 0.4 to 0.7 |
| Ambience | `wind` (outdoors) or `amb` (indoors) looped every 12 s | 0.18 to 0.4 |
| End | `tading` at `TOTAL - 2.4` | 0.8 |
| Music bed | `bed.wav` | 0.14, ducked to 0.07 while the voice speaks |

All real CC0 files, soft only. Write sound cues as `sfx(name, at, volume)` next to the timeline numbers, never hard-coded outside the timeline.

---

## 8. Recipe: add motion to a video that looks dead

1. List every shot. For each write: what moves (camera, person, prop, world), when, and which sound.
2. Check each sentence from `timing.json`: is there a visible change on it?
3. Add a camera move to every shot (4.3). Fill the `cam` function with `ez(u)`.
4. Give every person a different `seed`, an expression list `K([[t, "expr"], ...])` with a change every 2 to 3 s, and a pose that matches the line.
5. Add 1 object movement per shot (a ticket slides, a door opens, a calendar flips, leaves fall).
6. Add the blend or flash between shots.
7. Add the drift and the shake events.
8. Render stills at three moments per shot (start, middle, end of the shot) and check that nothing clips, hides a face or leaves the set.
9. Say plainly in the report what you could not check (motion smoothness, sound).

## 9. Final checklist

- [ ] Every shot 5 s or shorter; alternates wide / close / insert
- [ ] Every shot has a camera move; the moves are slow and eased with `ez`
- [ ] Look-at keeps the subject sharp (DOF focus matches)
- [ ] Every person has own seed, 2 to 3 s expression changes, believable pose
- [ ] Walkers have a clear lane and stop exactly on arrival
- [ ] No seat, pole, door or person overlaps; no camera inside objects; world edge never visible
- [ ] Text readable at phone size, bottom 25 % free for captions
- [ ] Sounds on the exact frame of the action; volumes as in section 7
- [ ] No iris, no fade-out, no closing transition
- [ ] Looked at your own stills before showing the user
