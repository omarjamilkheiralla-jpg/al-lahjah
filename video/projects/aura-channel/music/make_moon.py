# "The Moon" music, our own: lullaby, pull, silence, drop at 15.0, music box. python3 make_moon.py out.wav
import sys,numpy as np
from scipy.signal import butter,sosfilt,fftconvolve
from scipy.io import wavfile
SR=48000;LEN=26.0;N=int(SR*LEN);BAR=1.875;B=BAR/4;S=B/4;rng=np.random.default_rng(7)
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
bar=lambda k:15.0+(k-8)*BAR            # bar 8 = the drop
mel,low,drm,pads,box=bus(),bus(),bus(),bus(),bus()
CH=[(57,60,64),(53,57,60),(50,53,57),(52,56,59)];RT=[33,29,38,28]
MO=[(0,76),(3,72),(6,69),(8,71),(11,72),(14,71)];M2=[(0,69),(3,72),(6,77),(8,76),(12,72),(14,71)];MEL=[MO,M2]
# A 0-9.3: night, a tired lullaby
for t0,c,d in((0,0,2.6),(2.3,1,2.2),(4.2,0,2.3),(6.2,2,2.2),(8.0,3,1.6)):putS(pads,pad(CH[c],d,560,.3,.5),t0,.20)
for i,(t0,m) in enumerate([(1.35,64),(1.8,60),(2.0,57),(4.3,69),(4.85,72),(5.4,76),(5.95,74),(6.5,69),(7.3,65)]):put(box,pluck(m,1.7),t0,.10,(-1)**i*.3)
# B 9.3-11: green boots, a slow heavy step
for i in range(4):put(drm,kick(),9.42+i*.43,.36);put(low,sub(33,.35),9.42+i*.43,.24)
putS(pads,pad((45,52,57),1.9,420,.1,.3),9.3,.24)
# C 11-13: the Moon pulls, climbing choir
putS(pads,pad((40,47,52,56),2.0,900,.25,.12),11.1,.34)
t=T(1.7);f=70+170*(t/1.7)**2;x=np.sin(2*np.pi*np.cumsum(f)/SR)*(t/1.7)**1.5*.22;put(low,fade(lp(x,1200),.02,.03),11.2)
# D 13-15: thin air, one note, breath
putS(pads,pad((76,81),1.5,1500,.3,.5),13.0,.08);put(box,pluck(88,1.6),13.1,.07);t=T(.95);x=lp(rng.standard_normal(len(t)),4200)*(t/.95)**3*.09;put(pads,fade(x,.01,.01),13.55)
# E 15-18.75: the drop, two bars
for j in range(2):
    t0=bar(8+j);c=j;putS(pads,pad(CH[c],BAR+.15,1500,.02,.2),t0,.24);put(low,sub(RT[c],B*1.9),t0,.62);put(low,sub(RT[c],B),t0+6*S,.45);put(low,sub(RT[c],B*1.6,RT[(c+1)%4]),t0+10*S,.52)
    for s in(0,3,6,10,13):put(drm,kick(),t0+s*S,.62)
    for s in(4,12):put(drm,clap(),t0+s*S,.42)
    for s in range(0,16,2):put(drm,hat(),t0+s*S,.17 if s%4 else .11,.3)
    for s,m in MEL[c]:put(mel,bell(m),t0+s*S,.27,-.12);put(mel,bell(m-12),t0+s*S,.13,.3);put(box,pluck(m+12,.8),t0+s*S,.05,.4)
f=np.ones(N);a,b=int(17.5*SR),int(18.25*SR);f[a:b]=np.linspace(1,0,b-a)**1.4;f[b:]=0
for q in(mel,low,drm):q*=f[:,None]
# F 18-20: small and alone
putS(pads,pad((50,57,65),2.3,700,.4,.6),18.0,.20)
for i,(t0,m) in enumerate([(18.1,77),(18.75,76),(19.35,72)]):put(box,pluck(m,1.8),t0,.10,(-1)**i*.3)
# G 20-22: the pinch, a ladder of small bells
for i,m in enumerate([69,72,76,81,84,88]):put(box,pluck(m,1.2),20.2+i*.15,.05+.012*i,(-1)**i*.4)
for i,m in enumerate([93,88,84]):put(box,pluck(m,1.4),21.12+i*.11,.10,(-1)**i*.3)
putS(pads,pad((57,64,69,72),2.2,1300,.5,.5),20.1,.16)
# H 22-26: lullaby, then into the first picture
putS(pads,pad(CH[1],2.2,620,.3,.5),22.2,.19);putS(pads,pad(CH[0],1.95,560,.4,.10),24.05,.20)
for i,(s,m) in enumerate(MO):put(box,pluck(m,1.6),22.45+i*.36,.10,(-1)**i*.3)
for i,m in enumerate((64,60,57)):put(box,pluck(m,1.3),24.7+i*.38,.09,.2)
# room and glue
def room(x,d,g):
    n=int(d*SR);ir=rng.standard_normal((n,2))*np.exp(-np.arange(n)/SR*(5.5/d))[:,None];ir=lp(hp(ir,250),4200);ir/=np.sqrt((ir**2).sum(0));return x+g*np.stack([fftconvolve(x[:,c],ir[:,c])[:N] for c in(0,1)],1)
duck=np.ones(N)                        # the kick breathes through the pads
for t0 in[bar(b)+s*S for b,ss in((8,(0,3,6,10,13)),(9,(0,3,6,10,13))) for s in ss]:
    i=int(t0*SR);n=int(.2*SR);duck[i:i+n]=np.minimum(duck[i:i+n],np.linspace(.35,1,min(n,N-i)))
out=room(mel,1.2,.22)+low*np.clip(duck+.25,0,1)[:,None]+drm+room(pads,1.8,.35)*duck[:,None]+room(box,2.0,.5)
out=hp(out,28);out=lp(out,12500);out=np.tanh(out*1.15)
e=int(.02*SR);out[-e:]*=np.linspace(1,0,e)[:,None];out/=np.abs(out).max()/.89
wavfile.write(sys.argv[1],SR,(out*32767).astype(np.int16))
