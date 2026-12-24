// The other worlds as seen from space or from their own ground: one map per body, relief, air, rings and moons. Same frame and camera rules as Space: km, camera at the origin, drawn behind the near scene.
import * as THREE from 'three'; import { RNOISE, N3 } from './glsl.js'; import * as Sol from './solar.js';
const V3 = THREE.Vector3, D = Math.PI / 180;
// pole: right ascension and declination of the north pole. air: scale height km, top km, optical depth looking straight up, forward scatter
export const BODY = {
  mars: { r: 3389.5, gain: 1.5, pole: [317.68, 52.89], map: 'mars', nrm: 'mars_n', nk: 1.3, air: [11, 90, .42, .87], sc: '#cf935c', fw: '#4b8cff', ex: [.92, 1.0, 1.16] },
  mercury: { r: 2439.7, pole: [281.01, 61.41], map: 'mercury', tint: [1.0, .94, .86] }, venus: { r: 6051.8, pole: [272.76, 67.16], map: 'venus', air: [6, 100, 1.4, .7], sc: '#e8cf96', fw: '#fff0cc', ex: [.6, .8, 1.5], soft: 1 },
  jupiter: { r: 69911, pole: [268.06, 64.5], map: 'jupiter', flat: .0649, gas: 1, curl: 1, gain: .62, tint: [1.06, .98, .88], air: [120, 900, .15, .6], sc: '#b9b2a8', fw: '#d9c8b0', ex: [.7, .9, 1.4] }, saturn: { r: 58232, pole: [40.59, 83.54], map: 'saturn', flat: .098, gas: 1, air: [110, 640, .20, .5], sc: '#d8c79a', fw: '#e9d9b0', ex: [.7, .9, 1.4], gain: .80, ring: [74500, 140220] },
  uranus: { r: 25362, pole: [257.31, -15.18], map: 'uranus', flat: .0229, gas: .3, air: [110, 700, .5, .5], sc: '#9fd6dc', fw: '#c8eef0', ex: [1.5, .9, .7] }, neptune: { r: 24622, pole: [299.36, 43.46], map: 'neptune', flat: .0171, gas: 1, air: [80, 600, .5, .5], sc: '#5c86d8', fw: '#9cc0ff', ex: [1.6, .9, .6] },
  io: { r: 1821.6, map: 'io', tint: [1.05, 1, .9] }, europa: { r: 1560.8, map: 'europa', tint: [1.03, 1., .94], gray: 2, gain: 1.35 }, titan: { r: 2574.7, map: 'titan', gray: 1, tint: [1., .66, .34], air: [44, 420, 2.4, .5], sc: '#d98a35', fw: '#ffbf6a', ex: [.55, 1., 2.1], soft: 1 }, triton: { r: 1353.4, map: 'triton', gray: 1, tint: [1.08, .97, .90], gain: 1.2 },
};
const F = RNOISE + /* glsl */`
varying vec3 vR; uniform vec3 uSun,uC,uSc,uFw,uEx,uTint,uP; uniform mat3 uM; uniform float uCurl,uR,uAlt,uFlat,uNk,uSunI,uSunA,uTime,uGas,uGray,uSoft,uGain,uDust,uRingK,uRingN,uFill; uniform vec4 uAir,uVeil; uniform vec2 uRing; uniform sampler2D tMap,tNrm,tRing; uniform vec4 uB[NB]; uniform mat3 uBM[NB]; uniform vec4 uBT[NB]; uniform sampler2D tB[NB];
vec2 ll(vec3 q){ return vec2(atan(-q.z,q.x)/6.2831853+.5, asin(clamp(q.y,-1.,1.))/3.14159265+.5); }
vec4 tx(sampler2D s,vec2 uv){ vec2 a=dFdx(uv),b=dFdy(uv); a.x-=round(a.x); b.x-=round(b.x); return textureGrad(s,uv,a,b); }
float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
vec3 lin(vec3 c){ return pow(c,vec3(2.2)); }
// Europa: the map is a mosaic of pictures with different light, so only its fine relief is kept. Colour and the long rust-brown cracks are drawn here
vec3 ice(vec3 q,float l){ float b=lin(textureLod(tMap,ll(q),5.).rgb).r, k=clamp(l/max(b,.02),.45,1.7); float m=fbm(q*2.3+7.,5), sp=smoothstep(.12,.42,fbm(q*9.+3.,5)+m*.5), r=0.; vec3 w=q+.045*vec3(gn(q*3.1),gn(q*3.1+9.),gn(q*3.1+17.))+.010*vec3(gn(q*13.),gn(q*13.+5.),gn(q*13.+11.)); for(int i=0;i<30;i++){ float f=float(i); vec3 a=normalize(fract(sin(vec3(f*12.7+1.3,f*31.1+4.7,f*7.9+2.1))*43758.5)-.5); float d=abs(dot(w,a)-.25*(fract(f*.618)-.5)), z=.0014+.0034*fract(f*.37), on=smoothstep(-.05,.25,gn(q*1.4+f*3.7)); r=max(r,on*(exp(-pow(d/z,2.))*.95-.35*exp(-pow(d/(z*.28),2.))+.22*exp(-pow(d/(z*4.),2.)))); } vec3 c=mix(vec3(.60,.58,.53),vec3(.72,.73,.72),smoothstep(-.3,.3,m)); c=mix(c,vec3(.40,.27,.17),sp*.55); c=mix(c,vec3(.27,.135,.07),clamp(r,0.,1.)*.85); float g=fbm(q*46.+5.,4)+.6*fbm(q*140.,3); return c*mix(1.,k,.32)*(1.+.34*g)*.37; }
// Sun seen through the air from height h (km) with elevation sine mu
vec3 sunT(float h,float mu){ if(uAir.x<=0.) return vec3(smoothstep(-.004,.004,mu)); float r=uR+max(0.,h), mh=-sqrt(max(0.,1.-(uR/r)*(uR/r))); float am=exp(-max(0.,h)/uAir.x)/max(.035,mu+.12*exp(-9.*max(0.,mu))+.02); return exp(-uEx*uAir.z*(1.+uDust)*am*step(-.3,mu))*smoothstep(-.012,.012,mu-mh); }
vec2 hit(vec3 o,vec3 d,float R2h){ float b=dot(o,d), c=R2h, q=dot(d,d), D=b*b-q*c; if(D<0.) return vec2(1e12,-1e12); D=sqrt(D); return vec2(-b-D,-b+D)/q; }
float ringA(float r){ return r<uRing.x||r>uRing.y?0.:texture2D(tRing,vec2((r-uRing.x)/(uRing.y-uRing.x),.5)).a; }
vec3 gasMap(vec3 q){ vec2 uv=ll(q); float la=q.y; if(uGas>0.){ float n1=gn(vec3(q*9.)+vec3(0.,uTime*.01,0.)), n2=gn(q*26.-vec3(uTime*.02)); uv.x+=(sin(la*31.)*.0016*uTime*.02+n1*.0022+n2*.0009)*uGas; uv.y+=(n2*.0016+gn(q*60.)*.0007)*uGas; } return lin(tx(tMap,uv).rgb); }
// Jupiter: the map runs out of detail long before we reach the clouds, so finer curls are added as they grow bigger than a pixel. px: size of a pixel on the ball
vec3 curls(vec3 q,vec3 c,float px){ float l0=dot(c,vec3(.34,.5,.16)); vec3 w=q+.004*vec3(gn(q*21.),gn(q*21.+9.),gn(q*21.+17.)); float s=0., a=.30, f=70.; for(int i=0;i<8;i++){ float on=smoothstep(.9,.25,px*f); if(on<=0.) break; vec3 p=w*f*vec3(1.,2.6,1.)+float(i)*3.7; float n=gn(p); s+=a*on*(i<3?1.-2.6*abs(n):n*1.5); w+=n*.22/f*vec3(1.,.4,-1.); f*=2.7; a*=.86; } c=mix(vec3(l0),c,1.45)*pow(max(.15,l0/.42),.55); return max(vec3(0.),c*(1.+.62*s)*mix(vec3(1.08,.98,.86),vec3(.98,1.,1.04),clamp(.5+s,0.,1.))); }
// Saturn: soft belts under haze, thinner and bluer toward the pole, small storms sheared along them
vec3 belts(vec3 q,vec3 c){ float la=asin(clamp(q.y,-1.,1.)), w=gn(vec3(q*5.))*.010+gn(q*17.)*.0035; float l=la+w; float b=gn(vec3(l*9.,1.3,0.))*.55+gn(vec3(l*24.,4.1,0.))*.42+gn(vec3(l*61.,7.7,0.))*.26+gn(vec3(l*150.,2.2,0.))*.13; float s=fbm(vec3(q.x*9.,l*95.,q.z*9.),4)*.16+pow(max(0.,gn(vec3(q.x*13.,l*70.,q.z*13.))),3.)*.5*smoothstep(.45,.62,abs(la)); float p=smoothstep(.75,1.25,abs(la)); vec3 g=vec3(dot(c,vec3(.34,.5,.16))); vec3 k=mix(vec3(.74,.55,.33),vec3(1.10,.98,.74),smoothstep(-.42,.40,b+s)); k=mix(k,vec3(1.16,1.04,.80),exp(-pow(la/.13,2.))*.65); k=mix(k,vec3(.50,.57,.60),p*.72); return g*k*1.05; }
vec3 cTop=vec3(1.); // Venus: cloud tops dragged into streaks by a wind that laps the planet in four days
void streaks(vec3 q){ float la=q.y, w=gn(q*2.2+uTime*.002), a=la*la*5.+w*.5; vec3 p=vec3(q.x*cos(a)-q.z*sin(a),la*7.+w,q.x*sin(a)+q.z*cos(a)); float s=fbm(p*vec3(1.4,1.,1.4),5)+.5*fbm(p*vec3(5.,3.2,5.)+4.,4); cTop=mix(vec3(1.10,1.08,1.04),vec3(.74,.62,.42),smoothstep(-.35,.45,s)); }
vec3 body(sampler2D t,vec4 tt,mat3 M,vec3 n,vec3 rd){ vec3 q=M*n; vec3 c=lin(tx(t,ll(q)).rgb); if(tt.w>0.) c=vec3(c.r); c*=tt.rgb; float m=max(0.,dot(n,uSun)), v=max(.05,dot(n,-rd)); return c*uSunI*(.62*m/(m+v+.05)*.9+.0); }
void main(){
  vec3 rd=normalize(vR), col=vec3(0); float vis=1.; float j=ign(gl_FragCoord.xy); 
  float sa=acos(clamp(dot(rd,uSun),-1.,1.)); vec3 disc=vec3(0); { float x=sa/uSunA; if(x<1.) disc+=vec3(1.,.95,.86)*uSunI*36.*(1.-.6*(1.-sqrt(1.-x*x))); float s2=sa*.00465/uSunA; disc+=vec3(1.,.92,.8)*uSunI*(.0016/(s2*s2*900.+.0006)*.02)*min(1.,uSunA/.00465+.15); }
  // squash space along the pole so an oblate world is a sphere
  float k=1./(1.-uFlat)-1.; vec3 o=-uC, d=rd; o+=uP*dot(o,uP)*k; d+=uP*dot(d,uP)*k; float r=uR+uAlt; if(uFlat>0.) r=length(o);
  vec2 g=hit(o,d,(r-uR)*(r+uR)); bool hs=g.x>0.&&g.x<1e11; float near=1e12; if(hs) near=g.x;
  vec3 cB=vec3(0); float tB0=1e12; for(int i=0;i<NB;i++){ if(uB[i].w<=0.) continue; vec3 c=uB[i].xyz; float L=length(c); vec2 h=hit(-c,rd,(L-uB[i].w)*(L+uB[i].w)); if(h.x>0.&&h.x<min(near,tB0)){ tB0=h.x; vec3 n=normalize(rd*h.x-c); 
    #if NB>2
    if(i==2) cB=body(tB[2],uBT[2],uBM[2],n,rd);
    #endif
    #if NB>1
    if(i==1) cB=body(tB[1],uBT[1],uBM[1],n,rd);
    #endif
    if(i==0) cB=body(tB[0],uBT[0],uBM[0],n,rd); 
    // the big world's shadow falls on its moons
    vec3 w=rd*h.x-uC; float b=dot(w,uSun); if(b<0.) cB*=smoothstep(uR*.99,uR*1.01,length(w-uSun*b)); } }
  if(tB0<1e11){ col=cB; vis=0.; near=tB0; } 
  if(hs&&g.x<=near){ vec3 p=o+d*g.x, n=normalize(p); vec3 q=uM*n; vec3 c=uGas>0.?gasMap(q):lin(tx(tMap,ll(q)).rgb); if(uSoft>0.&&uGray<.5) streaks(q); if(uGray>1.5) c=ice(q,c.r); else if(uGray>0.) c=vec3(c.r); if(uRing.y>0.) c=belts(q,c); if(uCurl>0.) c=mix(c,curls(q,c,g.x*.0011/(uR*max(.12,abs(dot(rd,n))))),uCurl); c*=uTint*uGain; vec3 m=n;
    if(uNk>0.){ vec2 e=tx(tNrm,ll(q)).rg*2.-1.; vec2 s=e/sqrt(max(vec2(.02),1.-e*e))/6.; vec3 ea=normalize(cross(vec3(0,1,0),q)), no=cross(q,ea); m=normalize(q+(ea*s.x+no*s.y)*uNk*1.6)*uM; }
    float mu=dot(n,uSun), m0=max(0.,dot(m,uSun)), v=max(.03,dot(n,-rd)); vec3 T=sunT(0.,mu); float lam=mix(m0*2./(m0+v+.05)*.62,m0,step(.001,uAir.x)); if(uSoft>0.) lam=smoothstep(-.12,1.,mu); float sh=1.;
    if(uRing.y>0.){ float t=-dot(p,uP)/dot(uSun,uP); if(t>0.) sh-=.85*ringA(length(p+uSun*t)); }
    for(int i=0;i<NB;i++) if(uB[i].w>0.){ vec3 w=uB[i].xyz-rd*g.x; float b=dot(w,uSun); if(b>0.) sh*=smoothstep(uB[i].w*.7,uB[i].w*1.2,length(w-uSun*b)); }
    col=c*(T*lam*sh*uSunI*.42+uSc*uSc*uFill*uSunI*smoothstep(-.1,.4,mu)); vis=0.; }
  // rings: lit side bright, far side glows through the thin parts
  if(uRing.y>0.){ float t=dot(uC,uP)/dot(rd,uP); if(t>0.&&t<near){ vec3 p=rd*t-uC; float rr=length(p); if(rr>uRing.x&&rr<uRing.y){ vec4 c=texture2D(tRing,vec2((rr-uRing.x)/(uRing.y-uRing.x),.5)); float px=t*.0011/max(.02,abs(dot(rd,uP))); float det=.86+.34*gn(vec3(rr*.0011,5.,1.))*smoothstep(900.,300.,px)+.42*gn(vec3(rr*.0045,3.,2.))*smoothstep(220.,70.,px)+.34*gn(vec3(rr*.012,0.,3.))*smoothstep(80.,26.,px)+.22*gn(vec3(rr*.06,2.,0.))*smoothstep(17.,5.,px); c.a*=mix(1.,clamp(260./px,0.,1.),step(137500.,rr)); c.a=clamp(c.a*(.80+.28*det),0.,1.); float fine=smoothstep(60000.,2000.,t); det+=fine*(.36*gn(vec3(rr*.5,4.,0.))+.32*gn(vec3(rr*2.7,7.,0.))+.24*smoothstep(4000.,200.,t)*gn(vec3(rr*14.,9.,0.))); vec3 cc=lin(c.rgb)*1.5; float lc=dot(cc,vec3(.3,.6,.1)); cc=mix(cc,vec3(1.08,1.,.88)*lc,.35+.6*fine)*det; float same=step(0.,dot(uSun,uP)*-dot(rd,uP)); float lit=mix(.35*(1.-c.a)+.05,1.,same); float b=dot(p,uSun), s=1.; if(b<0.) s=smoothstep(uR*.985,uR*1.005,length(p-uSun*b)); float a=c.a*uRingK*clamp(t/uRingN,0.,1.); col=mix(col,cc*uSunI*.55*lit*(s*.985+.015),a); vis*=1.-a; } } }
  if(uAir.x>0.){ vec2 a=hit(o,d,(r-uR-uAir.y)*(r+uR+uAir.y)); if(a.y>0.&&a.x<1e11&&a.x<near){ float t0=max(0.,a.x), t1=min(a.y,near); bool ins=a.x<=0.; float len=t1-t0; vec3 T=vec3(1), Sx=vec3(0); float mu=dot(rd,uSun), gg=uAir.w; float pf=(1.-gg*gg)/pow(1.+gg*gg-2.*gg*mu,1.5)*.25, pr=.75*(1.+mu*mu); pf/=1.+pf*.2; vec3 be=uEx*uAir.z*(1.+uDust)/uAir.x;
      for(int i=0;i<18;i++){ float x=(float(i)+j)/18., s, ds; if(ins){ s=x*x*len; ds=2.*x*len/18.; } else { s=x*len; ds=len/18.; } vec3 p=o+d*(t0+s); float rr=length(p), h=max(0.,rr-uR), de=exp(-h/uAir.x)*(1.-smoothstep(uAir.y*.7,uAir.y,h)); vec3 st=exp(-be*de*ds*.5); T*=st; float ms=dot(p,uSun)/rr; vec3 L=sunT(h,ms); Sx+=T*be*de*ds*(L*(uSc*pr*.62+uFw*pf*.55)+uSc*.10*smoothstep(-.20,.25,ms)*exp(-max(0.,-ms)*6.)); T*=st; }
      col=(col*T+Sx*uSunI*.36)*cTop; disc*=T; vis*=dot(T,vec3(.333)); } }
  if(near>1e11) col+=disc; if(uVeil.a>0.){ float vk=uVeil.a*exp(-max(0.,dot(rd,normalize(-uC)))*2.2); col=mix(col,uVeil.rgb*(1.+.5*pow(max(0.,dot(rd,uSun)),6.)),vk); vis*=1.-vk; } gl_FragColor=vec4(col,1.-vis); }`;
