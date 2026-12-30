// shapes of Mo: big yellow raincoat with the hood up, messy fringe, green rubber boots
import {abs,min,max,sin,cos,hypot,PI,pow,atan2,mix,ss,U,I,ell,box,cap,pn} from "./sdf.mjs";
export default function(P,T){const{part,multi,chain,headS}=T;
const YE=[.90,.385,.012,4],YD=[.60,.215,.008,4],TE=[.03,.20,.22,1],WO=[.42,.20,.07,3],RO=[.70,.60,.42,1],SI=[.62,.66,.70,4],BL=[.05,.17,.50,1],WH=[.78,.76,.70,1],GR=[.022,.155,.075,4],GL=[.05,.27,.13,4],SO=[.62,.52,.32,5],RE=[.62,.05,.035,1];
const bodyN=(x,y,z)=>{const f=mix(1.34,1.17,ss(-.6,4.4,y));x/=f;z/=f*.95;const w=mix(1.86,2.02,ss(1.6,4.6,y)),dp=1.16;const p=pow(pow(abs(x)/w,3.8)+pow(abs(z)/dp,3.8),1/3.8);return I((p-1)*mix(dp,w,.35),y-(4.98-.1*x*x),.8)*.82};
multi("mBody",.034,[-3.0,-1.3,-2.1],[3.0,5.9,2.3],(x,y,z)=>{const ax=abs(x),b0=bodyN(x,y,z),wr=.022*sin(y*3.1+x*1.7)*sin(z*2.3-y*.7)+.018*sin(x*5+y*1.3),b=max(b0-.10-wr,-1.05-y);const L=[[b,YE]];
 const r=pn(x,z*1.03,2.6);L.push([hypot(max(abs(r-1.52)-.10,0),max(abs(y-5.02)-.22,0))-.12,YD]);
 if(z>0){const d=b0-.17;
  L.push([max(abs(d)-.07,max(abs(x)-.36,max(-.98-y,y-4.75)))-.025,YE]);
  for(const s of[-1,1])L.push([hypot(max(abs(d-.09)-.004,0),max(abs(x-s*.29)-.004,0),max(abs(((y*4.2)%1+1)%1-.5)/4.2-.065,0))-.014,WH]);
  for(const v of[.55,1.75,2.95,4.15]){L.push([cap(x,y-v,d-.17,-.27,.02,0,.27,-.02,0,.10,.10)-.015*cos(x*9),WO]);for(const q of[-.09,.09])L.push([hypot(max(abs(x)-.62,0),y-v-q,d-.10)-.045,RO]);for(const s of[-1,1])L.push([box(x-s*.70,y-v,d-.07,.12,.19,.05,.03),YD])}
  // pocket flaps, a crooked blue patch with stitches, a small ticket
  const py=y-.95;L.push([max(abs(d)-.075,max(abs(ax-1.48)-.56,abs(py+.02+.05*cos((ax-1.48)*4))-.24))-.03,YD],[ell(ax-1.48,py+.10,d-.13,.11,.11,.07),SI]);
  const c=cos(.22),s=sin(.22),X=(x-1.35)*c-(y-3.35)*s,Y=(x-1.35)*s+(y-3.35)*c;L.push([max(abs(d)-.055,max(abs(X)-.40,abs(Y)-.34))-.025,BL]);
  for(const[a,o,k]of[[X,Y,.40],[Y,X,.34]]){const e=k===.40?.34:.40;L.push([hypot(max(abs(d-.085)-.004,0),max(abs(abs(a)-k)-.075,0),max(abs(((o*6)%1+1)%1-.5)/6-.012,0),max(abs(o)-e,0))-.014,WH])}
 }
 L.push([max(abs(b0-.115)-.05,abs(y+.62)-.13)-.02,SI]);
 return L});
multi("mUpper",.036,[-1.6,-3.2,-1.7],[2.1,1.6,1.7],(x,y,z)=>{const w=.055*sin(y*4.4+z*2.4+x)*ss(.3,-1,y);return[[U(ell(x-.1,y+.26,z,1.18,1.26,1.20),ell(x-.36,y+1.6,z-.02,1.02,1.18,1.04),.5)-w,YE]]});
multi("mFore",.03,[-1.5,-2.7,-1.5],[1.5,1.15,1.5],(x,y,z)=>{const r=hypot(x+.04,z),w=.03*sin(y*6+z*2),R=mix(.90,1.0,ss(-1.65,-1.0,y));return[[U(ell(x,y+.05,z,.92,.94,.94),cap(x,y,z,0,-.45,0,-.05,-1.30,0,.90,.84),.3)-w,YE],[max(abs(r-R)-.10,abs(y+1.42)-.26)-.05,TE],[hypot(r-R-.12,y+1.30)-.028,WH],[hypot(r-R-.12,y+1.52)-.028,WH],[max(abs(r-mix(.92,.98,ss(-1.3,-.5,y)))-.035,abs(y+.78)-.11)-.02,SI]]});
// hood: thick shell round the head, opening in front, a soft peak that hangs to the back
const hood=(x,y,z,g)=>{const X=x*(1+.05*ss(1.8,3,y)),d=headS(X,(y-1.3)/1.10+1.3,z+.16,1.50-g,1.52-g,.80-g*.6,2.7);const pk=chain(x,y,z,[[0,2.75,-.7,.85-g],[.05,2.95,-1.35,.52-g],[.10,2.62,-1.95,.22-g*.5]],.4);return U(d,pk,.5)};
const op=(x,y)=>pow(pow(abs(x)/1.17,2.8)+pow(abs(y-1.12)/1.42,2.8),1/2.8)-1;
multi("mHood",.032,[-2.1,-.8,-2.6],[2.1,3.9,2.0],(x,y,z)=>{const w=.02*sin(y*4+z*3)+.014*sin(x*5+z*4),o=hood(x,y,z,0)-w,i=hood(x,y,z,.17),e=op(x,y)*1.1;let sh=max(o,-i);sh=max(sh,-.42-y);if(z>.2)sh=max(sh,-e);const L=[[sh,YE]];
 if(z>.45){const zf=o+.05;L.push([hypot(max(abs(zf)-.03,0),max(abs(e-.04)-.03,0))-.085,YD])}
 L.push([max(abs(o)-.03,max(abs(x)-.045,.6-z>0&&z>.4?9:-9))-.02+(z>.3||y<.1?9:0),YD]);return L});
part("mHair",.026,[-1.6,.8,-.4],[1.6,3.1,1.95],(x,y,z)=>{let d=9;
 // [root x, tip x, tip y, thickness, how far the tip stands out]; the roots stay hidden under the rim of the hood
 const T=[[-1.06,-1.20,.98,.21,-.02],[-.84,-1.02,1.46,.23,.05],[-.58,-.40,1.70,.25,.02],[-.26,-.58,1.52,.23,.12],[.04,.26,1.58,.25,.04],[.34,.02,1.78,.20,.15],[.62,.86,1.66,.25,.06],[.88,1.08,1.36,.22,.02],[1.08,1.18,.92,.19,-.03]];
 for(const[a,c,e,r,o]of T){const w=q=>-.22*q*q,m=(a+c)/2;const q=chain(x,y,z,[[a,2.80,.80+w(a),r],[a*.75+c*.25,2.38,1.08+w(a),r*1.04],[m*.6+c*.4,2.38-(2.38-e)*.55,1.27+w(m)+o*.6,r*.78],[c,e,1.33+w(c)+o,.022]],.16);d=d>8?q:U(d,q,.045)}return z>.15?max(d,op(x,y)*1.1-.05):max(d,op(x,y)*1.1+.1)});
multi("mBoot",.042,[-1.7,-1.5,-2.0],[1.7,2.0,2.8],(x,y,z)=>{let d=ell(x,y+.62,z-.85,1.05,.84,1.48);d=U(d,cap(x,y,z,0,-.5,-.1,0,1.1,-.12,.98,1.04),.45);d=max(max(d,-y-1.02),y-1.35)-.012*sin(y*8);const r=hypot(x,z+.12);const sole=min(max(ell(x,(y+1.05)*.55,z-.75,1.13,.52,1.66),y+.84),max(hypot(x,z+.1)-1.12,y+.84));return[[d,GR],[hypot(r-1.05,(y-1.30)*.8)-.13,GL],[max(sole,-y-1.24)-.02,SO],[max(abs(d)-.05,max(abs(y+.40-.10*z)-.07,.9-z))-.01,GL],[max(box(x,y-.75,z-.98,.26,.30,.10,.06),-9),GL]]});
}
