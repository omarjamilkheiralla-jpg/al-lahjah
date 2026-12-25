import * as THREE from "three";

/** Ocean + sky for the raft film. One wave function shared by the CPU (raft, props) and the GPU (surface), one sky function shared by the dome and the water reflection. */
export type Wave = { a: number; k: number; amp: number; ph: number; q?: number }; // a = direction (radians), k = 2pi / wavelength
export type Env = {
  sun: [number, number, number]; sunCol: string; sunI: number; disc: number; moon?: boolean;
  zen: string; hor: string; glow: string; fall: number;
  cloud: number; cloudLit: string; cloudSh: string; cloudSharp?: number; stars: number;
  deep: string; scat: string; foamCol: string; foam: number; rough: number;
  waves: Wave[]; ripple: number; fog: number; fogCol?: string;
  hemiSky: string; hemiGnd: string; hemiI: number; rim: string; rimI: number; exposure: number; under?: boolean; bolt?: number;
};
const L = (len: number) => (Math.PI * 2) / len;
export const swell = (s: number, wind = 0.4): Wave[] => [
  { a: wind, k: L(41), amp: 0.62 * s, ph: 0.3 }, { a: wind + 0.42, k: L(27), amp: 0.36 * s, ph: 1.9 }, { a: wind - 0.5, k: L(17), amp: 0.2 * s, ph: 4.1 }, { a: wind + 0.85, k: L(11), amp: 0.125 * s, ph: 2.2 },
  { a: wind - 0.9, k: L(7.1), amp: 0.075 * s, ph: 5.2 }, { a: wind + 0.2, k: L(4.7), amp: 0.05 * s, ph: 0.9 }, { a: wind - 0.3, k: L(3.1), amp: 0.03 * s, ph: 3.3 }, { a: wind + 1.3, k: L(2.1), amp: 0.018 * s, ph: 1.1 },
];
const NW = 8, LONG = 5;
const om = (k: number) => Math.sqrt(9.81 * k);
/** surface height and tilt at a point, long waves only (the short ones are faded out around the raft) */
export const surfAt = (W: Wave[], x: number, z: number, t: number) => {
  let px = x, pz = z; let y = 0;
  for (let it = 0; it < 4; it++) { let dx = 0, dz = 0; y = 0; for (let i = 0; i < LONG; i++) { const w = W[i]; const f = w.k * (Math.cos(w.a) * px + Math.sin(w.a) * pz) - om(w.k) * t + w.ph; const q = (w.q ?? 0.75) * w.amp; dx += Math.cos(w.a) * q * Math.cos(f); dz += Math.sin(w.a) * q * Math.cos(f); y += w.amp * Math.sin(f); } px = x - dx; pz = z - dz; }
  return y;
};
export const floatAt = (W: Wave[], x: number, z: number, t: number, r = 1.3) => {
  const e = surfAt(W, x + r, z, t), w = surfAt(W, x - r, z, t), n = surfAt(W, x, z - r, t), s = surfAt(W, x, z + r, t);
  const nrm = new THREE.Vector3(-(e - w) / (2 * r), 1, -(s - n) / (2 * r)).normalize();
  return { y: (e + w + n + s) / 4, q: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), nrm) };
};

