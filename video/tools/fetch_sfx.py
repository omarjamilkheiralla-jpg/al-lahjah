"""Download top CC0 sound effects from Freesound previews into public/sfx_pack/<category>/.
Usage: python3 tools/fetch_sfx.py            (all categories)
Writes CREDITS.md and index.json. CC0 only (no credit required, listed anyway)."""
import re, sys, json, time, html, pathlib, urllib.parse, subprocess
ROOT = pathlib.Path(__file__).resolve().parent.parent / "public" / "sfx_pack"
# category: (search query, how many, max seconds)
CATS = {
 "whoosh": ("whoosh", 8, 4), "swish_swipe": ("swipe swish transition", 6, 4),
 "impact_hit": ("impact hit thud", 8, 5), "boom_hit_cinematic": ("cinematic boom hit", 5, 8),
 "pop_click_ui": ("ui click pop", 8, 3), "notification_ding": ("notification ding chime", 6, 4),
 "cartoon_boing": ("cartoon boing spring", 6, 4), "cartoon_slide": ("slide whistle", 3, 6),
 "sparkle_magic": ("sparkle magic glitter", 6, 6), "reveal_riser": ("riser tension build", 6, 10),
 "stinger_suspense": ("suspense stinger", 5, 8), "heartbeat": ("heartbeat", 3, 12),
 "clock_tick": ("clock ticking", 4, 12), "camera_shutter": ("camera shutter", 4, 4),
 "paper_page": ("paper page turn", 5, 5), "cash_coin": ("coin cash register", 6, 5),
 "crowd_gasp_applause": ("crowd gasp applause", 6, 10), "laugh_giggle_crowd": ("crowd laughter", 3, 10),
 "door_creak_slam": ("door creak slam", 6, 6), "footsteps_wood": ("footsteps wooden floor", 4, 10),
 "footsteps_grass": ("footsteps grass", 3, 10), "glass_break": ("glass break", 4, 6),
 "explosion": ("explosion", 5, 10), "rumble_earthquake": ("earthquake rumble", 4, 15),
 "rain_loop": ("rain ambience", 3, 30), "thunder": ("thunder", 4, 15), "sea_waves": ("ocean waves", 3, 30),
 "wind_howl": ("wind howl", 3, 30), "city_ambience": ("city street ambience", 3, 30),
 "office_ambience": ("office room tone", 3, 30), "market_crowd": ("market crowd murmur", 3, 30),
 "fire_crackle": ("fire crackle", 3, 30), "water_drip": ("water drip", 3, 10),
 "bell_temple": ("temple bell gong", 5, 12), "chime_bell_small": ("bell ding", 4, 6),
 "cat_meow": ("cat meow", 4, 6), "frog_croak": ("frog croak", 3, 8), "dog_bark": ("dog bark", 3, 6),
 "train_horn_pass": ("train horn passing", 4, 20), "car_horn_engine": ("car engine", 3, 20),
 "ship_horn": ("ship horn", 3, 15), "metal_clang_soft": ("metal hit resonant", 4, 6),
 "stone_rubble_fall": ("rocks falling rubble", 4, 10), "bubble_blip": ("bubble blop", 4, 4),
 "whistle_wind_up": ("whistle", 3, 4), "typing_keyboard": ("keyboard typing", 3, 12),
 "scribble_pen": ("pen writing scribble", 3, 8), "cloth_rustle": ("cloth rustle", 3, 6),
 "gasp_shock_voice": ("gasp shock", 4, 4), "sigh_sad": ("sigh", 3, 5),
 "magic_whoosh_up": ("rising whoosh", 4, 6), "zoom_pop_in": ("pop in", 4, 3),
}
def get(url):
    return subprocess.run(["curl","-s","-m","40",url],capture_output=True).stdout
def main(only=None):
    ROOT.mkdir(parents=True, exist_ok=True)
    old = ROOT/"index.json"
    idx = json.loads(old.read_text()) if old.exists() else {}
    credits = ["# Sound pack (Freesound, CC0 only)\n","CC0 = public domain, no credit needed. Listed for the record.\n"]
    for cat,(q,n,maxd) in CATS.items():
        if only and cat not in only: continue
        d = ROOT/cat; d.mkdir(exist_ok=True)
        url = "https://freesound.org/search/?q=%s&f=%s&s=downloads+desc" % (urllib.parse.quote(q), urllib.parse.quote('license:"Creative Commons 0"'))
        blocks = []
        for pg in (1,2,3):
            blocks += get(url+"&page=%d"%pg).decode("utf8","ignore").split('class="bw-player"')[1:]
        got = 0; idx[cat] = []
        seen=set()
        for b in blocks:
            if got >= n: break
            g = lambda k: (re.search(k+r'="([^"]*)"', b) or [None,""])[1]
            mp3, title, dur, user, sid = g("data-mp3"), html.unescape(g("data-title")), float(g("data-duration") or 0), g("data-username"), g("data-sound-id")
            if sid in seen: continue
            seen.add(sid)
            if not mp3 or dur > maxd or dur < 0.15: continue
            fn = d / f"{sid}.mp3"
            if not fn.exists():
                fn.write_bytes(get(mp3))
                if fn.stat().st_size < 2000: fn.unlink(); continue
                time.sleep(0.4)
            got += 1
            idx[cat].append({"file": f"{cat}/{sid}.mp3","title":title,"by":user,"sec":dur,"src":f"https://freesound.org/s/{sid}/"})
            credits.append(f"- `{cat}/{sid}.mp3`: {title} by {user} (CC0) https://freesound.org/s/{sid}/")
        print(cat, got, flush=True)
    (ROOT/"index.json").write_text(json.dumps(idx, indent=1))
    cr = ["# Sound pack (Freesound, CC0 only)\n","CC0 = public domain, no credit needed. Listed for the record.\n"]
    for c,l in idx.items():
        for e in l: cr.append(f"- `{e['file']}`: {e['title']} by {e['by']} (CC0) {e['src']}")
    (ROOT/"CREDITS.md").write_text("\n".join(cr)+"\n")
if __name__ == "__main__":
    main(sys.argv[1:] or None)
