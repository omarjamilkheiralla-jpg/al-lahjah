#!/usr/bin/env python3
"""Unlikely True publishing engine: a queue where every video has ONE day, with hard stops.
  python engine/engine.py add projects/<name> [--date YYYY-MM-DD]   put a video in the queue (next free day by default)
  python engine/engine.py status                                  table: day, stage, approvals
  python engine/engine.py move <id> YYYY-MM-DD                   change a day (refuses a day that already has a video)
  python engine/engine.py approve <id> script|stills|final        YOU record that you looked at it (must be typed by a person)
  python engine/engine.py check                                   queue rules + run every automatic gate
  python engine/engine.py render-bat                              render_queue.bat for your PC
  python engine/engine.py upload <id> [--go]                      schedule on YouTube (dry run unless --go)
Rules (a violation stops everything, exit code 1):
  1. one video per calendar day, never two; extra videos spill to the next free day (first one today if its publish time is still ahead)
  2. upload only after script, stills AND final are approved by a person, plus every automatic gate PASS
  3. a video already uploaded can never be uploaded again
  4. publish dates must be in the future"""
import sys, os, re, json, subprocess, datetime as dt
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
Q = os.path.join(HERE, "queue.json"); CFG = os.path.join(HERE, "config.json")
QA = os.path.join(ROOT, "tools", "qa.py")
DEFAULT_CFG = {"publish_time": "17:00", "utc_offset": "+04:00", "category_id": "24", "made_for_kids": False,
               "client_secret": "engine/secrets/client_secret.json", "token": "engine/secrets/token.json"}
def load(p, d): return json.load(open(p)) if os.path.exists(p) else d
def save(p, o): json.dump(o, open(p, "w"), indent=2, ensure_ascii=False)
def die(m): print("STOP:", m); sys.exit(1)
cfg = {**DEFAULT_CFG, **load(CFG, {})}; Q_ = load(Q, {"videos": []}); V = Q_["videos"]

def vid(i):
    for v in V:
        if v["id"] == i: return v
    die(f"no video '{i}' in the queue")
def today(): return dt.date.today()
def slot(d):
    """the exact publish moment of a day, in the channel's time zone"""
    return dt.datetime.fromisoformat(f"{d}T{cfg['publish_time']}:00{cfg['utc_offset']}")
def in_future(d): return slot(d) > dt.datetime.now(dt.timezone.utc) + dt.timedelta(minutes=30)
def next_free(taken):
    """first day, starting TODAY, whose publish time is still ahead and has no video"""
    d = today() - dt.timedelta(days=1)
    while True:
        d += dt.timedelta(days=1)
        if str(d) not in taken and in_future(d): return str(d)
def qa(*a):
    r = subprocess.run([sys.executable, QA, *a], capture_output=True, text=True, cwd=ROOT)
    return r.returncode == 0, r.stdout
def gates(v):
    p = os.path.join(ROOT, v["project"]); rep = []; allok = True; missing = []
    for name, args in [("script", ["script", p]), ("upload", ["upload", p])]:
        ok_, out = qa(*args); allok &= ok_; rep.append((name, ok_, out))
    st = os.path.join(p, "stills")
    if os.path.isdir(st): ok_, out = qa("frames", st); allok &= ok_; rep.append(("frames", ok_, out))
    else: missing.append("stills/")
    fin, wav = os.path.join(p, "final.mp4"), os.path.join(p, "voice.wav")
    if os.path.exists(fin):
        ok_, out = qa("video", fin, "--shorts"); allok &= ok_; rep.append(("video", ok_, out))
        if os.path.exists(wav): ok_, out = qa("audio", wav, fin); allok &= ok_; rep.append(("audio", ok_, out))
        else: missing.append("voice.wav")
    else: missing.append("final.mp4")
    return allok, rep, missing

def rules():
    days = {}; bad = False
    for v in V:
        d = v["date"]
        if d in days: print(f"STOP: two videos on {d}: {days[d]} and {v['id']}"); bad = True
        days[d] = v["id"]
        if v["status"] != "uploaded" and not in_future(d): print(f"STOP: {v['id']} is dated {d}, its publish time has passed or is too close"); bad = True
    return not bad

