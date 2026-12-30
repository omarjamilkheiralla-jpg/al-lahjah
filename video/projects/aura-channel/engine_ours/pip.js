// PIP: small and brave, frog backpack. Shapes: parts_pip.mjs. In a film: const PP=X.own("pip",pip()). H.frog({look:[x,y],lid 0-1}) moves the frog's eyes
import{THREE,V3,mat,M,grp}from"./gl.js";import{nz}from"./rig.js";import{Drape,Swing}from"./nphys.js";import{body,ring,toy,legCaps}from"./cast.js";
const{sin,cos,PI,abs,max,hypot}=Math;
export function pip(){const skin=[.36,.165,.085],H=body({},{skin,sx:2.10,up:"pgUpper",fo:"pgFore",hs:.98,pants:[.62,.57,.50],boot:"pgBoot",ls:.78});H.name="pip";H.root.scale.setScalar(.64);H.head.scale.setScalar(1.30);
 M("pgBody",toy(),null,H.torso);H.face=mat(2,{vc:1,cA:skin,kA:1,kB:3,uF:[0,1,0,0],uE:[0,.6,1,0]});M("head",H.face,null,H.head);const hm=mat(3,{vc:1,cA:[.050,.026,.018],kA:1});M("pgHair",hm,null,H.head);
 M(new THREE.SphereGeometry(.10,18,14),mat(9,{cA:[.42,.17,.095],kA:.5,kB:.4}),[0,.98,1.21],H.head,{s:[1.15,.85,.7]});
 for(const s of[-1,1]){const g=grp([s*.86,2.52,-.12],H.head);M("pgPuff",hm,[0,0,0],g,{s:.92});H.soft.push(new Swing(g,{rest:[s*.66,.75,-.08],f:3.4,z:.17,grav:0,L:1.6,k:.5,wind:.12}));M("pgBow",toy(),[s*.98,2.62,.52],H.head,{s:.80,r:[-.25,s*.35,-s*.55]})}
 // pleated skirt, open side hidden behind the backpack
 const R=ring(1.86,1.28,3.2,.03,29,1.08).map(p=>[-p[0],p[1],-p[2]]);for(const k of[1,2])R.push([R[k][0]*1.03,1.08,R[k][2]*1.05-.03]);const out=R.map(p=>{const l=hypot(p[0],p[2]*1.3);return[p[0]/l,0,p[2]*1.3/l]});H.skirt=new Drape({anchor:H.torso,top:R,out,len:3.85,flare:.40,nv:9,g:60,drag:1.1,sg:-1,th:.09,caps:()=>[...legCaps(H,.86),[H.hips,[-1,-.3,0],H.hips,[1,-.3,0],1.22]],
  m:mat(21,{vc:1,code:`{if(dot(s.n,V)<0.)s.n=-s.n;bool in_=vC.z>.5;vec2 q=vC.xy;float n=fbm(o*1.8+3.),pl=abs(fract(q.x*22.)-.5)*2.,h=(1.-q.y)*3.85;vec3 c=vec3(.80,.115,.095)*(.55+.45*smoothstep(.0,.55,pl))*(.80+.4*n)*(.93+.14*vn(o*55.));c=mix(c,vec3(.80,.77,.70)*(.8+.3*n),smoothstep(.02,.0,abs(h-.34)-.07));s.a=in_?c*.5:c;s.r=.92;s.w=.35;s.sh=.4;on=bumpO(on,GRAD(rough3,o*1.4,.05),.05);}`})});H.soft.push(H.skirt);
 // frog: eyes that look around, legs that dangle
 H.fg=grp([0,2.55,-1.02],H.torso);M("pgFrog",toy(),null,H.fg);const wm=mat(9,{cA:[.86,.85,.80],kA:.18}),bm=mat(9,{cA:[.008,.008,.010],kA:.10}),gm=mat(10,{cA:[1.6,1.6,1.7],kA:1}),lm=mat(9,{cA:[.075,.31,.055],kA:.85});
 H.fe=[-1,1].map(s=>{const g=grp([s*.84,1.72,-1.06],H.fg);M(new THREE.SphereGeometry(.50,32,24),wm,null,g);const p=grp(null,g);M(new THREE.SphereGeometry(.27,24,18),bm,[0,0,-.30],p,{s:[1,1.1,.9]});M(new THREE.SphereGeometry(.075,12,10),gm,[-.09,.12,-.525],p);const l=M(new THREE.SphereGeometry(.545,32,16,0,PI*2,0,PI*.5),lm,null,g);return{p,l,s}});
 H.frog=(o={})=>H.fe.forEach(({p,l,s})=>{p.rotation.set((o.look?.[1]??0)*.6,-(o.look?.[0]??0)*.6,0);l.rotation.set(-(.10+1.35*(o.lid??.12))+.08,0,s*(o.sad??0)*.5)});H.frog();
 for(const s of[-1,1])for(const[y,k]of[[-.35,.85],[-1.62,1]]){const g=grp([s*(y<-1?.95:1.62),y,-1.05],H.fg);M("pgFrogLeg",toy(),null,g,{s:k});H.soft.push(new Swing(g,{rest:[s*(y<-1?.10:.35),-1,-.18],f:1.6,z:.15,grav:.7,L:1.2,wind:.3,lim:d=>{if(d.z>-.08)d.z=-.08}}))}
 // both hands on the straps of the backpack (o.k0 / o.k1 = false lets a hand hang)
 H.strap=(i,y=2.75)=>{H.arm[i].ik([1.98,y-.45,1.86],{pole:[1,-.45,-.4],f:[-.34,.90,-.10],p:[-.35,-.25,-1]});H.arm[i].setHand("fist");H.arm[i].hand.scale.setScalar(.92)};
 H.idle=(ts,o={})=>{H.stand(ts,o.k??1,o);H.headPose((o.hx??-.08)+.02*sin(ts*1.9),(o.hy??0)+.04*nz(ts*.6,5),(o.hz??0)+.03*nz(ts*.5,6));for(const i of[0,1])if(o["k"+i]!==false)H.strap(i,2.75+.04*sin(ts*1.9));else{H.arm[i].ik([2.7,.5,.5],{pole:[1,.1,-.8],f:[-.08,-1,.1],p:[-1,0,.1]});H.arm[i].setHand("relax")}};
 // own dark eyebrows (the drawn ones are moved away)
 const ex=H.expr,bg=new THREE.CapsuleGeometry(.030,.30,6,12).rotateZ(PI/2);H.brow=[-1,1].map(s=>M(bg,mat(9,{cA:[.035,.016,.011],kA:.8}),[s*.42,1.70,1.20],H.head));H.expr=(o={})=>{ex({...o,brow:9,slant:0});H.brow.forEach((b,i)=>{const s=i?1:-1;b.position.set(s*.42+(o.look??0)*.05,1.72+(o.brow??0),1.20);b.rotation.set(0,s*.10,s*((o.slant??0)*2.2-.10))})};
 H.idle(0);H.expr({eye:1,smile:.8,brow:0});return H}
