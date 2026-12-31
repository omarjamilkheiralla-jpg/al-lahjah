// shapes of the Moon: round body with craters, puffy face, a bent nightcap, slippers
import {abs,min,max,sin,cos,hypot,pow,mix,ss,cl,U,S,ell,sph,cap,noise} from "./sdf.mjs";
const R=2,N=(a,b,c)=>{const l=hypot(a,b,c);return[a/l,b/l,c/l]};
// craters: direction, radius. The face (front, middle) stays free
const C=[[[-.80,.42,.62],.36],[[.93,.05,.52],.30],[[-.95,-.30,.35],.44],[[.62,-.72,.55],.34],[[-.45,-.86,.50],.27],[[.98,.45,-.10],.42],[[-.90,.35,-.35],.52],[[.30,.20,-1],.66],[[-.40,-.30,-.90],.46],[[.75,-.35,-.60],.50],[[.10,.75,-.70],.40],[[0,-.95,-.25],.40],[[.86,.42,.55],.17],[[-.98,.05,.45],.16],[[-.62,-.62,.70],.13],[[.80,-.35,.70],.13],[[.35,-.80,.75],.11]].map(([d,r])=>[N(...d),r]);
// small craters everywhere except on the face
{const h=(i,n)=>{const s=sin(i*127.1+n*311.7)*43758.5453;return s-Math.floor(s)};let k=0;for(let i=0;i<400&&k<74;i++){const u=h(i,1)*2-1,a=h(i,2)*6.2832,q=Math.sqrt(1-u*u),d=[q*cos(a),u,q*sin(a)],r=.050+.085*h(i,3)*h(i,4)*1.6;if(d[2]>.50&&abs(d[0])<.66&&d[1]>-.66&&d[1]<.62)continue;if(C.some(([e,R0])=>{const g=e[0]*d[0]+e[1]*d[1]+e[2]*d[2];return Math.acos(min(1,g))*2<(R0>.2?R0*.92:R0)+r*1.25}))continue;C.push([d,r]);k++}}
const near=(x,y,z)=>{const l=hypot(x,y,z)||1;let h=0,cr=0,rim=0;for(const[d,r]of C){const dot=(x*d[0]+y*d[1]+z*d[2])/l;if(dot<.6)continue;const a=Math.acos(min(1,dot))*R/r;if(a>1.7)continue;const bowl=1-ss(.45,1.0,a);h-=.21*r*bowl;cr=max(cr,1-ss(.55,1.02,a));const e=(a-1.08)/.17,b=Math.exp(-e*e);h+=.085*r*b;rim=max(rim,b)}return[h,cr,rim]};
const moonBody=(x,y,z)=>{const[h]=near(x,y,z),f=ss(.6,1.7,z);const l=.020*(noise(x*2.1+4,y*2.1,z*2.1)-.5)*4*(1-.8*f);let d=hypot(x,y*1.02,z)-R-h-l;const ax=abs(x);
 d=U(d,ell(ax-.80,y+.36,z-1.62,.52,.42,.40),.40);              // cheeks
 d=S(d,ell(ax-.66,y-.30,z-2.02,.52,.40,.30),.22);               // eye hollows
 d=U(d,ell(ax-.66,y+.02,z-1.80,.50,.13,.20),.14);               // bags under the eyes
 d=U(d,cap(ax,y,z,.22,.72,1.86,1.08,.80,1.52,.15,.12),.16);     // brow ridge
 d=U(d,ell(x,y+.10,z-1.98,.27,.24,.30),.16);                    // nose
 d=U(d,ell(x,y+1.28,z-1.42,.50,.34,.36),.35);return d*.85};
