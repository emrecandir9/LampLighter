// From the scene to the screen. One floating-point picture with depth, a little off-centre each time; then what the depth tells us (corners, contact shadows, mirrors, haze), many pictures laid over each other into a sharp one, motion blur, glow, and the film look.
import * as THREE from 'three';
const V2 = THREE.Vector2, V3 = THREE.Vector3, M4 = THREE.Matrix4, HF = THREE.HalfFloatType;
const VS = 'varying vec2 vUv; void main(){ vUv=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }';
const target = (o = {}) => new THREE.WebGLRenderTarget(4, 4, { type: HF, depthBuffer: false, ...o });
const mat = (fragmentShader, uniforms, defines = {}) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader, uniforms, defines, depthTest: false, depthWrite: false, toneMapped: false });
const val = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, { value: v }]));
// depth to metres in front of the eye, and to a place in front of the eye. uZ: near, far. uPj: what turns a screen place into a direction
const DEPTH = /* glsl */`uniform sampler2D tDepth; uniform vec2 uZ; uniform vec4 uPj; uniform vec2 uPx;
float lin(float d){ return uZ.x*uZ.y/(uZ.y-d*(uZ.y-uZ.x)); }
float zAt(vec2 u){ return lin(texture2D(tDepth,u).r); }
vec3 posAt(vec2 u,float z){ return vec3((u*2.-1.+uPj.zw)*uPj.xy*z,-z); }
vec2 mid(vec2 u){ return (floor(u/uPx)+.5)*uPx; } /* depth belongs to the middle of its pixel: read anywhere else, a steep wall shades itself */
vec3 at(vec2 u){ u=mid(u); return posAt(u,zAt(u)); }
float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
vec3 normAt(vec2 u,vec3 p){ vec2 a=vec2(uPx.x,0.), b=vec2(0.,uPx.y); vec3 l=at(u-a), r=at(u+a), d=at(u-b), t=at(u+b); vec3 x=abs(l.z-p.z)<abs(r.z-p.z)?p-l:r-p, y=abs(d.z-p.z)<abs(t.z-p.z)?p-d:t-p; return normalize(cross(x,y)); }
`;
// Half size. r: how much of the sky a corner still sees (ground-truth ambient occlusion), g: contact shadow toward the Sun, b: distance
const AO = DEPTH + /* glsl */`varying vec2 vUv; uniform float uF,uHp; uniform vec3 uSunV; uniform mat4 uP;
void main(){ vec2 U=mid(vUv-uPx*.25); float dz=texture2D(tDepth,U).r; if(dz>=1.){ gl_FragColor=vec4(1.,1.,6e4,1.); return; } float z=lin(dz); vec3 p=posAt(U,z), n=normAt(U,p), V=normalize(-p); float j=ign(gl_FragCoord.xy+uF*5.588238), j2=ign(gl_FragCoord.yx+uF*3.17+11.);
  float R=clamp(z*.10,.35,45.), px=min(R*uHp/z,.16/uPx.y), vis=0.; 
  for(int s=0;s<SL;s++){ float a=(float(s)+j)*3.14159265/float(SL); vec2 dr=vec2(cos(a),sin(a)); vec3 D=vec3(dr,0.), oD=D-dot(D,V)*V, ax=normalize(cross(D,V)), pn=n-ax*dot(n,ax); float ln=length(pn), cn=clamp(dot(pn,V)/max(ln,1e-4),0.,1.), g=sign(dot(oD,pn))*acos(cn); 
    for(int e=0;e<2;e++){ float sg=float(e)*2.-1., lo=cos(g+sg*1.5707963), h=lo; for(int i=0;i<ST;i++){ float t=(float(i)+j2)/float(ST); t=t*t+1.5/px; vec2 u=U+sg*dr*uPx*px*t; if(u.x<0.||u.y<0.||u.x>1.||u.y>1.) break; vec3 q=at(u)-p; float l=max(length(q),1e-4), w=clamp(1.6-1.6*l/R,0.,1.); h=max(h,mix(lo,dot(q/l,V),w)); }
      float H=sg*acos(clamp(h,-1.,1.)); H=g+clamp(H-g,-1.5707963,1.5707963); vis+=ln*(cn+2.*H*sin(g)-cos(2.*H-g))*.25; } }
  vis=clamp(vis/float(SL),0.,1.);
  float sh=1.; if(dot(uSunV,uSunV)>.1&&dot(n,uSunV)>.02){ float L=clamp(z*.07,.12,9.); vec3 o=p+n*z*.0016; for(int i=0;i<CS;i++){ float t=(float(i)+j)/float(CS); vec3 q=o+uSunV*L*t*t; vec4 c=uP*vec4(q,1.); vec2 u=c.xy/c.w*.5+.5; if(c.w<=0.||u.x<0.||u.y<0.||u.x>1.||u.y>1.) break; float d=-q.z-zAt(u); if(d>z*.0012&&d<L*.28+.02){ sh=smoothstep(.55,1.,t); break; } } }
  gl_FragColor=vec4(vis,sh,min(z,6e4),1.); }`;
