# Who does what
| Part | Owner |
|---|---|
| Story, narration, shot list, sound choice, editing, final look, publishing | ChatGPT, always after the user's OK |
| `ut/`, `sets/`, `run.py`, `tools/`, checks | Claude |
| `episodes/<name>/episode.json` | both. ChatGPT may change every value; ask Claude for a new key |

One change = one commit with one sentence. Never edit the other side's files without saying so in the commit.

## Rules both sides keep
Metres, seconds, Z up, 30 fps, 1080x1920. +X is right, the camera stands at -Y and looks to +Y. No picture backdrops for rooms. `qa_report.json` must say PASS before a final render. Nothing is published before the user has seen it.

## episode.json
| Key | Meaning |
|---|---|
| `length`, `fps`, `exposure` | seconds, pictures per second, brightness in stops |
| `set` | file in `sets/` |
| `camera.path`, `camera.aim` | `[[second, [x, y, z]], ...]`: where the camera is and what it looks at. The engine smooths both |
| `camera.shots` | several shots instead of one: each has `name`, `from`, `to` and its own `path`, `aim`, `focus`, `lens`. The picture cuts between them |
| `camera.switch` | `{"at": second, "hide": [collections], "show": [collections]}`: a change exactly on a frame, for match cuts |
| `camera.focus` | `[[second, "prop name"], ...]` |
| `camera.lens`, `fstop`, `soft`, `aim_soft` | mm, blur (small = more), how quickly it follows (small = softer) |
| `physics.bodies` | moving props: `prop`, `mass` kg, `friction`, `bounce` 0..1, `shape: "SPHERE"` for round things, `start.velocity` m/s |
| `physics.support`, `physics.fixed` | solid things they can touch |
| `sound` | `bed`, `roll`, and per prop the files for `knock` and `impact`, each with a gain |

Props that a shot uses need a name: `ctx.named["vase"] = ...` in the set.

## events.json (engine to editor)
`{"t": seconds, "kind": "roll | knock | impact", "prop", "strength" 0..1, "at": [x, y, z]}`. Use these times for cuts, captions and sounds.
