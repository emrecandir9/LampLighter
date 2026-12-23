// Pieces shared by the acts on other worlds: the chase camera, the long approach, the Sun seen close.
import * as THREE from 'three'; import { clamp, lerp, damp, ease } from './flow.js';
const V3 = THREE.Vector3, v = (x, y, z) => new V3(x, y, z), UP = v(0, 1, 0), PI = Math.PI, angD = (a, b) => ((a - b + PI) % (2 * PI) + 2 * PI) % (2 * PI) - PI;
// camera behind the rover; me: { G, W, r, rig, off, cy }
export function chase(me, dt, rest = .2) { const { G, W, r } = me, I = G.input, R = me.rig, L = I.look; me.off = clamp(me.off - L.x * .0024, -PI, PI); R.pitch = clamp(R.pitch + L.y * .0022, R.min, R.max); if (I.idleLook > 1.4 && Math.abs(r.sp) > 1.5) { me.off = damp(me.off, 0, 1.6, dt); R.pitch = damp(R.pitch, rest, 1, dt); } me.cy = me.cy === undefined ? r.yaw : me.cy + angD(r.yaw, me.cy) * (1 - Math.exp(-3.4 * dt)); R.yaw = me.cy + me.off; R.dist = lerp(7.2, 9.4, clamp(Math.abs(r.sp) / 13)); G.cam.fov = damp(G.cam.fov, 50 + Math.abs(r.sp) * .7, 3, dt); R.follow(r.p.clone().add(v(0, 1.3, 0)), dt, 13, (x, z) => W.h(x, z) + .55); const c = G.cam.position; for (const [x, z, q] of [...W.solid, [G.landed.x, G.landed.z, 4.4]]) { const dx = c.x - x, dz = c.z - z, d = Math.hypot(dx, dz), R = q + 1.2; if (d < R && d > .01) { c.x = x + dx / d * R; c.z = z + dz / d * R; } } }
// 1 in sunlight, 0 in the shadow of the land
export function sunlitAt(ground, s, x, y, z, far = 900) { let t = 2.5; for (let i = 0; i < 48; i++) { if (ground.h(x + s.x * t, z + s.z * t) > y + s.y * t) return 0; t = t * 1.12 + 1.2; if (t > far) break; } return 1; }
// Ship and world on the long way in: path(x) gives where the ship is (km from the centre) and where it looks.
export const put = (G, w, s, p, look) => { w.place(p); w.face(look); G.sunFrom(G.sunL, s.position, 14); };
export { UP, angD };
