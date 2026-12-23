import { Data3DTexture, RedFormat, HalfFloatType, DataUtils, LinearFilter, RepeatWrapping } from 'three';
export const NOISE = /* glsl */`
uvec3 pcg3(uvec3 v){ v=v*1664525u+1013904223u; v.x+=v.y*v.z; v.y+=v.z*v.x; v.z+=v.x*v.y; v^=v>>16u; v.x+=v.y*v.z; v.y+=v.z*v.x; v.z+=v.x*v.y; return v; }
vec3 h33(vec3 p){ return vec3(pcg3(uvec3(ivec3(floor(p))+ivec3(1<<20))))*(1.0/4294967295.0); }
float h13(vec3 p){ return h33(p).x; }
float h11(float p){ return fract(sin(p*127.1)*43758.5453); }
vec2 h22(vec2 p){ return h33(vec3(p,7.0)).xy; }
float gn(vec3 p){
  vec3 i=floor(p), f=p-i, u=f*f*f*(f*(f*6.0-15.0)+10.0);
  #define G(o) dot(h33(i+o)*2.0-1.0, f-o)
  return 1.35*mix(mix(mix(G(vec3(0,0,0)),G(vec3(1,0,0)),u.x),mix(G(vec3(0,1,0)),G(vec3(1,1,0)),u.x),u.y),
             mix(mix(G(vec3(0,0,1)),G(vec3(1,0,1)),u.x),mix(G(vec3(0,1,1)),G(vec3(1,1,1)),u.x),u.y),u.z);
}
float fbm(vec3 p,int o){ float a=.5,s=0.; for(int i=0;i<o;i++){ s+=a*gn(p); p=p*2.03+vec3(17.3,9.1,4.7); a*=.5; } return s; }
float ridged(vec3 p,int o){ float a=.5,s=0.,w=1.; for(int i=0;i<o;i++){ float n=1.-abs(gn(p))*1.6; n=max(n,0.); n*=n*w; w=clamp(n*1.6,0.,1.); s+=a*n; p=p*2.07+vec3(3.1,11.7,8.3); a*=.5; } return s; }
// distance to nearest feature point, second nearest, id
vec3 worley(vec3 p){ vec3 b=floor(p), f=p-b; float d1=9.,d2=9.,id=0.; for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){ vec3 g=vec3(x,y,z),r=h33(b+g); float d=length(g+r-f); if(d<d1){d2=d1;d1=d;id=r.x;}else if(d<d2)d2=d; } return vec3(d1,d2,id); }
mat3 rotY(float a){ float c=cos(a),s=sin(a); return mat3(c,0,-s,0,1,0,s,0,c); }
`;


// Same functions, but gradient noise is a lookup into a tiling 3D texture. Used by every shader that runs per frame.
export const RNOISE = 'uniform highp sampler3D uN3;\n' + NOISE.replace(/float gn\(vec3 p\)\{[\s\S]*?\n\}\n/, 'float gn(vec3 p){ return texture(uN3, p*0.0625).r; }\n');
export const N3 = { value: null };
export function makeNoiseTexture() {
  const P = 16, K = 5, N = P * K, d = new Uint16Array(N * N * N), g = new Float32Array(P * P * P * 3); let sd = 7; const r = () => ((sd = Math.imul(sd ^ (sd >>> 15), 2246822519) + 3266489917 | 0) >>> 0) / 4294967295 * 2 - 1; for (let i = 0; i < g.length; i++) g[i] = r();
  const w = [], fr = []; for (let i = 0; i < N; i++) { const f = (i + .5) / K, k = Math.floor(f), t = f - k; w.push([k, (k + 1) % P, t, t * t * t * (t * (t * 6 - 15) + 10)]); } const G = (x, y, z, a, b, c) => { const i = (x + P * (y + P * z)) * 3; return g[i] * a + g[i + 1] * b + g[i + 2] * c; }, L = (a, b, t) => a + (b - a) * t; let o = 0;
  for (let k = 0; k < N; k++) { const [z0, z1, c, wz] = w[k]; for (let j = 0; j < N; j++) { const [y0, y1, b, wy] = w[j]; for (let i = 0; i < N; i++) { const [x0, x1, a, wx] = w[i]; d[o++] = DataUtils.toHalfFloat(1.42 * L(L(L(G(x0, y0, z0, a, b, c), G(x1, y0, z0, a - 1, b, c), wx), L(G(x0, y1, z0, a, b - 1, c), G(x1, y1, z0, a - 1, b - 1, c), wx), wy), L(L(G(x0, y0, z1, a, b, c - 1), G(x1, y0, z1, a - 1, b, c - 1), wx), L(G(x0, y1, z1, a, b - 1, c - 1), G(x1, y1, z1, a - 1, b - 1, c - 1), wx), wy), wz)); } } }
  const t = new Data3DTexture(d, N, N, N); t.format = RedFormat; t.type = HalfFloatType; t.minFilter = t.magFilter = LinearFilter; t.wrapS = t.wrapT = t.wrapR = RepeatWrapping; t.needsUpdate = true; N3.value = t;
}

