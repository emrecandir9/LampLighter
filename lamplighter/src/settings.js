// What a player can change, kept between visits. One list makes the page; `use` hands each value to the part of the game it belongs to.
const KEY = 'lamplighter.settings', D = { voice: 100, music: 100, fx: 100, text: 100, look: 100, invert: false, tap: false, calm: matchMedia('(prefers-reduced-motion:reduce)').matches, moments: false };
const ROWS = [['voice', 'Voices', 0, 130], ['music', 'Music', 0, 130], ['fx', 'Engines and effects', 0, 130], ['text', 'Subtitle size', 80, 160], ['look', 'Look speed', 30, 250], ['invert', 'Invert looking up and down'], ['tap', 'Tap for the engine instead of holding'], ['calm', 'Less shaking and flashing'], ['moments', 'List every moment of the game (key J, spoilers)']];
export const S = { ...D }; try { const q = JSON.parse(localStorage.getItem(KEY)) || {}; for (const k in D) if (typeof q[k] === typeof D[k]) S[k] = q[k]; } catch {}
export function settings(G) {
  const box = document.getElementById('rows'), use = () => { G.audio.levels(S.voice / 100, S.music / 100, S.fx / 100); document.documentElement.style.setProperty('--sub', S.text / 100); G.input.sens = S.look / 100; G.input.inv = S.invert ? -1 : 1; G.input.tap = S.tap; G.calm = S.calm; document.body.classList.toggle('moments', S.moments); };
  box.innerHTML = ROWS.map(([k, n, a, b]) => a === undefined ? `<label class="sw"><span>${n}</span><input type="checkbox" data-k="${k}" ${S[k] ? 'checked' : ''}><i></i></label>` : `<label><span>${n}</span><input type="range" data-k="${k}" min="${a}" max="${b}" step="5" value="${S[k]}"><output>${S[k]} %</output></label>`).join('');
  box.oninput = (e) => { const t = e.target, k = t.dataset.k; S[k] = t.type === 'checkbox' ? t.checked : +t.value; if (t.type === 'range') t.nextElementSibling.textContent = `${S[k]} %`; use(); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };
  box.onchange = (e) => { if (e.target.dataset.k === 'voice') G.audio.say('l1'); if (e.target.dataset.k === 'fx') G.audio.fx('lock'); }; use();
}
