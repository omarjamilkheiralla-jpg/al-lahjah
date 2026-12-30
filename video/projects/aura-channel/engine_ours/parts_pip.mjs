// shapes of Pip: small girl, two curly hair puffs with bows, striped shirt, coral dress, frog backpack, red dotted boots
import {abs,min,max,sin,cos,hypot,PI,pow,atan2,mix,ss,U,I,ell,box,cap,pn,noise} from "./sdf.mjs";
export default function(P,T){const{part,multi,chain,headS}=T;
const CO=[.80,.115,.095,1],CD=[.52,.055,.055,1],WH=[.80,.78,.72,1],BL=[.045,.17,.42,1],GR=[.10,.40,.07,1],GD=[.045,.23,.04,1],GL=[.46,.62,.20,1],PK=[.86,.20,.33,1],BU=[.92,.56,.08,2],RD=[.66,.020,.028,4],RW=[.80,.76,.72,4],SO=[.76,.72,.64,5],BK=[.012,.012,.014,4];
const bodyP=(x,y,z)=>{const w=mix(1.62,1.72,ss(1.6,4.4,y))+.20*ss(1.0,-.4,y),dp=mix(1.10,1.02,ss(0,4,y))+.10*ss(1.0,-.4,y),p=pow(pow(abs(x)/w,3.4)+pow(abs(z)/dp,3.4),1/3.4);return I((p-1)*mix(dp,w,.35),y-(4.92-.1*x*x),.8)*.85};
const stripe=y=>((y*1.45)%1+1)%1<.5?BL:WH;
multi("pgBody",.032,[-2.4,-.9,-1.8],[2.4,5.7,1.9],(x,y,z)=>{const ax=abs(x),b=max(bodyP(x,y,z),-.6-y),d=b-.10,L=[[b,y<1.1?WH:stripe(y+.10*z)]];
 L.push([hypot(pn(x,z,2.5)-1.14,y-4.98)-.17,WH]);
 // dress: waist, bib with heart pocket, straps, buttons
 L.push([max(d-.02-.018*sin(x*5+y*2),max(y-1.55,.95-y))-.02,CO]);const bib=max(ax-1.02+.10*(y-2.6),max(1.2-y,y-3.75));
 if(z>0){L.push([max(abs(d)-.05,bib)-.04,CO],[hypot(max(abs(d-.06)-.01,0),abs(bib+.07))-.022,CD]);
  const X=ax*1.55,Y=(y-2.55)*1.55,ht=hypot(X,Y-.62*pow(X,.62)*.95)-.62;L.push([max(ht*.5,abs(d-.09)-.04)-.02,[.95,.62,.12,1]]);
  L.push([ell(ax-.80,y-3.62,d-.12,.15,.15,.08),BU]);L.push([max(max(abs(ax-.80)-.20,abs(d-.02)-.05),3.45-y)-.02,CO])}else L.push([max(max(abs(ax-.80)-.20,abs(d-.02)-.05),1.4-y)-.02,CO]);
 L.push([max(abs(d-.02)-.07,abs(y-1.30)-.13)-.03,CD]);
 // green straps of the backpack
 L.push([max(max(abs(ax-1.34)-.17,abs(d-.12)-.07),max(1.75-y,-1.2-z))-.03,GD]);
 return L});
multi("pgUpper",.034,[-1.3,-2.8,-1.4],[1.8,1.3,1.4],(x,y,z)=>[[U(ell(x-.05,y+.30,z,.98,1.05,.98),ell(x-.34,y+1.5,z,.80,1.0,.82),.5)-.03*sin(y*4+z*2),stripe(y*1.0+.35)]]);
multi("pgFore",.03,[-1.2,-2.5,-1.2],[1.2,1.0,1.2],(x,y,z)=>{const r=hypot(x+.04,z);return[[U(ell(x,y+.05,z,.74,.76,.76),cap(x,y,z,0,-.4,0,-.05,-1.35,0,.70,.60),.3)-.02*sin(y*6),stripe(y+.05)],[max(abs(r-.58)-.14,abs(y+1.50)-.20)-.05,WH]]});
multi("pgBoot",.038,[-1.6,-1.5,-1.9],[1.6,1.7,2.6],(x,y,z)=>{let d=ell(x,y+.62,z-.70,.98,.82,1.36);d=U(d,cap(x,y,z,0,-.5,-.1,0,.8,-.10,.94,.98),.45);d=max(max(d,-y-1.02),y-1.05);const a=atan2(x,z+.1)*1.9,v=y*1.75+(Math.round(a)%2?.5:0),dt=hypot(a-Math.round(a),(v-Math.round(v)))-.23;const sole=min(max(ell(x,(y+1.05)*.55,z-.64,1.06,.5,1.52),y+.84),max(hypot(x,z+.1)-1.05,y+.84));return[[d,dt<0&&y>-.75?RW:RD],[hypot(hypot(x,z+.1)-1.0,(y-1.0)*.8)-.12,RW],[max(sole,-y-1.24)-.02,SO],[hypot(max(abs(y-1.12)-.16,0),hypot(x,z+1.15)>.2?max(abs(x)-.10,abs(z+1.14)-.05):0)-.05,RW]]});
// hair close to the head with a soft side fringe
part("pgHair",.026,[-1.8,-.3,-1.8],[1.8,3.2,1.8],(x,y,z)=>{const g=.030*pow(abs(sin((atan2(x,-z)*7)+y*1.2)),.7);let d=headS(x,(y-1.35)/1.02+1.35,z+.02,1.36,1.46,.62)-g;const line=mix(.72+.10*x*x,2.05,ss(-.35,.62,z));d=I(d,(line-y)*.8,.30);const part_=.05*Math.exp(-pow(x/.07,2))*ss(2.3,2.6,y);d+=part_;
 const F=[[-.15,2.62,-.95,1.92,.27],[-.05,2.66,-.52,2.02,.26],[.25,2.66,-.02,1.98,.24],[.35,2.64,.52,2.00,.26],[.45,2.60,.98,1.90,.26]];for(const[a,b,c,e,r]of F){const q=chain(x,y,z,[[a,b,1.02,r],[(a+c)/2,(b+e)/2+.10,1.30-.10*c*c,r],[c,e,1.30-.14*c*c,.05]],.12);d=U(d,q,.09)}
 for(const s of[-1,1]){const q=chain(x*s,y,z,[[1.14,2.2,.62,.20],[1.27,1.55,.70,.17],[1.24,.95,.78,.12],[1.10,.70,.86,.03]],.1);d=U(d,q,.08)}
 return max(d,-headS(x,y,z,1.17))});
// curly puff: base at the origin, hangs to -y (the Swing turns it up)
part("pgPuff",.032,[-1.4,-2.4,-1.4],[1.4,.3,1.4],(x,y,z)=>{const Y=y+1.10,l=hypot(x,Y,z)||1e-6,nx=x/l,ny=Y/l,nz=z/l;let b=9;for(let i=0;i<46;i++){const h=1-2*(i+.5)/46,r=Math.sqrt(1-h*h),a=i*2.39996;const q=hypot(x-r*cos(a)*.80,Y-h*.80,z-r*sin(a)*.80);const c=q-.27-.03*sin(i*3.7);const sw=.028*sin(q*34+i);b=b>8?c+sw:U(b,c+sw,.07)}return min(b,l-.86)});
multi("pgBow",.022,[-1.0,-.6,-.5],[1.0,.7,.5],(x,y,z)=>{const ax=abs(x),lo=max(ell(ax-.44,y-.04,z,.42,.34+.0*ax,.20),.0-ax),pin=.10*Math.exp(-pow((y-.04)/.05,2))*ss(.75,.2,ax);return[[lo+pin*.6,PK],[ell(x,y-.02,z-.06,.17,.19,.20),[.60,.07,.17,1]],[max(chain(ax,y,z,[[.06,-.05,0,.10],[.30,-.45,.02,.15]],.05),abs(z)-.07),PK]]});
// frog backpack, origin on her back, looks to -z
multi("pgFrog",.036,[-2.3,-2.5,-2.3],[2.3,2.9,.6],(x,y,z)=>{const ax=abs(x);let b=ell(x,y+.10,z+.78,1.82,1.92,1.02);b=U(b,ell(ax-.84,y-1.62,z+.72,.70,.70,.66),.3);const f=b-.012*sin(x*9)*sin(y*8);const L=[[f,GR]];
 L.push([max(max(b-.05,hypot(x/1.18,(y+.85)/.86)*1-1),z+.9),GL]);
 L.push([hypot(max(abs(b-.02)-.01,0),y-.30-.16*x*x+(ax>1.18?9:0),0)-(z<-.6?.055:-9),GD]);
 L.push([z<-.6?ell(ax-1.22,y-.62,b-.02,.24,.17,.06):9,PK],[z<-.8?ell(ax-.16,y-.86,b-.02,.05,.07,.05):9,GD]);
 // zip and front pocket
 L.push([max(abs(pn((x)/1.02,(y+.95)/.62,2.6)-1)*.6-.035,abs(b-.07)-.03)+(z>-.9?9:0)-.01,GD]);
 L.push([hypot(hypot(x,y-2.05)-.24,z+.30)-.075,GD]);
 return L});
multi("pgFrogLeg",.028,[-.6,-2.0,-.8],[.6,.3,.5],(x,y,z)=>[[U(chain(x,y,z,[[0,0,0,.20],[.05,-.65,-.05,.17],[0,-1.25,0,.16]],.05),min(ell(x,y+1.45,z+.16,.30,.15,.36),min(ell(x-.22,y+1.47,z+.42,.13,.11,.17),ell(x+.22,y+1.47,z+.42,.13,.11,.17))),.1),GR]]);
}