def cmd_add(a):
    p = a[0].rstrip("/"); name = os.path.basename(p)
    if any(v["id"] == name for v in V): die(f"{name} is already in the queue")
    if not os.path.isdir(os.path.join(ROOT, p)): die(f"{p} is not a folder under video/")
    if "--date" in a: d = a[a.index("--date") + 1]; dt.date.fromisoformat(d)
    else: d = next_free({v["date"] for v in V})   # fills today first, then tomorrow, then the day after...
    if any(v["date"] == d for v in V): die(f"{d} is already taken by {[v['id'] for v in V if v['date'] == d][0]}")
    if not in_future(d): die("that day's publish time has already passed")
    V.append({"id": name, "project": p, "date": d, "status": "queued", "approved": {}, "youtube_id": None})
    V.sort(key=lambda v: v["date"]); save(Q, Q_); print(f"queued {name} for {d}")

def cmd_move(a):
    v = vid(a[0]); d = a[1]; dt.date.fromisoformat(d)
    if v["status"] == "uploaded": die("already uploaded; change its date in YouTube Studio")
    if any(x["date"] == d and x is not v for x in V): die(f"{d} is already taken")
    if not in_future(d): die("that day's publish time has passed")
    v["date"] = d; V.sort(key=lambda x: x["date"]); save(Q, Q_); print(f"{v['id']} moved to {d}")

def cmd_approve(a):
    v = vid(a[0]); k = a[1] if len(a) > 1 else ""
    if k not in ("script", "stills", "final"): die("say what you approve: script, stills or final")
    if not (sys.stdin.isatty() and sys.stdout.isatty()): die("approvals can only be given by a person typing at a keyboard, never by a script or by Claude")
    order = ["script", "stills", "final"]
    for prev in order[:order.index(k)]:
        if prev not in v["approved"]: die(f"approve '{prev}' first")
    ok_, rep, missing = gates(v)
    need = {"script": ("script",), "stills": ("script", "frames"), "final": ("script", "frames", "video", "audio", "upload")}[k]
    for name, g_ok, out in rep:
        if name in need and not g_ok: print(out); die(f"gate '{name}' fails, cannot approve {k}")
    gone = [m for m in missing if (k == "stills" and m == "stills/") or k == "final"]
    if gone: die("missing: " + ", ".join(gone))
    if input(f"Type APPROVE to confirm you personally checked the {k} of '{v['id']}': ").strip() != "APPROVE": die("not approved")
    v["approved"][k] = str(dt.datetime.now().replace(microsecond=0)); save(Q, Q_); print(f"{v['id']}: {k} approved")

def cmd_status():
    print(f"{'day':<11}{'video':<22}{'status':<10}{'script':<8}{'stills':<8}{'final':<7}")
    for v in V:
        a = v["approved"]; m = lambda k: "yes" if k in a else "-"
        print(f"{v['date']:<11}{v['id']:<22}{v['status']:<10}{m('script'):<8}{m('stills'):<8}{m('final'):<7}")
    print("rules:", "OK" if rules() else "BROKEN")

def cmd_check():
    allok = rules()
    for v in V:
        ok_, rep, missing = gates(v); allok &= ok_
        print(f"{v['id']}: gates {'PASS' if ok_ else 'FAIL'}" + (f" (not built yet: {', '.join(missing)})" if missing else ""))
        if not ok_:
            for n, g, out in rep:
                if not g: print(out)
    print("ALL GOOD" if allok else "PROBLEMS FOUND"); sys.exit(0 if allok else 1)

def cmd_render_bat():
    out = os.path.join(ROOT, "render_queue.bat"); L = ["@echo off", "cd /d %~dp0", "rem Generated by engine.py: renders every queued video whose stills are approved.", ""]; n = 0
    for v in V:
        if "stills" in v["approved"] and "final" not in v["approved"] and v["status"] != "uploaded":
            rb = os.path.join(ROOT, v["project"], "render.bat"); L.append(f"echo === {v['id']} ({v['date']}) ===")
            L.append(f"call {v['project'].replace('/', chr(92))}\\render.bat" if os.path.exists(rb) else f"echo no render.bat in {v['project']}, skipped"); L.append(""); n += 1
    L += ["echo done. Now run: python engine\\engine.py check", "pause"]
    open(out, "w").write("\r\n".join(L)); print(f"wrote render_queue.bat ({n} videos)")

