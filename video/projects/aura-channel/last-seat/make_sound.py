import json
V=[("narrator",0,3.0,.03,"small",1,1,1.0),("tank",0,1.3,4.15,"hall",.88,1,1.25),("pip",0,.5,5.65,"small",1,1,.95),("pip",1.28,2.45,6.45,"small",1,1,.95),("tank",1.84,2.48,7.98,"hall",.88,1,1.25),("mo",0,1.36,15.1,"small",.92,1,1.05),("storm",0,1.6,23.42,"giant",.66,1,1.5),("pip",4.6,5.1,25.6,"small",1,1,.85),("pip",5.46,6.3,26.3,"small",1,1,.85),("mini",0,1.6,36.92,"small",1.42,1,.85),("narrator",3.9,4.88,39.17,"small",1,1,1.0)]
f=[]
def x(do,at,gain=.4,**k): f.append(dict(do=do,at=round(at,3),gain=gain,**k))
R="../../../public/sfx_pack/"
# rain (own noise): until the tap, back at the end

for i in range(6): x("step",.35+i*.59,.16)
x("whoosh",2.75,.35,len=.4);x("boom",3.12,.75);x("crash",3.12,.35);x("splat",3.14,.5)
x("cloth",4.1,.15);x("rumble",4.15,.12,len=1.2);x("cloth",7.85,.2)
x("tick",9.72,.10);x("tick",9.95,.08);x("heart",10.2,.25,dry=True)
x("cloth",10.65,.12);x("hit",11.0,.55);x("ring",11.0,.38,len=2.6,freq=880,echo=.4);x("freeze",11.02,.32,len=.9);x("sparkle",11.3,.10,len=2.2,echo=.4)
x("heart",12.4,.35,dry=True);x("heart",13.3,.35,dry=True);x("sparkle",13.9,.06,len=.9)
x("cloth",15.6,.12);x("riser",15.6,.22,len=.9);x("pop",16.5,.55);x("whoosh",16.52,.4,len=.45)
x("boom",17.0,1.0);x("hit",17.0,.9);x("glass",17.03,.55,echo=.2);x("glass",17.2,.3);x("splat",17.02,.6);x("whoosh",17.05,.6,len=1.6);x("wind",17.1,.30,len=3.2);x("rumble",17.1,.45,len=3.0)
x("whoosh",18.9,.5,len=1.2);x("splat",19.3,.3);x("crash",20.2,.6);x("boom",20.22,.5);x("tick",20.75,.12);x("splat",20.6,.3);x("ring",20.8,.05,len=.5,freq=1900)
x("rumble",21.55,.55,len=3.4);x("wind",21.6,.20,len=6);x("crack",22.32,.6,pan=.4);x("boom",22.36,.55);x("crack",22.48,.45,pan=-.4)
x("rumble",23.3,.6,len=2.2);x("crack",23.46,.5,pan=.4);x("crack",24.0,.45,pan=-.4);x("crack",24.46,.5,pan=.3);x("boom",23.44,.45)
x("cloth",25.5,.2);x("wind",25.4,.12,len=3.0);x("inhale",27.35,.22,len=.5)
x("cloth",28.7,.25);x("whoosh",28.75,.3,len=.5);x("heart",29.4,.5,dry=True);x("heart",30.25,.55,dry=True);x("heart",31.0,.6,dry=True);x("riser",30.3,.45,len=1.58);x("crack",31.86,.5)
x("boom",32.0,1.0,len=2.4);x("hit",32.0,.9);x("pop",32.0,.5);x("crash",32.02,.45);x("whoosh",32.02,.65,len=1.6);x("ring",32.0,.25,len=3,freq=440,echo=.4);x("wind",32.2,.30,len=3.2)
x("whoosh",33.8,.5,len=2.0);x("rumble",33.7,.3,len=2.0);x("sparkle",34.6,.10,len=1.8,echo=.4);x("tick",35.6,.2);x("ring",35.6,.10,len=1.2,freq=1760,echo=.5)
x("whoosh",36.3,.2,len=.3);x("pop",36.55,.4);x("splat",36.56,.22);x("cloth",38.3,.12)
json.dump({"length":40.75,"voices":[dict(file="voices/%s.wav"%n,**{"from":a,"to":b},at=t,room=r,pitch=p,speed=s,gain=g) for n,a,b,t,r,p,s,g in V],"fx":f+[{"file":"rain_a.wav","at":0,"gain":.55},{"file":"rain_b.wav","at":39.2,"gain":.6}],"slow":[[28.95,31.9]],"music":{"hits":[17.0,32.0],"open":1.0}},open("sound.json","w"),indent=0)
