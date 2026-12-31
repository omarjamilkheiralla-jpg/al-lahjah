import json,base64,subprocess,sys,wave,os,re
O=sys.argv[1].rstrip('/')+'/'   # python3 tts.py <voices folder>; edit J first. Cached files are not made again. About 10 requests a day are free
J={"narrator":("Zubenelgenubi","The Moon took his seat."),
"pip":("Leda","That's HIS seat! <long pause> <sad> He was just tired..."),
"moon":("Algenib","<tired> I'm four billion years old. I'm TIRED. <long pause> <shouting> KNEEL. <long pause> <whispering> Thanks."),
"moon2":("Algenib","<shouting> KNEEL!"),
"mini":("Puck","<whispering> Dude. Run."),
"mo2":("Enceladus","<calm> Up. <long pause> Up!")}
for n,(v,t) in J.items():
    f=O+n+".wav"
    if os.path.exists(f): print(n,"cached"); continue
    b={"contents":[{"parts":[{"text":t}]}],"generationConfig":{"responseModalities":["AUDIO"],"speechConfig":{"voiceConfig":{"prebuiltVoiceConfig":{"voiceName":v}}}}}
    r=subprocess.run(["curl","-s","-m","60","-X","POST","-H","Content-Type: application/json","-d",json.dumps(b),"https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash-tts:generateContent"],capture_output=True,text=True)
    try:
        p=json.loads(r.stdout)["candidates"][0]["content"]["parts"][0]["inlineData"]; d=base64.b64decode(p["data"]); open(f,"wb").write(d); print(n,p["mimeType"],len(d),d[:4])
    except Exception as e: print(n,"FAIL",r.stdout[:300])
