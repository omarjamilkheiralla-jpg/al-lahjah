# Full recap: "Unlikely True" project (as of 2026-12-18)

Give this file to another AI so it can continue the work. No keys or passwords are in it.

## 1. What this is
- Owner: a 16-year-old, non-programmer, Windows PC (AMD RX 6800M 12 GB), time zone UTC+4 (Dubai).
- Channel: **"Unlikely True"**, a faceless YouTube Shorts channel. True stories that sound fake.
- Repo: `omarjamilkheiralla-jpg/al-lahjah`. Working branch: `claude/magical-cannon-9igec5`. Commit and push everything. No pull request unless asked.
- Read first in any new session: `CLAUDE.md` (all standing rules) and `video/MISTAKES/LOG.md` (every past mistake and its rule).

## 2. How a video is made
- Tools: Remotion 4 + three.js. 1080x1920, 30 fps, vertical.
- Narration: Gemini TTS (`video/tools/gemini_tts.py`). One request per video. Never ElevenLabs. The key is a network secret on the environment. Never ask for it in chat.
- Cloud container: renders only small stills (`--gl=swangle`). It cannot hear audio or watch motion.
- The user's PC runs an **autopilot** (`video/autopilot.ps1`, started by `video/install-autopilot.bat`). It:
  - polls GitHub every 45 s;
  - renders a project when its `RERENDER` stamp file changes;
  - uploads `final.mp4` and `cover.png` to the GitHub release `video-<id>`.
- If the autopilot status page (release `autopilot-status`) is stale, the PC is asleep or the autopilot stopped. The user double-clicks `video\install-autopilot.bat`.
- Never push a new RERENDER stamp while a render is running.
- QA gates: `video/tools/qa.py script|frames|audio|video|upload`, plus `video/tools/motion_check.py`. Gemini review: `video/tools/gemini_watch.py <file.mp4>` (model gemini-3.5-flash with fallbacks, retries on 503).
- Scheduling: Buffer connector.
  - Org id `6b1516db2f5b95e400b1d77f`.
  - YouTube channel id `6b151a5f5ead0a865d2f3537`.
  - Account time zone is Asia/Dubai.

## 3. Key rules (short list; the full list is in CLAUDE.md, rules 1-50)
- One Short per day, posted at 16:00 US Eastern (-05:00).
- Titles are simple: "The [Person/Animal] Who [One Surprising Thing]".
- Cover has NO TEXT.
- Only true facts, with sources in `SOURCES.md`. If the story has a myth, say so at the END, not the start.
- Buffer posts use `isAiGenerated:false`. The description keeps an AI disclosure line.
- Each video needs: title, description with sources, tags, pinned comment, cover.
- Visual rules:
  - Nothing floating or popping in and out.
  - Nothing clipping.
  - No flat single-colour props.
  - Rich real backgrounds: Poly Haven models, Quaternius trees, textures.
  - Feet on the ground.
  - One clear subject per shot, with focus on it.
  - Camera at least 2.2 m from non-subject characters.
  - A scene change is one push into the subject until it fills the lens, then a pull out. No flying through the void.
  - One render per shot. Never render old and new shot content at once.
- Talk to the user in short, plain words. Say what was not verified. Never claim untested things work.
- Do not copy files from paid third-party products.

## 4. Videos and status
| Video | Status |
|---|---|
| Station with one passenger, lottery, Eiffel, etc. | Older videos, uploaded |
| Lottery | Scheduled 12-07, published |
| Svalbard vault | Scheduled 12-08 |
| Tama (cat station master) | Scheduled 12-09 |
| Jar that felt earthquakes | Scheduled 12-10 |
| Operation Mincemeat | Scheduled 12-11 |
| Wojtek (bear in the army) | Scheduled; the user's analytics show 153 views |
| Stubbs (cat mayor) | Rendered and uploaded to release `video-stubbs-mayor`. NOT scheduled; the user has not approved it |
| **Elephant ("The Elephant Who Spoke", Koshik)** | Built and rendered. NOT scheduled (see section 5) |