const NOISE = /* glsl */`
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float h31(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*f*(f*(f*6.-15.)+10.); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p,int o){ float a=.5,s=0.; mat2 m=mat2(1.6,1.2,-1.2,1.6); for(int i=0;i<7;i++){ if(i>=o)break; s+=a*vn(p); p=m*p+7.1; a*=.5; } return s; }
`;
const SKY = /* glsl */`
uniform vec3 uSun,uSunCol,uZen,uHor,uGlow,uCLit,uCSh; uniform float uFall,uDisc,uCloud,uCSharp,uStars,uT,uMoon,uBolt;
vec3 skyBase(vec3 d){ float h=clamp(d.y,0.,1.); float t=pow(max(1.-h,1e-4),uFall); vec3 c=mix(uZen,uHor,t); float s=max(dot(d,uSun),1e-4); c+=uGlow*(pow(s,4.)*.35*t+pow(s,24.)*.5+pow(s,180.)*.9); return c; }
float cden(vec2 p,int o){ vec2 q=vec2(fbm(p*.6+3.,3),fbm(p*.6-5.,3)); return fbm(p+q*1.1+vec2(uT*.006,0.),o); }
vec4 clouds(vec3 d,int o){ if(uCloud<=0.||d.y<=.004) return vec4(0.); vec2 p=d.xz/(d.y+.10)*.95; float n=cden(p,o); float c0=1.-uCloud; float a=smoothstep(c0,c0+uCSharp,n);
  vec2 sd=normalize(uSun.xz+1e-4)*.16; float n2=cden(p+sd,max(o-2,2)); float lit=clamp(.5+(n-n2)*3.4,0.,1.); float thick=smoothstep(c0,c0+.42,n);
  float s=max(dot(d,uSun),1e-4); vec3 col=mix(uCSh,uCLit,lit*(1.-thick*.55)); col+=uGlow*pow(s,10.)*.7*(1.-thick*.7); col+=vec3(.75,.8,1.)*uBolt*pow(max(dot(d,normalize(vec3(.12,.25,-1.))),0.),9.)*(1.-thick*.4);
  float fade=smoothstep(.0,.10,d.y); return vec4(mix(skyBase(d),col,.35+.65*fade),a*mix(.75,1.,fade)); }
vec3 starry(vec3 d){ vec3 c=vec3(0.); if(uStars<=0.) return c; float band=exp(-9.*dot(d,normalize(vec3(.55,.38,.42)))*dot(d,normalize(vec3(.55,.38,.42))));
  for(int l=0;l<3;l++){ float s=l==0?70.:l==1?130.:230.; vec3 p=d*s; vec3 i=floor(p); vec3 f=fract(p)-.5; float r=h31(i+float(l)*17.); float th=l==0?.9945:l==1?.988-.02*band:.978-.07*band; if(r>th){ vec3 o=(vec3(h31(i+1.),h31(i+2.),h31(i+3.))-.5)*.5; float dd=length(f-o); float tw=.75+.25*sin(uT*3.+r*900.); float b=smoothstep(l==0?.20:.23,0.,dd)*tw*(l==0?2.6:l==1?1.1:.6); c+=mix(vec3(.72,.82,1.),vec3(1.,.86,.7),h31(i+9.))*b; } }
  float n=fbm(vec2(atan(d.z,d.x)*4.,d.y*7.),6); float n2=fbm(vec2(atan(d.z,d.x)*9.+4.,d.y*15.),5); c+=band*(vec3(.16,.2,.42)*n*1.1+vec3(.42,.3,.44)*pow(n*n2*2.2,2.)*.8);
  return c*uStars*smoothstep(.0,.22,d.y); }
vec3 discCol(vec3 d){ float s=dot(d,uSun); float ang=acos(clamp(s,-1.,1.)); if(uDisc<=0.) return vec3(0.);
  if(uMoon>.5){ float m=smoothstep(uDisc,uDisc*.965,ang); vec3 r=normalize(cross(uSun,vec3(0,1,0))); vec3 u=cross(r,uSun); vec2 q=vec2(dot(d,r),dot(d,u))/uDisc; float mar=smoothstep(.42,.66,fbm(q*2.3+4.,5)); float cr=fbm(q*9.+1.,4); float limb=sqrt(max(0.,1.-dot(q,q))); return uSunCol*m*(1.05-.55*mar+.30*(cr-.5))*(.55+.45*limb)*.92; }
  return uSunCol*(smoothstep(uDisc,uDisc*.86,ang)*6.); }
`;
const num = (v: number) => new THREE.Uniform(v); const col = (c = "#000") => new THREE.Uniform(new THREE.Color(c)); const v3 = () => new THREE.Uniform(new THREE.Vector3());

