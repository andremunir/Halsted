'use strict';
// Halsted 2.0 · Consulta: volumes do manual, leitor de capítulos, referências, busca e revisão espaçada
const VOLS = (window.HALSTED_VOLS || []).slice().sort((a, b) => a.num - b.num);
const CAPS = new Map();
const PCOLORS = ['#3D4BD1', '#0B8A6B', '#C2410C', '#7A4CD9', '#0E7490', '#B45309', '#BE185D', '#4D7C0F', '#475569'];
VOLS.forEach((v) => {
  const partes = [...new Set(v.caps.map((c) => c.parte))];
  v.partes = partes;
  v.caps.forEach((c, i) => { c.vol = v; c.i = i; c.pc = PCOLORS[partes.indexOf(c.parte) % PCOLORS.length]; CAPS.set(c.id, c); });
});
const CARDS = VOLS.flatMap((v) => (v.cards || []).map((c) => ({ ...c, vol: v })));
const STATUS = { validacao: ['Em validação', 'st-val'], prototipo: ['Protótipo', 'st-pro'], escrever: ['A escrever', 'st-esc'], validado: ['Validado', 'st-ok'] };
const BOX = { resumo: ['Resumo de bolso', 'bulb'], atencao: ['Atenção', 'alert'], macete: ['Macete', 'bulb'], pratica: ['Na prática', 'check'], prova: ['Dica de prova', 'star'],
  atualizacao: ['Atualização', 'upload'], reuniao: ['Na reunião', 'toc'], visita: ['Na visita multidisciplinar', 'toc'], burocracia: ['Burocracia', 'log'], validacao: ['Em validação pela coordenação', 'alert'], figura: ['Figura', 'book'], nota: ['Observação', 'toc'] };
const capLabel = (c) => (c.n === 0 ? '' : (typeof c.n === 'number' ? 'Capítulo ' + c.n : 'Anexo ' + c.n));
const capShort = (c) => (c.n === 0 ? '' : String(c.n));

