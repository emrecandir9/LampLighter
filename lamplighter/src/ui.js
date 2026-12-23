// Words on screen: one goal, one key hint, subtitles, a few numbers. Everything else is the picture.
import { WHO } from './script.js';
const $ = (i) => document.getElementById(i), esc = (s) => s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
export class UI {
  constructor() { this.marks = new Map(); this.last = {}; }
  set(id, html) { if (this.last[id] !== html) { this.last[id] = html; $(id).innerHTML = html; } }
  goal(t) { const g = $('goal'); if (this.g === t) return; this.g = t; g.classList.remove('in'); clearTimeout(this.gt); this.gt = setTimeout(() => { g.textContent = t || ''; if (t) g.classList.add('in'); }, t ? 350 : 0); }
  hint(keys, text) { if (keys && document.body.classList.contains('touch')) { keys = { 'W A S D': 'Stick', Space: 'Engine', 'Space Shift': 'Drag', Mouse: 'Drag', '1 2': 'Tap', 'A D': 'Stick', Shift: 'Sink' }[keys] || keys; if (text) text = text.replace('Or mouse: move', 'Move'); } const s = keys ? `${keys.split(' ').map((k) => `<kbd>${k}</kbd>`).join('')}<span>${esc(text)}</span>` : ''; if (this.h === s) return; this.h = s; const h = $('hint'); if (s) h.innerHTML = s; h.classList.toggle('in', !!s); }
  prompt(t) { const p = $('prompt'); if (this.p === t) return; this.p = t; if (t) p.innerHTML = `<kbd>${document.body.classList.contains('touch') ? 'Use' : 'E'}</kbd><span>${esc(t)}</span>`; p.classList.toggle('in', !!t); }
  sub(who, text) { const s = $('sub'); if (!text) { s.classList.remove('in'); return; } s.innerHTML = `<b class="${who}">${WHO[who]}</b><span>${esc(text)}</span>`; s.classList.add('in'); }
  nums(list) { this.set('nums', (list || []).map(([l, v, w]) => `<div class="${w || ''}"><span>${l}</span><b>${v}</b></div>`).join('')); }
  bars(on) { document.body.classList.toggle('film', !!on); }
  card(big, small, on = true) { const c = $('card'); if (on) c.innerHTML = `<h2>${esc(big)}</h2><p>${esc(small || '')}</p>`; c.classList.toggle('in', on); }
  fade(v, white) { const f = $('fade'); f.style.opacity = v; f.style.background = white ? '#fff' : '#000'; }
  choice(opts, cb) { const c = $('choice'); if (!opts) { c.classList.remove('in'); return; } c.innerHTML = opts.map((o, i) => `<button data-i="${i}"><kbd>${i + 1}</kbd><span>${esc(o)}</span></button>`).join(''); c.classList.add('in'); for (const b of c.children) b.onclick = () => cb(+b.dataset.i); }
  // world markers: p = {x,y,behind} in css px
  mark(id, label, p, dist) { let m = this.marks.get(id); if (!label) { if (m) { m.remove(); this.marks.delete(id); } return; } if (!m) { m = document.createElement('div'); m.className = 'mk'; m.innerHTML = '<i></i><span></span><b></b>'; $('marks').append(m); this.marks.set(id, m); } const W = innerWidth, H = innerHeight, pad = 56; let { x, y, behind } = p, off = behind || x < pad || x > W - pad || y < pad + 20 || y > H - (W < 1100 && H > 500 ? 280 : 210); if (off) { let dx = x - W / 2, dy = y - H / 2; if (behind) { dx = -dx; dy = Math.abs(dy) + 1; } const s = Math.min((W / 2 - pad) / Math.abs(dx || 1), (H / 2 - (dy > 0 ? 210 : 100)) / Math.abs(dy || 1)); x = W / 2 + dx * s; y = H / 2 + dy * s; m.firstChild.style.transform = `rotate(${Math.atan2(dy, dx) + Math.PI / 4}rad)`; } else m.firstChild.style.transform = ''; m.classList.toggle('off', off); m.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; if (m.children[1].textContent !== label) m.children[1].textContent = label; const d = dist === undefined ? '' : dist > 1500 ? (dist / 1000).toFixed(1) + ' km' : Math.round(dist) + ' m'; if (m.children[2].textContent !== d) m.children[2].textContent = d; }
  clear() { this.goal(''); this.hint(); this.prompt(); this.nums(); this.sub(); this.choice(); for (const k of [...this.marks.keys()]) this.mark(k); this.card('', '', false); }
}