Analytics lessons the user shared:
- Videos with a living character in the first frame and the strongest fact in the first sentence do better. The cat video had 61% stayed-to-watch.
- About 97% of views come from the Shorts feed.
- Check "viewed vs swiped away" per video in Studio.

## 5. The elephant video (the current job)
- Files: `video/projects/elephant-koshik/` (`script_lines.json`, `SOURCES.md`, `UPLOAD.md`, `render.bat`, `RERENDER`). Code: `video/src/elephant/*`.
- Length about 62 s, 11 shots, 159 words.
- Sources: Stoeger et al., Current Biology 2012; NPR; Nat Geo; Wikipedia "Kosik (elephant)".
- Checked: `qa.py video` PASS, `qa.py audio` PASS, loudness -15 LUFS, `motion_check.py` OK, 7 Gemini review rounds (notes in `video/MISTAKES/GEMINI_elephant_pass*.txt`).
- Latest checked render is stamp `2026-12-17f`. Stamp `2026-12-17g` was pushed only to fix the cover. The current release cover shows the elephant's rump; the fixed one needs a PC render.
- Not verified: motion feel, real audio (synthetic elephant words, laugh and sigh tags), how it looks on a phone.
- Gemini keeps raising taste items (2D vs 3D style, real Koshik audio). I judged these and did not act on them.
- New tools used for this video:
  - Sculta (props only, `video/tools/sculta/`).
  - Notes adopted from a paid skill, written in our own words (`video/METHOD_ADOPTED_2026-12-17.md`).
  - Word-timed face changes.
  - Violet fill light.

## 6. THE BLOCKER (what to do next)
The elephant video is not scheduled because Buffer will not accept the upload.
- `mcp__Buffer__upload_asset` fails: "This connector requires additional permissions... reconnect". The connector was connected without upload access.
- The API-key route also fails ("Access token is not valid"). The user saved a Buffer API key as a network secret (host `api.buffer.com`, header `Authorization`, prefix `Bearer`). The secret is not injected into the running session.
- Next steps:
  1. The user disconnects Buffer in Claude connector settings and reconnects it with all permissions.
  2. Start a NEW session (connectors and secrets load only at session start).
  3. In the new session: ToolSearch "buffer", then `upload_asset` with `https://github.com/omarjamilkheiralla-jpg/al-lahjah/releases/download/video-elephant-koshik/final.mp4`.
  4. Poll `list_assets` until ready.
  5. `create_post`: YouTube `short`, title "The Elephant Who Spoke", text from `UPLOAD.md`, `isAiGenerated:false`, public, not for kids, category Entertainment, `dueAt` the next free day at 16:00 -05:00 (check `list_posts` first).
  6. Tell the user the day and link.
- Fallback: the user uploads by hand in YouTube Studio. The file is `video\projects\elephant-koshik\final.mp4`; the text is in `UPLOAD.md`.
- The user still sets the cover and pinned comment in YouTube Studio. After the autopilot renders stamp g, `cover.png` should show the head profile with no text.

## 7. Other open items
- The user has not chosen a character style from the 5 boards in `video/reference/character_boards/` (bean toon, paper cut, low-poly 3D, clay 3D, ink sketch).
- Next video ideas: `video/IDEAS_2026-12-16.md`. Top picks are the dog Bobbie and the windmill boy. "The Man Who Ate an Airplane" (Lotito) is saved. More are in `video/IDEAS_SAVED_2026-12-11.md`.
- Later: fix the necks (head-to-body join) in `video/src/full/person.tsx` and `paint.ts`. Show before and after stills.
- Do not delete GitHub releases of scheduled videos (Buffer reads from them). Do not re-render scheduled videos without telling the user.

## 8. The user's mood
The user is frustrated by repeated mistakes and by having to run commands. They want:
- the work done, not questions;
- a real autopilot;
- every mistake logged so it never repeats.