// ---------- Markdown do Halsted ----------
function inl(s, ctx) {
  const keep = [];
  const K = (h, r = '') => '\u0001' + (keep.push({ h, r }) - 1) + '\u0002';
  const raw = (u) => u.replace(/\u0001(\d+)\u0002/g, (m, i) => keep[i].r);
  s = s.replace(/\\([\\`*_{}\[\]()#+\-.!|=:~<>&])/g, (m, c) => K(esc(c), c));
  s = s.replace(/\[\[(ref|calc|cap|reg):([^\]|]+)(?:\|([^\]]+))?\]\]/g, (m, t, a, l) => K(token(t, a.trim(), l, ctx)));
  s = s.replace(/\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)/g, (m, t, u) => K(`<a href="${esc(raw(u))}" target="_blank" rel="noopener">`) + t + K('</a>'));
  s = esc(s);
  s = s.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
  s = s.replace(/(^|[^*\p{L}\d])\*(?!\s)([^*]+?)(?<!\s)\*(?![\p{L}\d*])/gu, '$1<i>$2</i>');
  s = s.replace(/(?<![\p{L}])(PADRÃO|SELEÇÃO|EM EVOLUÇÃO)(?![\p{L}])/gu, (m) => `<span class="selo selo-${m[0] === 'P' ? 'p' : m[0] === 'S' ? 's' : 'e'}">${m}</span>`);
  s = s.replace(/◇/g, '<span class="nv" title="Dado não conferido em fonte primária">◇</span>');
  if (ctx && ctx.hi) s = s.replace(ctx.hi, (m) => `<mark>${m}</mark>`);
  return s.replace(/\u0001(\d+)\u0002/g, (m, i) => keep[i].h);
}
function token(t, a, l, ctx) {
  if (t === 'ref') return `<button class="ref" data-act="ref" data-v="${esc((ctx && ctx.cap ? ctx.cap.id : '') + '|' + a)}" aria-label="Referência ${esc(a)}">${esc(a.replace(/,/g, ', '))}</button>`;
  if (t === 'calc') return CALC[a] ? `<a class="tok" href="#/calc/${esc(a)}">${ic('calc')}${esc(l || CALC[a].nome)}</a>` : esc(l || a);
  if (t === 'cap') return CAPS.has(a) ? `<a href="#/cap/${esc(a)}">${esc(l || CAPS.get(a).titulo)}</a>` : esc(l || a);
  if (t === 'reg') return `<a class="tok" href="#/registrar?proc=${encodeURIComponent(a)}">${esc(l || 'Registrar ' + a)}</a>`;
  return '';
}
const isBlock = (l) => /^(#{1,4} |:::|%% |\|)/.test(l) || /^\s*([-*]|\d+\.) /.test(l);
function md(src, ctx = {}) {
  const L = src.split('\n'), out = []; let i = 0;
  ctx.toc = ctx.toc || [];
  while (i < L.length) {
    const l = L[i]; let m;
    if (!l.trim()) { i++; continue; }
    if ((m = l.match(/^:::(\w+)\s*$/))) {
      const body = []; let j = i + 1;
      while (j < L.length && L[j].trim() !== ':::') body.push(L[j++]);
      const [t, icn] = BOX[m[1]] || ['Nota', 'toc'];
      const inner = md(body.join('\n'), { ...ctx, toc: [] });
      out.push(m[1] === 'figura' ? `<figure class="box box-figura" style="margin:.9em 0"><div class="bt">${ic(icn)}${t}</div>${inner}<p class="muted">Desenho disponível na versão impressa.</p></figure>` : `<aside class="box box-${m[1]}"><div class="bt">${ic(icn)}${t}</div>${inner}</aside>`);
      i = j + 1; continue;
    }
    if ((m = l.match(/^(#{1,4}) (.+)$/))) {
      const lv = Math.max(2, m[1].length), id = 's' + ctx.toc.length;
      if (lv <= 3) ctx.toc.push({ id, t: m[2].replace(/\\/g, ''), lv });
      out.push(`<h${lv} id="${id}">${inl(m[2], ctx)}</h${lv}>`); i++; continue;
    }
    if (l.startsWith('%% ')) { out.push(`<p class="cap">${inl(l.slice(3), ctx)}</p>`); i++; continue; }
    if (l.startsWith('|')) {
      const rows = []; while (i < L.length && L[i].startsWith('|')) rows.push(L[i++]);
      const cells = (r) => r.trim().replace(/^\|/, '').replace(/(?<!\\)\|\s*$/, '').split(/(?<!\\)\|/).map((c) => c.trim());
      let head = null, body = rows;
      if (rows.length > 1 && /^\|?\s*:?-{2,}/.test(rows[1])) { head = cells(rows[0]); body = rows.slice(2); }
      out.push(`<div class="tbl"><table>${head ? '<thead><tr>' + head.map((c) => `<th>${inl(c, ctx)}</th>`).join('') + '</tr></thead>' : ''}<tbody>${body.map((r) => '<tr>' + cells(r).map((c) => `<td>${inl(c, ctx)}</td>`).join('') + '</tr>').join('')}</tbody></table></div>`);
      continue;
    }
    if (/^\s*([-*]|\d+\.) /.test(l)) {
      const ord = /^\s*\d+\. /.test(l), items = [];
      while (i < L.length && L[i].trim() && (/^\s*([-*]|\d+\.) /.test(L[i]) || !isBlock(L[i]))) {
        if (/^\s*([-*]|\d+\.) /.test(L[i])) items.push(L[i].replace(/^\s*([-*]|\d+\.) /, '')); else items[items.length - 1] += '\n' + L[i];
        i++;
      }
      const li = (x) => `<li>${x.split('\n').map((y) => inl(y.replace(/\s+$/, ''), ctx)).join('<br>')}</li>`;
      out.push(ord ? `<ol>${items.map(li).join('')}</ol>` : `<ul>${items.map(li).join('')}</ul>`);
      continue;
    }
    const p = []; while (i < L.length && L[i].trim() && !isBlock(L[i])) p.push(L[i++]);
    out.push('<p>' + p.map((x, k) => inl(x.replace(/\s+$/, ''), ctx) + (k < p.length - 1 ? (/ {2}$/.test(x) ? '<br>' : ' ') : '')).join('') + '</p>');
  }
  return out.join('');
}
const plain = (s) => String(s || '').replace(/\[\[(?:ref|calc|cap|reg):[^\]]*\]\]/g, '').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/\\(.)/g, '$1').replace(/^:::\w*$/gm, '').replace(/^%% /gm, '').replace(/[*#|]/g, ' ').replace(/:?-{3,}:?/g, ' ').replace(/\s+/g, ' ').trim();

// ---------- busca ----------
let IDX = null;
function buildIndex() {
  IDX = [...CAPS.values()].map((c) => { const p = plain(c.md || c.plano || ''); return { c, p, n: norm(p), nt: norm(c.titulo + ' ' + c.parte) }; });
}
function searchCaps(q) {
  if (!IDX) buildIndex();
  const terms = norm(q).split(/\s+/).filter((t) => t.length > 1); if (!terms.length) return [];
  const res = [];
  for (const e of IDX) {
    if (!terms.every((t) => e.nt.includes(t) || e.n.includes(t))) continue;
    let score = 0; for (const t of terms) { if (e.nt.includes(t)) score += 20; let k = 0, pos = -1; while ((pos = e.n.indexOf(t, pos + 1)) >= 0 && k < 30) k++; score += k; }
    const at = e.n.indexOf(terms[0]); const st = Math.max(0, at - 50);
    res.push({ c: e.c, score, snip: at < 0 ? '' : (st ? '…' : '') + e.p.slice(st, st + 150) + '…' });
  }
  return res.sort((a, b) => b.score - a.score);
}

// ---------- revisão espaçada (intervalos de 3, 7, 30 e 90 dias; quem erra volta amanhã) ----------
const INTERVALOS = [3, 7, 30, 90, 180];
function revHoje() {
  const t = today(); if (prefs.rev.d !== t) prefs.rev = { d: t, novos: 0, feitos: 0 };
  const due = CARDS.filter((c) => prefs.cards[c.id] && prefs.cards[c.id].due <= t);
  const novos = CARDS.filter((c) => !prefs.cards[c.id]).slice(0, Math.max(0, 10 - prefs.rev.novos));
  return { due, novos, total: due.length + novos.length };
}
const ui2 = { rev: null, vq: '' };

function stBadge(c) { const [t, k] = STATUS[c.status] || STATUS.validacao; return `<span class="st ${k}">${t}</span>`; }
function capRow(c) {
  const lido = prefs.lidos[c.id], esc_ = c.status === 'escrever';
  return `<a class="item" href="#/cap/${c.id}"><span class="num ${esc_ ? 'dim' : ''}" style="--pc:${c.pc}">${esc(capShort(c)) || ic('book')}</span><div class="grow"><div class="t" ${esc_ ? 'style="color:var(--muted)"' : ''}>${esc(c.titulo)}</div><div class="s">${esc_ ? 'A escrever' : lido ? 'Lido em ' + dataBR(lido) : esc(c.vol.titulo)}</div></div>${prefs.favCap.includes(c.id) ? ic('star', 'fill') : ''}${lido ? ic('check') : ''}${ic('chev', 'chev')}</a>`;
}

VIEWS.consulta = (r) => {
  const vid = r.parts[1];
  if (vid) {
    const v = VOLS.find((x) => x.id === vid); if (!v) return VIEWS.consulta({ parts: ['consulta'], q: {} });
    const caps = v.caps, escritos = caps.filter((c) => c.status !== 'escrever').length, lidos = caps.filter((c) => prefs.lidos[c.id]).length;
    const q = norm(ui2.vq);
    let html = `<div class="card"><div class="row"><div class="grow">${stBadge(v)}</div><div class="muted">${escritos} de ${caps.length} escritos</div></div>
      <p style="margin:10px 0 6px;font:16px/1.5 var(--read)">${esc(v.sub)}</p><div class="muted">${esc(v.autores)}. Validação: ${esc(v.validacao)}. ${esc(v.versao)}.</div>
      ${escritos ? `<div class="line muted" style="margin-top:12px"><span>Lidos</span><b>${lidos} de ${escritos}</b></div><div class="bar"><i style="width:${escritos ? lidos / escritos * 100 : 0}%"></i></div>` : ''}</div>
      <label class="sr" for="vbusca">Filtrar capítulos</label><input id="vbusca" value="${esc(ui2.vq)}" placeholder="Filtrar capítulos deste volume" autocomplete="off" style="margin:0">`;
    for (const p of v.partes) {
      const g = caps.filter((c) => c.parte === p && (!q || norm(c.titulo).includes(q) || String(c.n) === q));
      if (g.length) html += `<div class="listh" style="--pc:${g[0].pc}"><span class="sw"></span>${esc(p)}</div><div class="list">${g.map(capRow).join('')}</div>`;
    }
    return { sec: 'man', title: v.titulo, sub: 'Volume ' + v.num, back: '#/consulta', html };
  }
  const rv = revHoje();
  const recentes = prefs.recentes.map((id) => CAPS.get(id)).filter(Boolean).slice(0, 4), favs = prefs.favCap.map((id) => CAPS.get(id)).filter(Boolean);
  let html = '<div class="warn">Conteúdo em validação pela coordenação. Confira doses e condutas com o preceptor antes de aplicar.</div>';
  if (!VOLS.length) html += '<div class="empty"><b>Nenhum volume publicado</b>Os arquivos de conteúdo ainda não estão no site.</div>';
  html += VOLS.map((v) => { const e = v.caps.filter((c) => c.status !== 'escrever').length;
    return `<a class="door door-man ${v.num === 2 ? 'door-v2' : ''}" href="#/consulta/${v.id}"><div class="dh">${ic('book')}Volume ${v.num}</div><div class="dtext" style="font-size:24px">${esc(v.titulo)}</div><div class="dsub">${e === v.caps.length ? e + ' capítulos' : e + ' de ' + v.caps.length + ' capítulos escritos'}, ${esc((STATUS[v.status] || STATUS.validacao)[0].toLowerCase())}</div></a>`; }).join('');
  html += `<a class="card row" href="#/revisao" style="text-decoration:none"><span class="num" style="--pc:var(--vio)">${ic('cards')}</span><div class="grow"><div class="h2" style="margin:0">Revisão</div><div class="muted">${rv.total ? rv.total + ' cartões para hoje' : 'Nada pendente hoje'}, ${CARDS.length} no total</div></div>${ic('chev', 'chev')}</a>`;
  if (favs.length) html += `<div class="listh">${ic('star', 'fill')}Salvos</div><div class="list">${favs.map(capRow).join('')}</div>`;
  if (recentes.length) html += `<div class="listh">Abertos recentemente</div><div class="list">${recentes.map(capRow).join('')}</div>`;
  return { sec: 'man', title: 'Consulta', sub: 'Manuais do residente HCLPM', html };
};

VIEWS.cap = (r) => {
  const c = CAPS.get(r.parts[1]);
  if (!c) return { sec: 'man', title: 'Capítulo', back: '#/consulta', html: '<div class="empty"><b>Capítulo não encontrado</b>Ele pode ter mudado de número numa versão nova do manual.</div>' };
  if (prefs.recentes[0] !== c.id) { prefs.recentes = [c.id, ...prefs.recentes.filter((x) => x !== c.id)].slice(0, 12); savePrefs(); }
  const v = c.vol, ctx = { cap: c, toc: [] };
  if (r.q.q) { const t = r.q.q.trim().split(/\s+/)[0]; if (t && t.length > 2) ctx.hi = new RegExp('(?<![\\p{L}])' + t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'iu'); }
  const body = c.md ? md(c.md, ctx) : '';
  if (ctx.hi) ctx.hi = null;
  const words = plain(c.md).split(' ').length, fav = prefs.favCap.includes(c.id), lido = prefs.lidos[c.id];
  const prev = v.caps[c.i - 1], next = v.caps[c.i + 1];
  ui2.toc = ctx.toc;
  let html = `<div class="cap-head" style="--pc:${c.pc}"><div class="cap-k">${esc(v.titulo)}${capLabel(c) ? ', ' + esc(capLabel(c).toLowerCase()) : ''}</div><h2 class="cap-title">${esc(c.titulo)}</h2>
    <div class="cap-meta">${stBadge(c)}<span>${esc(c.parte)}</span>${c.md ? `<span>${Math.max(1, Math.round(words / 200))} min de leitura</span>` : ''}</div>
    <div class="tools"><button data-act="favcap" data-v="${c.id}" aria-pressed="${fav}">${ic('star', fav ? 'fill' : '')}${fav ? 'Salvo' : 'Salvar'}</button><button data-act="fonte">${ic('text')}Texto</button>${ctx.toc.length > 2 ? `<button data-act="toc">${ic('toc')}Seções</button>` : ''}</div></div>`;
  const calcs = (c.calcs || []).filter((x) => CALC[x]);
  if (calcs.length || (c.procs || []).length) html += `<div class="chips">${calcs.map((x) => `<a class="chip" href="#/calc/${x}">${ic('calc')}${esc(CALC[x].nome)}</a>`).join('')}${(c.procs || []).map((p) => `<a class="chip sec" href="#/registrar?proc=${encodeURIComponent(p)}">${ic('plus')}Registrar ${esc(p.toLowerCase())}</a>`).join('')}</div>`;
  if (c.status === 'escrever') html += `<div class="reader"><aside class="box box-validacao"><div class="bt">${ic('alert')}Capítulo ainda não escrito</div><p>Faz parte do sumário proposto do ${esc(v.titulo.toLowerCase() === 'cirurgia geral' ? 'Volume 2' : v.titulo)}.</p></aside><h2>O que este capítulo vai trazer</h2><p>${esc(c.plano || '')}</p></div>`;
  else html += `<article class="reader">${body}</article><button class="btn ${lido ? 'ghost' : ''}" data-act="lido" data-v="${c.id}">${ic('check')}${lido ? 'Lido em ' + dataBR(lido) : 'Concluí a leitura'}</button>`;
  html += `<nav class="pn" aria-label="Capítulos vizinhos" style="position:static;border:0;background:none;padding:0">${prev ? `<a href="#/cap/${prev.id}"><span>Anterior</span><b>${esc(prev.titulo)}</b></a>` : '<span></span>'}${next ? `<a href="#/cap/${next.id}"><span>Próximo</span><b>${esc(next.titulo)}</b></a>` : '<span></span>'}</nav>`;
  return { sec: 'man', title: capLabel(c) || v.titulo, sub: v.titulo, back: '#/consulta/' + v.id, html, after: () => { const mk = document.querySelector('.reader mark'); if (mk) mk.scrollIntoView({ block: 'center' }); } };
};

VIEWS.revisao = () => {
  const rv = revHoje();
  if (!ui2.rev) ui2.rev = { fila: [...rv.due, ...rv.novos].map((c) => c.id), i: 0, show: false, ok: 0, err: 0 };
  const s = ui2.rev, id = s.fila[s.i], c = CARDS.find((x) => x.id === id);
  let html;
  if (!c) {
    html = `<div class="empty"><b>${s.ok + s.err ? 'Revisão de hoje concluída' : 'Nada para revisar agora'}</b>${s.ok + s.err ? `Você acertou ${s.ok} de ${s.ok + s.err}.` : 'Volte amanhã; os cartões reaparecem em 3, 7, 30 e 90 dias.'}</div>
      <div class="card"><div class="line"><span>Cartões já vistos</span><b>${Object.keys(prefs.cards).length} de ${CARDS.length}</b></div><div class="bar"><i style="width:${Object.keys(prefs.cards).length / Math.max(1, CARDS.length) * 100}%;background:var(--vio)"></i></div></div>
      <button class="btn ghost" data-act="revmais">Estudar mais 10 cartões novos</button>`;
  } else {
    const cap = CAPS.get(c.cap), ctx = { cap };
    html = `<div class="line muted"><span>${s.i + 1} de ${s.fila.length}</span><span>${prefs.cards[c.id] ? 'Revisão' : 'Novo'}</span></div>
      <div class="flash"><div class="fq ${c.q.length > 140 ? 'long' : ''}">${inl(c.q, ctx)}</div>${s.show ? `<div class="a">${md(c.a, ctx)}</div><div class="acts"><button class="btn err" data-act="revno">Errei</button><button class="btn hit" data-act="revok">Acertei</button></div>` : '<button class="btn" data-act="revshow" style="margin-top:auto">Mostrar resposta</button>'}</div>
      ${cap ? `<a class="link" href="#/cap/${cap.id}">Ver no capítulo: ${esc(cap.titulo)}</a>` : ''}`;
  }
  return { sec: 'man', title: 'Revisão', sub: CARDS.length + ' cartões dos manuais', back: '#/consulta', html };
};

function refsOf(capId, spec) {
  const c = CAPS.get(capId), src = (c && c.refs) || (c && c.vol.refs) || {};
  const ns = [];
  spec.split(',').forEach((p) => { const m = p.match(/^(\d+)-(\d+)$/); if (m) { for (let k = +m[1]; k <= +m[2] && ns.length < 30; k++) ns.push(String(k)); } else ns.push(p.trim()); });
  return ns.map((n) => [n, src[n]]);
}
Object.assign(ACTS, {
  ref(v) {
    const [cid, spec] = v.split('|'), L = refsOf(cid, spec);
    openSheet(`<h3>${L.length > 1 ? 'Referências' : 'Referência'}</h3>${L.map(([n, r]) => `<div class="refi"><b>${esc(n)}.</b> ${r ? esc(r.t) : 'Referência não encontrada nesta versão.'}${r && r.u ? `<div><a class="link" href="${esc(r.u)}" target="_blank" rel="noopener">${ic('ext')}Abrir a fonte</a></div>` : ''}</div>`).join('')}`);
    return 'keep';
  },
  toc() {
    openSheet(`<h3>Seções</h3><div class="stack">${(ui2.toc || []).map((t) => `<button class="item" data-act="totoc" data-v="${t.id}" style="${t.lv === 3 ? 'padding-left:30px' : ''}"><div class="grow t" style="font-weight:${t.lv === 3 ? 600 : 800}">${esc(t.t)}</div></button>`).join('')}</div>`);
    return 'keep';
  },
  totoc(v) { closeSheet(); document.getElementById(v)?.scrollIntoView({ block: 'start' }); return 'keep'; },
  fonte() {
    openSheet(`<h3>Tamanho do texto</h3><div class="chips">${[[15, 'Pequeno'], [17, 'Médio'], [19, 'Grande'], [21, 'Muito grande']].map(([n, l]) => `<button class="chip ${prefs.fonte === n ? 'on' : ''}" data-act="setfonte" data-v="${n}">${l}</button>`).join('')}</div><p class="muted">Vale para todos os capítulos.</p>`);
    return 'keep';
  },
  setfonte(v) { prefs.fonte = +v; savePrefs(); applyTheme(); closeSheet(); return 'keep'; },
  favcap(v) { toast(toggleIn(prefs.favCap, v) ? 'Capítulo salvo' : 'Removido dos salvos'); savePrefs(); },
  lido(v) { if (prefs.lidos[v]) delete prefs.lidos[v]; else { prefs.lidos[v] = today(); toast('Leitura registrada'); } savePrefs(); },
  revshow() { ui2.rev.show = true; },
  revok() { revAnswer(true); },
  revno() { revAnswer(false); },
  revmais() { prefs.rev.novos = Math.max(0, prefs.rev.novos - 10); ui2.rev = null; savePrefs(); }
});
function revAnswer(ok) {
  const s = ui2.rev, id = s.fila[s.i], st = prefs.cards[id];
  if (!st) prefs.rev.novos++;
  const box = ok ? Math.min(INTERVALOS.length, (st ? st.box : 0) + 1) : 0;
  prefs.cards[id] = { box, due: addDays(today(), ok ? INTERVALOS[box - 1] : 1) };
  prefs.rev.feitos++; prefs.revTotal++; savePrefs();
  ok ? s.ok++ : s.err++; s.i++; s.show = false;
}
function perolaDoDia() {
  const pool = [];
  for (const c of CAPS.values()) for (const m of (c.md || '').matchAll(/^:::(macete|prova|pratica)\n([\s\S]*?)\n:::/gm)) if (m[2].length < 420 && !m[2].includes('|')) pool.push({ c, t: m[1], x: m[2] });
  if (!pool.length) return null;
  const d = today(); let h = 0; for (const ch of d) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return pool[h % pool.length];
}