// Everything depth can add to the picture
const MIX = DEPTH + /* glsl */`varying vec2 vUv; uniform sampler2D t,tAO; uniform vec2 uHx,uSunS; uniform vec3 uHaze; uniform vec4 uOn; uniform float uE,uF,uHz,uFar; uniform mat4 uP;
vec2 occ(float z){ vec2 q=vUv/uHx-.5, b=floor(q), f=q-b; vec2 s=vec2(0.); float w=0.; for(int y=-1;y<=2;y++) for(int x=-1;x<=2;x++){ vec4 a=texture2D(tAO,(b+vec2(x,y)+.5)*uHx); vec2 d=vec2(x,y)-f; float k=exp(-dot(d,d)*.42)*(exp(-abs(a.b-z)/(z*.025+.01))+1e-4); s+=a.rg*k; w+=k; } return s/w; }
void main(){ vec4 c=texture2D(t,vUv); float dz=texture2D(tDepth,vUv).r, z=lin(dz); vec3 o=max(c.rgb,0.); o=min(o,vec3(900.));
  if(dz<1.){ float l=dot(o,vec3(.25,.65,.1))*uE; vec3 al=clamp(o*uE*1.4,0.,.8);
    if(uOn.x>0.){ vec2 a=occ(z); float k=uOn.x*(1.-smoothstep(1.5,5.,l))*exp(-uOn.w*uOn.w*z*z), v=mix(1.,a.r,k); v=v*v*(1.6-.6*v); /* light goes round a corner more than once, and takes its colour along */ vec3 m=max(vec3(v),((v*(2.04*al-.33)-4.80*al+.64)*v+2.76*al+.69)*v); o*=m; o*=mix(1.,mix(uOn.y,1.,a.g),k*smoothstep(.004,.04,l)); }
    #ifdef SSR
    float g=1.-c.a; if(uOn.z>0.&&g>.015){ vec3 p=posAt(vUv,z), n=normAt(vUv,p), r=reflect(normalize(p),n); if(r.z<.35){ float L=clamp(z*1.6,1.,uFar), j=ign(gl_FragCoord.xy+uF*7.13), pt=0.; for(int i=0;i<18;i++){ float s=(float(i)+j+.25)/18.; s*=s; vec3 q=p+n*z*.003+r*L*s; vec4 h=uP*vec4(q,1.); vec2 u=h.xy/h.w*.5+.5; if(h.w<=0.||u.x<0.||u.y<0.||u.x>1.||u.y>1.) break; float d=-q.z-zAt(u); if(d>0.&&d<L*(s-pt)*1.6+z*.01){ vec2 e=smoothstep(vec2(0.),vec2(.12),u)*smoothstep(vec2(1.),vec2(.88),u); o=mix(o,min(texture2D(t,u).rgb,vec3(12.)),clamp(g,0.,.85)*e.x*e.y*(1.-s*.6)*uOn.z); break; } pt=s; } } }
    #endif
  }
  // haze lit by the Sun, with the shafts that hills and machines cut into it
  if(uHz>0.){ vec2 d=uSunS-vUv; float s=0., j=ign(gl_FragCoord.xy+uF*2.77); for(int i=0;i<10;i++){ float a=texture2D(tAO,vUv+d*(float(i)+j)/10.*.92).b; s+=smoothstep(uFar*2.,uFar*6.,a); } s/=10.; vec2 q=d*vec2(uPx.y/uPx.x,1.); float ph=.10/(.10+dot(q,q)*1.6); o+=uHaze*s*ph*ph*uHz*(1.-exp(-min(z,2e4)/uFar)); }
  gl_FragColor=vec4(o,clamp(c.a-1.,0.,1.)); }`; // the spare channel goes on as: sparks, flakes and flames drawn on top here, which have no depth to follow them by