const VS = `uniform mat3 uL2W; varying vec3 vR; void main(){ vec4 v=inverse(projectionMatrix)*vec4(position.xy,1.,1.); vR=uL2W*(transpose(mat3(viewMatrix))*(v.xyz/v.w)); gl_Position=vec4(position.xy,1.,1.); }`;
let blank; const none = () => { if (!blank) { blank = new THREE.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1); blank.needsUpdate = true; } return blank; };
export const poleOf = (id) => BODY[id].pole ? Sol.radec(...BODY[id].pole) : null;
export class World {
  // G.maps holds the loaded textures; moons: ids drawn as small bodies
  constructor(G, id, moons = []) { this.G = G; this.id = id; const b = this.b = BODY[id], T = G.maps, c = (h) => { const x = new THREE.Color(h || '#000'); return new V3(x.r, x.g, x.b); }, n = Math.max(1, moons.length); this.moons = moons; this.pole = poleOf(id) || new V3(0, 1, 0);
    const u = this.u = { uN3: N3, uL2W: G.space.u.uL2W, uTime: G.space.u.uTime, uSun: { value: new V3() }, uC: { value: new V3() }, uM: { value: new THREE.Matrix3() }, uP: { value: this.pole }, uR: { value: b.r }, uCurl: { value: b.curl || 0 }, uAlt: { value: 1e4 }, uFlat: { value: b.flat || 0 }, uNk: { value: b.nk || 0 }, uTint: { value: new V3(...(b.tint || [1, 1, 1])) }, uGray: { value: b.gray || 0 }, uGain: { value: b.gain || 1 }, uGas: { value: b.gas || 0 }, uSoft: { value: b.soft || 0 }, uSunI: { value: 6 }, uSunA: { value: .00465 }, uDust: { value: 0 }, uVeil: { value: new THREE.Vector4(0, 0, 0, 0) }, uFill: { value: .06 }, uRingK: { value: 1 }, uRingN: { value: .001 }, uAir: { value: new THREE.Vector4(...(b.air || [0, 0, 0, 0])) }, uSc: { value: c(b.sc) }, uFw: { value: c(b.fw) }, uEx: { value: new V3(...(b.ex || [1, 1, 1])) }, uRing: { value: new THREE.Vector2(...(b.ring || [0, 0])) }, tMap: { value: T[b.map] }, tNrm: { value: T[b.nrm] || none() }, tRing: { value: T['ring.png'] || none() }, uB: { value: Array.from({ length: n }, () => new THREE.Vector4()) }, uBM: { value: Array.from({ length: n }, () => new THREE.Matrix3()) }, uBT: { value: Array.from({ length: n }, (_, i) => { const m = BODY[moons[i]] || {}; const t = m.tint || [1, 1, 1], g = m.gain || 1; return new THREE.Vector4(t[0] * g, t[1] * g, t[2] * g, m.gray || 0); }) }, tB: { value: Array.from({ length: n }, (_, i) => T[BODY[moons[i]]?.map] || none()) } };
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: u, defines: { NB: n }, vertexShader: VS, fragmentShader: F, depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor })); this.mesh.frustumCulled = false; this.mesh.renderOrder = -900; this.spin = 0; this.date(G.jd); }
  // Earth, Moon and the near sky step aside; stars and the Milky Way stay. The Sun is drawn here, at its size from this world.
  show(v) { const S = this.G.space, u = S.u; S.planets.visible = !v; u.uSunI.value = v ? 0 : 6; if (v) { this.mesh.name = 'world'; S.group.add(this.mesh); u.uEc.value.set(0, -4e8, 0); u.uEh.value = 4e8 - 6371; u.uMc.value.set(0, -4e8, 0); u.uAur.value = 0; } else S.group.remove(this.mesh); }
  // Stand at a place on the map with the Sun `el` degrees up. Returns the up direction and turns the map to match.
  site(lat, lon, el, evening = true) { const n = this.pole, s = this.sun, c = n.dot(s), k1 = Math.sin(lat * D), k2 = Math.sin(el * D), d = 1 - c * c, a = (k1 - c * k2) / d, b = (k2 - c * k1) / d, q = n.clone().cross(s), h = Math.sqrt(Math.max(0, (1 - a * a - b * b - 2 * a * b * c) / d)); const mk = (g) => n.clone().multiplyScalar(a).addScaledVector(s, b).addScaledVector(q, g).normalize(); let up = mk(h); if ((s.dot(n.clone().cross(up)) < 0) !== evening) up = mk(-h); const x = new V3(0, 0, 1).cross(n).normalize(), z = x.clone().cross(n); this.turn(Math.atan2(up.dot(z), up.dot(x)) + lon * D); this.up = up; this.west = up.clone().cross(n).normalize(); return up; }
  date(jd, host = this.id) { const h = Sol.helio(BODY[host].pole ? host : 'earth', jd); this.au = h.length(); this.sun = h.negate().normalize(); this.u.uSun.value.copy(this.sun); this.u.uSunA.value = .00465 / this.au; this.turn(this.spin); }
  sunAt(d) { this.sun = d.clone().normalize(); this.u.uSun.value.copy(this.sun); }
  // spin: radians of longitude turned; body frame has y at the pole
  turn(a) { this.spin = a; const y = this.pole, x = new V3(0, 0, 1).cross(y).normalize(), z = x.clone().cross(y), X = x.multiplyScalar(Math.cos(a)).addScaledVector(z, Math.sin(a)), Z = X.clone().cross(y); this.X = X; this.Z = Z; this.u.uM.value.set(X.x, X.y, X.z, y.x, y.y, y.z, Z.x, Z.y, Z.z); }
  // direction from the centre to a place on the map, in world axes
  at(lat, lon) { const q = new V3(Math.cos(lat * D) * Math.cos(lon * D), Math.sin(lat * D), -Math.cos(lat * D) * Math.sin(lon * D)); return this.X.clone().multiplyScalar(q.x).addScaledVector(this.pole, q.y).addScaledVector(this.Z, q.z); }
  place(p, alt) { this.p = p; this.u.uC.value.copy(p).negate(); this.u.uAlt.value = alt ?? p.length() - this.b.r; this.G.sunDir = this.sun; }
  // a moon at m (km from this world's centre); it keeps one face to its parent
  moon(i, m) { const c = m.clone().sub(this.p), x = m.clone().normalize().negate(), y = this.pole.clone().addScaledVector(x, -this.pole.dot(x)).normalize(), z = x.clone().cross(y); this.u.uB.value[i].set(c.x, c.y, c.z, BODY[this.moons[i]].r); this.u.uBM.value[i].set(x.x, x.y, x.z, y.x, y.y, y.z, z.x, z.y, z.z); }
  // lights and ship axes follow this Sun
  orient(m) { this.u.uL2W.value.copy(m); this.G.sunL = this.sun.clone().applyMatrix3(new THREE.Matrix3().copy(m).transpose()); }
  face(f) { f = f.clone().normalize(); this.orient(Sol.frame(new V3(0, 1, 0).addScaledVector(f, -f.y).normalize(), f)); }
  dispose() { this.show(false); this.mesh.material.dispose(); this.mesh.geometry.dispose(); }
}
