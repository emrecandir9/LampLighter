// A sky you can fall through: haze and up to three decks of cloud, marched in metres around the camera at half size, drawn behind the near scene.
import * as THREE from 'three'; import { RNOISE, N3 } from './glsl.js'; import { pass } from './ground.js';
const V4 = THREE.Vector4, V3 = THREE.Vector3;
const F = RNOISE + /* glsl */`
varying vec2 vC; uniform mat4 uIP; uniform mat3 uVR; uniform vec3 uEye,uSun,uSunC,uLC[3]; uniform vec4 uS[4],uSk,uSh,uL[3],uCell[5],uFl; uniform vec3 uLd,uCellC; uniform float uT,uFar,uFloor,uG,uFk,uCt;
float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
void stops(float y,out vec3 c,out float hz,out float s){ vec3 k=clamp((y-uSk.xyz)/(uSk.yzw-uSk.xyz),0.,1.); vec4 a=mix(uS[0],uS[1],k.x); a=mix(a,uS[2],k.y); a=mix(a,uS[3],k.z); c=a.rgb; hz=a.a; s=mix(mix(mix(uSh.x,uSh.y,k.x),uSh.z,k.y),uSh.w,k.z); }
float cloud(int i,vec3 p,float lod){ vec4 L=uL[i]; float f=(p.y-L.x)/(L.y-L.x); if(f<=0.||f>=1.) return 0.; vec3 q=vec3(p.x,p.y*1.7,p.z)*L.w+float(i)*7.3; float n=gn(q)*.75;
#ifdef CRISP
 if(n+.62+L.z-1.+.55*(1.-f)<=0.) return 0.;
#endif
 if(lod<2.) n+=gn(q*2.63+vec3(0.,-uT*.02,0.))*.40; if(lod<1.) n+=gn(q*6.7+vec3(uT*.03))*.19+gn(q*17.)*.08;
#ifdef CRISP
 if(lod<1.) n+=gn(q*17.+5.)*.12; if(lod<.5) n+=gn(q*43.)*.10;
#endif
 return smoothstep(0.,EDGE,n+L.z-1.+.55*(1.-f))*smoothstep(0.,.10,f)*smoothstep(1.,.62,f); }
#ifdef CRISP
uniform vec2 uJ; uniform float uFr; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1;
#endif
void main(){ vec2 vc=vC;
#ifdef CRISP
 vc+=uJ; float D=0.;
#endif
 vec4 v=uIP*vec4(vc*2.,1.,1.); vec3 rd=normalize(uVR*(v.xyz/v.w)); vec3 C=vec3(0); float T=1., j=NOISE_J; float mu=dot(rd,uSun), ph=.35+.65*pow(.5+.5*mu,2.)+uG*pow(max(0.,mu),24.);
  const float N=STEPS; float s=max(12.,uFar/6000.), r=pow(uFar/s,1./N), t=0.;
  for(float i=0.;i<N;i++){ float a=s*(pow(r,i)-1.)*1.02, b=s*(pow(r,i+1.)-1.)*1.02, dt=b-a; t=a+dt*j; vec3 p=uEye+rd*t; if(p.y<uFloor){ vec3 c; float h,q; stops(uFloor,c,h,q); C+=T*c*.45; T=0.; break; }
    vec3 am; float hz,sv; stops(p.y,am,hz,sv); float sig=hz; vec3 cc=vec3(0); float dc=0., shd=1.; float lod=t>uFar*.35?2.:t>uFar*.10?1.:t>uFar*.035?.6:0.;
    for(int k=0;k<3;k++){ if(uLd[k]<=0.) continue; float d=cloud(k,p,lod); if(d>0.){ float up=cloud(k,p+uSun*.30/uL[k].w*.45,2.); 
#ifdef CRISP
 if(lod<1.) up=up*.55+cloud(k,p+uSun*.05/uL[k].w,1.)*.75;
#endif
 float f=(p.y-uL[k].x)/(uL[k].y-uL[k].x); float li=exp(-up*2.4)*mix(.45,1.,f); d*=uLd[k]; vec3 lc=uLC[k]*(am*mix(.38,.95,f)+uSunC*sv*li*ph*1.9); cc+=lc*d; dc+=d; } }
    // storm towers: three looks per step keep their edges soft; they spread out into an anvil at the top
    for(int k=0;k<5;k++){ vec4 L=uCell[k]; if(L.w<=0.) continue; vec2 ce=L.xy-uEye.xz; float tc=dot(ce,rd.xz)/max(1e-6,dot(rd.xz,rd.xz)); if(length(ce-rd.xz*clamp(tc,a,b))>L.z*2.5) continue; float ds=0., ns=0., M=dt>L.z*.4?6.:dt>L.z*.22?4.:dt>L.z*.08?2.:1.; vec2 wb=L.z*.5*vec2(gn(vec3(p.y*.7/L.z,float(k),1.)),gn(vec3(p.y*.7/L.z,2.,float(k)))); for(float m=0.;m<M;m++){ vec3 w=uEye+rd*(a+dt*(m+j)/M); float an=smoothstep(uCt-L.z*1.3,uCt-L.z*.25,w.y), q=length(w.xz-L.xy+wb)/L.z-an*.75; if(q>2.05) continue; if(q<-.05){ ds+=1.; continue; } float n=gn(w*3.2/L.z); ds+=smoothstep(1.45-SHARP,.55+SHARP,q+.55*n+(t<L.z*9.?.2*gn(w*9./L.z)+(SHARP>0.?SHARP*1.2*gn(w*31./L.z):0.):0.))*smoothstep(uCt,uCt-L.z*.55,w.y+L.z*(.16*q*q-.20-.55*n)); ns+=n; } ds/=M; ns*=3./M; ds*=L.w; if(ds<=0.) continue; float lt=clamp(.5+.5*dot(normalize(vec3(p.x-L.x,L.z*.4,p.z-L.y)),uSun),0.,1.); cc+=(uCellC*am*(.75+.27*ns)+uSunC*sv*lt*lt*.30*ph)*ds; dc+=ds; }
    sig+=dc; if(sig<=0.) continue; vec3 src=((am+uSunC*sv*ph*.42)*hz+cc)/sig; if(uFl.w>0.){ float d2=dot(p-uFl.xyz,p-uFl.xyz); src+=vec3(.80,.78,.95)*uFl.w*exp(-d2*uFk)/(1.+d2*uFk*12.)*min(1.,dc*400.); } float A=1.-exp(-sig*dt); C+=T*src*A;
#ifdef CRISP
 D+=T*A*t;
#endif
 T*=1.-A; if(T<.008) break; }

#ifdef CRISP
 o0=vec4(C,1.-T); o1=vec4(T>.995?uFar*.001:D/(1.-T)*.001,0.,0.,1.);
#else
 gl_FragColor=vec4(C,1.-T);
#endif
}`;
// Few rays per frame, each a little to the side of the last; this lays them over the frames before, moved to where the same bit of cloud is now, until the picture is sharp
const R = /* glsl */`varying vec2 vC; uniform sampler2D t,tD,tH; uniform mat4 uIP,uPP; uniform mat3 uVR; uniform vec3 uDE; uniform vec2 uJ,uN; uniform float uNew;
void main(){ vec2 uv=vC+.5, q=(uv-uJ)*uN, c=floor(q)+.5; vec4 a=texture2D(t,q/uN), lo=vec4(1e9), hi=vec4(-1e9), av=vec4(0.); float d=1e9; for(int i=0;i<5;i++){ vec2 s=(c+(i==0?vec2(0.):i==1?vec2(1.,0.):i==2?vec2(-1.,0.):i==3?vec2(0.,1.):vec2(0.,-1.)))/uN; vec4 b=texture2D(t,s); lo=min(lo,b); hi=max(hi,b); av+=b*.2; d=min(d,texture2D(tD,s).r); }
  vec4 v=uIP*vec4(vC*2.,1.,1.); vec3 rd=normalize(uVR*(v.xyz/v.w)); vec4 p=uPP*vec4(rd*d*1000.+uDE,1.); vec2 h=p.xy/p.w*.5+.5; if(uNew>.5||p.w<=0.||h.x<0.||h.y<0.||h.x>1.||h.y>1.){ gl_FragColor=a; return; }
  vec2 e=q-c; float w=exp(-dot(e,e)*5.); vec4 m=(hi-lo)*.35, o=clamp(texture2D(tH,h),lo-m,hi+m); gl_FragColor=mix(o,mix(a,av,.5),.07+.06*w); }`;
