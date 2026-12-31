import json
V=[("narrator",0,1.19,.05,"small",1,1,1.0),("pip",0,1.05,2.60,"small",1,1,.95),("moon",1.58,3.95,4.34,"hall",.86,1.02,1.2),("moon",4.80,5.95,6.58,"hall",.86,1,1.3),("mini",.50,1.59,8.20,"small",1.35,1,.95),("moon2",0,.88,11.34,"hall",.92,1,1.15),("mo2",2.46,3.0,13.98,"small",.96,1,1.35),("pip",4.10,5.50,18.30,"small",1,1,.9),("moon",12.62,13.40,22.68,"small",1.38,1,.95)]
f=[]
def x(do,at,gain=.4,**k):f.append(dict(do=do,at=round(at,3),gain=gain,**k))
x("wind",.1,.10,len=8.5);x("sparkle",.3,.04,len=1.6);x("cloth",2.4,.15);x("whoosh",2.45,.12,len=.8);x("tick",3.6,.05)
x("inhale",6.38,.18,len=.35);x("rumble",6.6,.22,len=1.0)
for i in range(4):x("step",9.42+i*.43,.34)
x("wind",11.1,.22,len=1.9);x("rumble",11.5,.32,len=1.5);x("riser",11.2,.22,len=1.6);x("cloth",11.5,.2);x("glass",12.2,.08)
x("tick",13.15,.10);x("cloth",13.6,.14);x("heart",13.2,.22,dry=True);x("heart",14.55,.30,dry=True)
x("pop",15.0,.9);x("boom",15.0,1.0,len=2.0);x("hit",15.0,.7);x("whoosh",15.04,.65,len=1.5);x("splat",15.75,.25);x("splat",15.95,.2);x("wind",15.2,.25,len=2)
x("ring",17.25,.22,len=2,freq=660,echo=.4);x("hit",17.25,.25);x("sparkle",18.2,.12,len=1.7,echo=.4)
x("cloth",20.2,.12);x("whoosh",20.35,.10,len=.6);x("pop",21.1,.60);x("ring",21.1,.20,len=1.2,freq=1320,echo=.4);x("sparkle",21.15,.10,len=.8)
x("pop",22.35,.28);x("splat",22.36,.10);x("cloth",24.3,.08)
V.append(("old",3.9,4.88,24.55,"small",1,1,1.0))
json.dump({"length":26,"voices":[dict(file=("../last-seat/voices/narrator.wav" if n=="old" else "voices/%s.wav"%n),**{"from":a,"to":b},at=t,room=r,pitch=p,speed=s,gain=g) for n,a,b,t,r,p,s,g in V],"fx":f,"slow":[],"music":{"hits":[15.0],"open":.8}},open("sound.json","w"),indent=0)
