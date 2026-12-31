# python3 mix.py video.mp4 theme.wav out.mp4 : lays the theme under the finished sound, softer under every voice
import sys,json,os,subprocess,numpy as np
from scipy.io import wavfile
V,TH,O=sys.argv[1:4];SJ=sys.argv[4] if len(sys.argv)>4 else os.path.dirname(os.path.abspath(__file__))+'/../last-seat/sound.json';SR=48000;H=os.path.dirname(os.path.abspath(__file__))
def run(*a):return subprocess.run(a,check=True,capture_output=True)
run('ffmpeg','-v','error','-y','-i',V,'-vn','-ar',str(SR),'-ac','2',O+'.b.wav')
b=wavfile.read(O+'.b.wav')[1]/32768.;m=wavfile.read(TH)[1]/32768.;n=min(len(b),len(m));b=b[:n];m=m[:n]
g=np.ones(n)
for v in json.load(open(SJ))['voices']:
    a=int((v['at']-.08)*SR);z=int((v['at']+(v['to']-v['from'])/min(1,v['pitch'])+.12)*SR);g[max(0,a):z]=.45
k=int(.12*SR);g=np.convolve(np.pad(g,k,mode='edge'),np.ones(k)/k,'same')[k:-k]
x=b*.86+m*(.60*g)[:,None]
x=np.where(np.abs(x)>.7,np.sign(x)*(.7+.25*np.tanh((np.abs(x)-.7)/.25)),x)
wavfile.write(O+'.m.wav',SR,(np.clip(x,-1,1)*32767).astype(np.int16))
e=subprocess.run(['ffmpeg','-hide_banner','-nostats','-i',O+'.m.wav','-af','ebur128','-f','null','-'],capture_output=True,text=True).stderr
I=float([l for l in e.splitlines() if ' I:' in l][-1].split()[1]);gain=-14-I
run('ffmpeg','-v','error','-y','-i',V,'-i',O+'.m.wav','-map','0:v','-map','1:a','-c:v','copy','-af',f'volume={gain:.2f}dB,alimiter=limit=0.84:level=false:attack=3:release=60','-c:a','aac','-b:a','256k','-t',str(n/SR),'-movflags','+faststart',O)
os.remove(O+'.b.wav');os.remove(O+'.m.wav');print('was',I,'gain',round(gain,2))
