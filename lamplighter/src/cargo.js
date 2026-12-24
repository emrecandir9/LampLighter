// What the ship has picked up so far, and where it is stowed. Ship's frame, +x is the door.
// Lower deck: the rover on its rails, the iron arcs against one wall, the heart by the other, the coils in front of the rover, the dish hanging from the crane.
// Upper deck: four bays with orange dividers. Nets and boxes, the blanket, the fuel, the ice.
import * as THREE from 'three'; import { Parts, G as Geo, seed, rnd } from './kit.js'; import { rover } from './models.js'; import { crane, dish, HUB } from './gear.js'; import { heart } from './heart.js'; import { winder, MS } from './venus.js';
const PI = Math.PI, SEQ = ['mars', 'mercury', 'venus', 'jupiter', 'europa', 'rings', 'titan', 'miranda', 'triton', 'shield'];
export const FLOOR = -2.90, UPPER = -.49, SHUT = .226; // the two floors, and where the crane parks with the dish on it
export const PLACE = { rover: [-1.05, FLOOR + .67, 0], heart: [-.4, FLOOR, 1.76], coils: [.85, FLOOR, 0] };
// the three iron arcs from Mercury; r: their radius, small enough to go through the door
export const ARC = 1.97; export function arcs(put) { const p = new Parts(.4); for (let k = 0; k < 3; k++) { const c = new THREE.CatmullRomCurve3(Array.from({ length: 25 }, (_, i) => new THREE.Vector3(...put(-PI / 3 + i / 24 * 2 * PI / 3, k)))); p.add('steel', new THREE.TubeGeometry(c, 48, .105, 14)); for (const e of [0, 1]) { const a = c.getPoint(e), b = c.getTangent(e).multiplyScalar(e ? .05 : -.05).add(a); p.bar('dark', a.toArray(), b.toArray(), .12, 18); } } return p; }
function bays() { seed(91); const p = new Parts(.6), Z = [-.52, .08, .74], y = UPPER, x0 = .7, x1 = 2.38; for (const z of [-1.34, ...Z, 1.34]) for (const h of [.03, .70]) p.bar('orange', [x0, y + h, z], [x1, y + h, z], .022, 6); for (const z of Z) for (const x of [x0, 1.54, x1]) p.bar('orange', [x, y, z], [x, y + .72, z], .022, 6);
  // boxes under a net
  for (const [x, z, a, b, c, m] of [[2.0, -1.12, .5, .34, .36, 'white'], [2.02, -.76, .46, .26, .3, 'orange'], [1.42, -1.08, .52, .40, .44, 'grey'], [1.45, -.70, .42, .30, .28, 'white'], [2.0, -.98, .40, .20, .50, 'dusty'], [1.46, -.92, .36, .16, .5, 'orange']]) p.add(m, Geo.box(a, b, c), [x, y + b / 2 + (c === .5 ? .36 : 0), z], [0, rnd(-.06, .06), 0]);
  for (let i = 0; i <= 7; i++) p.bar('dark', [2.34, y + .02, -1.32 + i * .112], [2.34, y + .70, -1.32 + i * .112], .008, 4); for (let i = 0; i <= 6; i++) p.bar('dark', [2.34, y + .03 + i * .11, -1.33], [2.34, y + .03 + i * .11, -.53], .008, 4);
  // cradles that wait for what comes later
  for (const z of [-.22, .41, 1.04]) for (const x of [1.05, 2.0]) p.add('grey', Geo.box(.09, .10, .46), [x, y + .05, z]).add('dark', Geo.box(.10, .02, .40), [x, y + .105, z]);
  // racks along the walls of the lower deck
  for (const s of [-1, 1]) for (const h of [.9, 1.75]) p.bar('steel', [-1.5, FLOOR + h, s * 2.44], [1.5, FLOOR + h, s * 2.44], .025, 6); return p.build(); }
const MAKE = {
  rover: () => { const r = rover(); r.lamp.removeFromParent(); r.lamp.target.removeFromParent(); r.eyeL.removeFromParent(); r.position.set(...PLACE.rover); r.rotation.y = -PI / 2; r.head.position.y = .66; return r; },
  heart: () => { const h = heart(); h.set(0, 0); h.position.set(...PLACE.heart); h.rotation.y = -PI / 2; return h; },
  frame: () => arcs((t, k) => [ARC * Math.sin(t), FLOOR + .11 + ARC * Math.cos(t) - ARC / 2, -1.62 - k * .25]).add('orange', Geo.box(.08, .10, .86), [-1.1, FLOOR + .05, -1.87]).add('orange', Geo.box(.08, .10, .86), [1.1, FLOOR + .05, -1.87]).build(),
  coils: () => { const m = winder(); m.scale.setScalar(MS); m.position.set(...PLACE.coils); m.rotation.y = PI / 2; return m; },
  fuel: () => { const p = new Parts(.6); for (const [z, y] of [[.27, .25], [.55, .25], [.41, .49]]) p.add('orange', Geo.cyl(.135, .135, 1.25, 24), [1.5, UPPER + y, z], [0, 0, PI / 2]).add('orange', Geo.sph(.135, 20, 12), [2.125, UPPER + y, z]).add('steel', Geo.cyl(.035, .045, .16, 12), [2.31, UPPER + y, z], [0, 0, PI / 2]).add('white', Geo.cyl(.138, .138, .12, 24), [1.8, UPPER + y, z], [0, 0, PI / 2]); return p.build(); },
  blanket: () => { const p = new Parts(.6); p.add('gold', Geo.cyl(.23, .23, 1.4, 32), [1.55, UPPER + .35, -.22], [0, 0, PI / 2]).add('dark', Geo.cyl(.07, .07, 1.5, 16), [1.55, UPPER + .35, -.22], [0, 0, PI / 2]); for (const x of [1.1, 2.0]) p.add('orange', Geo.cyl(.236, .236, .05, 32), [x, UPPER + .35, -.22], [0, 0, PI / 2]); return p.build(); },
  ice: () => { const p = new Parts(.6); p.add('silver', Geo.cyl(.24, .24, 1.05, 32), [1.5, UPPER + .36, 1.04], [0, 0, PI / 2]); for (const x of [.975, 2.025]) p.add('silver', Geo.sph(.24, 24, 14), [x, UPPER + .36, 1.04]); for (const x of [1.1, 1.9]) p.add('steel', Geo.tor(.245, .02, 6, 32), [x, UPPER + .36, 1.04], [0, PI / 2, 0]); p.add('grey', Geo.cyl(.05, .05, .14, 12), [2.3, UPPER + .36, 1.04], [0, 0, PI / 2]); return p.build(); },
  dish: (s) => { const d = dish(); d.set(0); d.position.set(1.95, HUB(s.crane).y, 0); d.rotation.z = PI; return d; } };
// aboard since the chapter after the one that gives it
const SINCE = { heart: 'mercury', frame: 'venus', rover: 'venus', coils: 'jupiter', fuel: 'europa', blanket: 'miranda', dish: 'shield', ice: 'shield' };
export function stow(s, key) { const o = s.cargo ||= new THREE.Group(), n = SEQ.indexOf(key); if (!o.parent) { s.add(o); o.add(bays()); o.at = {}; } if (key === 'shield') { s.crane ??= s.add(crane()) && s.children.at(-1); s.crane.visible = true; s.crane.set(SHUT); } for (const k in SINCE) { const on = n >= SEQ.indexOf(SINCE[k]); if (on && !o.at[k] ) o.add(o.at[k] = MAKE[k](s)); if (o.at[k]) o.at[k].visible = on; } }
