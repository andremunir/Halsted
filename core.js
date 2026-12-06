'use strict';
// Halsted 2.0 · navegação, Início, Busca, Ajustes e ciclo de atualização
const TABS = [['home', '#/', 'Início', 'home'], ['man', '#/consulta', 'Consulta', 'book'], ['calc', '#/calc', 'Calculadoras', 'calc'], ['log', '#/logbook', 'Logbook', 'log']];
const SECOF = { consulta: 'man', cap: 'man', revisao: 'man', calc: 'calc', logbook: 'log', registrar: 'log', progresso: 'log', trofeus: 'log', relatorio: 'log' };
const THEME = { home: '#14213D', man: '#3D4BD1', calc: '#E59A00', log: '#0B8A6B' };
function route() {
  const h = (location.hash || '#/').slice(1), [path, qs] = h.split('?');
  const parts = path.split('/').filter(Boolean); if (!parts.length) parts.push('inicio');
  const q = {}; new URLSearchParams(qs || '').forEach((v, k) => { q[k] = v; });
  return { parts, q, key: path };
}
let ui = { lastKey: '', bq: '' };

function saudacao() { const h = new Date().getHours(); return h < 5 ? 'Boa madrugada' : h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite'; }
const firstName = () => (db.perfil.nome || '').trim().split(/\s+/)[0] || '';
let installEvt = null;
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEvt = e; if (route().parts[0] === 'inicio') render(); });

VIEWS.inicio = () => {
  const R = db.registros, rv = typeof revHoje === 'function' ? revHoje() : { total: 0 }, d = backupDays();
  const last = prefs.recentes.map((id) => typeof CAPS !== 'undefined' && CAPS.get(id)).find(Boolean);
  const nCaps = typeof CAPS !== 'undefined' ? [...CAPS.values()].filter((c) => c.status !== 'escrever').length : 0;
  const favs = prefs.favCalc.map((i) => CALC[i]).filter(Boolean).slice(0, 4);
  const per = typeof perolaDoDia === 'function' ? perolaDoDia() : null;
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent), standalone = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
  let h = '';
  if (!standalone && !prefs.instalarOk && (ios || installEvt)) h += `<div class="note row"><div class="grow"><b>Instale o Halsted</b><div class="muted">${ios ? 'No Safari, toque em Compartilhar e depois em Adicionar à Tela de Início.' : 'Ele abre como app e funciona sem internet.'}</div></div>${installEvt ? '<button class="btn small" data-act="instalar">Instalar</button>' : ''}<button class="hbtn" data-act="instok" aria-label="Dispensar">${ic('x')}</button></div>`;
  h += `<div class="door door-log" role="link" tabindex="0" data-go="#/logbook"><div class="dh">${ic('log')}Logbook</div><div class="big">${R.length}</div><div class="dsub">${R.length === 1 ? 'cirurgia registrada' : 'cirurgias registradas'}${R.length ? ', ' + R.filter((r) => r.papel === 'Principal').length + ' como principal' : ''}</div><a class="dbtn" href="#/registrar">${ic('plus')}Registrar</a></div>`;
  h += `<div class="grid2"><a class="door door-man" href="${last ? '#/cap/' + last.id : '#/consulta'}"><div class="dh">${ic('book')}Consulta</div><div class="dtext">${last ? esc(last.titulo) : nCaps + ' capítulos'}</div><div class="dsub">${last ? 'Continuar lendo' : 'Dois volumes do manual'}</div></a>
    <div class="door door-calc" role="link" tabindex="0" data-go="#/calc"><div class="dh">${ic('calc')}Calculadoras</div><div class="mini">${favs.map((c) => `<a href="#/calc/${c.id}">${esc(c.nome)}</a>`).join('')}</div></div></div>`;
  if (rv.total) h += `<a class="card row" href="#/revisao" style="text-decoration:none"><span class="num" style="--pc:var(--vio)">${ic('cards')}</span><div class="grow"><div class="h2" style="margin:0">Revisão de hoje</div><div class="muted">${rv.total} cartões, uns 5 minutos</div></div><span class="btn small" style="background:var(--vio);color:#fff">Começar</span></a>`;
  if (per) h += `<a class="card pearl" href="#/cap/${per.c.id}" style="text-decoration:none"><div class="pk">${{ macete: 'Macete do dia', prova: 'Dica de prova do dia', pratica: 'Na prática' }[per.t]}</div><p>${inl(per.x.replace(/\n/g, ' '), { cap: per.c })}</p><div class="muted" style="margin-top:8px">${esc(per.c.titulo)}</div></a>`;
  if (R.length && (d === null || d > 14)) h += `<div class="warn">${d === null ? 'Você ainda não fez backup do logbook.' : 'Último backup há ' + d + ' dias.'} <a class="link" href="#/ajustes">Fazer agora</a></div>`;
  return { sec: 'home', title: saudacao() + (firstName() ? ', ' + firstName() : ''), sub: 'Halsted, Cirurgia Geral HCLPM', hdx: `<button class="hsearch" data-go="#/busca">${ic('search')}<span>Buscar capítulo, escore ou cirurgia</span></button>`, actions: `<a class="hbtn" href="#/ajustes" aria-label="Ajustes">${ic('tune')}</a>`, html: h };
};

