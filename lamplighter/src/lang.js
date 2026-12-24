// The language of the screen and the voices. The game is written in English; tr() turns each text into Turkish as it reaches the screen.
import { LINES, WHO } from './script.js'; import { TR, WHO_TR } from './tr.js'; import raw from '../tools/lines_tr.txt';
const LT = Object.fromEntries(raw.trim().split('\n').map((l) => l.split('|', 2))), num = (n) => n.replace(/[.,]/g, (c) => c === '.' ? ',' : '.');
export let lang = 'en'; export const missed = new Set();
export function tr(s) {
  if (lang === 'en' || !s) return s; if (TR[s]) return TR[s]; const N = [], k = s.replace(/\d+(?:[.,]\d+)*/g, (n) => (N.push(num(n)), '#')), v = TR[k];
  if (!v && /\p{L}{3}/u.test(k)) missed.add(k); let i = 0; return (v || k).replace(/\$(\d)|#/g, (_, j) => N[j ? j - 1 : i++]);
}
// who a voice belongs to, next to the name for the first few lines
export const role = (w) => ({ E: tr('on the radio in Derinkuyu'), W: tr("the ship's computer") })[w];
export const words = (id) => lang === 'tr' && LT[id] || LINES[id][1], who = (w) => lang === 'tr' ? WHO_TR[w] : WHO[w], voice = (id) => `voice/${lang === 'tr' ? 'tr/' : ''}${id}.mp3`;
// the words that are in the page from the start keep their English next to them
const page = [], attr = []; export function setLang(l) {
  lang = l; document.documentElement.lang = l; if (!page.length) { const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, (n) => /^(SCRIPT|STYLE)$/.test(n.parentNode.nodeName) || !n.nodeValue.trim() ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT); while (w.nextNode()) page.push([w.currentNode, w.currentNode.nodeValue]); for (const e of document.querySelectorAll('[aria-label]')) attr.push([e, e.getAttribute('aria-label')]); }
  for (const [n, s] of page) n.nodeValue = s.replace(s.trim(), () => tr(s.trim())); for (const [e, s] of attr) e.setAttribute('aria-label', tr(s));
}
