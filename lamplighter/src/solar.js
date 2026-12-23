// The real solar system: Keplerian elements (Standish, J2000 with century rates), low-precision Moon, sidereal time. World frame = J2000 equatorial, y to the celestial north pole, x to the vernal equinox.
import * as THREE from 'three';
const D = Math.PI / 180, V = (x, y, z) => new THREE.Vector3(x, y, z);
// a(AU) e I L longPeri longNode, then rates per century
const EL = {
  mercury: [.38709927, .20563593, 7.00497902, 252.2503235, 77.45779628, 48.33076593, .00000037, .00001906, -.00594749, 149472.67411175, .16047689, -.12534081],
  venus: [.72333566, .00677672, 3.39467605, 181.9790995, 131.60246718, 76.67984255, .0000039, -.00004107, -.0007889, 58517.81538729, .00268329, -.27769418],
  earth: [1.00000261, .01671123, -.00001531, 100.46457166, 102.93768193, 0, .00000562, -.00004392, -.01294668, 35999.37244981, .32327364, 0],
  mars: [1.52371034, .0933941, 1.84969142, -4.55343205, -23.94362959, 49.55953891, .00001847, .00007882, -.00813131, 19140.30268499, .44441088, -.29257343],
  jupiter: [5.202887, .04838624, 1.30439695, 34.39644051, 14.72847983, 100.47390909, -.00011607, -.00013253, -.00183714, 3034.74612775, .21252668, .20469106],
  saturn: [9.53667594, .05386179, 2.48599187, 49.95424423, 92.59887831, 113.66242448, -.0012506, -.00050991, .00193609, 1222.49362201, -.41897216, -.28867794],
  uranus: [19.18916464, .04725744, .77263783, 313.23810451, 170.9542763, 74.01692503, -.00196176, -.00004397, -.00242939, 428.48202785, .40805281, .04240589],
  neptune: [30.06992276, .00859048, 1.77004347, -55.12002969, 44.96476227, 131.78422574, .00026291, .00005105, .00035372, 218.45945325, -.32241464, -.00508664],
};
const ecl2w = (x, y, z) => { const e = 23.4392911 * D, Y = y * Math.cos(e) - z * Math.sin(e), Z = y * Math.sin(e) + z * Math.cos(e); return V(x, Z, -Y); };
export const radec = (ra, dec) => V(Math.cos(dec * D) * Math.cos(ra * D), Math.sin(dec * D), -Math.cos(dec * D) * Math.sin(ra * D));
export const julian = (ms) => ms / 864e5 + 2440587.5;
export function orbitPoint(id, T, Mo) { // heliocentric ecliptic AU; Mo overrides the mean anomaly for drawing orbits
  const q = EL[id], [a, e, I, L, w, N] = q.slice(0, 6).map((v, i) => v + q[i + 6] * T); const M = Mo ?? (((L - w) % 360) * D); let E = M; for (let i = 0; i < 8; i++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
  const x = a * (Math.cos(E) - e), y = a * Math.sqrt(1 - e * e) * Math.sin(E), o = (w - N) * D, n = N * D, i = I * D, co = Math.cos(o), so = Math.sin(o), cn = Math.cos(n), sn = Math.sin(n), ci = Math.cos(i), si = Math.sin(i);
  return [(co * cn - so * sn * ci) * x + (-so * cn - co * sn * ci) * y, (co * sn + so * cn * ci) * x + (-so * sn + co * cn * ci) * y, so * si * x + co * si * y];
}
export const helio = (id, jd) => ecl2w(...orbitPoint(id, (jd - 2451545) / 36525));
export const sunDir = (jd) => helio('earth', jd).negate().normalize();
export function moonPos(jd) { // km from Earth's centre
  const t = (jd - 2451545) / 36525, s = (a) => Math.sin(a * D), c = (a) => Math.cos(a * D);
  const l = 218.32 + 481267.881 * t + 6.29 * s(135 + 477198.87 * t) - 1.27 * s(259.3 - 413335.36 * t) + .66 * s(235.7 + 890534.22 * t) + .21 * s(269.9 + 954397.74 * t) - .19 * s(357.5 + 35999.05 * t) - .11 * s(186.5 + 966404.03 * t);
  const b = 5.13 * s(93.3 + 483202.02 * t) + .28 * s(228.2 + 960400.89 * t) - .28 * s(318.3 + 6003.15 * t) - .17 * s(217.6 - 407332.21 * t);
  const p = .9508 + .0518 * c(135 + 477198.87 * t) + .0095 * c(259.3 - 413335.36 * t) + .0078 * c(235.7 + 890534.22 * t) + .0028 * c(269.9 + 954397.74 * t);
  return ecl2w(c(b) * c(l), c(b) * s(l), s(b)).multiplyScalar(6378.14 / s(p));
}
export const gmst = (jd) => ((280.46061837 + 360.98564736629 * (jd - 2451545)) % 360) * D;
export const earthRot = (jd) => new THREE.Matrix4().makeRotationY(gmst(jd)); // body -> world
export const siteDir = (jd, lat, lon) => V(Math.cos(lat * D) * Math.cos(lon * D), Math.sin(lat * D), -Math.cos(lat * D) * Math.sin(lon * D)).applyMatrix4(earthRot(jd));
export const SITE = { lat: 38.37, lon: 34.73 }; // Derinkuyu
// The evening Lantern flies: autumn 2191, Moon near full, Sun touching the horizon over Cappadocia.
export function launchDate() {
  let jd = julian(Date.UTC(2191, 9, 1)); for (; ; jd += .02) { const s = sunDir(jd), m = moonPos(jd).normalize(); if (s.dot(m) < -.8 && s.dot(moonPos(jd + .1).normalize()) > s.dot(m) && Math.acos(s.dot(m)) < 151 * D) break; }
  const alt = (j) => Math.asin(siteDir(j, SITE.lat, SITE.lon).dot(sunDir(j))) / D; for (let k = 0; k < 4000; k++, jd += .0003) if (alt(jd) > 1.4 && alt(jd + .0003) <= 1.4) break; return jd;
}
export function frame(up, ref) { const y = up.clone().normalize(), z = ref.clone().addScaledVector(y, -ref.dot(y)).normalize().negate(), x = y.clone().cross(z); return new THREE.Matrix3().set(x.x, y.x, z.x, x.y, y.y, z.y, x.z, y.z, z.z); } // local -> world, -z looks along ref
// Real data for the chart. radius km, tilt deg, day h, g m/s2, pressure bar
export const FACTS = {
  sun: { n: 'The Sun', r: 695700, tilt: 7.25, day: 609.1, g: 274 }, mercury: { n: 'Mercury', r: 2439.7, tilt: .03, day: 1407.6, g: 3.7, atm: 'none', land: 'Engine only, over ground hot enough to melt lead' }, venus: { n: 'Venus', r: 6051.8, tilt: 177.4, day: -5832.5, g: 8.87, atm: '92 bar', land: 'A slow float through crushing air' },
  earth: { n: 'Earth', r: 6371, tilt: 23.44, day: 23.93, g: 9.81, atm: '1 bar', land: 'Home' }, moon: { n: 'The Moon', r: 1737.4, tilt: 6.68, day: 655.7, g: 1.62, atm: 'none', land: 'Engine only, low and quiet' }, mars: { n: 'Mars', r: 3389.5, tilt: 25.19, day: 24.62, g: 3.71, atm: '0.006 bar', land: 'Heat shield, parachute, engine at the last second' },
  jupiter: { n: 'Jupiter', r: 69911, tilt: 3.13, day: 9.93, g: 24.79, atm: 'no surface', land: 'Dive in, and get out before the pressure wins' }, saturn: { n: 'Saturn', r: 58232, tilt: 26.73, day: 10.66, g: 10.44, atm: 'no surface', land: 'Its moon Titan: a long glide in thick air' },
  uranus: { n: 'Uranus', r: 25362, tilt: 97.77, day: -17.24, g: 8.69, atm: 'no surface', land: 'Its small, icy moons' }, neptune: { n: 'Neptune', r: 24622, tilt: 28.32, day: 16.11, g: 11.15, atm: 'no surface', land: 'Triton, where nitrogen freezes' },
};