VIEWS.busca = () => {
  const q = ui.bq.trim(), nq = norm(q);
  let res = '';
  if (nq.length >= 2) {
    const caps = typeof searchCaps === 'function' ? searchCaps(q).slice(0, 25) : [];
    const calcs = CALCS.filter((c) => norm(c.nome + ' ' + c.desc + ' ' + c.busca).includes(nq));
    const procs = names().filter(([n]) => norm(n).includes(nq)).slice(0, 6);
    if (calcs.length) res += `<div class="listh">Calculadoras</div><div class="list">${calcs.map((c) => `<a class="item calc-row" href="#/calc/${c.id}"><span class="num">${ic('calc')}</span><div class="grow"><div class="t">${esc(c.nome)}</div><div class="s">${esc(c.desc)}</div></div>${ic('chev', 'chev')}</a>`).join('')}</div>`;
    if (caps.length) res += `<div class="listh">No manual</div><div class="list">${caps.map(({ c, snip }) => `<a class="item" href="#/cap/${c.id}?q=${encodeURIComponent(q)}"><span class="num ${c.status === 'escrever' ? 'dim' : ''}" style="--pc:${c.pc}">${esc(capShort(c)) || ic('book')}</span><div class="grow"><div class="t">${esc(c.titulo)}</div><div class="s">${esc(snip || c.vol.titulo)}</div></div></a>`).join('')}</div>`;
    if (procs.length) res += `<div class="listh">No seu logbook</div><div class="list">${procs.map(([n, k]) => `<a class="item" href="#/progresso"><span class="num" style="--pc:var(--log)">${k}</span><div class="grow"><div class="t">${esc(n)}</div><div class="s">${k === 1 ? '1 registro' : k + ' registros'}</div></div></a>`).join('')}</div>`;
    if (!res) res = `<div class="empty"><b>Nada encontrado para "${esc(q)}"</b>Tente outra palavra ou sem acento.</div>`;
  } else res = '<div class="muted">Busca nos dois volumes do manual, nas calculadoras e no seu logbook. Funciona sem internet.</div>';
  return { sec: 'home', title: 'Buscar', back: '#/', hdx: `<label class="sr" for="gbusca">Buscar</label><input id="gbusca" value="${esc(ui.bq)}" placeholder="Ex.: Child, colangite, FLOT, apendicectomia" autocomplete="off" enterkeyhint="search" style="margin:0;border:0">`, html: `<div id="bres" class="stack">${res}</div>`, focus: '#gbusca' };
};

VIEWS.ajustes = () => {
  const p = db.perfil, temas = [['auto', 'Automático'], ['claro', 'Claro'], ['escuro', 'Escuro']];
  const vols = typeof VOLS !== 'undefined' ? VOLS.map((v) => `${v.titulo}: ${v.versao}`).join('. ') : '';
  const html = card('Perfil', `<div class="stack"><label>Nome<input id="nome" value="${esc(p.nome)}"></label><div class="grid2"><label>CRM<input id="crm" value="${esc(p.crm)}"></label><label>Início da residência<input id="inicio" type="month" value="${p.inicio}"></label></div><button class="btn" data-act="perfil">Salvar perfil</button></div>`)
    + card('Aparência', `<div class="muted" style="margin-bottom:8px">Tema</div><div class="chips">${temas.map(([k, l]) => `<button class="chip ${prefs.tema === k ? 'on' : ''}" data-act="tema" data-v="${k}">${l}</button>`).join('')}</div><div class="muted" style="margin:14px 0 8px">Texto dos capítulos</div><div class="chips">${[[15, 'Pequeno'], [17, 'Médio'], [19, 'Grande'], [21, 'Muito grande']].map(([n, l]) => `<button class="chip ${prefs.fonte === n ? 'on' : ''}" data-act="setfonte" data-v="${n}">${l}</button>`).join('')}</div>`)
    + card('Backup', `<div class="muted">Logbook, capítulos salvos e progresso da revisão ficam só neste aparelho. Último backup: ${db.backup ? dataBR(db.backup) : 'nunca'}.</div><div class="warn" style="margin:10px 0">O backup contém RH de pacientes. Guarde em local autorizado pela instituição; não envie por WhatsApp nem e-mail pessoal.</div><div class="stack"><button class="btn" data-act="export">Exportar backup</button><label>Importar backup ou histórico (.json)<input id="file" type="file" accept=".json,application/json"></label></div>`)
    + card('Apagar', `<button class="btn ghost" data-act="wipe">Apagar tudo deste aparelho</button>`)
    + card('Sobre', `<div class="stack"><div>Halsted ${VERSAO}. ${esc(vols)}.</div><div class="muted">Ferramenta de apoio para os residentes de Cirurgia Geral do HCLPM. Não substitui a avaliação clínica, o protocolo institucional nem o preceptor. Conteúdo em validação pela coordenação.</div><div class="muted">Funciona sem internet depois da primeira abertura.${storageOk ? '' : ' Armazenamento indisponível neste navegador.'}</div></div>`);
  return { sec: 'home', title: 'Ajustes', back: '#/', html };
};

