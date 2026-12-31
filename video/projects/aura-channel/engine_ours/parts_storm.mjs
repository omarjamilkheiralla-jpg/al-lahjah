// shapes of the Storm: giant cloud head with loose jaw, cloud banks, hand; and the tiny version
import {abs,min,max,sin,cos,hypot,floor,pow,mix,ss,cl,U,S,ell,sph,cap} from "./sdf.mjs";
export default function(P,T){const{part,chain}=T;
const H=(i,j,k,n)=>{const s=sin(i*127.1+j*311.7+k*74.7+n*53.3)*43758.5453;return s-floor(s)};
// round billows: height 0-1 of the nearest bump
const bill=(x,y,z)=>{const i=floor(x),j=floor(y),k=floor(z);let m=9;for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(let c=-1;c<2;c++){const X=i+a,Y=j+b,Z=k+c,dx=X+.15+.7*H(X,Y,Z,1)-x,dy=Y+.15+.7*H(X,Y,Z,2)-y,dz=Z+.15+.7*H(X,Y,Z,3)-z,d=dx*dx+dy*dy+dz*dz;if(d<m)m=d}return Math.sqrt(max(0,1-m*.92))};
const puff=(f,A,F,mask)=>{const g=(x,y,z)=>{const d=f(x,y,z);if(d>A*2.2)return d-A*1.3;const k=mask?mask(x,y,z):1;return(d-A*k*bill(x*F,y*F,z*F)-A*.26*k*bill(x*F*2.7+5,y*F*2.7,z*F*2.7))*.72};
 // colour: r = crease (0) to top of a bump (1), g = height noise
 const col=(x,y,z)=>{const a=bill(x*F,y*F,z*F),b=bill(x*F*2.7+5,y*F*2.7,z*F*2.7);return[cl(a*.72+b*.36-.05),b,1,1]};return[g,col]};
const head=(x,y,z)=>{const ax=abs(x);let d=ell(x,y-1.75,z+.2,3.7,2.6,2.2);d=U(d,ell(ax-2.45,y+.10,z-.35,1.75,1.45,1.55),.8);
 for(const[a,b,c,r]of[[0,4.1,-.1,1.35],[1.5,3.75,.1,1.15],[2.9,2.75,.0,1.15],[3.75,1.2,-.3,1.10]])d=U(d,sph(ax-a,y-b,z-c,r),.5);
 d=U(d,chain(ax,y,z,[[2.15,4.0,-.2,.95],[2.75,5.15,-.35,.66],[3.35,6.25,-.5,.10]],.4),.4);
 d=U(d,ell(x,y-.20,z-2.25,.95,.68,.75),.35);
 d=S(d,ell(ax-1.42,y-1.22,z-2.35,1.02,.74,.95),.30);
 d=U(d,cap(ax,y,z,.45,1.62,2.15,2.35,2.45,1.55,.46,.62),.22);
 return S(d,max(ell(x,y+1.75,z-1.9,2.15,1.12,2.0),-(z-.1)),.35)};
{const[g,c]=puff(head,.62,.66,(x,y,z)=>1-.80*max(Math.exp(-pow(hypot(abs(x)-1.42,y-1.22)/1.15,2)),Math.exp(-pow(hypot(x,(y+1.6)*1.4)/1.9,2)),.8*Math.exp(-pow(hypot(x,y-.2)/1.1,2)))*ss(-.2,1.3,z));part("sHead",.060,[-6.2,-3.2,-3.6],[6.2,7.2,4.0],g,c)}
{const jaw=(x,y,z)=>{const ax=abs(x);let d=ell(x,y+.55,z-.55,2.75,1.15,1.75);d=U(d,ell(ax-2.3,y-.25,z-.05,1.2,1.0,1.3),.5);for(const[a,b,c,r]of[[0,-1.5,1.3,.95],[1.2,-1.45,1.0,.80],[2.2,-1.05,.6,.80]])d=U(d,sph(ax-a,y-b,z-c,r),.35);d=U(d,chain(x,y,z,[[0,-1.9,1.4,.75],[.15,-2.8,1.5,.45],[.35,-3.6,1.35,.06]],.3),.3);return S(d,ell(x,y-.42,z-1.0,2.05,.95,1.75),.3)};const[g,c]=puff(jaw,.46,.78,(x,y,z)=>1-.7*ss(-.9,.1,y)*ss(.3,1.4,z));part("sJaw",.055,[-4.4,-4.4,-2.2],[4.4,2.0,3.6],g,c)}
{const L=Array.from({length:17},(_,i)=>[(i-8)*.95,.7*sin(i*2.1)+(i%2?.9:0)-.5,.9*sin(i*4.3),1.25+.5*H(i,1,1,4)]);const[g,c]=puff((x,y,z)=>{let d=9;for(const[a,b,e,r]of L){const q=sph(x-a,y-b,z-e,r);d=d>8?q:U(d,q,.5)}return d},.72,.60);part("sBank",.090,[-11.4,-4.2,-4.0],[11.4,4.6,4.0],g,c)}
{const hand=(x,y,z)=>{let d=ell(x,y+.1,z,1.75,1.15,1.05);[[-1.35,1.5,.42],[-.45,1.85,.48],[.48,1.8,.47],[1.32,1.4,.40]].forEach(([a,l,r])=>{d=U(d,chain(x,y,z,[[a,-.5,.2,r],[a*1.12,-1.1,.95,r*1.02],[a*1.15,-1.1-l*.55,1.35,r*.95],[a*1.12,-1.1-l,1.05,r*.72]],.15),.14)});return U(d,chain(x,y,z,[[1.4,.4,.3,.5],[2.25,-.2,.8,.46],[2.35,-1.0,1.2,.34]],.15),.25)};const[g,c]=puff(hand,.24,1.25);part("sHand",.045,[-3.0,-4.0,-1.8],[3.6,1.9,2.6],g,c)}
// tiny: a cloud as big as a cat, two ear tufts, stubby paws
{const mini0=(x,y,z)=>{const ax=abs(x);let d=ell(x,y,z,1.42,1.00,1.03);for(const[a,b,c,r]of[[1.10,-.25,.05,.66],[.62,.62,-.05,.64],[0,.80,-.1,.64],[1.45,.18,-.25,.45],[1.28,-.62,-.10,.42],[.55,-.10,-.75,.62]])d=U(d,sph(ax-a,y-b,z-c,r),.18);
 d=U(d,chain(ax,y,z,[[.72,1.05,-.05,.34],[.90,1.52,-.05,.22],[1.05,1.90,-.08,.03]],.15),.16);
 d=S(d,chain(ax,y,z,[[.78,1.12,.24,.10],[.90,1.48,.12,.07],[.98,1.66,.05,.02]],.08),.10);                      // inside of the ears
 for(const[a,b,c,r]of[[-.16,1.40,.10,.20],[.14,1.52,.06,.17],[.02,1.66,.12,.12]])d=U(d,sph(x-a,y-b,z-c,r),.12); // small tuft
 for(const a of[.42,1.02]){d=U(d,ell(ax-a,y+.95,z-.66,.26,.23,.33),.10);for(const t of[-.09,.09])d=S(d,cap(ax-a-t,y+.98,z-.97,0,.10,0,0,-.12,-.04,.022,.022),.05)}return max(d,-1.18-y)};
 const mask=(x,y,z)=>1-.90*ss(.25,.75,z)*(1-ss(.55,1.10,pow(pow(abs(x)/1.0,4)+pow(abs(y-.12)/.72,4),.25)*.85));
 // three sizes of puffs, the smallest makes the edge look like cotton
 const F=1.9,A=.150,g=(x,y,z)=>{const d=mini0(x,y,z);if(d>.36)return d-.22;const k=mask(x,y,z);return(d-A*k*bill(x*F,y*F,z*F)-.062*k*bill(x*F*2.6+5,y*F*2.6,z*F*2.6)-.026*(.35+.65*k)*bill(x*F*6.5+2,y*F*6.5,z*F*6.5))*.70},
 c=(x,y,z)=>{const a=bill(x*F,y*F,z*F),b=bill(x*F*2.6+5,y*F*2.6,z*F*2.6),e=bill(x*F*6.5+2,y*F*6.5,z*F*6.5),ear=Math.exp(-pow(hypot((abs(x)-.90)/.17,(y-1.44)/.34,(z-.15)/.25),2));return[cl(a*.60+b*.34+e*.16-.06),b*.5+e*.5,ear,mask(x,y,z)]};
 part("sMini",.020,[-2.3,-1.4,-1.8],[2.3,2.3,1.8],g,c)}
}
