// The sky as physics sees it: catalogue stars, a ray-traced Earth with real scattering, a ray-traced Moon. All in km, camera at the origin, drawn behind the near scene.
import * as THREE from 'three'; import { RNOISE, N3 } from './glsl.js'; import * as Sol from './solar.js';
export const RE = 6371, RM = 1737.4;
const VS = `uniform mat3 uL2W; varying vec3 vR; void main(){ vec4 v=inverse(projectionMatrix)*vec4(position.xy,1.,1.); vR=uL2W*(transpose(mat3(viewMatrix))*(v.xyz/v.w)); gl_Position=vec4(position.xy,1.,1.); }`;
const ATM = /* glsl */`
const float R=6371., TOP=100.; const vec3 BR=vec3(5.802,13.558,33.1)*1e-3, BO=vec3(.65,1.881,.085)*1e-3; const float BMs=3.996e-3, BMe=4.44e-3;
`;
const LUT = ATM + `varying vec2 vC; uniform float uOz,uMie; void main(){ float h=TOP*vC.x*vC.x, r=R+h, mh=-sqrt(max(0.,1.-(R/r)*(R/r))), mu=mh+(1.-mh)*vC.y*vC.y; float b=r*mu, t=-b+sqrt(max(0.,b*b-(h-TOP)*(r+R+TOP))); vec3 od=vec3(0); for(int i=0;i<48;i++){ float s=t*(float(i)+.5)/48.; float hh=max(0.,sqrt(r*r+s*s+2.*b*s)-R); od+=(BR*exp(-hh/8.)+BMe*uMie*exp(-hh/1.2)+BO*uOz*max(0.,1.-abs(hh-25.)/15.))*t/48.; } gl_FragColor=vec4(exp(-od),1.); }`;
const PLANETS = RNOISE + ATM + /* glsl */`
varying vec3 vR; uniform vec3 uSun,uEc,uMc,uLc; uniform mat3 uEr,uMr; uniform float uEh,uTime,uLights,uLightR,uHeal,uAur,uAl,uOz,uMie,uCH,uPix,uSunI,uNear,uCloud,uRed,uMlit; uniform sampler2D tDay,tNight,tCloud,tMoon,tMoonN,tT;
const vec3 MAG=vec3(.05,.985,.165);
vec2 ll(vec3 q){ return vec2(atan(-q.z,q.x)/6.2831853+.5, asin(clamp(q.y,-1.,1.))/3.14159265+.5); }
vec4 tx(sampler2D s,vec2 uv){ vec2 a=dFdx(uv),b=dFdy(uv); a.x-=round(a.x); b.x-=round(b.x); return textureGrad(s,uv,a,b); }
vec2 sph(float b,float r,float Rs){ float d=b*b-(r-Rs)*(r+Rs); if(d<0.) return vec2(1e9,-1e9); d=sqrt(d); return vec2(-b-d,-b+d); }
vec3 Ts(float h,float mu){ h=clamp(h,0.,TOP); float r=R+h, mh=-sqrt(max(0.,1.-(R/r)*(R/r))); vec3 t=texture2D(tT,vec2(sqrt(h/TOP),sqrt(clamp((mu-mh)/(1.-mh),0.,1.)))).rgb; return t*smoothstep(-.0046,.0046,mu-mh); }
float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
float cloudA(vec3 q,vec2 uv,float near){ float a=tx(tCloud,uv).r; vec3 p=q*R; float n=0.; if(near>0.){ n=gn(p*.055)*.5+gn(p*.17+3.)*.3+gn(p*.6+9.)*.2+gn(p*2.1)*.1; } a=smoothstep(.12,.85,a+n*near*.55*(.35+a)); return a; }
vec3 auroraC(vec3 oc,vec3 rd,float t0,float t1,float j){
  vec3 s=vec3(0); float L=(t1-t0)/float(AN); for(int i=0;i<AN;i++){ float t=t0+(float(i)+j)*L; vec3 p=oc+rd*t; float r=length(p),h=r-R; if(h<92.||h>330.) continue; vec3 q=uEr*(p/r); if(dot(p/r,uSun)>.12) continue;
    float ml=abs(asin(dot(q,MAG))), w=gn(q*5.+uTime*.012), w2=gn(q*13.-uTime*.02); float d=ml-uAl-.10*w-.03*w2; float band=exp(-d*d/.006);
    float c=gn(q*vec3(22.,22.,22.)+w2*1.6+uTime*.03), sh=pow(max(0.,1.-abs(c)*3.2),3.); float ry=.45+.55*smoothstep(-.3,.5,gn(vec3(q.x*160.,q.y*12.,q.z*160.)+uTime*.08));
    float low=smoothstep(92.,108.,h)*exp(-max(0.,h-108.)/38.), hi=smoothstep(150.,210.,h)*exp(-max(0.,h-210.)/55.); s+=(vec3(.10,1.,.42)*low*(.12+sh*ry*1.5)+vec3(.55,.12,.75)*smoothstep(90.,100.,h)*smoothstep(118.,100.,h)*sh*.5+vec3(1.,.10,.12)*hi*.30*(.5+.5*ry))*band; }
  return s*L*.0026*uAur; }
vec3 earthSurf(vec3 n,float dist,vec3 rd,out float lum){
  vec3 q=uEr*n; vec2 uv=ll(q); vec3 c=pow(tx(tDay,uv).rgb,vec3(2.2)); float sea=smoothstep(.004,.03,c.b-c.r*1.15); float g=dot(c,vec3(.3,.6,.1)); vec3 dead=vec3(1.18,.94,.72)*g*.9; c=mix(c,mix(dead,c*vec3(.75,.85,.9),sea),(1.-uHeal)*.8); c*=1.+.25*gn(q*900.)*(1.-sea);
  float mu=dot(n,uSun); vec3 T=Ts(0.,mu); vec3 h=normalize(uSun-rd); float sp=sea*(pow(max(0.,dot(n,h)),260.)*1.6+pow(max(0.,dot(n,h)),40.)*.10); vec3 o=T*uSunI*(c*max(0.,mu)*.318*1.5+sp*max(0.,mu)); o+=c*vec3(.25,.42,.8)*.05*uSunI*smoothstep(-.12,.25,mu);
  float nl=uEh>5e4?textureLod(tNight,uv,1.2).r:tx(tNight,uv).r; nl=uEh>5e4?pow(max(0.,nl-.10),1.4)*11.:pow(nl,1.7)*3.2; vec3 cell=floor(q*220.); float id=h33(cell+400.).x; float ang=acos(clamp(dot(q,uLc),-1.,1.)); float on=step(ang+(id-.5)*.12,uLightR)*step(id,uLights); vec3 lamp=mix(vec3(1.,.55,.2),vec3(1.,.82,.55),id); o+=lamp*nl*on*smoothstep(.06,-.12,mu)*.62; lum=nl*on; if(uMlit>0.){ /* full moon on the night side: pale land, dark sea with a dull shine, a glow round the big cities */ float nt=uMlit*smoothstep(.04,-.12,mu); float bl=pow(textureLod(tNight,uv,4.5).r,1.6)+.6*pow(textureLod(tNight,uv,3.).r,1.6); o+=nt*(mix(mix(vec3(dot(c,vec3(.33))),c,.35)*vec3(.40,.60,1.)*.62+vec3(.003,.005,.009),vec3(.0012,.0035,.0085),sea)+vec3(1.,.52,.20)*bl*on*.55); } return o; }
vec3 moonSurf(vec3 n,vec3 rd,vec3 toE){
  vec3 q=uMr*n; vec2 uv=ll(q); float a=pow(tx(tMoon,uv).r,2.1); vec2 e=tx(tMoonN,uv).rg*2.-1.; vec2 d=e/sqrt(max(vec2(.02),1.-e*e))/3.; vec3 ea=normalize(cross(vec3(0,1,0),q)), no=cross(q,ea); vec3 m=normalize(q+(ea*d.x+no*d.y)*1.25); vec3 L=uMr*uSun, Vv=-(uMr*rd);
  float m0=max(0.,dot(m,L)), m1=max(.04,dot(q,Vv)); float ph=dot(L,Vv); float ls=2.*m0/(m0+m1+.02)*(.62+.38*pow(max(0.,ph),3.)); float sh=smoothstep(-.03,.03,dot(q,L)); vec3 c=vec3(1.02,.99,.94)*a; return c*(ls*sh*uSunI*.38+max(0.,dot(m,uMr*toE))*vec3(.35,.55,.9)*.006*uSunI); }
void main(){
  vec3 rd=normalize(vR), col=vec3(0); float vis=1.; float j=ign(gl_FragCoord.xy); vec3 oc=-uEc; float r=R+uEh, b=dot(oc,rd), ad=0.; if(uEh>6e4&&-b>4e4){ ad=-b-3e4; oc+=rd*ad; r=length(oc); b=dot(oc,rd); }
  vec2 g=sph(b,r,R), a=sph(b,r,R+TOP); bool hitE=g.x>0.&&g.x<1e8; float mr=length(uMc), mb=-dot(uMc,rd); vec2 m=sph(mb,mr,1737.4); bool hitM=m.x>0.&&m.x<1e8; if(hitE&&hitM){ if(m.x-ad<g.x) hitE=false; else hitM=false; }
  // sun: true half-degree disc, limb darkened
  float cs=dot(rd,uSun), sa=acos(clamp(cs,-1.,1.)); if(!hitE&&!hitM){ float x=sa/.00465; if(x<1.) col+=vec3(1.,.95,.86)*uSunI*36.*(1.-.6*(1.-sqrt(1.-x*x))); col+=vec3(1.,.9,.75)*uSunI*(.0016/(sa*sa*900.+.0006)*.02); }
  if(hitM){ vec3 p=rd*m.x-uMc; col=moonSurf(normalize(p),rd,normalize(uEc-rd*m.x)); vis=0.; }
  #ifdef EARTH
  if(a.y>0.&&a.x<1e8&&!(hitM&&m.x-ad<a.x)){
    float t0=max(0.,a.x), t1=hitE?g.x:a.y; bool ins=a.x<=0.; vec2 cl=sph(b,r,R+uCH); float near=smoothstep(900.,60.,uEh); 
    float ca=0.; vec3 cc=vec3(0); float tc=0.; bool above=uEh>uCH; if(cl.y>0.&&cl.x<1e8){ tc=above?cl.x:cl.y; if(above||!hitE){ vec3 n=normalize(oc+rd*tc), q=uEr*n; vec2 uv=ll(q); ca=cloudA(q,uv,near); float mu=dot(n,uSun);
        vec3 east=normalize(uSun-n*mu+1e-5); float c2=cloudA(uEr*normalize(n+east*.0016),ll(uEr*normalize(n+east*.0016)),near); float sh=clamp(1.-(c2-ca)*-1.2-ca*.10,.45,1.25); sh=clamp(1.+(ca-c2)*1.5,.5,1.4);
        cc=Ts(uCH,mu)*uSunI*(.05+max(0.,mu)*.40+.03*smoothstep(-.1,.1,mu))*sh; if(!above) cc*=mix(1.,.35,ca); cc*=mix(vec3(1.,.86,.70),vec3(1.),.35+.65*uHeal); cc+=vec3(.05,.09,.14)*.02+uMlit*vec3(.055,.075,.115)*smoothstep(.04,-.12,mu)*sh; ca*=uCloud*smoothstep(0.,.02+.06*(1.-near),abs(dot(n,rd))); } }
    if(hitE){ vec3 n=normalize(oc+rd*g.x); float l; vec3 s=earthSurf(n,g.x,rd,l); col=mix(s,cc+s*.25*step(.05,l),ca); vis=0.; } else if(!hitM||!above){ col=mix(col,cc,ca); vis*=1.-ca; }
    float t1c=ca>0.&&!above?mix(t1,min(t1,tc),ca):t1; t1=t1c;
    vec3 T=vec3(1), S=vec3(0); float len=t1-t0; float mu=dot(rd,uSun); float pR=.0597*(1.+mu*mu), gg=.76; float pM=.1194*(1.-gg*gg)*(1.+mu*mu)/((2.+gg*gg)*pow(1.+gg*gg-2.*gg*mu,1.5));
    for(int i=0;i<SN;i++){ float x=(float(i)+j)/float(SN), s, ds; if(ins){ s=x*x*len; ds=2.*x*len/float(SN); } else { s=x*len; ds=len/float(SN); } vec3 p=oc+rd*(t0+s); float rr=length(p), h=max(0.,rr-R); float dR=exp(-h/8.), dM=exp(-h/1.2)*uMie, dO=max(0.,1.-abs(h-25.)/15.)*uOz; vec3 ex=(BR*dR+BMe*dM+BO*dO)*ds; vec3 st=exp(-ex*.5); T*=st;
      float ms=dot(p,uSun)/rr; vec3 L=Ts(h,ms); S+=T*(L*(BR*dR*pR+BMs*dM*pM)+BR*dR*.018*smoothstep(-.16,.12,ms)*vec3(.7,.9,1.)+BR*dR*2.2e-6)*ds; T*=st; }
    if(uRed>0.){ // evening: a little more red round the Sun, and thin high cloud that catches it
      vec3 n0=normalize(oc), sx=normalize(uSun-n0*dot(n0,uSun)), sz=cross(n0,sx); float el=dot(rd,n0), gl=pow(max(0.,mu),5.); S*=mix(vec3(1.),vec3(1.12,.80,.70),uRed*(.22+.55*gl));
      if(!hitE&&el>0.){ vec2 q=vec2(dot(rd,sx),dot(rd,sz))/(el+.09); float w=gn(vec3(q*.5,3.)), d=gn(vec3(q.x*.55+w,q.y*1.9+w*1.4,1.))+.5*gn(vec3(q.x*1.6,q.y*5.+w*2.,7.))+.34*gn(vec3(q.x*4.,q.y*13.+w*3.,2.))+.16*gn(vec3(q.x*9.,q.y*30.,5.)); float c=smoothstep(.12,.95,d)*smoothstep(.015,.10,el)*smoothstep(.75,.25,el)*uRed; S+=c*(vec3(1.,.25,.08)*(.012+.045*gl)+vec3(.30,.12,.16)*.007); T*=1.-.25*c; } }
    col=col*T+S*uSunI*(mix(4.2,1.7,smoothstep(20.,90.,uEh))+3.*smoothstep(2e4,1e5,uEh)); vis*=dot(T,vec3(.333));
  }
  vec2 au=sph(b,r,R+330.); if(uAur>0.&&au.y>0.&&au.x<1e8){ float t1=hitE?g.x:au.y; vec2 lo=sph(b,r,R+92.); float t0=max(0.,au.x); if(uEh<92.) t0=max(t0,lo.y); float ak=mix(.55,1.,smoothstep(10.,30.,uEh)); if(lo.x>0.&&lo.x<1e8&&uEh>92.){ /* past the dark layer below it, the far side of the light goes on */ if(!hitE&&au.y>lo.y&&!hitM) col+=auroraC(oc,rd,lo.y,au.y,j)*ak; t1=min(t1,lo.x); } if(t1>t0&&!(hitM&&m.x-ad<t0)) col+=auroraC(oc,rd,t0,t1,j)*ak; }
  #endif
  gl_FragColor=vec4(col,1.-vis); }`;
