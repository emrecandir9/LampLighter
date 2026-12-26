// The light around you, as a real panorama: the game's own sky, planets, clouds and land are photographed in every direction in full brightness, and that picture lights and mirrors in everything. Taken again, one side per frame, when the place or the Sun has changed.
import * as THREE from 'three';
const LAYER = 1, V3 = THREE.Vector3;
export class Probe {
  constructor(G, scene, size = 256) {
    this.G = G; this.scene = scene; this.rt = new THREE.WebGLCubeRenderTarget(size, { type: THREE.HalfFloatType, generateMipmaps: false, minFilter: THREE.LinearFilter }); this.cube = new THREE.CubeCamera(.5, 4e5, this.rt); this.cube.coordinateSystem = G.ren.coordinateSystem; this.cube.updateCoordinateSystem(); this.cube.layers.set(LAYER); scene.add(this.cube);
    // the light a place is given by hand: a glow round its main light and a soft fill, laid over what the sky really sends
    const C = () => ({ value: new THREE.Color() }), u = this.u = { a: C(), b: C(), c: C(), d: { value: new V3(0, 1, 0) }, uK: { value: 1 } };
    this.fill = new THREE.Mesh(new THREE.SphereGeometry(1000, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: u, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, transparent: true, fog: false, vertexShader: 'varying vec3 p; void main(){ p=position; gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.); }', fragmentShader: 'varying vec3 p; uniform vec3 a,b,c,d; uniform float uK; void main(){ vec3 q=normalize(p); vec3 o=mix(b,a,smoothstep(-.12,.10,q.y))*uK; float s=max(0.,dot(q,d)); o+=c*(pow(s,60.)*6.+pow(s,6.)*.35*uK); gl_FragColor=vec4(o,1.); }' }));
    this.fill.layers.set(LAYER); this.fill.frustumCulled = false; this.fill.renderOrder = -700; scene.add(this.fill);
    this.pm = new THREE.PMREMGenerator(G.ren); this.env = [null, null]; this.face = -1; this.t = 1e9; this.at = new V3(1e9, 0, 0); this.sun = new V3();
  }
  // up, down, key: colours of the hand-made part
  set(up, down, key, dir, k) { const u = this.u; u.a.value.set(up); u.b.value.set(down); u.c.value.set(key); u.d.value.copy(dir).normalize(); this.scene.environmentIntensity = k * 1.5; this.now = true; }
  // the far things: everything drawn as sky, and the land
  mark() { let sky = false; this.seen = []; this.scene.traverseVisible((o) => { if (o === this.fill || !o.isMesh) return; const on = o.userData.land || o.renderOrder <= -800 && (o.onBeforeRender === THREE.Object3D.prototype.onBeforeRender || o.userData.probe); if (!on) return; o.layers.enable(LAYER); this.seen.push(o); if (!o.userData.land) sky = true; }); this.u.uK.value = sky ? .7 : 1; }
  side(i) { const { G, cube } = this, ren = G.ren, sm = ren.shadowMap, was = sm.autoUpdate, t = ren.getRenderTarget(); sm.autoUpdate = false; G.probing = true; cube.position.copy(G.cam.position); cube.updateMatrixWorld(true); ren.setRenderTarget(this.rt, i); ren.clear(); ren.render(this.scene, cube.children[i]); ren.setRenderTarget(t); G.probing = false; sm.autoUpdate = was; }
  done() { for (const o of this.seen) o.layers.disable(LAYER); const e = this.env, r = this.pm.fromCubemap(this.rt.texture, e[1]); this.env = [r, e[0]]; this.scene.environment = r.texture; }
  // called before each picture, with the lights already in place
  tick(dt, rest) {
    const { G } = this, c = G.cam.position; if (this.now) { this.now = false; this.face = -1; this.mark(); for (let i = 0; i < 6; i++) this.side(i); this.done(); this.t = 0; this.at.copy(c); this.sun.copy(G.sunL || c); return; }
    this.t += dt; if (this.face >= 0) { this.mark(); this.side(this.face++); if (this.face > 5) { this.done(); this.face = -1; } else for (const o of this.seen) o.layers.disable(LAYER); return; }
    if (this.t < rest || !G.sunL) return; if (this.at.distanceTo(c) > 30 || this.sun.angleTo(G.sunL) > .03) { this.t = 0; this.face = 0; this.at.copy(c); this.sun.copy(G.sunL); }
  }
}