// how far did this spot move since the last picture? tV: things that moved by themselves. uJ: where the picture is off-centre
const MOVE = /* glsl */`uniform sampler2D tV; uniform mat4 uRe; uniform mat3 uRr; uniform vec2 uJ; vec2 moved(vec2 u,float d){ vec4 v=texture2D(tV,u); if(v.a>.5) return v.xy; vec4 h; if(d>=1.){ vec3 r=uRr*posAt(u,1.); h=uRe*vec4(r,0.); } else h=uRe*vec4(uRr*posAt(u,lin(d)),1.); return h.w<=0.?vec2(0.):u-uJ-(h.xy/h.w*.5+.5); }
`;
const TAA = DEPTH + MOVE + /* glsl */`varying vec2 vUv; uniform sampler2D t,tH; uniform vec2 uN,uO; uniform float uNew;
vec3 enc(vec3 c){ c/=1.+max(c.r,max(c.g,c.b)); return vec3(dot(c,vec3(.25,.5,.25)),dot(c,vec3(.5,0.,-.5)),dot(c,vec3(-.25,.5,-.25))); }
vec3 dec(vec3 y){ vec3 c=max(vec3(0.),vec3(y.x+y.y-y.z,y.x+y.z,y.x-y.y-y.z)); return c/max(1e-3,1.-max(c.r,max(c.g,c.b))); }
vec3 hist(vec2 u){ vec2 p=u*uO, b=floor(p-.5)+.5, f=p-b; vec2 w0=f*(-.5+f*(1.-.5*f)), w1=1.+f*f*(-2.5+1.5*f), w2=f*(.5+f*(2.-1.5*f)), w3=f*f*(-.5+.5*f), w=w1+w2, a=(b-1.)/uO, m=(b+w2/w)/uO, z=(b+2.)/uO; vec4 s=vec4(texture2D(tH,vec2(m.x,a.y)).rgb,1.)*w.x*w0.y+vec4(texture2D(tH,vec2(a.x,m.y)).rgb,1.)*w0.x*w.y+vec4(texture2D(tH,m).rgb,1.)*w.x*w.y+vec4(texture2D(tH,vec2(z.x,m.y)).rgb,1.)*w3.x*w.y+vec4(texture2D(tH,vec2(m.x,z.y)).rgb,1.)*w.x*w3.y; return max(s.rgb/s.a,0.); }
void main(){ vec2 q=(vUv+uJ)*uN, c=floor(q)+.5; vec3 m=vec3(0.), s=vec3(0.), a=vec3(0.); float w=0., near=2.; vec2 nu=vUv; vec3 lo=vec3(9.), hi=vec3(-9.);
  for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 u=(c+vec2(x,y))/uN, e=q-c-vec2(x,y); vec3 k=enc(texture2D(t,u).rgb); m+=k; s+=k*k; lo=min(lo,k); hi=max(hi,k); float g=exp(-2.6*dot(e,e)); a+=k*g; w+=g; float d=texture2D(tDepth,u).r; if(d<near){ near=d; nu=u; } }
  a/=w; vec2 mv=moved(nu,near), h=vUv-mv; if(uNew>.5||h.x<0.||h.y<0.||h.x>1.||h.y>1.){ gl_FragColor=vec4(dec(a),1.); return; }
  m/=9.; s=sqrt(max(vec3(0.),s/9.-m*m)); vec3 H=enc(hist(h)); float sp=length(mv*uO); float go=clamp(sp*.25,0.,1.); s*=mix(1.6,1.,go); vec3 mn=max(lo,m-s), mx=min(hi,m+s), cc=(mn+mx)*.5, ex=(mx-mn)*.5+1e-4, r=H-cc, ab=abs(r/ex); float o=max(ab.x,max(ab.y,ab.z)); if(o>1.) H=cc+r/o;
  vec2 e=q-c; float k=mix(.05,.13,clamp(sp*.05,0.,1.))*(uN.x<uO.x*.95?.35+1.3*exp(-2.6*dot(e,e)):1.); float re=texture2D(t,c/uN).a; k=mix(k,.45,re); gl_FragColor=vec4(dec(mix(H,a,k)),re); }`;
