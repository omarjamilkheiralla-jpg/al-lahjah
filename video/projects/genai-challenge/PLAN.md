# Global GenAI Challenge: plan (60-second film)

## Check first
- News reports (WAM, GazeWire) say: students aged 16 to 25 who study in the UAE, a 60-second AI film from an original idea, with a Cybersecurity partner on 10 December. Categories on the entry page: Cybersecurity, Tourism, Sustainability. Prizes, deadline, rules and allowed tools were NOT found.
- Before any work: read the site's FAQ and rules (eligibility, "AI film" definition, tool list, deadline). If you are not eligible, use this plan for another contest.
- Note: other youth contests (e.g. Boulder BIFF teen) BAN generative AI. This challenge is the opposite (an AI film), so check what "GenAI" must mean in its rules.

## Best category for our tools: Tourism
Photoreal Blender scenes (light, mist, real trees) are our strongest look. A place + moving camera story fits Tourism.

## Film: "The Cat Who Saved a Railway" (about 60 s, about 150 words)
Facts (Wikipedia, Atlas Obscura, Toyo Keizai): Kishi station, Kishigawa Line, Wakayama, Japan. Stray calico cat Tama became stationmaster in 2007 while the line faced closure; passengers and tourists rose; she was made "super stationmaster" in 2008; in 2010 the station was rebuilt to look like a cat's face; Tama died 22 June 2015; a shrine for her is on the platform; successor Nitama works there. VERIFY the tiny hat detail and any numbers before publishing.

Script:
1. (0-6s) "A train line in Japan was about to close, so it hired a cat."
2. (6-16s) "She was a stray called Tama, and in 2007 she became stationmaster of a tiny station."
3. (16-28s) "People came to see the cat, and passengers and tourists started riding the train again."
4. (28-40s) "She was promoted to super stationmaster, and the station was rebuilt to look like a cat's face."
5. (40-52s) "Tama died in 2015, and a shrine for her now stands on the platform."
6. (52-60s) "A small town didn't need a bigger budget. It needed a reason to visit."

## Shot list (Blender, photoreal, 16:9 or 9:16: decide from the rules)
1. Dawn mist, empty single-track line, locomotive far away (HDRI spruit_sunrise / kiara_1_dawn).
2. Close on the station sign and a hand-painted "closing" notice.
3. A small cat sitting on the station counter (need a cat model: not in our libraries yet).
4. Crowd of travellers arriving on a train (animated people from Quaternius, low-poly) or silhouettes at distance.
5. Cat-shaped station building (build in Blender from simple shapes).
6. Shrine on the platform at golden hour, a second cat on the bench.
7. End: slow pull back to the whole village.

## What we have
- Blender 5.3 (cloud + your PC), CC0 buildings/trains/transport/furniture, animated men/women (low-poly), real train/crossing/footstep/ambience sounds (Freesound CC0), photoreal skies, textures, props and sapling trees (Poly Haven CC0).
## What is missing
- A cat: NOT found. Checked Poly Haven (only a cat statue) and the Quaternius animal packs (Alpaca, Bull, Cow, Deer, Donkey, Fox, Horse, Husky, ShibaInu, Stag, Wolf, Llama, Pig, Pug, Sheep, Zebra: no cat). Options: you download a free cat from Sketchfab (CC0/CC-BY, needs your login) or Mixamo-style site; or I build a simple stylized cat in Blender; or switch the story to a Shiba Inu (a Japanese dog we do have), realistic people, a Japanese-style station. Voice + music (we can use Kokoro and our synthesized score, or real CC0 music).
## Render
- Needs the AMD driver fix (Blender found no GPU), then HIP render on the RX 6800M.