export default function(P,T){const{part,multi,chain}=T,body=moonBody;
part("mnBody",.027,[-2.5,-2.4,-2.5],[2.5,2.4,2.7],body,(x,y,z)=>{const[,c,r]=near(x,y,z);const bag=Math.exp(-pow(hypot((abs(x)-.66)/.42,(y+.05)/.13),2))*ss(1.2,1.6,z);return[c,r,noise(x*.9+9,y*.9,z*.9),bag]});
// mouth: a skin that follows the face, the lips are drawn on it (moon.js)
part("mnMouth",.030,[-.85,-1.45,.9],[.85,-.12,2.6],(x,y,z)=>max(body(x,y,z)-.030,max(abs(x)-.74,abs(y+.80)-.58,1.25-z)));
// nightcap: soft roll at the edge, long bent tip (the ball hangs on its own)
const BL=[.055,.095,.36,1],WH=[.80,.78,.72,1],YE=[.95,.62,.10,1];
const PT=[[0,1.30,-.25,1.52],[-.10,2.00,-.36,1.18],[-.42,2.62,-.40,.80],[-1.05,2.95,-.32,.50],[-1.70,2.72,-.16,.30],[-2.02,2.22,-.04,.17]];
const cone=(x,y,z)=>chain(x,y,z,PT,.32);
multi("mnCap",.029,[-2.6,.7,-2.2],[2.1,3.7,1.8],(x,y,z)=>{const w=.034*sin(y*6+x*3)*ss(1.5,2.3,y)+.020*sin(y*13-x*5+z*4)*ss(1.4,1.9,y)+.030*Math.exp(-pow((hypot(x+.95,y-2.62)-.36)/.07,2));let d=max(cone(x,y,z)-w,-(hypot(x,y,z)-1.98));d=max(d,1.18+.18*z-y);
 const cy=1.22+.20*z,rr=hypot(x,z+.10),L=[[d,BL],[hypot(rr-1.60,(y-cy)*.92)-.235-.02*sin(Math.atan2(z,x)*22),WH]];
 for(let i=0;i<13;i++){const a=i*2.4,h=1.62+i*.085,r=1.40-.55*(h-1.3)*.62;const sx=r*cos(a)+.10*(h-1.3),sz=r*sin(a)-.3;const q=hypot(x-sx,y-h,z-sz);if(q<.22){const an=Math.atan2(y-h,(x-sx)*-sin(a)+(z-sz)*cos(a)),k=.105*(1+.38*cos(an*5));L.push([max(abs(d)-.018,hypot(y-h,(x-sx)*-sin(a)+(z-sz)*cos(a))-k),YE])}}
 // a sewn-on patch with stitches
 {const px=x-.42,py=y-1.86,X=px*.97+py*.24,Y=-px*.24+py*.97;if(z>0&&abs(X)<.42&&abs(Y)<.42){L.push([max(abs(d-.012)-.018,max(abs(X)-.23,abs(Y)-.20))-.012,[.62,.13,.20,1]]);for(const[a,o,e]of[[X,Y,.23],[Y,X,.20]])L.push([hypot(max(abs(d-.045)-.004,0),max(abs(abs(a)-e)-.045,0),max(abs(((o*9)%1+1)%1-.5)/9-.010,0),max(abs(o)-(e===.23?.19:.22),0))-.010,WH])}}
 return L});
part("mnBall",.022,[-.55,-.55,-.55],[.55,.55,.55],(x,y,z)=>(sph(x,y,z,.35)-.050*sin(x*24+y*7)*sin(y*25+z*6)*sin(z*24+x*5)-.05*(noise(x*17,y*17,z*17)-.4))*.7,()=>[.80,.78,.72,1]);
multi("mnShoe",.022,[-.8,-.6,-.9],[.8,.8,1.3],(x,y,z)=>{const qa=sin((x+z)*9.5),qb=sin((x-z)*9.5),d=U(ell(x,y,z-.25,.52,.40,.80),ell(x,y-.12,z+.30,.42,.42,.46),.25)-.020*pow(abs(qa*qb),.45)*ss(-.05,.12,y),v=max(U(d,9,.1),-.26-y);const o=S(v,ell(x,y-.52,z+.34,.33,.34,.36),.10);return[[o,[.42,.10,.40,1]],[max(d-.05,abs(y+.30)-.07),[.62,.52,.40,1]],[hypot(hypot(x,(z+.34)*.92)-.36,y-.36)-.09,WH],[ell(x,y-.42,z-.55,.17,.13,.15)-.02*sin(x*40)*sin(z*40),YE]]});
}