def parse_upload(p):
    t = open(os.path.join(p, "UPLOAD.md")).read()
    def sec(h):
        m = re.search(rf"^## {h}[^\n]*\n(.*?)(?=^## |\Z)", t, re.S | re.M); return m.group(1).strip() if m else ""
    title = re.sub(r"^\s*1\.\s*", "", sec("Title").splitlines()[0]); title = re.sub(r"\s*<-.*$", "", title).strip()
    return title, sec("Description"), [x.strip() for x in sec("Tags").split(",") if x.strip()], sec("Pinned comment")

def cmd_upload(a):
    v = vid(a[0]); go = "--go" in a
    if v["status"] == "uploaded": die("already uploaded; the engine never uploads twice")
    if not rules(): die("queue rules broken")
    for k in ("script", "stills", "final"):
        if k not in v["approved"]: die(f"'{k}' is not approved yet")
    ok_, rep, missing = gates(v)
    if not ok_ or missing: [print(o) for n, g, o in rep if not g]; die(f"gates not clean / missing: {missing}")
    p = os.path.join(ROOT, v["project"]); title, desc, tags, pin = parse_upload(p)
    when = f"{v['date']}T{cfg['publish_time']}:00{cfg['utc_offset']}"
    print(f"title: {title}\nschedule: {when}\ntags: {len(tags)}  file: {v['project']}/final.mp4")
    if not go: print("DRY RUN: nothing was sent. Add --go to schedule it."); return
    try:
        from googleapiclient.discovery import build; from googleapiclient.http import MediaFileUpload
        from google_auth_oauthlib.flow import InstalledAppFlow; from google.oauth2.credentials import Credentials
        from google.auth.transport.requests import Request
    except ImportError: die("run: pip install google-api-python-client google-auth-oauthlib")
    S = ["https://www.googleapis.com/auth/youtube.upload", "https://www.googleapis.com/auth/youtube"]
    tok, sec_ = os.path.join(ROOT, cfg["token"]), os.path.join(ROOT, cfg["client_secret"])
    cr = Credentials.from_authorized_user_file(tok, S) if os.path.exists(tok) else None
    if not cr or not cr.valid:
        if cr and cr.expired and cr.refresh_token: cr.refresh(Request())
        else:
            if not os.path.exists(sec_): die(f"missing {cfg['client_secret']} (see engine/README.md)")
            cr = InstalledAppFlow.from_client_secrets_file(sec_, S).run_local_server(port=0)
        os.makedirs(os.path.dirname(tok), exist_ok=True); open(tok, "w").write(cr.to_json())
    yt = build("youtube", "v3", credentials=cr)
    mine = yt.search().list(part="id", forMine=True, type="video", maxResults=50).execute().get("items", [])
    if mine:
        ids = ",".join(i["id"]["videoId"] for i in mine)
        for it in yt.videos().list(part="status", id=ids).execute().get("items", []):
            if it["status"].get("publishAt", "").startswith(v["date"]): die(f"YouTube already has a video scheduled on {v['date']}")
    body = {"snippet": {"title": title, "description": desc, "tags": tags, "categoryId": cfg["category_id"]},
            "status": {"privacyStatus": "private", "publishAt": dt.datetime.fromisoformat(when).astimezone(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
                       "selfDeclaredMadeForKids": cfg["made_for_kids"], "containsSyntheticMedia": True}}
    r = yt.videos().insert(part="snippet,status", body=body, media_body=MediaFileUpload(os.path.join(p, "final.mp4"), resumable=True)).execute()
    th = os.path.join(p, "cover.png")
    if os.path.exists(th): yt.thumbnails().set(videoId=r["id"], media_body=MediaFileUpload(th)).execute()
    v["status"] = "uploaded"; v["youtube_id"] = r["id"]; save(Q, Q_)
    print(f"scheduled: https://youtu.be/{r['id']} for {when}\nPaste this pinned comment in YouTube Studio (the API cannot pin):\n{pin}")

if __name__ == "__main__":
    a = sys.argv[1:]
    if not a: print(__doc__); sys.exit(2)
    {"add": lambda: cmd_add(a[1:]), "approve": lambda: cmd_approve(a[1:]), "status": cmd_status, "check": cmd_check,
     "render-bat": cmd_render_bat, "move": lambda: cmd_move(a[1:]), "upload": lambda: cmd_upload(a[1:])}.get(a[0], lambda: print(__doc__))()
