# "Last Seat" theme: our own original music for episode 1. 128 BPM, one bar = 1.875 s, drops at 17.0 and 32.0.
# python3 make_theme.py out.wav
import sys,numpy as np
from scipy.signal import butter,sosfilt,fftconvolve
from scipy.io import wavfile
SR=48000;LEN=40.75;N=int(SR*LEN);BAR=1.875;B=BAR/4;S=B/4;rng=np.random.default_rng(7)
def bus():return np.zeros((N,2))
hz=lambda m:440*2**((m-69)/12)
def lp(x,f,o=2):return sosfilt(butter(o,min(f,SR*.45),'low',fs=SR,output='sos'),x,axis=0)
def hp(x,f,o=2):return sosfilt(butter(o,f,'high',fs=SR,output='sos'),x,axis=0)
def put(b,x,t,g=1,p=0):
    i=int(round(t*SR))
    if i<0:x=x[-i:];i=0
    x=x[:max(0,N-i)];b[i:i+len(x),0]+=x*g*np.cos((p+1)*np.pi/4)*1.414;b[i:i+len(x),1]+=x*g*np.sin((p+1)*np.pi/4)*1.414
def T(d):return np.arange(int(d*SR))/SR
def fade(x,a=.004,r=.02):
    n=len(x);A=min(int(a*SR),n);R=min(int(r*SR),n);x=x.copy();x[:A]*=np.linspace(0,1,A);x[n-R:]*=np.linspace(1,0,R);return x
def bell(m,d=.42):                     # soft cowbell-like lead
    t=T(d);f=hz(m);x=sum(np.sign(np.sin(2*np.pi*f*r*t))*g for r,g in((1,.6),(1.504,.4)))
    x=lp(x*np.exp(-t*9),2600)+.35*np.sin(2*np.pi*f*t)*np.exp(-t*5);return fade(np.tanh(x*1.1),.002,.05)
def pluck(m,d=1.6):                    # music box
    t=T(d);f=hz(m);return fade(np.sin(2*np.pi*f*t)*np.exp(-t*3.2)+.35*np.sin(2*np.pi*f*3.01*t)*np.exp(-t*9)+.12*np.sin(2*np.pi*f*5.4*t)*np.exp(-t*20),.002,.1)
def sub(m,d,glide=None):               # 808
    t=T(d);f=np.full(len(t),hz(m))
    if glide:f=hz(m)*(hz(glide)/hz(m))**np.clip((t-d*.55)/(d*.3),0,1)
    f=f*(1+1.6*np.exp(-t*42));x=np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t*1.5);return fade(lp(np.tanh(x*2.1),900),.003,.06)
def kick():
    t=T(.32);f=46+130*np.exp(-t*34);return fade(np.tanh(np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t*9)*1.8),.001,.05)
def clap():
    t=T(.28);n=rng.standard_normal(len(t));e=np.exp(-t*17)+.7*np.exp(-((t-.012)/.004)**2)+.6*np.exp(-((t-.024)/.004)**2);return fade(lp(hp(n*e,900),6500)*.5,.001,.05)
def hat(d=.05):
    t=T(d);return fade(lp(hp(rng.standard_normal(len(t)),6500),11000)*np.exp(-t*(3/d)),.001,.01)*.5
def pad(ms,d,cut=900,a=.4,r=.6):       # warm voices
    t=T(d);L=np.zeros((len(t),2))
    for m in ms:
        for k,c in enumerate((-.09,-.03,.04,.10)):
            f=hz(m+c)*(1+.0025*np.sin(2*np.pi*(4.6+k*.3)*t+k));ph=np.cumsum(f)/SR+rng.random();L[:,k%2]+=2*(ph%1)-1
    L=lp(L,cut,3)/len(ms)/1.4;n=len(t);A=int(min(a,d/2)*SR);R=int(min(r,d/2)*SR);L[:A]*=np.linspace(0,1,A)[:,None]**1.5;L[n-R:]*=np.linspace(1,0,R)[:,None]**1.5;return L
def putS(b,x,t,g):
    i=int(round(t*SR));x=x[:max(0,N-i)];b[i:i+len(x)]+=x*g
