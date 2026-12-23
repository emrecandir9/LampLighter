import * as THREE from 'three';
import { RNOISE as NOISE, N3 } from './glsl.js';

export function kelvin(T) { const t = T / 100; let r, g, b; r = t <= 66 ? 255 : 329.7 * (t - 60) ** -0.1332; g = t <= 66 ? 99.47 * Math.log(t) - 161.12 : 288.12 * (t - 60) ** -0.0755; b = t >= 66 ? 255 : t <= 19 ? 0 : 138.52 * Math.log(t - 10) - 305.04; const f = (v) => (Math.min(255, Math.max(0, v)) / 255) ** 2.2; return new THREE.Vector3(f(r), f(g), f(b)); }

export class Star {
  constructor(L) {
    this.R = L.R; this.group = new THREE.Group(); const c = kelvin(L.temp), m = Math.max(c.x, c.y, c.z); this.color = c.clone().multiplyScalar(1 / m).multiply(new THREE.Vector3(1, .92, .78)); this.light = this.color.clone().lerp(new THREE.Vector3(1, 1, 1), .45); const act = L.look === 'red' ? 1 : L.look === 'orange' ? .55 : .35;
    const u = this.u = { uN3: N3, uTime: { value: 0 }, uCol: { value: this.color }, uAct: { value: act }, uFlare: { value: 0 }, uR: { value: L.R } };
    this.mesh = new THREE.Mesh(new THREE.SphereGeometry(L.R, 96, 64), new THREE.ShaderMaterial({ uniforms: u, vertexShader: 'varying vec3 vO,vN,vV; void main(){ vO=normalize(position); vN=normalize(mat3(modelMatrix)*normal); vec4 w=modelMatrix*vec4(position,1.); vV=normalize(cameraPosition-w.xyz); gl_Position=projectionMatrix*viewMatrix*w; }',
      fragmentShader: `varying vec3 vO,vN,vV; uniform float uTime,uAct,uFlare; uniform vec3 uCol; ${NOISE}
      void main(){ vec3 p=vO; float t=uTime*.05; vec3 w=p*46.+vec3(gn(p*9.+t),gn(p*9.+3.-t),gn(p*9.+8.+t))*2.6; vec3 v=worley(w+vec3(0,t*2.,0)); float gran=smoothstep(.0,.42,v.y-v.x); vec3 v2=worley(p*120.+vec3(t*3.,0,0)); gran=gran*.65+.35*smoothstep(0.,.4,v2.y-v2.x);
        float big=fbm(p*3.2+vec3(0,t,0),5); float spot=smoothstep(.28,.40,fbm(p*2.6+vec3(4.,t*.4,1.),5)+.10*uAct-.02*uFlare); float fac=smoothstep(.05,.4,ridged(p*6.+t,5)*smoothstep(-.1,.3,big));
        float mu=max(dot(normalize(vN),normalize(vV)),0.); float limb=.32+.68*pow(mu,.55); vec3 deep=uCol*uCol*vec3(1.,.72,.5); vec3 hot=mix(deep,uCol,clamp(.15+.75*limb*(.45+.75*gran),0.,1.)); vec3 c=hot*(.66+.42*gran+.28*big)*limb; c*=1.-.82*spot; c+=uCol*fac*.45*(1.2-mu)*(1.+3.*uFlare*uAct); c+=vec3(1.,.55,.35)*uFlare*smoothstep(.1,.6,big+.2)*1.5; gl_FragColor=vec4(c*2.1*(1.+uFlare*.9),1.); }` }));
    this.group.add(this.mesh);
    this.S = 7; this.corona = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 vU; void main(){ vU=position.xy; gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec2 vU; uniform float uTime,uAct,uFlare; uniform vec3 uCol; ${NOISE}
      void main(){ float r=length(vU)*7.; if(r>7.||r<.9) discard; vec2 d=vU/max(length(vU),1e-4); float t=uTime*.035; float e=max(r-1.,0.);
        float st=fbm(vec3(d*2.6,t),5)*.5+.5; float ray=fbm(vec3(d*13.,t*1.7+r*.12),5)*.5+.5; float fine=fbm(vec3(d*46.,r*.5-t*2.),3)*.5+.5; float cor=exp(-e*(1.9-1.1*st))*(.25+1.2*ray*ray+.35*fine*ray)*.42+.055/(.25+e*e*.9);
        float n=ridged(vec3(d*5.5,e*3.4-t*1.1),5); float n2=fbm(vec3(d*2.2,t*.6+4.),3); float pro=smoothstep(.34,.72,n+n2*.5-e*(6.2-2.6*uAct-2.4*uFlare))*exp(-e*(7.-3.5*uFlare)); vec3 pc=mix(vec3(1.,.20,.07),uCol,.25);
        float fade=smoothstep(7.,3.,r); vec3 c=uCol*cor*(1.+2.2*uFlare)+pc*pro*(2.4+5.*uFlare); c*=fade*smoothstep(.965,1.005,r); gl_FragColor=vec4(c*.62,1.); }` })); this.corona.scale.setScalar(L.R * 7); this.corona.renderOrder = 3; this.group.add(this.corona);
    this.shell = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 64), new THREE.ShaderMaterial({ uniforms: { ...u, uA: { value: 0 }, uRad: { value: 1 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'varying vec3 vO,vW; void main(){ vO=position; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
      fragmentShader: `varying vec3 vO,vW; uniform float uTime,uA,uRad; ${NOISE} void main(){ vec3 V=normalize(cameraPosition-vW); float f=1.-abs(dot(V,vO)); float n=ridged(vO*3.4+vec3(0,uTime*.12,0),5); float m=fbm(vO*9.-uTime*.1,4)*.5+.5; float a=(pow(f,3.5)*.95+.03)*(.15+n*1.7)*(.5+m); gl_FragColor=vec4(mix(vec3(1.,.16,.05),vec3(1.,.55,.28),n*m*1.6)*a*uA,1.); }` })); this.shell.visible = false; this.shell.renderOrder = 3; this.group.add(this.shell);
  }
  update(t, cam, storm) { this.u.uTime.value = t; this.corona.quaternion.copy(cam.quaternion); this.u.uFlare.value = storm ? Math.max(storm.warn * .8, storm.i >= 0 ? Math.exp(-storm.age * .7) * 1.6 : 0) : 0;
    if (storm && storm.i >= 0 && storm.r > this.R && storm.r < 2800) { this.shell.visible = true; this.shell.scale.setScalar(storm.r); this.shell.material.uniforms.uA.value = .85 * Math.exp(-storm.r / 1900); } else this.shell.visible = false; }
}