const BLUR = DEPTH + MOVE + /* glsl */`varying vec2 vUv; uniform sampler2D t; uniform float uK,uF;
void main(){ float d=texture2D(tDepth,vUv).r; vec4 c4=texture2D(t,vUv); vec3 c=c4.rgb; vec2 v=moved(vUv,d)*uK*(1.-c4.a); vec2 as=vec2(uPx.y/uPx.x,1.); float l=length(v*as); if(l<uPx.y*.7){ gl_FragColor=vec4(c,1.); return; } v*=min(1.,.022/l); float z=lin(d), j=ign(gl_FragCoord.xy+uF*3.3)-.5, w=1.; vec3 s=c;
  for(int i=0;i<TP;i++){ vec2 u=vUv+v*((float(i)+.5+j)/float(TP)-.5); float e=texture2D(tDepth,u).r; vec2 q=moved(u,e)*uK; /* something nearer that is not itself moving does not smear over what is behind it */ float k=lin(e)<z*.97?clamp(length(q*as)/l,0.,1.):1.; s+=texture2D(t,u).rgb*k; w+=k; } gl_FragColor=vec4(s/w,1.); }`;
// glow: halved again and again, then added back up, so it is wide, soft and never flickers
const DOWN = /* glsl */`varying vec2 vUv; uniform sampler2D t; uniform vec2 uPx; uniform float uTh; vec3 s(float x,float y){ return min(texture2D(t,vUv+vec2(x,y)*uPx).rgb,vec3(250.)); } float kw(vec3 c){ return 1./(1.+max(c.r,max(c.g,c.b))); }
void main(){ vec3 a=s(-1.,-1.),b=s(1.,-1.),c=s(-1.,1.),d=s(1.,1.), e=s(0.,0.), A=(s(-2.,-2.)+s(2.,-2.)+s(-2.,2.)+s(2.,2.))*.25, B=(s(0.,-2.)+s(0.,2.)+s(-2.,0.)+s(2.,0.))*.25; vec3 o;
  if(uTh>0.){ vec4 w=vec4(kw(a),kw(b),kw(c),kw(d)); o=(a*w.x+b*w.y+c*w.z+d*w.w)/(w.x+w.y+w.z+w.w); o=mix(o,(e+A+B)/3.,.25); float l=max(o.r,max(o.g,o.b)); { float k=clamp(l-uTh*.8,0.,uTh*1.2); k=k*k/(4.8*uTh*.5); o*=max(k,l-uTh*1.6)/max(l,1e-4)+.015; } } else o=(a+b+c+d)*.125+e*.125+A*.125+B*.25; gl_FragColor=vec4(o,1.); }`;