bar=lambda k:17.0+(k-9)*BAR            # bar 9 = first drop, bar 17 = second drop (32.0)
mel,low,drm,pads,box=bus(),bus(),bus(),bus(),bus()
CH=[(57,60,64),(53,57,60),(50,53,57),(52,56,59)];RT=[33,29,38,28]
# melody of two bars (16ths, note), our own
MO=[(0,76),(3,72),(6,69),(8,71),(11,72),(14,71)];M2=[(0,69),(3,72),(6,77),(8,76),(12,72),(14,71)]
M3=[(0,74),(3,69),(6,65),(8,69),(11,74),(14,72)];M4=[(0,71),(3,68),(6,71),(8,76),(10,74),(12,71),(14,68)]
MEL=[MO,M2,M3,M4]
# A: 0-11 walking in the rain, quiet, three notes of the melody
for k in range(0,6):
    t=bar(k);putS(pads,pad(CH[[0,0,1,1,2,3][k]],BAR+.5,520),max(t,0),.20)
    if k in(0,2,4):
        for s,m in MEL[k//2][:3]:put(box,pluck(m-12,1.4),t+s*S,.13,.25)
    if t+.01>3.5:
        put(low,sub(RT[[0,0,1,1,2,3][k]],.9),t,.30)
        for s in(4,12):put(drm,hat(.04),t+s*S,.10,-.3)
# B: 11-16.6 time stands still: one high chord, slow notes, then a rise and a breath
pads[int(10.98*SR):]*=0;low[int(11.0*SR):]*=0;box[int(11.05*SR):]*=0
putS(pads,pad((69,76,81),4.9,1500,1.2,1.4),11.1,.11)
for i,(t,m) in enumerate([(11.6,88),(12.55,84),(13.5,83),(14.45,80)]):put(box,pluck(m,2.2),t,.085,(-1)**i*.5)
t=T(1.5);x=lp(rng.standard_normal(len(t)),4500)*(t/1.5)**3*.10;put(pads,fade(x,.01,.012),15.05)
def drop(b0,n,full):
    for j in range(n):
        t=bar(b0+j);c=j%4;putS(pads,pad(CH[c],BAR+.15,1500 if full else 1100,.02,.2),t,.24 if full else .17)
        put(low,sub(RT[c],B*1.9),t,.62);put(low,sub(RT[c],B*1.0),t+6*S,.45);put(low,sub(RT[c],B*1.6,RT[(c+1)%4]),t+10*S,.52)
        for s in((0,6,10) if not full else(0,3,6,10,13)):put(drm,kick(),t+s*S,.62)
        for s in(4,12):put(drm,clap(),t+s*S,.42)
        for s in range(0,16,2):put(drm,hat(),t+s*S,.17 if s%4 else .11,.3)
        if full:
            for s in(13,15):put(drm,hat(.03),t+s*S,.12,-.3)
        for s,m in MEL[c]:
            put(mel,bell(m),t+s*S,.27,-.12)
            if full:put(mel,bell(m-12),t+s*S,.13,.3);put(box,pluck(m+12,.8),t+s*S,.05,.4)
drop(9,3,False)                        # 17.0-22.6
f=np.ones(N);a,b=int(21.35*SR),int(22.3*SR);f[a:b]=np.linspace(1,0,b-a);f[b:]=0
for q in(mel,low,drm,pads,box):q*=f[:,None]
# C: 21.6-31.9 the sky looks down: dark choir that climbs, heartbeats faster
for k,(t,c,cut,g) in enumerate([(21.6,(33,45,52),380,.30),(23.5,(33,45,53),480,.28),(25.35,(38,50,57),420,.24),(27.25,(40,52,56),520,.26),(29.1,(41,53,57),800,.28),(30.4,(40,52,56,64),1500,.32)]):putS(pads,pad(c,2.3 if k<5 else 1.45,cut,.5,.45 if k<5 else .02),t,g)
for i in range(12):put(drm,kick(),bar(15)+i*B*.667 if i<6 else 31.0+(i-6)*.13,.18+.03*i)
pads[int(31.86*SR):int(32.0*SR)]=0;drm[int(31.84*SR):int(32.0*SR)]=0;low[int(31.86*SR):int(32.0*SR)]=0
# D: the umbrella
def drop2():
    global mel,low,drm,pads,box
    keep=[q.copy() for q in(mel,low,drm,pads,box)]
    for q in(mel,low,drm,pads,box):q*=0
    drop(17,3,True);f=np.ones(N);a,b=int(35.5*SR),int(36.35*SR);f[a:b]=np.linspace(1,0,b-a)**1.4;f[b:]=0
    for q,o in zip((mel,low,drm,pads,box),keep):q*=f[:,None];q+=o
drop2()
# E: the tiny cloud: the same melody on a music box, then back to the start
for i,(s,m) in enumerate(MO):put(box,pluck(m+12,1.4),36.6+i*.27,.10,(-1)**i*.35)
putS(pads,pad((57,60,64),2.75,620,.8,.12),38.05,.18)
for s,m in((0,64),(3,60),(6,57)):put(box,pluck(m,1.4),38.4+s*S*1.4,.11,.2)
# room and glue
def room(x,d,g):
    n=int(d*SR);ir=rng.standard_normal((n,2))*np.exp(-np.arange(n)/SR*(5.5/d))[:,None];ir=lp(hp(ir,250),4200);ir/=np.sqrt((ir**2).sum(0));return x+g*np.stack([fftconvolve(x[:,c],ir[:,c])[:N] for c in(0,1)],1)
duck=np.ones(N)                        # the kick breathes through the pads
for t0 in[bar(b)+s*S for b,ss in((9,(0,6,10)),(10,(0,6,10)),(11,(0,6,10)),(17,(0,3,6,10,13)),(18,(0,3,6,10,13)),(19,(0,3,6,10,13))) for s in ss]:
    i=int(t0*SR);n=int(.2*SR);duck[i:i+n]=np.minimum(duck[i:i+n],np.linspace(.35,1,min(n,N-i)))
out=room(mel,1.2,.22)+low*np.clip(duck+.25,0,1)[:,None]+drm+room(pads,1.8,.35)*duck[:,None]+room(box,2.0,.5)
out=hp(out,28);out=lp(out,12500);out=np.tanh(out*1.15)
e=int(.02*SR);out[-e:]*=np.linspace(1,0,e)[:,None];out/=np.abs(out).max()/.89
wavfile.write(sys.argv[1],SR,(out*32767).astype(np.int16))
