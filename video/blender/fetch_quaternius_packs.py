import gdown, re, subprocess, sys, shutil, os
PK = ["simplebuildings","modulartrain","publictransport","furniture","ultimatehomeinterior","animatedwomen","animatedmen","ultimatedanimatedcharacter","ultimatemodularwomen","ultimatemodularcharacters","farmbuildings","cars"]
for pk in PK:
    u = subprocess.run(["curl","-s","-m","30","-L",f"https://quaternius.com/packs/{pk}.html"],capture_output=True,text=True).stdout
    m = re.search(r'drive\.google\.com/drive/folders/([A-Za-z0-9_-]+)', u)
    if not m: print(pk,"no drive link",flush=True); continue
    out=f"pk_{pk}"; shutil.rmtree(out,ignore_errors=True)
    try:
        r = gdown.download_folder(id=m.group(1), output=out, quiet=True, resume=True, retries=2)
        print(pk,"OK",len(r) if r else 0,flush=True)
    except Exception as e:
        n=sum(len(f) for _,_,f in os.walk(out)) if os.path.isdir(out) else 0
        print(pk,"PARTIAL/ERR files on disk:",n,str(e)[:90].replace("\n"," "),flush=True)
print("ALLDONE",flush=True)
