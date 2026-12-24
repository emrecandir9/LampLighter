// Debug mode: pick any moment and the game plays itself up to it, unseen and as fast as it can, with the same auto-player the tests use. Key J, or the Debug button.
import '../tools/bot.js'; import { tr } from './lang.js';
const at = (id) => (G) => G.now === id, ctl = (G) => G.ch.ctl && !G.filming;
const M = {
  prologue: [['Cities at night'], ['The storm arrives', at('p2')], ['Lights go out', at('p3')], ['The sky burns', at('p4')], ['Down into Derinkuyu', at('p5')], ['The lamp tunnel', at('p7')], ['The map and the mission', at('p9')]],
  launch: [['Sunset at the pad'], ['Controls are yours', ctl], ['Just off the ground', (G) => G.ch.p.y - G.ch.y0 > 40], ['Halfway up the rings', (G) => G.ch.next > 3], ['Into the clouds', at('l8')], ['Above the clouds', at('l9')], ['Northern Lights', at('l10')], ['Engine off', at('l11')]],
  orbit: [['Sunrise in orbit'], ['Controls are yours', ctl], ['At the station', at('o4')], ['Pod on board', at('o5')], ['Burn for the Moon', at('o7')]],
  crossing: [['Leaving Earth'], ['Emre talks about the Moon', at('t2')], ['The question', (G) => document.getElementById('choice').classList.contains('in')], ['Turning around', at('a1')], ['Behind the Moon', at('a2')], ['Earth comes back', at('a4')]],
  landing: [['Braking over the crater'], ['Controls are yours', ctl], ['Two hundred metres', at('d4')], ['Fifty metres', at('d5')], ['Touchdown', (G) => G.ch.down]],
  surface: [['Ramp and rover'], ['Driving', (G) => G.ch.mode === 'drive' && !G.filming], ['First mirror', (G) => G.ch.mode === 'aim'], ['The Well', at('s8')], ['Ice turns to steam', at('s9')], ['The pump', at('s11')], ['Last mirror', at('s13')], ['Station lights up', at('s14')], ['Airlock', at('s15')], ['Something green', at('b1')]],
  finale: [['Signal to Earth'], ['One light', at('f2')], ['More lights', at('f4')], ['Mars answered', at('k4')], ['Loading up', at('y1')], ['Lift off', ctl], ['Over the rim', at('y3')], ['Leaving the Moon', at('y5')]],
  entry: [['The long way to Mars'], ['Mars ahead', at('m2')], ['Heat shield', at('e1')], ['Controls are yours', ctl], ['Out of the fire', (G) => G.ch.mode === 'drop'], ['Parachute', (G) => G.ch.mode === 'chute'], ['Engine on', (G) => G.ch.mode === 'power'], ['Touchdown', at('e8')]],
  mars: [['Voice in the dust'], ['Controls are yours', (G) => G.ch.mode === 'drive' && !G.filming], ['First lamp', at('r5')], ['Fourth lamp', at('r6')], ['The door opens', at('r8')], ['One word', at('r9')], ['The second storm', at('r12')], ['Heart of the ring', at('r15')], ['Blue sunset', at('r16')], ['The road to Mercury', (G) => G.riding]],
  mercury: [['Across the Sun'], ['The crescent', at('c2')], ['Landing in the dark', at('c4')], ['Controls are yours', (G) => G.ch.mode === 'drive' && !G.filming], ['The foundry', at('c9')], ['First pour', (G) => !!G.ch.pour], ['Three pieces', at('c12')], ['The Sun up close', at('c13')], ['The road to Venus', at('y10')]],
  venus: [['The bright one'], ['The balloon opens', at('v3')], ['Controls are yours', (G) => G.ch.ctl && !G.filming], ['Under the clouds', at('v6')], ['The last kilometres', (G) => G.ch.mode === 'deep' && G.ch.ctl], ['Aphrodite', at('v8')], ['Caught', at('v10')], ['The last entry', at('v11')], ['Above the clouds', at('v13')], ['The road to Jupiter', at('y11')]],
  jupiter: [['The approach'], ['Along the cloud tops', at('j4')], ['Controls are yours', (G) => G.ch.ctl && !G.filming], ['Thistledown', at('j7')], ['The still', at('j7b')], ['Up on the engine', at('j9')], ['Out into the black', at('j10')], ['The white moon', at('j11')]],
  europa: [['The white moon'], ['On the ice', (G) => G.ch.mode === 'ice'], ['Down the wire', (G) => G.ch.mode === 'shaft'], ['Controls are yours', (G) => G.ch.ctl && !G.filming], ['The chimneys', at('u8')], ['Copy the pattern', at('u9')], ['They answer', at('u11')], ['The old one', at('u12')], ['A lamp by the door', at('u13')], ['The road to Saturn', at('y12')]],
  rings: [['Saturn'], ['Down to the sheet', at('g3')], ['The river of ice', at('g4')], ['Tank full', (G, look) => !look && (G.ch.ctl && (G.ch.fuel = 1), G.now === 'g7')], ['Daphnis', at('g8')], ['Toward Titan', (G) => G.ch.away]],
  titan: [['The orange moon'], ['Wings out', at('h2')], ['Controls are yours', at('h3')], ['The porch light', at('h5')], ['Inside the library', (G) => G.ch.mode === 'hall'], ['Choose a song', at('h9')], ['Emre knows the song', at('h10')], ['Up again', at('h11')], ['The road to Uranus', at('y13')]],
  miranda: [['Uranus'], ['On the edge', at('i3')], ['The jump', at('i4')], ['Controls are yours', at('i5')], ['The last kilometres', (G, look) => !look && (G.ch.ctl && !G.ch.canBurn && (G.ch.p.y = 2900, G.ch.vy = -52, G.ch.p.x = 1900), G.ch.canBurn)], ['Still on', at('i9')], ['The signal', at('i11')], ['The road to Neptune', at('y14')]],
  triton: [['Neptune'], ['A letter from home', at('n2')], ['Triton', at('n3')], ['Controls are yours', at('n4')], ['The first tank', at('n5')], ['The middle of the galaxy', at('n8')], ['The road home', at('y15')]],
  shield: [['Five seconds away'], ['Join the pieces', at('q5')], ['The ring is closed', at('q7')], ['The warning', at('q8')], ['Hold the field', at('q10')], ['It goes round', at('q13')], ['Rain', at('q14')], ['Home', at('q16')]],
  centre: [['Goodbye'], ['Setting out', at('z1b')], ['Almost as fast as light', at('z5')], ['Sagittarius A*', at('z7')], ['Round the edge', at('z8')], ['Lamps', at('z10')], ['The question', at('z11')], ['Yes', at('z12')], ['Earth, much later', at('z14')], ['One lamp', (G) => G.ch.mode === 'future']],
};
export function debug(G, { names, open, close, wake }) {
  const box = document.getElementById('debug'), list = document.getElementById('moments');
  const fill = G.fillMoments = () => list.innerHTML = Object.keys(M).map((k) => `<div><h3>${tr(names[k])}</h3>${M[k].map(([n], i) => `<button data-k="${k}" data-i="${i}">${tr(n)}</button>`).join('')}</div>`).join(''); fill();
  async function jump(k, i, text = 'Playing ahead to that moment') {
    if (G.manual) return; const [, when] = M[k][i], A = G.audio; wake(); close(); G.start(k); if (!when) return;
    while (G.waiting === k || G.key === k && G.mode === 'pause') await new Promise((r) => setTimeout(r, 50)); if (G.key !== k || G.manual) return; const on = A.on; // its maps may still be on their way
    G.note(text); G.manual = G.ahead = true; A.on = false; window.__ct = 0; window.__stuck = null; G.now = null; let n = 0, ok = false; const frame = () => new Promise((r) => setTimeout(r)); await frame(); await frame();
    while (!ok && G.key === k && n < 15000) { const t = performance.now(); while (!ok && G.key === k && n++ < 15000 && performance.now() - t < 60) { window.__bot(); G.tick(1 / 30); ok = when(G); } await frame(); }
    G.input.fake = null; A.on = on || !!A.c; G.manual = G.ahead = false; G.note(); const w = A.want; A.want = null; if (w != null) A.play(w, 1); if (G.isBusy()) A.say(G.now); if (!ok) console.warn('debug: moment not reached', k, i); document.dispatchEvent(new Event('visibilitychange'));
  }
  list.onclick = (e) => { const b = e.target.closest('button'); if (b) jump(b.dataset.k, +b.dataset.i); }; G.jump = jump; G.moments = M;
  // the last moment of this part already lived through: Continue comes back to it
  G.reached = (k, n) => { for (let i = (M[k]?.length || 0) - 1; i > n; i--) if (M[k][i][1]?.(G, true)) return i; return n; };
  document.getElementById('bdbg').onclick = document.getElementById('bdbg2').onclick = open; document.getElementById('bdclose').onclick = () => close(true);
}
