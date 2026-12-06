'use strict';
// Halsted 2.0 · utilidades compartilhadas, ícones, preferências, folha inferior e avisos
const VERSAO = '2.0';
const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const norm = (s) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const today = () => new Date().toLocaleDateString('sv-SE');
const addDays = (iso, n) => { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return d.toLocaleDateString('sv-SE'); };
const DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const dataBR = (iso) => iso ? iso.split('-').reverse().join('/') + ' (' + DIAS[new Date(iso + 'T12:00:00').getDay()] + ')' : '';

const ICON = {
  home: '<path d="M3.5 11 12 4l8.5 7"/><path d="M6 9.5V20h12V9.5"/><path d="M10 20v-5h4v5"/>',
  book: '<path d="M4 5.5C6.6 4 9.4 4 12 5.6V20c-2.6-1.6-5.4-1.6-8 0z"/><path d="M20 5.5C17.4 4 14.6 4 12 5.6V20c2.6-1.6 5.4-1.6 8 0z"/>',
  calc: '<rect x="5" y="3" width="14" height="18" rx="3.2"/><path d="M8.5 7.5h7"/><path d="M8.6 12h.01M12 12h.01M15.4 12h.01M8.6 15.8h.01M12 15.8h.01M15.4 15.8h.01"/>',
  log: '<rect x="4.5" y="4" width="15" height="17" rx="2.8"/><path d="M9 4V2.8h6V4"/><path d="m8.5 12 2.3 2.3 4.7-4.6"/><path d="M8.5 17.5h7"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>',
  tune: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.2"/><circle cx="9" cy="17" r="2.2"/>',
  back: '<path d="M15 5 8 12l7 7"/>',
  star: '<path d="m12 3.6 2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.8 1-5.8-4.3-4.1 5.9-.9z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  chev: '<path d="m9.5 5 7 7-7 7"/>',
  cards: '<rect x="3.5" y="7" width="13" height="13" rx="2.6"/><path d="M8 4h9.5A3 3 0 0 1 20.5 7v9.5"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  text: '<path d="M3.5 18 8 6l4.5 12M5.2 14h5.6"/><path d="M14.5 18l3-8 3 8M15.4 15.6h4.2"/>',
  toc: '<path d="M9 6.5h11M9 12h11M9 17.5h11M4.5 6.5h.01M4.5 12h.01M4.5 17.5h.01"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  ext: '<path d="M14 4h6v6M20 4l-9 9"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
  alert: '<path d="M12 3.8 21 19.5H3z"/><path d="M12 10v4.2M12 17h.01"/>',
  bulb: '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.6 10.8c.6.5 1 1.3 1 2.2h5.2c0-.9.4-1.7 1-2.2A6 6 0 0 0 12 3z"/>',
  upload: '<path d="M12 15V4M7.5 8.5 12 4l4.5 4.5"/><path d="M5 15v4h14v-4"/>',
  trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8.5 20.5h7"/>'
};
const ic = (n, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICON[n] || ''}</svg>`;

// Preferências ficam separadas dos registros do logbook (o backup leva as duas)
const PKEY = 'halsted-prefs-v1';
const defPrefs = () => ({ tema: 'auto', fonte: 17, favCalc: ['alvarado', 'air', 'child', 'meld'], favCap: [], recentes: [], lidos: {}, cards: {}, rev: { d: '', novos: 0, feitos: 0 }, revTotal: 0, instalarOk: false });
function cleanPrefs(p) {
  const d = defPrefs();
  if (!p || typeof p !== 'object') return d;
  const ids = (a, n = 200) => Array.isArray(a) ? [...new Set(a.filter((x) => typeof x === 'string' && /^[\w-]{1,40}$/.test(x)))].slice(0, n) : [];
  d.tema = ['auto', 'claro', 'escuro'].includes(p.tema) ? p.tema : 'auto';
  d.fonte = [15, 17, 19, 21].includes(p.fonte) ? p.fonte : 17;
  if (Array.isArray(p.favCalc)) d.favCalc = ids(p.favCalc);
  d.favCap = ids(p.favCap); d.recentes = ids(p.recentes, 12);
  if (p.lidos && typeof p.lidos === 'object') for (const [k, v] of Object.entries(p.lidos)) if (/^[\w-]{1,40}$/.test(k) && /^\d{4}-\d{2}-\d{2}$/.test(v)) d.lidos[k] = v;
  if (p.cards && typeof p.cards === 'object') for (const [k, v] of Object.entries(p.cards)) if (/^[\w-]{1,40}$/.test(k) && v && /^\d{4}-\d{2}-\d{2}$/.test(v.due)) d.cards[k] = { box: Math.max(0, Math.min(5, parseInt(v.box, 10) || 0)), due: v.due };
  if (p.rev && /^\d{4}-\d{2}-\d{2}$/.test(p.rev.d)) d.rev = { d: p.rev.d, novos: parseInt(p.rev.novos, 10) || 0, feitos: parseInt(p.rev.feitos, 10) || 0 };
  d.revTotal = Math.max(0, parseInt(p.revTotal, 10) || 0);
  d.instalarOk = p.instalarOk === true;
  return d;
}
let prefs = defPrefs();
try { const raw = localStorage.getItem(PKEY); if (raw) prefs = cleanPrefs(JSON.parse(raw)); } catch (e) { /* segue com o padrão */ }
function savePrefs() { try { localStorage.setItem(PKEY, JSON.stringify(prefs)); } catch (e) { /* armazenamento cheio ou bloqueado */ } }
function applyTheme() {
  const r = document.documentElement;
  if (prefs.tema === 'auto') delete r.dataset.tema; else r.dataset.tema = prefs.tema;
  r.style.setProperty('--fs', prefs.fonte + 'px');
}
applyTheme();
function toggleIn(arr, v) { const i = arr.indexOf(v); if (i >= 0) arr.splice(i, 1); else arr.unshift(v); return i < 0; }

// Folha inferior e aviso curto
function openSheet(html) {
  const s = $('#sheet');
  s.innerHTML = `<div class="sh" role="dialog" aria-modal="true"><div class="grab"></div>${html}<button class="btn ghost" data-act="closeSheet" style="margin-top:14px">Fechar</button></div>`;
  s.hidden = false; s.querySelector('button')?.focus();
}
function closeSheet() { const s = $('#sheet'); s.hidden = true; s.innerHTML = ''; }
let toastT;
function toast(msg, label, fn) {
  const t = $('#toast'); clearTimeout(toastT);
  t.innerHTML = `<span>${esc(msg)}</span>${label ? `<button type="button">${esc(label)}</button>` : ''}`;
  if (label) t.querySelector('button').onclick = () => { t.innerHTML = ''; fn(); };
  else toastT = setTimeout(() => { t.innerHTML = ''; }, 2600);
}
function download(name, text, type) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
// Cada tela registra uma função em VIEWS e suas ações em ACTS
const VIEWS = {}, ACTS = {};