function render(top) {
  const r = route(), name = VIEWS[r.parts[0]] ? r.parts[0] : 'inicio';
  r.fresh = ui.lastKey !== r.key;
  let v;
  try { v = VIEWS[name](r); } catch (e) { console.error(e); v = { sec: 'home', title: 'Algo deu errado', back: '#/', html: `<div class="warn">Não foi possível abrir esta tela (${esc(e.message)}). Volte ao início e tente de novo.</div>` }; }
  const sec = v.sec || SECOF[name] || 'home';
  document.body.dataset.sec = sec;
  $('meta[name=theme-color]').setAttribute('content', THEME[sec]);
  document.title = (v.title && name !== 'inicio' ? v.title + ', ' : '') + 'Halsted';
  $('#back').hidden = !v.back; $('#back').dataset.go = v.back || '';
  $('#title').textContent = v.title || 'Halsted'; $('#sub').textContent = v.sub || '';
  $('#hdact').innerHTML = v.actions || '';
  $('#hdx').innerHTML = v.hdx || '';
  $('#app').innerHTML = v.html + '<datalist id="procs">' + names().map(([n]) => `<option value="${esc(n)}">`).join('') + '</datalist>';
  $('#bar').innerHTML = v.bar || ''; document.body.classList.toggle('hasbar', !!v.bar);
  $('#nav').innerHTML = '<div class="tabs">' + TABS.map(([k, href, l, icn]) => `<a href="${href}" data-t="${k}" ${k === sec ? 'aria-current="page"' : ''}>${ic(icn)}${l}</a>`).join('') + '</div>';
  if (top || ui.lastKey !== r.key) scrollTo(0, 0);
  ui.lastKey = r.key;
  if (v.focus) { const f = $(v.focus); if (f && document.activeElement !== f) { f.focus(); f.setSelectionRange(f.value.length, f.value.length); } }
  if (v.after) v.after();
}

Object.assign(ACTS, {
  closeSheet() { closeSheet(); return 'keep'; },
  tema(v) { prefs.tema = v; savePrefs(); applyTheme(); },
  instok() { prefs.instalarOk = true; savePrefs(); },
  async instalar() { if (installEvt) { installEvt.prompt(); await installEvt.userChoice; installEvt = null; render(); } return 'keep'; },
  perfil() { db.perfil = { nome: $('#nome').value.trim().slice(0, 80), crm: $('#crm').value.trim().slice(0, 20), inicio: $('#inicio').value || '2024-03' }; save(); toast('Perfil salvo'); },
  export() { db.backup = today(); save(); download('halsted-backup-' + today() + '.json', JSON.stringify({ ...db, prefs }, null, 1), 'application/json'); toast('Backup exportado'); },
  wipe() { if (confirm('Apagar todos os registros, capítulos salvos e o progresso da revisão deste aparelho? Não há como desfazer sem backup.')) { db = empty(); save(); prefs = defPrefs(); savePrefs(); applyTheme(); toast('Dados apagados'); } }
});

