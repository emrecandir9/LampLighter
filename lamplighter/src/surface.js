// What things are made of. Every solid material in the game gets fine relief, worn patches and uneven gloss from one small baked map, and tells the picture how much it mirrors; the ground gets relief maps of its own.
import * as THREE from 'three'; import { pass } from './ground.js';
// noise that repeats every P cells, so the baked maps tile
const TILE = /* glsl */`varying vec2 vC;
uvec3 pc(uvec3 v){ v=v*1664525u+1013904223u; v.x+=v.y*v.z; v.y+=v.z*v.x; v.z+=v.x*v.y; v^=v>>16u; v.x+=v.y*v.z; v.y+=v.z*v.x; v.z+=v.x*v.y; return v; }
vec3 hs(vec2 c,float P,float s){ c=mod(c,P); return vec3(pc(uvec3(uint(c.x),uint(c.y),uint(s*17.+P*3.))))*(1./4294967295.); }
float tn(vec2 u,float P,float s){ vec2 p=u*P, i=floor(p), f=p-i, w=f*f*f*(f*(f*6.-15.)+10.);
  #define Q(o) dot(hs(i+o,P,s).xy*2.-1.,f-o)
  return 1.5*mix(mix(Q(vec2(0,0)),Q(vec2(1,0)),w.x),mix(Q(vec2(0,1)),Q(vec2(1,1)),w.x),w.y); }
float tf(vec2 u,float P,float s,int o){ float a=.5,r=0.; for(int i=0;i<o;i++){ r+=a*tn(u,P,s+float(i)); P*=2.; a*=.5; } return r; }
// half-buried stones: how high the tallest one stands here
float stones(vec2 u,float P,float dens,float s){ vec2 p=u*P, b=floor(p); float h=0.; for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++){ vec2 g=b+vec2(x,y); vec3 r=hs(g,P,s), k=hs(g,P,s+31.); if(k.x>dens) continue; float R=mix(.12,.46,k.y*k.y); vec2 d=p-g-.5-(r.xy-.5)*.5; float a=r.z*6.28; d=mat2(cos(a),-sin(a),sin(a),cos(a))*d; d.x*=1.+.7*k.z; d+=.10*R*vec2(sin(d.y*19./R*.2+a),sin(d.x*17./R*.2)); float q=length(d)/R; if(q<1.) h=max(h,R*pow(1.-q*q,.42)); } return h; }
float pits(vec2 u,float P,float dens,float s){ vec2 p=u*P, b=floor(p); float h=0.; for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++){ vec2 g=b+vec2(x,y); vec3 r=hs(g,P,s), k=hs(g,P,s+31.); if(k.x>dens) continue; float R=mix(.10,.40,k.y*k.y); float q=length(p-g-.5-(r.xy-.5)*.5)/R; if(q>1.9) continue; h+=R*((q<1.?(q*q-1.)*.55:0.)+.16*exp(-pow((q-1.)/.26,2.)))*mix(.4,1.,k.z); } return h; }
vec2 cells(vec2 u,float P,float s){ vec2 p=u*P, b=floor(p); float a=9.,c=9.; for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++){ vec2 g=b+vec2(x,y); float d=length(g+hs(g,P,s).xy-p); if(d<a){ c=a; a=d; } else c=min(c,d); } return vec2(a,c-a); }
`;
const KIND = { // height of one tile, in shares of its width
  dust: 'h=tf(u,6.,1.,6)*.035+pits(u,7.,.8,5.)*.050/2.+pits(u,17.,.7,6.)*.030/2.+stones(u,14.,.30,2.)*.050+stones(u,34.,.34,3.)*.022+stones(u,80.,.40,4.)*.009+tn(u,160.,9.)*.0016;',
  sand: 'float w=tn(u,4.,3.)*.55+tn(u,9.,4.)*.2; float r=abs(fract(u.y*13.+w*1.6)-.5)*2.; h=(1.-r*r)*.011*(.55+.45*tn(u,5.,8.))+tf(u,5.,1.,6)*.022+stones(u,12.,.22,2.)*.055+stones(u,30.,.26,3.)*.024+stones(u,76.,.32,4.)*.010+tn(u,170.,9.)*.0015;',
  ice: 'vec2 w=.05*vec2(tf(u,5.,2.,3),tf(u,5.,3.,3)), c=cells(u+w,4.,1.), e=cells(u+w*.6,11.,5.); float on=smoothstep(-.1,.35,tn(u,3.,11.)); h=-.030*(1.-smoothstep(0.,.07,c.y))-.005*on*(1.-smoothstep(0.,.07,e.y))+tf(u,4.,1.,7)*.060+max(0.,tn(u,26.,6.))*.006+stones(u,30.,.14,4.)*.016+tn(u,140.,9.)*.0012;',
  slab: 'vec2 c=cells(u+.05*vec2(tn(u,6.,2.),tn(u,6.,3.)),5.,1.); h=-.028*(1.-smoothstep(0.,.09,c.y))+.014*c.x+tf(u,6.,1.,7)*.040+stones(u,22.,.26,2.)*.026+stones(u,60.,.34,4.)*.011;',
  metal: 'h=tf(u,5.,1.,5)*.010+pits(u,16.,.22,5.)*.010; for(int i=0;i<26;i++){ vec3 r=hs(vec2(i,3),97.,2.), k=hs(vec2(i,9),97.,2.); float a=r.z*6.28; vec2 d=fract(u-r.xy+.5)-.5; float x=dot(d,vec2(cos(a),sin(a))), y=dot(d,vec2(-sin(a),cos(a))); h-=.0016*k.x*smoothstep(.0035,0.,abs(y+.06*x*x))*smoothstep(.02+.20*k.y,.0,abs(x)); }',
};
const maps = {}, N = 1024;
// xy slope, z height 0..1, w how open the spot is to the sky
export function relief(ren, kind) {
  if (maps[kind]) return maps[kind];
  const h = new THREE.WebGLRenderTarget(N, N, { type: THREE.FloatType, format: THREE.RedFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false });
  pass(ren, h, TILE + `void main(){ vec2 u=vC+.5; float h=0.; ${KIND[kind]} gl_FragColor=vec4(h,0.,0.,1.); }`, {});
  const rt = new THREE.WebGLRenderTarget(N, N, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: 8, depthBuffer: false });
  pass(ren, rt, `uniform sampler2D t; float g(ivec2 p){ return texelFetch(t,(p+${N * 4})%${N},0).r; } void main(){ ivec2 p=ivec2(gl_FragCoord.xy); float h=g(p); vec2 s=vec2(g(p+ivec2(1,0))-g(p-ivec2(1,0)),g(p+ivec2(0,1))-g(p-ivec2(0,1)))*${N / 2}.; float o=0.; for(int i=0;i<24;i++){ float a=float(i)*2.4, r=3.+float(i)*1.7; o+=clamp((g(p+ivec2(r*cos(a),r*sin(a)))-h)*${N}./r*1.1,-.2,1.); } gl_FragColor=vec4(clamp(s*.5,-1.,1.)*.5+.5,clamp(h*7.+.5,0.,1.),clamp(1.-o/24.*1.6,0.,1.)); }`, { t: { value: h.texture } });
  h.dispose(); return maps[kind] = rt.texture;
}
// ---- every solid material ----
const DET = { value: null };
export function surfaces(ren) {
  // a plain copy: three.js clones the starting values of a shader, and a render target cannot be cloned
  relief(ren, 'metal'); const px = new Uint8Array(N * N * 4), rt = new THREE.WebGLRenderTarget(N, N, { depthBuffer: false }); pass(ren, rt, 'varying vec2 vC; uniform sampler2D t; void main(){ gl_FragColor=texture2D(t,vC+.5); }', { t: { value: maps.metal } }); ren.readRenderTargetPixels(rt, 0, 0, N, N, px); rt.dispose();
  const t = DET.value = new THREE.DataTexture(px, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.needsUpdate = true;
  const L = THREE.ShaderLib.physical; L.uniforms.tDet = DET;
  L.vertexShader = L.vertexShader.replace('#include <common>', '#include <common>\nvarying vec4 vDt; varying vec3 vDn;').replace('#include <project_vertex>', `#include <project_vertex>
  { mat3 m=mat3(modelMatrix); vec3 s=vec3(length(m[0]),length(m[1]),length(m[2]));
  #ifdef USE_INSTANCING
    s*=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
  #endif
  vDt=vec4(position*s,1.); vDn=normal;
  #ifdef USE_SKINNING
    vDt.w=0.; /* skin and cloth have their own */
  #endif
  }`);
  L.fragmentShader = L.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vDt; varying vec3 vDn; uniform sampler2D tDet; uniform mat3 normalMatrix;')
    .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
  #ifdef OPAQUE
  vec3 dW=pow(abs(vDn)+1e-4,vec3(6.)); dW/=dW.x+dW.y+dW.z; vec4 dX=texture2D(tDet,vDt.zy*1.1), dY=texture2D(tDet,vDt.xz*1.1), dZ=texture2D(tDet,vDt.xy*1.1);
  { float a=dot(dW,vec3(dX.z,dY.z,dZ.z)), b=dot(dW,vec3(texture2D(tDet,vDt.zy*.23+.3).z,texture2D(tDet,vDt.xz*.23+.3).z,texture2D(tDet,vDt.xy*.23+.3).z)); float w=((a-.5)*.7+(b-.5)*1.5)*vDt.w; roughnessFactor=clamp(roughnessFactor*(1.+1.1*w)+.05*w,.03,1.); diffuseColor.rgb*=1.+.38*w; }
  #endif`)
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
  #ifdef OPAQUE
  { vec3 g=vec3(0.,dX.y-.5,dX.x-.5)*dW.x+vec3(dY.x-.5,0.,dY.y-.5)*dW.y+vec3(dZ.x-.5,dZ.y-.5,0.)*dW.z; g=normalMatrix*g; normal=normalize(normal-(g-normal*dot(g,normal))*.5*vDt.w); }
  #endif`)
    // how much of a mirror this spot is goes into the spare channel of the picture (1: not at all), for the reflections drawn later
    .replace('#include <opaque_fragment>', `#include <opaque_fragment>
  #ifdef OPAQUE
  { float nv=clamp(dot(normal,normalize(vViewPosition)),0.,1.), f0=mix(.04,.9,metalnessFactor); gl_FragColor.a=1.-(f0+(1.-f0)*pow(1.-nv,5.))*smoothstep(.42,.06,roughnessFactor); }
  #endif`);
}
