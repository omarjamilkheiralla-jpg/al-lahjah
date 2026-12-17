# Ideas adopted from the "Master Animated Shorts" skill (read 2026-12-17)
Source: a paid third-party Claude skill the user bought. Its licence forbids sharing or copying the files, so NOTHING was copied: this page is our own notes and our own code. Original files are not in the repo.

## What we already do the same way
- Remotion + three.js, 9:16, 30 fps; hook in the first line; narration-timed events; contact sheet of stills; say what was not verified; loop-back ending; loudness about -14 LUFS (our elephant video measured -15.0 LUFS, Stubbs -14.4).

## Adopted now
1. **Automatic picture checks** (our own code in `tools/motion_check.py`): finds (a) a lens covered by one tone for more than 1.2 s (camera behind or inside a big object) and (b) a flat white/black band under the picture (void past a floor or wall). It flags exactly the two real bugs Gemini found in the elephant video (lab void at 34.7-35.8 s, flank block at 52.5-53.7 s) and passes the fixed render. RUN IT ON EVERY RENDER before showing the user.
2. **Hook rules:** one sentence, done by 2-6 s, one oddly specific detail (a number, a body part, a material), no technical word, no answer. First frame already shows the odd thing, moving; lead with the object, bring a face or the key object huge within about 3 s; best of all the first frame secretly shows the ending (our loop idea).
3. **Camera:** always a new idea every 2-4 s; tie moves to spoken words, never to fixed times; hold the key proof until its word ends plus about 0.3 s; never park the lens behind dark foreground objects; show the lit side. Extra ways to change place besides our push-into-subject: foreground wipe (a head/pole/wing sweeps the lens), screen dive (push into a phone, poster or door), follow a character through a doorway, shape-match dissolve (use sparingly: user dislikes fades).

## To adopt in the NEXT video (not yet done, user can veto)
4. **Acting rules for faces:** one feeling per phrase; the face changes on the word that causes it, all parts at once, no blending; hold 8-30 frames; the head moves (tilt, dip, turn) on every change and alternates direction; thick brows carry the feeling; a mouth only moves when the character is heard; the face is about a third of the frame in face shots. Our `alive()` function changes faces on a random timer: replace it with word-timed keys.
5. **Lighting finish:** one visible light source per shot whose glow keeps its colour; low violet fill so shadows read; contact shadows under every grounded prop; depth of field on every shot (we have it); check darkest areas on stills.
6. **Captions A/B test:** one word at a time, white with a thick black edge, about 3.4% of frame height, about 60% down, no highlight colour. Ours: phrase chunks with a yellow current word. Try one video each way and compare "stayed to watch".
7. **Sound:** one ambient bed per place that changes with the place; every physical event gets cause, travel, impact and aftermath layers; music sparse and quiet; effects felt more than heard.
8. **Process:** save every render as a separate versioned file; sample frames across the whole video and compare each with the narration; write the "not verified" list.

## Not adopted
- Their Blender/ElevenLabs/brand.json parts, their locked character look (we keep our toon look), their code.
