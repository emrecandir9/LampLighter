// Story runner: scenes are generators. yield 2 = wait 2 s, yield () => bool = wait until true, yield* other() = play a part.
export class Flow { constructor() { this.t = []; }
  run(g) { const o = { g, wait: null, dead: false, at: window.__g?.t ?? 0 }; this.t.push(o); this.step(o, 0); return o; }
  stop() { for (const o of this.t) o.dead = true; this.t = []; }
  step(o, dt) { if (o.dead) return; if (typeof o.wait === 'number') { if ((o.wait -= dt) > 0) return; } else if (o.wait && !o.wait(dt)) return; const r = o.g.next(); if (r.done) o.dead = true; else o.wait = r.value ?? 0; }
  tick(dt) { for (const o of [...this.t]) this.step(o, dt); this.t = this.t.filter((o) => !o.dead); } }
export const ease = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); }, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t, damp = (a, b, k, dt) => b + (a - b) * Math.exp(-k * dt);
// Landing engine. Held, it settles her at a sink rate that shrinks with the height (low + rise * h) and never lifts her again; let go, she falls. Returns the thrust (0 to 1) for gravity g and full thrust a.
export const brake = (vy, h, g, a, low, rise) => clamp((g + (-(low + rise * Math.max(0, h)) - vy) * 2.5) / a);