export const CRATERS = /* glsl */`
// One octave of craters. Returns height; adds fresh-ejecta brightness to ray.
float crater1(vec3 p,float fr,float dens,inout float ray){
  vec3 q=p*fr,b=floor(q),f=q-b; float h=0.;
  for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){
    vec3 g=vec3(x,y,z),r=h33(b+g+3.); vec3 k=h33(b+g+91.); if(k.x>dens) continue;
    vec3 c=g+r-f; float d=length(c), R=mix(.12,.48,k.y*k.y); float t=d/R; if(t>2.4) continue;
    float bowl=t<1.? -1.+1.35*t*t*t : 0.; float rim=.35*exp(-pow((t-1.)/.2,2.)); float peak=(k.y>.55? .25*exp(-t*t*40.):0.);
    float ej=t>1.? .12*exp(-(t-1.)*3.):0.; float age=mix(.35,1.,k.z);
    h+=(bowl*(t<1.?1.:0.)+rim+peak+ej)*R*age;
    if(k.z>.86){ vec3 cn=normalize(c+1e-4); ray+=smoothstep(2.4,.6,t)*(.4+.6*smoothstep(.35,.8,gn(cn*5.+k*9.)*.5+.5)); }
  } return h/fr;
}
float craters(vec3 p,float fr,int o,float dens,inout float ray){ float h=0.; for(int i=0;i<o;i++){ h+=crater1(p+float(i)*5.31,fr,dens,ray); fr*=2.15; } return h; }
`;

// Bright analytic stars. One candidate per cell on a cube grid; drawn about one pixel wide at any resolution.
export const STARS = /* glsl */`
uniform float uPix;
vec3 starTint(float k){ return k<.5? mix(vec3(1.,.62,.36),vec3(1.,.93,.82),k*2.) : mix(vec3(1.,.95,.9),vec3(.62,.75,1.),k*2.-1.); }
vec3 starLayer(vec3 d,float N,float prob,float gain,float seed){
  vec3 a=abs(d); vec2 uv; float f; if(a.x>a.y&&a.x>a.z){uv=d.yz/a.x;f=d.x>0.?0.:1.;} else if(a.y>a.z){uv=d.xz/a.y;f=d.y>0.?2.:3.;} else {uv=d.xy/a.z;f=d.z>0.?4.:5.;}
  float m=max(a.x,max(a.y,a.z)); vec2 g=uv*N, c=floor(g); vec3 r=h33(vec3(c,f*13.+seed)), k=h33(vec3(c,f*13.+seed+50.)); if(k.x>prob) return vec3(0);
  vec2 e=(g-c-.15-.7*r.xy)/N*m; float s=max(uPix*.62,.00052); float q=dot(e,e)/(s*s); float mag=pow(r.z,14.)*20.+.22+pow(r.z,4.)*.9;
  return starTint(k.y)*gain*mag*(exp(-q)+ (mag>8.? .05/(1.+q*.6):0.));
}
// real skies clump: associations and dust lanes make some patches rich and others nearly empty
vec3 stars(vec3 d){ float k=.5+.5*sin(d.x*3.1+sin(d.y*4.3+1.)*1.7)*sin(d.z*3.7+sin(d.x*2.9)*1.9); k*=.55+.45*sin(d.y*9.+sin(d.z*7.)*1.5); k=.25+1.9*k*k; return starLayer(d,22.,.12,1.3,1.)+starLayer(d,60.,.16*k,.18,2.)+starLayer(d,150.,.26*k,.045,3.); }
`;