const UP = /* glsl */`varying vec2 vUv; uniform sampler2D t; uniform vec2 uPx; uniform float uW; void main(){ vec3 o=vec3(0.); for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++) o+=texture2D(t,vUv+vec2(x,y)*uPx).rgb*(x==0?2.:1.)*(y==0?2.:1.); gl_FragColor=vec4(o/16.*uW,1.); }`;
const jit = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), qs = new THREE.Scene(), qc = new THREE.Camera(); quad.frustumCulled = false; qs.add(quad);
const OWN = 3, tm = new M4(), pm = new M4(), dv = new V3();
export class Pipeline {
  constructor(G, scene, cam, FINAL, light) {
    this.G = G; this.ren = G.ren; this.scene = scene; this.cam = cam; this.light = light; this.q = 2; // 2: everything, 1: phones, 0: slow machines
    this.main = target({ depthBuffer: true, minFilter: THREE.LinearFilter }); this.main.depthTexture = new THREE.DepthTexture(4, 4, THREE.FloatType); const D = this.main.depthTexture;
    this.ao = target({ minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); this.mix = target(); this.vel = target({ minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); this.hist = [target(), target()]; this.mb = target(); this.gl = Array.from({ length: 6 }, () => target());
    const S = this.S = { tDepth: { value: D }, uZ: { value: new V2() }, uPj: { value: new THREE.Vector4() }, uPx: { value: new V2() }, uP: { value: new M4() }, uF: { value: 0 } }, MV = { tV: { value: this.vel.texture }, uRe: { value: new M4() }, uRr: { value: new THREE.Matrix3() }, uJ: { value: new V2() } }; this.MV = MV;
    this.mAO = mat(AO, { ...S, ...val({ uHp: 1, uSunV: new V3() }) }, { SL: 2, ST: 5, CS: 12 });
    this.mMix = mat(MIX, { ...S, ...val({ t: this.main.texture, tAO: this.ao.texture, uHx: new V2(), uSunS: new V2(), uHaze: new THREE.Color(), uOn: new THREE.Vector4(1, .3, 1, 0), uE: 1, uHz: 0, uFar: 1 }) }, { SSR: 1 });
    this.mT = mat(TAA, { ...S, ...MV, ...val({ t: this.mix.texture, tH: null, uN: new V2(), uO: new V2(), uNew: 1 }) }); this.mB = mat(BLUR, { ...S, ...MV, ...val({ t: null, uK: .5 }) }, { TP: 9 });
    this.mD = mat(DOWN, val({ t: null, uPx: new V2(), uTh: 0 })); this.mU = mat(UP, val({ t: null, uPx: new V2(), uW: 1 })); this.mU.blending = THREE.CustomBlending; this.mU.blendSrc = this.mU.blendDst = THREE.OneFactor;
    this.mF = new THREE.ShaderMaterial({ ...FINAL, depthTest: false, depthWrite: false, toneMapped: false }); this.mF.uniforms.tGlow.value = this.gl[0].texture;
    // things that move by themselves, drawn once more as "how far since the last picture"
    this.mV = new THREE.ShaderMaterial({ uniforms: { ...S, ...val({ uM: new M4(), uV0: new M4(), uV1: new M4() }) }, side: THREE.DoubleSide, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: '#include <common>\n#include <morphtarget_pars_vertex>\n#include <skinning_pars_vertex>\nuniform mat4 uM,uV0,uV1; varying vec4 a,b; varying float vZ; void main(){ #include <skinbase_vertex>\n#include <begin_vertex>\n#include <morphtarget_vertex>\n#include <skinning_vertex>\nvec4 q=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nq=instanceMatrix*q;\n#endif\ngl_Position=projectionMatrix*modelViewMatrix*q; vZ=gl_Position.w; a=uV1*(modelMatrix*q); b=uV0*(uM*q); }'.replace('main(){ #', 'main(){\n#'), fragmentShader: DEPTH + 'varying vec4 a,b; varying float vZ; void main(){ float z=lin(texelFetch(tDepth,ivec2(gl_FragCoord.xy),0).r); if(vZ>z*1.004+.01||b.w<=0.) discard; gl_FragColor=vec4((a.xy/a.w-b.xy/b.w)*.5,0.,1.); }' });
    this.mV.onBeforeRender = (r, s, c, g, o) => { this.mV.uniforms.uM.value.copy(o.userData.pm); this.mV.uniformsNeedUpdate = true; };
    this.n = 0; this.p0 = new V3(1e9, 0, 0); this.q0 = new THREE.Quaternion(); this.v0 = new M4(); this.pj0 = new M4(); this.d0 = 0; this.a0 = 0; this.fresh = 2; this.moved = []; this.on = { ao: 1, ssr: 1, blur: 1, taa: 1, haze: 1 };
  }
  // w, h: the picture on screen. k: share of it that is really drawn, the rest comes from the pictures before
  size(w, h, k) { this.w = w; this.h = h; const a = Math.max(2, Math.round(w * k)), b = Math.max(2, Math.round(h * k)); this.rw = a; this.rh = b; this.main.setSize(a, b); this.mix.setSize(a, b); this.vel.setSize(a, b); this.ao.setSize(a + 1 >> 1, b + 1 >> 1); for (const t of [...this.hist, this.mb]) t.setSize(w, h); this.gl.forEach((t, i) => t.setSize(Math.max(2, w >> i + 1), Math.max(2, h >> i + 1))); this.fresh = 2; }
  tier(q) { if (q === this.q) return; this.q = q; const d = this.mAO.defines; d.SL = q > 1 ? 2 : 1; d.ST = q > 1 ? 5 : 4; d.CS = q > 1 ? 12 : 8; this.mAO.needsUpdate = true; if (q > 1) this.mMix.defines.SSR = 1; else delete this.mMix.defines.SSR; this.mMix.needsUpdate = true; this.mB.defines.TP = q > 1 ? 9 : 6; this.mB.needsUpdate = true; }
  pass(m, t) { quad.material = m; this.ren.setRenderTarget(t); this.ren.render(qs, qc); }
  // what moved since the last picture, apart from the eye
  movers(cut) { const L = this.moved; for (const o of L) o.layers.disable(OWN); L.length = 0; this.scene.traverseVisible((o) => { if (!o.isMesh || o.renderOrder <= -10) return; const u = o.userData, m = o.matrixWorld.elements; if (!u.pm) { u.pm = o.matrixWorld.clone(); u.pn = this.n; return; } if (u.pn === this.n - 1 && !cut && !o.material.transparent && !u.land && o.material.depthWrite !== false) { const p = u.pm.elements; let k = 0; for (let i = 0; i < 16; i++) k = Math.max(k, Math.abs(p[i] - m[i])); if (k > 1e-5) { o.layers.enable(OWN); L.push(o); } } if (!o.layers.isEnabled(OWN)) u.pm.copy(o.matrixWorld); u.pn = this.n; }); }
  draw(dt) {
    const { ren, cam, scene, S, MV, G } = this, P = cam.projectionMatrix, sm = ren.shadowMap, au = sm.autoUpdate; this.n++; dt = Math.max(dt, 1e-4);
    // a cut, or just a fast move? a jump is much further than the step before it
    const dp = cam.position.distanceTo(this.p0), da = cam.quaternion.angleTo(this.q0), still = this.on.taa ? 0 : 1, cut = this.fresh > 0 || dp > .8 + this.d0 * 4 || da > .22 + this.a0 * 4 || Math.abs(cam.projectionMatrix.elements[5] / this.pj0.elements[5] - 1) > .2; this.d0 = dp; this.a0 = da;
    const i = this.n % (this.rw < this.w * .95 ? 24 : 12) + 1, jx = still ? 0 : jit(i, 2) - .5, jy = still ? 0 : jit(i, 3) - .5; pm.copy(P); P.elements[8] += 2 * jx / this.rw; P.elements[9] += 2 * jy / this.rh; cam.projectionMatrixInverse.copy(P).invert();
    ren.setRenderTarget(this.main); ren.clear(); ren.render(scene, cam); const calls = ren.info.render.calls, tris = ren.info.render.triangles; sm.autoUpdate = false;
    S.uZ.value.set(cam.near, cam.far); S.uPj.value.set(1 / P.elements[0], 1 / P.elements[5], P.elements[8], P.elements[9]); S.uPx.value.set(1 / this.rw, 1 / this.rh); S.uP.value.copy(P); S.uF.value = this.n % 64;
    const near = cam.near > .1, w3 = cam.matrixWorld, sun = this.light;
    // eye-relative, so that nothing is lost to rounding a hundred kilometres out
    dv.copy(cam.position).sub(this.p0); MV.uRr.value.setFromMatrix4(w3); MV.uRe.value.copy(this.pj0).multiply(tm.copy(this.v0)).multiply(tm.makeTranslation(dv.x, dv.y, dv.z)); 
    const obj = this.q > 0 && (this.on.blur || this.on.taa); ren.setRenderTarget(this.vel); const ca = ren.getClearAlpha(); ren.setClearAlpha(0); ren.clear(); ren.setClearAlpha(ca); if (obj) { this.movers(cut); if (this.moved.length) { const U = this.mV.uniforms, l = cam.layers.mask; U.uV1.value.multiplyMatrices(pm, cam.matrixWorldInverse); U.uV0.value.copy(this.pj0).multiply(this.v0).multiply(tm.makeTranslation(-this.p0.x, -this.p0.y, -this.p0.z)); cam.layers.set(OWN); const ac = ren.autoClear; ren.autoClear = false; scene.overrideMaterial = this.mV; ren.render(scene, cam); scene.overrideMaterial = null; cam.layers.mask = l; ren.autoClear = ac; for (const o of this.moved) o.userData.pm.copy(o.matrixWorld); } }
    const sd = dv.copy(sun.position).sub(sun.target.position).normalize(), lit = Math.min(1, sun.intensity / 1.5); 
    if (this.on.ao && near) { this.mAO.uniforms.uHp.value = P.elements[5] * this.rh * .5; this.mAO.uniforms.uSunV.value.copy(sd).transformDirection(cam.matrixWorldInverse).multiplyScalar(lit > .05 ? 1 : 0); this.pass(this.mAO, this.ao); }
    const M = this.mMix.uniforms, f = scene.fog; M.uOn.value.set(this.on.ao && near ? 1 : 0, 1 - .72 * lit, this.on.ssr && near ? 1 : 0, f?.density || 0); /* what lies behind haze keeps its corners to itself */ M.uE.value = G.expo; M.uHx.value.set(1 / this.ao.width, 1 / this.ao.height); M.uHz.value = 0;
    if (f && f.density > 0 && this.on.haze && near && this.on.ao && sun.intensity > .1) { const s = sd.clone().transformDirection(cam.matrixWorldInverse); if (s.z < -.15) { M.uSunS.value.set((s.x * P.elements[0] / -s.z) * .5 + .5, (s.y * P.elements[5] / -s.z) * .5 + .5); M.uFar.value = Math.min(2200, 1 / f.density); M.uHaze.value.copy(sun.color).lerp(f.color, .35).multiplyScalar(sun.intensity * .05); M.uHz.value = Math.min(1, (-s.z - .15) * 3); } } 
    if (!M.uFar.value || !M.uHz.value) M.uFar.value = 400; this.pass(this.mMix, this.mix);
    const [a, b] = this.hist, T = this.mT.uniforms; T.tH.value = a.texture; T.uJ.value.set(jx / this.rw, jy / this.rh).multiplyScalar(-1); T.uN.value.set(this.rw, this.rh); T.uO.value.set(this.w, this.h); T.uNew.value = cut || still ? 1 : 0; this.pass(this.mT, b); this.hist = [b, a]; let out = b;
    if (this.on.blur && this.q > 0 && !cut && (dp > 1e-4 || da > 1e-5 || this.moved.length)) { this.mB.uniforms.t.value = b.texture; this.mB.uniforms.uK.value = .32 * Math.min(1, 1 / 60 / dt) * (G.calm ? .5 : 1); this.pass(this.mB, this.mb); out = this.mb; }
    const g = this.gl, D = this.mD.uniforms, U = this.mU.uniforms; let src = out; g.forEach((t, i) => { D.t.value = src.texture; D.uPx.value.set(1 / src.width, 1 / src.height); D.uTh.value = i ? 0 : 1 / G.expo; this.pass(this.mD, t); src = t; }); const ac = ren.autoClear; ren.autoClear = false; for (let i = 5; i > 0; i--) { U.t.value = g[i].texture; U.uPx.value.set(1 / g[i].width, 1 / g[i].height); U.uW.value = .92; this.pass(this.mU, g[i - 1]); } ren.autoClear = ac;
    const F = this.mF.uniforms; F.tDiffuse.value = out.texture; F.uPx.value.set(1 / this.w, 1 / this.h); this.pass(this.mF, null);
    P.copy(pm); cam.projectionMatrixInverse.copy(P).invert(); this.p0.copy(cam.position); this.q0.copy(cam.quaternion); this.pj0.copy(P); this.v0.copy(cam.matrixWorldInverse).setPosition(0, 0, 0); if (this.fresh > 0) this.fresh--; sm.autoUpdate = au; ren.info.render.calls = calls; ren.info.render.triangles = tris;
  }
}