export class Sea {
  g = new THREE.Group(); sky: THREE.Mesh; water: THREE.Mesh; skyMat: THREE.ShaderMaterial; seaMat: THREE.ShaderMaterial; env!: Env;
  constructor() {
    const S: Record<string, THREE.IUniform> = { uSun: v3(), uSunCol: col(), uZen: col(), uHor: col(), uGlow: col(), uCLit: col(), uCSh: col(), uFall: num(3), uDisc: num(0), uCloud: num(0), uCSharp: num(0.25), uStars: num(0), uT: num(0), uMoon: num(0), uBolt: num(0) };
    this.skyMat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: S,
      vertexShader: `varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position=p.xyww; }`,
      fragmentShader: `varying vec3 vD; ${NOISE}${SKY} void main(){ vec3 d=normalize(vD); d.y=max(d.y,-.02); vec3 c=skyBase(d)+starry(d); vec4 k=clouds(d,7); c+=discCol(d)*(1.-k.a*.96); c=mix(c,k.rgb,k.a); gl_FragColor=vec4(c,1.); }` });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(10, 48, 32), this.skyMat); this.sky.frustumCulled = false; this.sky.renderOrder = -100;
    // polar grid: dense around the raft, stretching to the horizon
    const radii = [0]; let r = 0; while (r < 3800) { r += Math.max(0.11, r * 0.021); radii.push(r); } const SEG = 440; const pos: number[] = [], idx: number[] = [];
    radii.forEach((R, i) => { for (let j = 0; j < SEG; j++) { const a = ((j + (i % 2) * 0.5) / SEG) * Math.PI * 2; pos.push(Math.cos(a) * R, 0, Math.sin(a) * R); } });
    for (let i = 0; i < radii.length - 1; i++) for (let j = 0; j < SEG; j++) { const a = i * SEG + j, b = i * SEG + ((j + 1) % SEG), c = a + SEG, d = b + SEG; idx.push(a, b, c, b, d, c); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx);
    this.seaMat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...S, uW: { value: Array.from({ length: NW }, () => new THREE.Vector4()) }, uP: { value: new Float32Array(NW * 2) }, uDeep: col(), uScat: col(), uFoamC: col(), uFoam: num(1), uRough: num(0.1), uRip: num(1), uFog: num(0.002), uFogC: col(), uRaft: { value: new THREE.Vector4(0, 0, 0, 0) }, uBoat: { value: new THREE.Vector4() }, uFire: { value: new THREE.Vector3() }, uFireC: col(), uUnder: num(0), uC: { value: new THREE.Vector2() }, uSunI: num(1) },
      vertexShader: `uniform vec4 uW[${NW}]; uniform float uP[${NW * 2}]; uniform float uT; uniform vec4 uRaft; uniform vec2 uC; varying vec3 vP; varying vec3 vN; varying float vJ; varying float vH;
        void main(){ vec3 g=position+vec3(uC.x,0.,uC.y); vec3 p=g; vec3 n=vec3(0.,1.,0.); float J=0.; float dc=length(position.xz); float rd=length(g.xz-uRaft.xy); float near=uRaft.w>0.?smoothstep(uRaft.w*.9,uRaft.w*2.6,rd):1.;
          for(int i=0;i<${NW};i++){ vec4 w=uW[i]; float A=w.w; float k=w.z; float lam=6.2832/k; if(i>=${LONG}) A*=near; A*=1.-smoothstep(lam*14.,lam*60.,dc)*.9; float f=k*dot(w.xy,g.xz)-uP[i*2]*uT+uP[i*2+1]; float q=uP[0]*0.+.75; float c=cos(f),s=sin(f); p.xz+=w.xy*q*A*c; p.y+=A*s; n.xz-=w.xy*k*A*c; n.y-=q*k*A*s; J+=q*k*A*s; }
          vP=p; vN=n; vJ=J; vH=p.y; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
      fragmentShader: `varying vec3 vP; varying vec3 vN; varying float vJ; varying float vH; uniform vec3 uDeep,uScat,uFoamC,uFogC,uFire,uFireC; uniform float uFoam,uRough,uRip,uFog,uUnder,uSunI; uniform vec4 uRaft,uBoat; ${NOISE}${SKY}
        vec2 rip(vec2 p){ float e=.07; float a=fbm(p,4); return vec2(fbm(p+vec2(e,0.),4)-a,fbm(p+vec2(0.,e),4)-a)/e; }
        void main(){ gl_FragDepth=gl_FragCoord.z; if(uBoat.w>0.){ vec2 q=vP.xz-uBoat.xy; float a=cos(uBoat.z),b=sin(uBoat.z); q=vec2(a*q.x-b*q.y,b*q.x+a*q.y); float hu=q.y/6.2+.5; if(q.y>-2.3&&q.y<1.0&&abs(q.x)<.94*pow(max(sin(3.14159*min(1.,.13+.867*hu)),.0001),.62)) gl_FragDepth=.99999; } vec3 V=cameraPosition-vP; float dist=length(V); V/=dist; vec3 N=normalize(vN);
          float fd=1./(1.+dist*.028); vec2 r1=rip(vP.xz*.9+vec2(uT*.35,uT*.2)), r2=rip(vP.xz*2.7-vec2(uT*.5,-uT*.3)); vec2 rr=(r1*.26+r2*.16*fd)*uRip*mix(.35,1.,fd); N=normalize(N+vec3(-rr.x,0.,-rr.y));
          vec3 c;
          if(!gl_FrontFacing==false && uUnder>.5 || uUnder>.5){ // seen from below: Snell window
            vec3 Nd=-N; vec3 I=-V; vec3 R=refract(I,-N,1.33); float w=0.; vec3 sk=vec3(0.); if(dot(R,R)>.01){ R=normalize(R); sk=skyBase(vec3(R.x,abs(R.y),R.z)); vec4 k=clouds(vec3(R.x,abs(R.y),R.z),4); sk=mix(sk,k.rgb,k.a); sk+=uSunCol*pow(max(dot(vec3(R.x,abs(R.y),R.z),uSun),0.),60.)*2.2; w=1.; }
            float ca=max(dot(I,vec3(0.,1.,0.)),0.); float win=smoothstep(.60,.72,ca+(rr.x+rr.y)*.5); vec3 tir=mix(uDeep*1.2,uScat*.8,pow(ca,1.5)); c=mix(tir,sk*vec3(.55,.92,.95)*.9+uScat*.2,win*w); float ca2=pow(max(1.-abs(vn(vP.xz*1.7+rr*3.+uT*.2)*2.-1.),1e-4),7.); c+=uScat*ca2*.9*(1.-exp(-ca*3.));
            if(uRaft.w>0.){ vec2 q=vP.xz-uRaft.xy; float c1=cos(uRaft.z),s1=sin(uRaft.z); q=vec2(c1*q.x-s1*q.y,s1*q.x+c1*q.y); float bx=max(abs(q.x),abs(q.y))-1.2; c*=mix(.05,1.,smoothstep(-.03,.05,bx)); } c=mix(uFogC,c,exp(-dist*uFog)); gl_FragColor=vec4(c,1.); return; }
          if(dot(N,V)<0.02) N=normalize(N+V*(0.02-dot(N,V)));
          float nv=max(dot(N,V),0.); float F=.02+.98*pow(max(1.-nv,1e-4),5.); F=mix(F,F*.72,smoothstep(40.,500.,dist));
          vec3 R=reflect(-V,N); R.y=abs(R.y); R=normalize(R+vec3(0.,.04,0.)); vec3 sk=skyBase(R); vec4 k=clouds(R,4); sk=mix(sk,k.rgb,k.a*.85); if(uStars>0.) sk+=starry(R)*.25*fd;
          float crest=clamp(vH*.35+.35,0.,1.); vec3 sh=normalize(vec3(uSun.x,0.,uSun.z)+1e-4);
          float sss=pow(max(dot(-V,normalize(sh+vec3(0.,.12,0.))),0.),3.)*crest*uSunI; float wrap=.45+.55*max(dot(N,uSun),0.);
          vec3 body=mix(uDeep,uScat,clamp(.16+crest*.38+.35*(1.-nv)*crest,0.,1.))*wrap+uScat*sss*1.15;
          c=mix(body,sk,F);
          vec3 H=normalize(uSun+V); float nh=max(dot(N,H),0.); float ro=mix(uRough,uRough*2.2,smoothstep(20.,400.,dist)); float a2=ro*ro; float D=a2/(3.14*pow(nh*nh*(a2-1.)+1.,2.)); float sp=min(D*.045,9.)*smoothstep(-.02,.05,uSun.y+.02); c+=uSunCol*sp*uSunI;
          if(uFireC.r>0.){ vec3 fl=uFire-vP; float fl2=length(fl); vec3 fH=normalize(fl/fl2+V); float fn=pow(max(dot(N,fH),0.),70.); c+=uFireC*(fn*9.+.10*max(dot(N,fl/fl2),0.))*(60./(60.+fl2*1.1)); }
          // foam: folds of the surface, torn by noise, with a crisp lit edge
          float tex=fbm(vP.xz*.85+vec2(uT*.12,0.),6); float lace=1.-abs(vn(vP.xz*2.4+tex*3.)*2.-1.); float ff=smoothstep(.30,.95,vJ*uFoam+tex*.62-.18+.12*lace); float edge=smoothstep(.34,.42,ff*(.55+.45*lace)); float soft=ff*.35;
          float rb=0.; if(uRaft.w>0.){ vec2 q=vP.xz-uRaft.xy; float ca=cos(uRaft.z),sa=sin(uRaft.z); q=vec2(ca*q.x-sa*q.y,sa*q.x+ca*q.y); float bx=max(abs(q.x),abs(q.y))-1.28; float wob=.10*sin(uT*1.7+q.x*2.3+q.y*1.9)+.30*(tex-.5); float ring=1.-smoothstep(.02,.34+wob,abs(bx-.05)); float fil=1.-abs(vn(q*5.5+tex*4.+uT*.15)*2.-1.); rb=smoothstep(.62,.98,ring*(.52+.55*fil)+.22*(tex-.45))*.8; c*=mix(.38,1.,smoothstep(-.1,.75,bx)); }
          float fo=clamp(max(edge*.9+soft,rb*.85),0.,1.)*mix(1.,.55,smoothstep(60.,900.,dist)); vec3 fcol=uFoamC*(.72+.34*lace)*(.45+.6*max(dot(N,uSun),0.)*uSunI+.1); c=mix(c,fcol,fo);
          vec3 fd3=normalize(vec3(-V.x,.012,-V.z)); vec3 fogc=skyBase(fd3); c=mix(c,fogc,(1.-exp(-pow(max(dist*uFog,1e-5),1.35)))); gl_FragColor=vec4(c,1.); }` });
    this.water = new THREE.Mesh(geo, this.seaMat); this.water.frustumCulled = false; this.water.renderOrder = -50; this.g.add(this.sky, this.water);
  }
  set(e: Env) {
    this.env = e; const u = this.seaMat.uniforms; u.uSun.value.set(...e.sun).normalize(); (u.uSunCol.value as THREE.Color).set(e.sunCol); u.uDisc.value = e.disc; u.uMoon.value = e.moon ? 1 : 0; u.uSunI.value = Math.min(1.2, e.sunI / 3);
    u.uZen.value.set(e.zen); u.uHor.value.set(e.hor); u.uGlow.value.set(e.glow); u.uFall.value = e.fall; u.uCloud.value = e.cloud; u.uCSharp.value = e.cloudSharp ?? 0.25; u.uCLit.value.set(e.cloudLit); u.uCSh.value.set(e.cloudSh); u.uStars.value = e.stars;
    u.uDeep.value.set(e.deep); u.uScat.value.set(e.scat); u.uFoamC.value.set(e.foamCol); u.uFoam.value = e.foam; u.uRough.value = e.rough; u.uRip.value = e.ripple; u.uFog.value = e.fog; u.uFogC.value.set(e.fogCol ?? e.hor); u.uUnder.value = e.under ? 1 : 0; u.uBolt.value = e.bolt ?? 0;
    for (let i = 0; i < NW; i++) { const w = e.waves[i]; (u.uW.value as THREE.Vector4[])[i].set(Math.cos(w.a), Math.sin(w.a), w.k, w.amp); u.uP.value[i * 2] = om(w.k); u.uP.value[i * 2 + 1] = w.ph; }
  }
  tick(t: number) { this.seaMat.uniforms.uT.value = t; }
}