export class Space {
  constructor(ren, T) {
    this.ren = ren; this.group = new THREE.Group(); const q = new THREE.PlaneGeometry(2, 2), v3 = () => ({ value: new THREE.Vector3() }), m3 = () => ({ value: new THREE.Matrix3() });
    this.lut = new THREE.WebGLRenderTarget(128, 256, { type: THREE.HalfFloatType, depthBuffer: false });
    const u = this.u = { uN3: N3, uL2W: m3(), uSun: v3(), uEc: v3(), uMc: v3(), uLc: v3(), uEr: m3(), uMr: m3(), uEh: { value: 400 }, uTime: { value: 0 }, uLights: { value: 0 }, uLightR: { value: 9 }, uHeal: { value: 0 }, uAur: { value: 1 }, uAl: { value: .80 }, uOz: { value: .35 }, uMie: { value: 1.4 }, uCH: { value: 7 }, uPix: { value: .001 }, uSunI: { value: 6 }, uRed: { value: 0 }, uMlit: { value: 0 }, uNear: { value: 0 }, uCloud: { value: 1 }, uStar: { value: 1 }, uTw: { value: 0 }, uDpr: { value: 1 }, uMilk: { value: 1 }, uBo: { value: new THREE.Vector4(0, 1, 0, 0) }, tDay: { value: T.earth }, tNight: { value: T.earth_night }, tCloud: { value: T.earth_clouds }, tMoon: { value: T.moon }, tMoonN: { value: T.moon_n }, tT: { value: this.lut.texture }, tMilk: { value: T.milkyway } };
    const mat = (o) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: VS, depthTest: false, depthWrite: false, toneMapped: false, ...o }), add = (m, g, o) => { const x = new m(g, o[0]); x.frustumCulled = false; x.renderOrder = o[1]; this.group.add(x); return x; };
    // galactic frame -> the Milky Way band sits where it really is
    add(THREE.Mesh, q, [mat({ fragmentShader: `varying vec3 vR; uniform sampler2D tMilk; uniform float uMilk; uniform vec4 uBo; const mat3 G=mat3(-.0548756,.4941094,-.8676661,-.8734371,-.4448296,-.1980764,-.4838350,.7469822,.4559838); void main(){ vec3 d=normalize(vR); float bc=dot(d,uBo.xyz), Dp=1.; if(uBo.w>0.){ float c0=(bc-uBo.w)/(1.-uBo.w*bc); d=uBo.xyz*c0+normalize(d-uBo.xyz*bc+1e-6)*sqrt(max(0.,1.-c0*c0)); Dp=sqrt(1.-uBo.w*uBo.w)/(1.-uBo.w*bc); } vec3 e=vec3(d.x,-d.z,d.y); vec3 g=G*e; float l=atan(g.y,g.x), b=asin(clamp(g.z,-1.,1.)); vec2 uv=vec2(.5-l/6.2831853,.5+b/3.14159265); vec2 a=dFdx(uv),c=dFdy(uv); a.x-=round(a.x); c.x-=round(c.x); vec3 t=textureGrad(tMilk,uv,a,c).rgb; const vec3 Y=vec3(.4,.4,.2); float s=dot(textureGrad(tMilk,uv,a*9.,c*9.).rgb,Y), m=mix(s,dot(t,Y),.62)*smoothstep(.0005,.0030,s); /* the map is very dark and in 8 bits: keep its light, not its colour steps */ gl_FragColor=vec4(m*mix(vec3(.82,.90,1.1),vec3(1.12,.90,.70),smoothstep(.0012,.0075,s))*mix(vec3(1.),Dp>1.?vec3(.72,.88,1.35):vec3(1.3,.62,.30),clamp(abs(log(Dp)),0.,1.))*pow(Dp,1.6)*1.5*uMilk,1.); }` }), -1000]);
    this.planets = add(THREE.Mesh, q, [mat({ fragmentShader: PLANETS, defines: { EARTH: 1, SN: 20, AN: 20 }, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }), -900]);
    this.mats = {}; this.quad = q; this.T = T;
  }
  setStars(buf, planets) { // [ra, dec, mag, b-v]*n
    const n = buf.length / 4, P = [], C = [], S = [], put = (d, mag, bv) => { P.push(d.x, d.y, d.z); const t = 4600 * (1 / (.92 * bv + 1.7) + 1 / (.92 * bv + .62)); const c = new THREE.Color().setRGB(Math.min(1.25, (t / 6600) ** -.55), Math.min(1, (t / 6600) ** (t < 6600 ? .32 : -.12)), Math.min(1.3, (t / 6600) ** .9)); C.push(c.r, c.g, c.b); S.push(10 ** (-.4 * mag)); };
    for (let i = 0; i < n; i++) put(Sol.radec(buf[i * 4], buf[i * 4 + 1]), buf[i * 4 + 2], buf[i * 4 + 3]); for (const p of planets) put(p.d, p.mag, p.bv);
    // fainter than the catalogue: a statistical fill, denser along the galactic plane
    let sd = 5; const r = () => (sd = sd * 16807 % 2147483647) / 2147483647; const gp = Sol.radec(192.86, 27.13); for (let i = 0; i < 26000; i++) { const z = r() * 2 - 1, a = r() * 6.2832, s = Math.sqrt(1 - z * z), d = new THREE.Vector3(s * Math.cos(a), z, s * Math.sin(a)); if (r() > .22 + .78 * Math.exp(-((d.dot(gp) / .28) ** 2))) continue; put(d, 6 + 2.4 * Math.sqrt(r()), .2 + r()); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('aF', new THREE.Float32BufferAttribute(S, 1));
    const m = new THREE.ShaderMaterial({ uniforms: this.u, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, vertexShader: `uniform mat3 uL2W; uniform float uStar,uTw,uTime,uDpr; uniform vec4 uBo; attribute vec3 color; attribute float aF; varying vec3 vC; varying float vS; void main(){ vec3 wd=position; float Dp=1.; if(uBo.w>0.){ float c0=dot(wd,uBo.xyz), c1=(c0+uBo.w)/(1.+uBo.w*c0); wd=uBo.xyz*c1+normalize(wd-uBo.xyz*c0+1e-6)*sqrt(max(0.,1.-c1*c1)); Dp=(1.+uBo.w*c0)/sqrt(1.-uBo.w*uBo.w); } vec3 l=transpose(uL2W)*wd; gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*l,1.); gl_Position.z=gl_Position.w*.99999; float f=aF*pow(Dp,1.5); float s=1.9+min(3.6,2.2*sqrt(f)); vS=s; float tw=1.-uTw*.5*(.5+.5*sin(uTime*(7.+fract(aF*913.)*9.)+position.x*900.)); vC=color*mix(vec3(1.),Dp>1.?vec3(.66,.86,1.4):vec3(1.35,.55,.25),clamp(abs(log(Dp))*.8,0.,1.))*tw*uStar*min(9.,(.05+f*5.5))*(3.6/(s*s))*2.2; gl_PointSize=s*uDpr*1.6; }`, fragmentShader: `varying vec3 vC; void main(){ vec2 p=gl_PointCoord*2.-1.; float d=dot(p,p); gl_FragColor=vec4(vC*(exp(-d*7.)+.03*max(0.,1.-d)),1.); }` });
    const s = this.stars = new THREE.Points(g, m); s.frustumCulled = false; s.renderOrder = -950; this.group.add(s);
  }
  bakeLUT() { const m = new THREE.ShaderMaterial({ uniforms: { uOz: this.u.uOz, uMie: this.u.uMie }, vertexShader: 'varying vec2 vC; void main(){ vC=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: LUT, depthTest: false, depthWrite: false }); const s = new THREE.Scene(), o = new THREE.Mesh(this.quad, m); o.frustumCulled = false; s.add(o); const old = this.ren.getRenderTarget(); this.ren.setRenderTarget(this.lut); this.ren.render(s, new THREE.Camera()); this.ren.setRenderTarget(old); m.dispose(); }
  quality(sn, an, earth = true) { const d = this.planets.material.defines; if (d.SN === sn && d.AN === an && !!d.EARTH === earth) return; d.SN = sn; d.AN = an; if (earth) d.EARTH = 1; else delete d.EARTH; this.planets.material.needsUpdate = true; }
  // cam: km from Earth's centre in world axes. alt: precise altitude above Earth.
  place(cam, moon, jd, alt) { const u = this.u; u.uEc.value.copy(cam).negate(); u.uEh.value = alt ?? cam.length() - RE; u.uMc.value.copy(moon).sub(cam); }
  date(jd) { const u = this.u, e = Sol.earthRot(jd).transpose(), sun = Sol.sunDir(jd), m = Sol.moonPos(jd); u.uEr.value.setFromMatrix4(e); u.uSun.value.copy(sun); const x = m.clone().normalize().negate(), n = new THREE.Vector3(0, Math.cos(.409), Math.sin(.409)).normalize(), z = x.clone().cross(n).normalize(), y = z.clone().cross(x); u.uMr.value.set(x.x, x.y, x.z, y.x, y.y, y.z, z.x, z.y, z.z); this.moon = m; this.sun = sun; this.moonY = y; }
}