document.addEventListener('click', (e) => {
  const g = e.target.closest('[data-go]');
  if (g && !e.target.closest('a[href]:not([data-go]), [data-act]')) { e.preventDefault(); if (g.dataset.go) location.hash = g.dataset.go; return; }
  if (e.target.id === 'sheet') { closeSheet(); return; }
  const b = e.target.closest('[data-act]'); if (!b) return;
  const a = b.dataset.act, v = b.dataset.v;
  let res;
  if (a.startsWith('f-')) { const k = a.slice(2); lb.form[k] = k === 'autonomia' && lb.form[k] === v ? '' : v; } else if (ACTS[a]) res = ACTS[a](v);
  if (res instanceof Promise) return;
  if (res !== 'keep') render(res === 'top');
});
document.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-go][role=link]')) { e.preventDefault(); location.hash = e.target.dataset.go; } if (e.key === 'Escape' && !$('#sheet').hidden) closeSheet(); });
document.addEventListener('input', (e) => {
  const { id, value } = e.target;
  const keepFocus = (sel) => { render(); const i = $(sel); if (i) { i.focus(); i.setSelectionRange(value.length, value.length); } };
  if (['q', 'rh', 'mes', 'preceptor', 'duracao'].includes(id) && lb.form) {
    lb.form[id] = value;
    if (id === 'rh') { lb.form.rh = e.target.value = value.replace(/\D/g, ''); }
    if (id === 'q') { const s = value.trim() ? names().map((x) => x[0]).filter((n) => norm(n).includes(norm(value))).slice(0, 4) : []; $('#sugg').innerHTML = s.map((n) => `<button class="chip" data-act="addproc" data-v="${esc(n)}">${esc(n)}</button>`).join(''); }
  }
  if (e.target.classList.contains('mf')) { cs.v[id.slice(2)] = value; const c = CALC[cs.id], R = calcResult(c); $('#res').outerHTML = resultCard(c, R); $('#bar').innerHTML = resultBar(c, R); }
  if (id === 'cbusca') { cs.q = value; keepFocus('#cbusca'); }
  if (id === 'busca') { lb.q = value; keepFocus('#busca'); }
  if (id === 'lbusca') { lb.lq = value; lb.lim = 40; keepFocus('#lbusca'); }
  if (id === 'vbusca') { ui2.vq = value; keepFocus('#vbusca'); }
  if (id === 'gbusca') { ui.bq = value; const v = VIEWS.busca(); $('#app').innerHTML = v.html; }
});
document.addEventListener('change', async (e) => {
  const { id, value, files } = e.target;
  if (id === 'pap') { lb.pap = value; render(); }
  if (id === 'car') { lb.car = value; render(); }
  if (id === 'anexo') { lb.anexo = e.target.checked; render(); }
  if (id === 'file' && files[0]) {
    try {
      const raw = JSON.parse(await files[0].text()), d = clean(raw);
      const have = new Map(db.registros.map((r) => [r.id, r])), novos = d.registros.filter((r) => !have.has(r.id));
      const add = novos.filter((r) => !db.registros.some((x) => isDup(r, x))), skip = novos.length - add.length;
      const fill = d.registros.filter((r) => r.rh && have.has(r.id) && !have.get(r.id).rh);
      if (confirm('Importar ' + add.length + ' registros novos, completar o RH de ' + fill.length + ' e ignorar ' + skip + ' possíveis duplicatas?')) {
        fill.forEach((r) => { have.get(r.id).rh = r.rh; }); db.registros.push(...add);
        if (!db.perfil.nome) db.perfil = d.perfil;
        const mk = new Set(db.metas.map((m) => m.proc)); db.metas.push(...d.metas.filter((m) => !mk.has(m.proc))); save();
        if (raw.prefs) { const p = cleanPrefs(raw.prefs); prefs.favCap = [...new Set([...prefs.favCap, ...p.favCap])]; prefs.favCalc = [...new Set([...prefs.favCalc, ...p.favCalc])]; prefs.lidos = { ...p.lidos, ...prefs.lidos }; prefs.cards = { ...p.cards, ...prefs.cards }; prefs.revTotal = Math.max(prefs.revTotal, p.revTotal); savePrefs(); }
        toast(add.length + ' importados, ' + fill.length + ' com RH completado, ' + skip + ' ignorados');
      }
    } catch (err) { toast('Falha ao importar: ' + err.message); }
    e.target.value = ''; render();
  }
});
window.addEventListener('hashchange', () => { closeSheet(); lb.msg = ''; render(true); });

if (navigator.storage?.persist) navigator.storage.persist();
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === '127.0.0.1')) {
  navigator.serviceWorker.register('sw.js').then((reg) => {
    const offer = (w) => toast('Versão nova do Halsted pronta', 'Atualizar', () => w.postMessage('skip'));
    if (reg.waiting && navigator.serviceWorker.controller) offer(reg.waiting);
    reg.addEventListener('updatefound', () => { const w = reg.installing; w && w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) offer(w); }); });
  }).catch(() => {});
  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (!reloading) { reloading = true; location.reload(); } });
}
render(true);
