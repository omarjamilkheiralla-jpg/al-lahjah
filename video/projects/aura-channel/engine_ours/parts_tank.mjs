// shapes of Tank: giant boxing champion. Bare chest, purple silk robe with gold, champion belt, red gloves, tall white boots
import {abs,min,max,sin,cos,hypot,PI,pow,atan2,mix,ss,U,I,ell,box,cap,pn} from "./sdf.mjs";
export default function(P,T){const{part,multi,chain,headS}=T;
const SK=[.50,.205,.100,5],SD=[.36,.150,.080,5],PU=[.125,.014,.250,4],PD=[.070,.008,.150,4],GO=[.86,.5,.09,2],RD=[.62,.012,.018,4],RK=[.36,.008,.014,4],WH=[.74,.72,.68,1],WG=[.72,.70,.68,4],BK=[.022,.018,.026,3],GEM=[.02,.30,.55,4],SOL=[.70,.66,.58,5];
const body=(x,y,z)=>{const w=mix(1.80,2.95,ss(.3,4.0,y))-.35*ss(4.2,5.3,y),dp=mix(1.36,1.72,ss(.4,3.6,y)),p=pow(pow(abs(x)/w,3.1)+pow(abs(z)/dp,2.9),1/3);return I((p-1)*mix(dp,w,.3),y-(5.15-.10*x*x),1.0)*.8};
const star=(x,y,r)=>{const a=atan2(x,y),k=2*PI/5,b=abs(a-Math.round(a/k)*k),l=hypot(x,y),X=l*sin(b),Y=l*cos(b),i=r*.44,ax=i*sin(k/2),ay=i*cos(k/2);const nx=r-ay,ny=ax,n=hypot(nx,ny);return ((X-0)*nx+(Y-r)*ny)/n};
multi("tBody",.038,[-3.7,-1.2,-2.5],[3.7,6.1,2.7],(x,y,z)=>{const ax=abs(x);let b0=body(x,y,z),sk=b0;
 if(z>0){sk=U(sk,ell(ax-1.02,y-3.55,z-1.22,1.10,.82,.62),.22);b0=sk;const ab=ss(.45,.8,y)*(1-ss(2.45,2.75,y))*(1-ss(.85,1.1,ax));sk+=.055*ab*(Math.exp(-pow(ax/.07,2))+Math.exp(-pow((((y-.75)/.62)%1+1)%1*.62/.09-3.4,2)));sk+=.03*Math.exp(-pow(ax/.09,2))*ss(2.7,3.2,y)}
 const L=[[sk,SK],[max(sk-.05,y-.40),PU]];
 // robe: thick silk shell, open at the front in a wide V
 const wr=.035*sin(y*2.7+x*1.3)*sin(z*2.1-y*.6)+.02*sin(x*4.6+y*1.1),o=b0-.26-wr,op=mix(1.20,2.02,ss(1.0,4.6,y)),e=z>-.4?ax-op:9;let rb=max(max(o,-(b0-.03)),-1.0-y);rb=max(rb,-(e-.10));L.push([rb,PU]);
 if(z>-.2)L.push([hypot(max(abs(b0-.22)-.05,0),max(abs(e-.10)-.10,0))-.10+(y<-1.0?9:0)+(y>5.0?(y-5.0):0),GO]);
 // rolled silk collar
 L.push([hypot(pn(x,z*1.02+.12,2.4)-1.62,(y-5.18-.10*z*(z<0?-1:-.8))*.85)-.36-.025*sin(atan2(x,z)*14)+(z>.9&&ax<.95?(.95-ax)*1.2:0),PD]);
 // big gold star on the back
 if(z<0){const s=max(star(x,y-2.75,1.35),abs(b0-.33)-.05)-.03;L.push([s,GO]);L.push([max(abs(hypot(x,y-2.75)-1.72)-.06,abs(b0-.31)-.05)-.025,GO])}
 return L});
// champion belt: worn over the robe
multi("tBelt",.028,[-2.9,-.9,-2.5],[2.9,1.9,2.7],(x,y,z)=>{const b0=body(x,y,z),ax=abs(x),d=b0-.40,Y=y-.38,L=[[max(abs(d)-.10,abs(Y)-.40)-.05,BK]];for(const s of[-1,1])L.push([hypot(max(abs(d-.12)-.01,0),abs(Y-s*.36))-.035,GO]);
 if(z>0){const R=hypot(x/1.10,Y/.98),sc=1.06+.05*cos(atan2(x,Y)*16);L.push([max((R-sc)*.9,abs(d-.20)-.10)-.04,GO],[max(abs(R-.80)-.035,abs(d-.36)-.04)-.02,GO],[max((R-.76),abs(d-.32)-.02),RK],[max(star(x,Y-.02,.62),abs(d-.40)-.07)-.03,GO],[ell(x,Y,d-.52,.17,.17,.10),GEM]);
  for(let i=0;i<8;i++){const a=(i+.5)*PI/4;L.push([ell(x-1.10*.93*sin(a),Y-.98*.93*cos(a),d-.36,.075,.075,.06),i%2?GEM:RD])}
  const q=box(ax-1.72,Y,d-.18,.36,.52,.08,.06);L.push([q,GO],[max(star(ax-1.72,Y,.30),abs(d-.29)-.03)-.02,RD])}
 return L});
multi("tShorts",.045,[-1.9,-3.4,-1.9],[1.9,1.7,1.9],(x,y,z)=>{const f=.05*sin(atan2(x,z)*7+y)*ss(-.4,-2.2,y),r=hypot(x*.98,z),R=mix(1.12,1.22,ss(.4,-2.3,y))+f;const sh=max(max(r-R,-(r-R+.16)*1),-2.35-y),top=max(r-R,y-1.0);const cl=max(top,-1.6-y);return[[U(max(sh,y-1.2),cl,.05),PU],[max(abs(r-R-.01)-.05,abs(y+2.18)-.13,x-.55)-.02,GO],[cap(x,y,z,0,0,0,.02,-2.5,.05,1.04,.90),SK]]});
multi("tShin",.04,[-1.6,-3.1,-1.6],[1.6,.95,1.7],(x,y,z)=>{const r=hypot(x,z),k=U(cap(x,y,z,0,-.05,.02,0,-1.9,0,.94,.86),ell(x,y+.75,z+.28,.94,.9,.88),.3),b=max(k-.10-.012*sin(y*9),y+.35),L=[[k,SK],[b,WG],[hypot(max(abs(k-.12)-.03,0),y+.36)-.09,RD]];if(z>.2){const d=k-.14;for(let i=0;i<4;i++)for(const s of[-1,1])L.push([hypot(y+.72+.36*i-s*x*.35,d,max(abs(x)-.40,0))-.05,RD])}return L});
multi("tBoot",.042,[-1.7,-1.5,-2.0],[1.7,1.6,2.8],(x,y,z)=>{let d=ell(x,y+.62,z-.80,1.04,.84,1.46);d=U(d,cap(x,y,z,0,-.5,-.1,0,.6,-.05,.96,.96),.45);d=max(d,-y-1.02);const L=[[d,WG],[max(min(max(ell(x,(y+1.05)*.55,z-.75,1.12,.52,1.64),y+.84),max(hypot(x,z+.1)-1.12,y+.84)),-y-1.24)-.02,SOL],[max(abs(d)-.05,max(y+.45,1.45-z))-.015,RD],[max(abs(d)-.045,abs(z+.15+.35*y)-.14)-.015,GO]];if(z>.3)for(let i=0;i<3;i++)for(const s of[-1,1])L.push([hypot(z-(.72+.30*i)-s*x*.3,d-.03,max(abs(x)-.38,0))-.05,RD]);return L});
multi("tUpper",.038,[-1.9,-3.4,-1.9],[2.3,1.9,1.9],(x,y,z)=>{const w=.06*sin(y*3.4+z*2+x)*ss(.4,-1,y),r=hypot(x-.42,z*.96),R=mix(1.16,1.46,ss(-.6,-2.1,y));const sh=max(max(r-R-w,-(r-R+.20)),max(-2.30-y,y+.8)),top=U(ell(x-.1,y+.15,z,1.50,1.46,1.46),ell(x-.34,y+1.1,z,1.24,1.1,1.24),.5)-w;return[[min(max(top,-1.75-y),sh),PU],[hypot(max(abs(r-R-w+.06)-.09,0),max(abs(y+2.22)-.12,0))-.06,GO],[max(abs(ell(x-.1,y+.15,z,1.56,1.52,1.52))-.05,max(abs(z)-.30,.15-y))-.02,GO],[cap(x,y,z,.2,-.6,0,.42,-2.1,0,1.02,.90),SK]]});
multi("tFore",.034,[-1.5,-3.0,-1.5],[1.5,1.3,1.5],(x,y,z)=>{const r=hypot(x+.03,z),k=U(ell(x,y+.10,z,.98,.98,.98),cap(x,y,z,.05,-.55,0,-.04,-1.6,0,1.0,.74),.35);return[[k,SK],[max(k-.07-.022*sin(y*22+atan2(x,z)*2),max(abs(y+1.42)-.42,-9)),WH]]});
// glove: wrist at the origin, knuckles towards -y, palm +z, thumb +x
const glove=(x,y,z)=>{let d=ell(x+.02,y+1.55,z+.06,1.18,1.22,1.10);d=U(d,cap(x,y,z,0,.05,0,0,-.75,0,.78,.92),.35);const fl=ell(x+.05,y+1.95,z-.62,.98,.80,.55);d=U(d,fl,.18);d+=.045*Math.exp(-pow((y+2.02-.18*z)/.07,2))*ss(.5,.9,z);const th=chain(x,y,z,[[.85,-.72,.35,.42],[1.12,-1.32,.62,.44],[.86,-1.92,.86,.34]],.15);const seam=Math.exp(-pow((hypot(x+.02,(y+1.5)*.9)-.95)/.05,2))*(z<-.3?.03:0);return[[d+seam,RD],[th,RD],[max(abs(hypot(x,z)-.86)-.14,abs(y-.02)-.42)-.06,RK],[hypot(hypot(x,z)-1.03,y-.36)-.075,GO],[hypot(hypot(x,z)-1.03,y+.36)-.075,GO],[z<0?max(star(x,y+1.45,.50),abs(ell(x+.02,y+1.55,z+.06,1.18,1.22,1.10))-.025)-.01:9,GO]]};
multi("tGlove",.036,[-1.7,-3.2,-1.6],[1.9,1.0,1.8],glove);
// hair: high blond flat top, shaved sides; jaw beard; ears
part("tHair",.032,[-1.7,.3,-1.7],[1.7,4.3,1.8],(x,y,z)=>{const r=pn(x*(1-.05*(y-2.5)),z+.02,4.2),top=3.60+.10*x-.12*z,g=.055*pow(abs(sin(x*6.5+sin(z*3)*.6)),.6)+.03*sin(z*9);let d=I((r-1.23)*.95,y-top-g,.28);d=max(d,2.34-y);const sd=max(headS(x,y,z,1.235,1.33,.42),-headS(x,y,z,1.17)),cut=max(sd,max(max(1.15-y,y-2.5),z-.55+.35*ss(1.2,1.6,y)*-1));return max(U(d,cut,.12),-headS(x,y,z,1.17))});
part("tBeard",.026,[-1.6,-.5,-.6],[1.6,1.7,1.7],(x,y,z)=>{const ax=abs(x),jaw=headS(x,y,z,1.27+.05*ss(.6,-.1,y),1.40,.44),lo=mix(.02,1.35,pow(min(ax/1.22,1),3.2))+.05*sin(x*13);let d=max(jaw-.03*sin(x*17+y*5),-headS(x,y,z,1.17));d=max(d,y-lo,-.45-z-.9*ss(.4,1.4,y));const ch=chain(x,y,z,[[0,-.06,1.16,.20],[.02,-.32,1.30,.15],[.05,-.56,1.42,.03]],.1);return U(d,ch,.1)});
multi("tEar",.024,[-.5,-.6,-.4],[.5,.6,.4],(x,y,z)=>[[max(ell(x,y,z,.24,.36,.26),-(ell(x-.20,y,z,.16,.22,.15))),SK],[hypot(hypot(x-.06,y+.44)-.13,z)-.035,GO]]);
}