const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
// the way out through the air: the same sky, thinner with every kilometre, until the world is a globe
export const leave = (W) => { const m = new THREE.Matrix3().copy(W.w.u.uL2W.value), z = new THREE.Vector3(); return (d, h) => { W.tick(1 / 60, h * 1000, z); W.air.alpha.value = 1 - Math.min(1, Math.max(0, Math.log(h / 110) / 1.6)); if (h > 550) { W.air.mesh.visible = false; W.G.scene.fog = null; } W.w.place(d.clone().applyMatrix3(m).multiplyScalar(W.w.b.r + h), h); }; };
export class Air {
  // stops: [height m, colour, haze per metre, share of sunlight that still arrives] from low to high; layers: [base, top, cover 0..1, size of a cloud in m, density per metre, colour]
  constructor(G, { stops, layers = [], far = 60000, floor = -1e9, sun = '#ffffff', glow = 2, top = 1e9, crisp = false }) { this.G = G; const c = (h) => new THREE.Color(h); this.stops = stops.map(([h, k, z, s]) => ({ h, c: c(k), z, s })); const L = layers, z4 = () => new V4(0, 0, 0, 0);
    this.u = { uN3: N3, uIP: { value: new THREE.Matrix4() }, uVR: { value: new THREE.Matrix3() }, uEye: { value: new V3() }, uSun: { value: new V3(0, 1, 0) }, uSunC: { value: c(sun) }, uS: { value: this.stops.map((s) => new V4(s.c.r, s.c.g, s.c.b, s.z)) }, uSk: { value: new V4(...stops.map((s) => s[0])) }, uSh: { value: new V4(...stops.map((s) => s[3])) }, uL: { value: [0, 1, 2].map((i) => L[i] ? new V4(L[i][0], L[i][1], L[i][2], 1 / L[i][3]) : new V4(0, 1, 0, 1)) }, uLd: { value: new V3(...[0, 1, 2].map((i) => L[i]?.[4] || 0)) }, uLC: { value: [0, 1, 2].map((i) => { const k = c(L[i]?.[5] || '#fff'); return new V3(k.r, k.g, k.b); }) }, uCell: { value: [0, 1, 2, 3, 4].map(z4) }, uCellC: { value: new V3(.22, .2, .2) }, uFl: { value: z4() }, uFk: { value: 1.6e-6 }, uCt: { value: top }, uT: { value: 0 }, uFar: { value: far }, uFloor: { value: floor }, uG: { value: glow } };
    this.res = crisp ? .29 : .5; const T2 = { type: THREE.HalfFloatType, depthBuffer: false }; this.rt = new THREE.WebGLRenderTarget(4, 4, crisp ? { ...T2, count: 2 } : T2); this.wind = new V3(); this.alpha = { value: 1 }; const me = this;
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { t: { value: this.rt.texture }, uPx: { value: new THREE.Vector2() }, uA: this.alpha }, vertexShader: 'varying vec2 vU; void main(){ vU=uv; gl_Position=vec4(position.xy,1.,1.); }', fragmentShader: 'varying vec2 vU; uniform sampler2D t; uniform vec2 uPx; uniform float uA; void main(){ vec4 c=vec4(0.); for(int i=-1;i<2;i++) for(int k=-1;k<2;k++) c+=texture2D(t,vU+vec2(float(i),float(k))*uPx)*(i==0&&k==0?.16:i==0||k==0?.12:.09); gl_FragColor=c*uA; }', depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor })); this.mesh.frustumCulled = false; this.mesh.renderOrder = -850;
    this.mesh.userData.probe = 1; this.mesh.onAfterRender = () => { if (me.keep) { me.mesh.material.uniforms.t.value = me.keep; me.keep = null; } };
    this.mesh.onBeforeRender = (ren, sc, cam) => { if (G.probing) return me.probe(ren, cam); const w = Math.max(2, Math.round(G.ph * cam.aspect * me.res)), h = Math.max(2, Math.round(G.ph * me.res)); if (me.rt.width !== w || me.rt.height !== h) me.rt.setSize(w, h); me.mesh.material.uniforms.uPx.value.set(1 / w, 1 / h); const u = me.u; u.uIP.value.copy(cam.projectionMatrixInverse); u.uVR.value.setFromMatrix4(cam.matrixWorld); if (me.turn) u.uVR.value.premultiply(me.turn); u.uEye.value.copy(cam.position); if (me.turn) u.uEye.value.applyMatrix3(me.turn); u.uEye.value.add(me.wind); u.uT.value = G.t; if (crisp) return me.build(ren, cam, w, h); pass(ren, me.rt, me.mat, null); };
    if (crisp) { this.hist = [0, 1].map(() => new THREE.WebGLRenderTarget(4, 4, T2)); this.n = 0; this.was = new V3(1e9, 0, 0); this.u.uJ = { value: new THREE.Vector2() }; this.u.uFr = { value: 0 }; this.res2 = new THREE.ShaderMaterial({ vertexShader: 'varying vec2 vC; void main(){ vC=position.xy*.5; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: R, uniforms: { t: { value: this.rt.textures[0] }, tD: { value: this.rt.textures[1] }, tH: { value: null }, uIP: this.u.uIP, uVR: this.u.uVR, uJ: this.u.uJ, uPP: { value: new THREE.Matrix4() }, uDE: { value: new V3() }, uN: { value: new THREE.Vector2() }, uNew: { value: 1 } }, depthTest: false, depthWrite: false, toneMapped: false }); this.pp = new THREE.Matrix4(); }
    this.mat = new THREE.ShaderMaterial({ vertexShader: 'varying vec2 vC; void main(){ vC=position.xy*.5; gl_Position=vec4(position.xy,0.,1.); }', glslVersion: crisp ? THREE.GLSL3 : null, fragmentShader: F, defines: crisp ? { STEPS: '46.', EDGE: '.27', SHARP: '.22', CRISP: 1, NOISE_J: 'ign(gl_FragCoord.yx*mix(vec2(1.),vec2(1.,-1.),mod(uFr,2.))+floor(97.*fract(uFr*vec2(.7548777,.5698403))))' } : { STEPS: '46.', EDGE: '.42', SHARP: '0.', NOISE_J: 'ign(gl_FragCoord.xy+fract(uT)*61.)' }, uniforms: this.u, depthTest: false, depthWrite: false, toneMapped: false }); this.fog = new THREE.FogExp2('#000', 0); }
  // the same sky, small, for the picture that lights things
  probe(ren, cam) { this.small ||= new THREE.WebGLRenderTarget(96, 96, { type: THREE.HalfFloatType, depthBuffer: false, count: this.hist ? 2 : 1 }); const u = this.u, t = this.mesh.material.uniforms; u.uIP.value.copy(cam.projectionMatrixInverse); u.uVR.value.setFromMatrix4(cam.matrixWorld); if (this.turn) u.uVR.value.premultiply(this.turn); u.uEye.value.copy(this.G.cam.position); if (this.turn) u.uEye.value.applyMatrix3(this.turn); u.uEye.value.add(this.wind); u.uJ?.value.set(0, 0); pass(ren, this.small, this.mat, null); this.keep = t.t.value; t.t.value = this.small.texture; t.uPx.value.set(1 / 96, 1 / 96); }
  build(ren, cam, w, h) { const W = Math.round(this.G.ph * cam.aspect * .8), H = Math.round(this.G.ph * .8), q = this.res2.uniforms, [a, b] = this.hist, e = this.u.uEye.value; let fresh = this.was.distanceTo(e) > Math.max(3000, e.y * .05); if (b.width !== W || b.height !== H) { a.setSize(W, H); b.setSize(W, H); fresh = true; }
    const i = this.n = this.n % 16 + 1; this.u.uFr.value = (this.u.uFr.value + 1) % 64; this.u.uJ.value.set((halton(i, 2) - .5) / w, (halton(i, 3) - .5) / h); pass(ren, this.rt, this.mat, null); q.tH.value = a.texture; q.uN.value.set(w, h); q.uPP.value.copy(this.pp); q.uDE.value.copy(e).sub(this.was); q.uNew.value = fresh ? 1 : 0; pass(ren, b, this.res2, null); this.hist = [b, a]; this.mesh.material.uniforms.t.value = b.texture; this.mesh.material.uniforms.uPx.value.set(.3 / W, .3 / H); this.was.copy(e); this.pp.setFromMatrix3(this.u.uVR.value).invert().premultiply(cam.projectionMatrix); }
  at(y) { const S = this.stops; let i = 0; while (i < 2 && y > S[i + 1].h) i++; const a = S[i], b = S[i + 1], k = Math.min(1, Math.max(0, (y - a.h) / (b.h - a.h))); return { c: a.c.clone().lerp(b.c, k), z: a.z + (b.z - a.z) * k, s: a.s + (b.s - a.s) * k }; }
  cell(i, x, z, r, w) { this.u.uCell.value[i].set(x, z, r, w); }
  flash(p, k, f = 1.6e-6) { this.u.uFk.value = f; this.u.uFl.value.set(p.x + this.wind.x, p.y + this.wind.y, p.z + this.wind.z, k); }
  // near things fade into the same haze
  tick(y, k = 1) { const a = this.at(y); this.fog.color.copy(a.c); this.fog.density = a.z * (y < 6000 ? 1.5 : 1.1) * k; return a; }
  dispose() { this.small?.dispose(); this.rt.dispose(); this.hist?.forEach((t) => t.dispose()); this.res2?.dispose(); this.mat.dispose(); this.mesh.material.dispose(); this.mesh.geometry.dispose(); }
}
