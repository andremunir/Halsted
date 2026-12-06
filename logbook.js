'use strict';
// Halsted 2.0 · Logbook. Mesmo armazenamento e formato de backup das versões 1.x (chave e v:1).
const KEY = 'diario-cirurgico-v1';
const VIAS = ['Aberta', 'Vídeo', 'Robótica', 'Endoscópica', 'Percutânea'];
const CARS = ['Eletiva', 'Urgência', 'Emergência', 'Ambulatorial'];
const PAPEIS = ['Principal', '1º aux', '2º aux', '3º aux', '4º aux', 'Instrumentei', 'Ensinei'];
const AUTO = ['Demonstração', 'Ajuda ativa', 'Ajuda passiva', 'Só supervisão'];
const CNRM = [['R1', 'Traqueostomia', /^traqueostomia/], ['R1', 'Hérnia umbilical ou epigástrica', /umbilical|epigastrica/], ['R1', 'Exéreses', /exerese/], ['R2', 'Laparotomia exploradora', /^laparotomia/], ['R2', 'Apendicectomia', /^apendic/], ['R2', 'Colecistectomia', /^colecist/], ['R2', 'Colostomia', /^colostomia/], ['R2', 'Hemorroidectomia', /^hemorroid/], ['R3', 'Gastrectomia', /^gastrectomia/], ['R3', 'Hérnia recidivada', /recidivada/], ['R3', 'Tireoidectomia', /^tireoidectomia/]];
const empty = () => ({ v: 1, perfil: { nome: '', crm: '', inicio: '2024-03' }, registros: [], metas: [], backup: '' });

// Tudo que vem de arquivo ou do armazenamento passa por aqui
function clean(d) {
  if (!d || d.v !== 1 || !Array.isArray(d.registros)) throw new Error('o arquivo não é um backup do Halsted nem do Diário.');
  const str = (x, n = 80) => typeof x === 'string' ? x.slice(0, n) : '';
  const one = (x, l) => l.includes(x) ? x : '';
  const o = empty();
  o.perfil = { nome: str(d.perfil?.nome), crm: str(d.perfil?.crm, 20), inicio: /^\d{4}-\d{2}$/.test(d.perfil?.inicio) ? d.perfil.inicio : '2024-03' };
  o.registros = d.registros.filter((r) => r && /^\d{4}-(0[1-9]|1[0-2])$/.test(r.mes) && Array.isArray(r.procs)).map((r) => ({ id: /^[\w-]{1,40}$/.test(r.id) ? r.id : uid(), mes: r.mes, procs: r.procs.map((p) => str(p, 120).trim()).filter(Boolean), via: one(r.via, VIAS), carater: one(r.carater, CARS), papel: one(r.papel, PAPEIS), autonomia: one(r.autonomia, AUTO), preceptor: str(r.preceptor), rh: typeof r.rh === 'string' && /^\d{1,12}$/.test(r.rh) ? r.rh : '', duracao: Number(r.duracao) > 0 ? Math.min(1440, Math.round(Number(r.duracao))) : '', origem: r.origem === 'tasy' ? 'tasy' : 'manual' })).filter((r) => r.procs.length);
  o.metas = (Array.isArray(d.metas) ? d.metas : []).map((m) => ({ proc: str(m.proc, 120), alvo: Math.max(1, Math.min(999, parseInt(m.alvo, 10) || 1)) })).filter((m) => m.proc);
  o.backup = /^\d{4}-\d{2}-\d{2}$/.test(d.backup) ? d.backup : '';
  return o;
}
let db = empty(), storageOk = true;
try { const raw = localStorage.getItem(KEY); if (raw) db = clean(JSON.parse(raw)); } catch (e) { storageOk = false; }
function save() { try { localStorage.setItem(KEY, JSON.stringify(db)); storageOk = true; } catch (e) { storageOk = false; alert('Não foi possível gravar neste aparelho. Exporte um backup agora.'); } }

const lb = { form: null, msg: '', q: '', modo: 'meus', open: '', per: 'Tudo', pap: 'Todos', car: 'Todos', medal: 0, anexo: false, lq: '', lim: 40 };
const mask = (rh) => rh ? 'RH •••' + rh.slice(-3) : 'sem RH';
const isDup = (a, b) => a.rh && a.rh === b.rh && a.mes === b.mes && a.procs.some((p) => b.procs.some((q) => norm(p) === norm(q)));
const blank = () => ({ id: '', mes: today().slice(0, 7), procs: [], q: '', rh: '', via: 'Aberta', carater: 'Eletiva', papel: '', autonomia: '', preceptor: '', duracao: '' });
const ML = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const MLL = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const mes = (m) => ML[+m.slice(5) - 1] + '/' + m.slice(2, 4);
const sorted = () => [...db.registros].sort((a, b) => a.mes.localeCompare(b.mes));
function ano(m) { const [y, mm] = db.perfil.inicio.split('-').map(Number); const n = (+m.slice(0, 4) - y) * 12 + (+m.slice(5) - mm); return n < 0 ? 'Antes' : 'R' + (Math.floor(n / 12) + 1); }
const names = () => { const c = new Map(); db.registros.forEach((r) => r.procs.forEach((p) => c.set(p, (c.get(p) || 0) + 1))); return [...c].sort((a, b) => b[1] - a[1]); };
const withProc = (re, list = db.registros) => list.filter((r) => r.procs.some((p) => re.test(norm(p))));
const chipsL = (act, list, cur) => '<div class="chips">' + list.map((x) => `<button type="button" class="chip ${x === cur ? 'on' : ''}" aria-pressed="${x === cur}" data-act="${act}" data-v="${esc(x)}">${esc(x)}</button>`).join('') + '</div>';
const bars = (pairs) => { const max = Math.max(1, ...pairs.map((p) => p[1])); return pairs.map(([l, v]) => `<div style="margin-bottom:8px"><div class="line"><span>${esc(l)}</span><b>${v}</b></div><div class="bar"><i style="width:${v / max * 100}%"></i></div></div>`).join('') || '<div class="muted">Sem registros.</div>'; };
const card = (t, h) => `<div class="card">${t ? `<h2>${t}</h2>` : ''}${h}</div>`;
const rec = (r) => `<div class="rec"><div class="grow"><div class="t">${esc(r.procs.join(' + '))}</div><div class="s">${[mes(r.mes), mask(r.rh), r.papel || 'sem papel', r.carater || 'sem caráter', r.autonomia, r.origem === 'tasy' ? 'Tasy' : ''].filter(Boolean).map(esc).join(', ')}</div><div class="acts"><a class="link" href="#/registrar/${r.id}">Editar</a><button class="link" data-act="del" data-v="${r.id}">Excluir</button></div></div></div>`;
const backupDays = () => db.backup ? Math.floor((Date.parse(today()) - Date.parse(db.backup)) / 864e5) : null;
const LTABS = [['logbook', 'Registros'], ['progresso', 'Progresso'], ['trofeus', 'Troféus'], ['relatorio', 'Relatório']];
const lnav = (cur) => `<div class="seg" role="tablist">${LTABS.map(([k, l]) => `<button data-go="#/${k}" ${k === cur ? 'aria-current="page"' : ''}>${l}</button>`).join('')}</div>`;
const fab = '<a class="fab" href="#/registrar">' + ic('plus') + 'Registrar</a>';
const chapterFor = (p) => { if (typeof CAPS === 'undefined') return null; const n = norm(p); for (const c of CAPS.values()) if ((c.procs || []).some((x) => n.startsWith(norm(x)))) return c; return null; };

VIEWS.logbook = () => {
  const R = db.registros, d = backupDays();
  let h = `<div class="grid3">${[[R.length, 'cirurgias'], [R.filter((r) => r.papel === 'Principal').length, 'como principal'], [R.filter((r) => r.autonomia).length, 'com autonomia']].map(([n, l]) => `<div class="stat"><div class="big">${n}</div><div class="muted">${l}</div></div>`).join('')}</div>`;
  if (!R.length) h += '<div class="empty"><b>Seu logbook está vazio</b>Registre uma cirurgia ou, em Ajustes, importe seu histórico.</div>';
  else if (d === null || d > 14) h += `<div class="warn">${d === null ? 'Você ainda não fez backup.' : 'Último backup há ' + d + ' dias.'} Os registros ficam só neste aparelho. <a class="link" href="#/ajustes">Fazer backup</a></div>`;
  h += card('Metas', (db.metas.map((m, i) => { const n = withProc(new RegExp('^' + norm(m.proc).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$')).length; return `<div style="margin-bottom:10px"><div class="line"><span>${esc(m.proc)}</span><b>${n} de ${m.alvo}</b></div><div class="bar"><i style="width:${Math.min(100, n / m.alvo * 100)}%"></i></div><button class="link" data-act="delmeta" data-v="${i}">Remover</button></div>`; }).join('') || '<div class="muted" style="margin-bottom:8px">Defina quantos casos quer fazer de um procedimento.</div>') + `<div class="grid2"><label>Procedimento<input id="mproc" list="procs"></label><label>Alvo<input id="malvo" type="number" min="1" inputmode="numeric"></label></div><button class="btn ghost" data-act="addmeta" style="margin-top:10px">Adicionar meta</button>`);
  if (R.length) {
    const q = norm(lb.lq), L = sorted().reverse().filter((r) => !q || norm(r.procs.join(' ') + ' ' + r.preceptor).includes(q));
    h += `<label class="sr" for="lbusca">Buscar nos registros</label><input id="lbusca" value="${esc(lb.lq)}" placeholder="Buscar procedimento ou preceptor" autocomplete="off" style="margin:0">`;
    let cur = '', grp = '';
    L.slice(0, lb.lim).forEach((r) => { if (r.mes !== cur) { if (grp) h += grp + '</div>'; cur = r.mes; h += `<div class="mgrp">${MLL[+r.mes.slice(5) - 1]} de ${r.mes.slice(0, 4)}</div>`; grp = '<div class="list">'; } grp += rec(r); });
    if (grp) h += grp + '</div>';
    if (L.length > lb.lim) h += `<button class="btn ghost" data-act="mais">Mostrar mais (${L.length - lb.lim})</button>`;
    if (!L.length) h += '<div class="empty"><b>Nada encontrado</b>Tente outra palavra.</div>';
  }
  return { sec: 'log', title: 'Logbook', sub: db.perfil.nome || 'Cirurgia Geral HCLPM', hdx: lnav('logbook'), html: h, bar: fab };
};

VIEWS.registrar = (r) => {
  const id = r.parts[1];
  if (!lb.form || (id && lb.form.id !== id) || (!id && lb.form.id)) {
    if (id) { const x = db.registros.find((y) => y.id === id); lb.form = x ? { ...x, procs: [...x.procs], q: '' } : blank(); } else lb.form = blank();
  }
  if (!id && r.q.proc && !lb.form.procs.includes(r.q.proc.slice(0, 120))) lb.form.procs.push(r.q.proc.slice(0, 120));
  const f = lb.form, all = names().map((x) => x[0]);
  const grp = (label, act, list, val) => `<div class="q"><div class="ql">${label}</div>${chipsL(act, list, val)}</div>`;
  const html = `${lb.msg ? `<div class="warn" role="status">${esc(lb.msg)}</div>` : ''}
    <div class="q"><label for="q">Procedimento</label><input id="q" value="${esc(f.q)}" placeholder="Digite qualquer procedimento" autocomplete="off"><div id="sugg" class="chips" style="margin-top:8px"></div>
    <button class="btn ghost small" data-act="addtyped" style="margin-top:8px">${ic('plus')}Adicionar à cirurgia</button>
    ${f.procs.length ? `<div class="chips" style="margin-top:10px">${f.procs.map((p, i) => `<button class="chip on" data-act="rmproc" data-v="${i}" aria-label="Remover ${esc(p)}">${esc(p)} ×</button>`).join('')}</div>` : ''}
    ${all.length ? `<div class="muted" style="margin:12px 0 6px">Seus mais frequentes</div>${chipsL('addproc', all.slice(0, 6), '')}` : ''}</div>
    <div class="q"><div class="grid2"><label>RH do paciente<input id="rh" inputmode="numeric" autocomplete="off" maxlength="12" value="${esc(f.rh)}"></label><label>Mês<input id="mes" type="month" value="${f.mes}"></label></div><div class="muted" style="margin-top:8px">Do paciente, registre só o RH. Nunca nome, iniciais ou leito.</div></div>
    ${grp('Seu papel', 'f-papel', PAPEIS, f.papel)}${grp('Via', 'f-via', VIAS, f.via)}${grp('Caráter', 'f-carater', CARS, f.carater)}${grp('Autonomia (opcional)', 'f-autonomia', AUTO, f.autonomia)}
    <div class="q"><div class="grid2"><label>Preceptor (opcional)<input id="preceptor" value="${esc(f.preceptor)}"></label><label>Minutos (opcional)<input id="duracao" type="number" min="1" inputmode="numeric" value="${esc(f.duracao)}"></label></div></div>
    <button class="btn" data-act="saverec">${f.id ? 'Salvar alterações' : 'Salvar no logbook'}</button>`;
  return { sec: 'log', title: f.id ? 'Editar registro' : 'Registrar cirurgia', sub: 'Logbook', back: '#/logbook', html };
};

VIEWS.progresso = () => {
  let items;
  if (lb.modo === 'meus') items = names().map(([n]) => ({ n, list: db.registros.filter((r) => r.procs.includes(n)) }));
  else items = CNRM.map(([a, n, re]) => ({ n: a + ', ' + n, list: withProc(re) }));
  items = items.filter((x) => norm(x.n).includes(norm(lb.q)));
  const max = Math.max(1, ...items.map((x) => x.list.length));
  const html = chipsL('modo', ['Meus procedimentos', 'Comparar com CNRM'], lb.modo === 'meus' ? 'Meus procedimentos' : 'Comparar com CNRM') + `<label class="sr" for="busca">Buscar</label><input id="busca" value="${esc(lb.q)}" placeholder="Buscar procedimento" style="margin:0">` + (lb.modo === 'cnrm' ? '<div class="warn">Exemplos da matriz CNRM, para conferir com a versão vigente.</div>' : '') + (items.map((x) => {
    const l = [...x.list].sort((a, b) => a.mes.localeCompare(b.mes)), open = lb.open === x.n, cap = chapterFor(x.n);
    return `<div class="card"><button data-act="open" data-v="${esc(x.n)}" aria-expanded="${open}" style="width:100%;border:0;background:none;padding:0;text-align:left;font:inherit;color:inherit;min-height:34px;cursor:pointer"><div class="line"><span>${esc(x.n)}</span><b>${l.length}</b></div><div class="bar"><i style="width:${l.length / max * 100}%"></i></div></button>${open && l.length ? `<div class="muted" style="margin-top:8px">Primeira em ${mes(l[0].mes)}, última em ${mes(l.at(-1).mes)}</div><div style="margin-top:8px">${bars(PAPEIS.map((p) => [p, l.filter((r) => r.papel === p).length]).filter((p) => p[1]))}</div><h2>Autonomia ao longo dos casos</h2>${l.filter((r) => r.autonomia).map((r, i) => `<div class="line muted"><span>Caso ${i + 1}, ${mes(r.mes)}</span><span>${esc(r.autonomia)}</span></div>`).join('') || '<div class="muted">Sem autonomia registrada.</div>'}<div class="row" style="margin-top:6px">${lb.modo === 'meus' ? '<button class="link" data-act="rename" data-v="' + esc(x.n) + '">Renomear ou juntar</button>' : ''}${cap ? `<a class="link" href="#/cap/${cap.id}">Ler no manual</a>` : ''}</div>` : ''}</div>`;
  }).join('') || '<div class="empty"><b>Nada por aqui ainda</b>Os procedimentos aparecem conforme você registra.</div>');
  return { sec: 'log', title: 'Progresso', sub: 'Logbook', hdx: lnav('progresso'), html, bar: fab };
};

function trophyList() {
  const R = db.registros, byM = {}; R.forEach((r) => { byM[r.mes] = (byM[r.mes] || 0) + 1; });
  const lidos = Object.keys(prefs.lidos).length;
  return [['Primeiro corte', 'Primeiro registro no logbook', R.length, 1, '1'], ['Centenário', '100 cirurgias em sala', R.length, 100, '100'], ['É com você', 'Primeira como principal', R.filter((r) => r.papel === 'Principal').length, 1, '1º'], ['Repertório', '20 procedimentos diferentes', names().length, 20, '20'], ['Via aérea', '10 traqueostomias', withProc(/^traqueostomia/).length, 10, 'TQT'], ['Mês insano', '12 cirurgias no mesmo mês', Math.max(0, ...Object.values(byM)), 12, '12'], ['Olho na tela', '10 cirurgias por vídeo', R.filter((r) => r.via === 'Vídeo' || r.procs.some((p) => /video/.test(norm(p)))).length, 10, 'VL'], ['Solo', '5 casos só com supervisão', R.filter((r) => r.autonomia === 'Só supervisão').length, 5, 'S'], ['Mestre', 'Ensinou um procedimento', R.filter((r) => r.papel === 'Ensinei').length, 1, 'M'], ['Leitor', '10 capítulos lidos até o fim', lidos, 10, 'L'], ['Memória', '100 cartões revisados', prefs.revTotal, 100, 'R']];
}
VIEWS.trofeus = () => {
  const L = trophyList(), [n, d, v, g] = L[lb.medal] || L[0], got = L.filter((x) => x[2] >= x[3]).length;
  const html = `<div class="card" style="background:var(--navy);color:#fff;border:0"><div class="muted" style="color:#C9D4E3">${got} de ${L.length} conquistados</div><h2 style="font-size:22px;margin:6px 0 4px">${n}</h2><div>${d}</div><div class="line" style="margin-top:10px"><span>${v >= g ? 'Conquistado' : 'Em andamento'}</span><b>${Math.min(v, g)} de ${g}</b></div><div class="bar" style="background:rgba(255,255,255,.15)"><i style="width:${Math.min(100, v / g * 100)}%;background:#FFD875"></i></div></div><div class="grid3">${L.map(([nm, , vv, gg, mk], i) => { const ok = vv >= gg, p = Math.min(1, vv / gg); return `<button class="medal" data-act="medal" data-v="${i}" aria-pressed="${lb.medal === i}"><svg viewBox="0 0 72 80" aria-hidden="true"><path d="M20 0h12l8 26H28zM52 0H40l-8 26h12z" fill="${ok ? '#B07A00' : '#B8C2CF'}"/><circle cx="36" cy="48" r="29" fill="${ok ? '#FFD875' : 'var(--card)'}"/><circle cx="36" cy="48" r="24" fill="none" stroke="var(--line)" stroke-width="4"/><circle cx="36" cy="48" r="24" fill="none" stroke="${ok ? '#B07A00' : 'var(--log)'}" stroke-width="4" stroke-dasharray="${p * 150.8} 151" transform="rotate(-90 36 48)"/><text x="36" y="54" text-anchor="middle" font-weight="800" font-size="16" fill="${ok ? '#14213D' : 'var(--ink)'}">${mk}</text></svg><span>${nm}</span></button>`; }).join('')}</div>`;
  return { sec: 'log', title: 'Troféus', sub: 'Logbook e estudo', hdx: lnav('trofeus'), html, bar: fab };
};

VIEWS.relatorio = () => {
  const anos = ['Tudo', ...[...new Set(sorted().map((r) => ano(r.mes)))]];
  const R = sorted().filter((r) => (lb.per === 'Tudo' || ano(r.mes) === lb.per) && (lb.pap === 'Todos' || r.papel === lb.pap) && (lb.car === 'Todos' || r.carater === lb.car));
  const count = (l, f) => l.map((x) => [x, R.filter((r) => f(r) === x).length]).filter((p) => p[1]);
  const procs = names().map(([n]) => [n, R.filter((r) => r.procs.includes(n)).length]).filter((p) => p[1]).sort((a, b) => b[1] - a[1]);
  const months = [...new Set(R.map((r) => r.mes))].map((m) => [mes(m), R.filter((r) => r.mes === m).length]);
  const nT = R.filter((r) => r.origem === 'tasy').length;
  const html = `<div class="noprint stack">${chipsL('per', anos, lb.per)}<div class="grid2"><label>Papel<select id="pap">${['Todos', ...PAPEIS].map((x) => `<option ${x === lb.pap ? 'selected' : ''}>${x}</option>`).join('')}</select></label><label>Caráter<select id="car">${['Todos', ...CARS].map((x) => `<option ${x === lb.car ? 'selected' : ''}>${x}</option>`).join('')}</select></label></div></div>
  <div class="print"><h2>Relatório de participação cirúrgica, Cirurgia Geral HCLPM</h2><div>${esc(db.perfil.nome)}, CRM ${esc(db.perfil.crm)}</div><div class="muted">Emitido em ${today().split('-').reverse().join('/')}. Período: ${lb.per}. Papel: ${lb.pap}. Caráter: ${lb.car}.</div></div>
  ${card('', `<div class="big">${R.length}</div><div class="muted resumo">cirurgias no filtro${R.length ? ', de ' + mes(R[0].mes) + ' a ' + mes(R.at(-1).mes) : ''}; ${nT} importadas do Tasy e ${R.length - nT} autodeclaradas</div>`)}
  ${card('Conferência', `<span class="resumo"></span><div>${R.filter((r) => r.rh).length} com RH, ${R.filter((r) => !r.rh).length} sem RH</div><div class="muted">${R.filter((r) => R.some((x) => x !== r && isDup(r, x))).length} registros com possível duplicidade (mesmo RH, mês e procedimento)</div><label class="noprint" style="display:flex;gap:10px;align-items:center;min-height:44px;font-weight:600"><input id="anexo" type="checkbox" style="width:22px;min-height:22px;margin:0" ${lb.anexo ? 'checked' : ''}>Incluir RH no PDF e no CSV (para o preceptor)</label>`)}
  ${card('Papel na equipe', bars(count(PAPEIS, (r) => r.papel)))}${card('Caráter', bars(count(CARS, (r) => r.carater)))}${card('Autonomia', bars(count(AUTO, (r) => r.autonomia)))}${card('Procedimentos', bars(procs))}${card('Mês a mês', bars(months))}
  <div class="print sig" style="margin-top:10px"><p class="muted">A função importada do Tasy não mede autonomia. Registros autodeclarados dependem da conferência do preceptor.</p><p style="margin-top:26px">______________________________<br>Preceptor responsável (nome, CRM, data)</p></div>
  ${lb.anexo ? `<div class="print anexo"><h2>Anexo de conferência, documento confidencial</h2><table><tr><th>RH</th><th>Mês</th><th>Procedimento</th><th>Papel</th><th>Origem</th><th>Conferido</th></tr>${R.map((r) => `<tr><td>${r.rh || 'sem RH'}</td><td>${mes(r.mes)}</td><td>${esc(r.procs.join(' + '))}</td><td>${esc(r.papel)}</td><td>${r.origem === 'tasy' ? 'Tasy' : 'Manual'}</td><td></td></tr>`).join('')}</table><p style="margin-top:36px">______________________________<br>Preceptor (conferência do anexo)</p></div>` : ''}
  <div class="noprint stack"><button class="btn" data-act="print">Imprimir ou salvar em PDF</button><button class="btn ghost" data-act="csv">Exportar planilha (CSV)</button></div>`;
  return { sec: 'log', title: 'Relatório', sub: 'Logbook', hdx: lnav('relatorio'), html };
};

function addProc(n) {
  n = n.trim().replace(/\s+/g, ' '); if (!n) return;
  const known = names().map((x) => x[0]).find((x) => norm(x) === norm(n));
  const f = lb.form; n = known || n; if (!f.procs.includes(n)) f.procs.push(n); f.q = '';
}
Object.assign(ACTS, {
  addtyped() { addProc(lb.form.q); },
  addproc: (v) => addProc(v),
  rmproc(i) { lb.form.procs.splice(+i, 1); },
  saverec() {
    const f = lb.form; lb.msg = ''; if (f.q.trim()) addProc(f.q);
    if (!f.procs.length) { lb.msg = 'Adicione pelo menos um procedimento.'; return 'top'; }
    if (!/^\d{4}-\d{2}$/.test(f.mes)) { lb.msg = 'Informe o mês.'; return 'top'; }
    if (!f.papel) { lb.msg = 'Marque seu papel na cirurgia.'; return 'top'; }
    const old = db.registros.find((r) => r.id === f.id);
    if (!f.rh && old?.origem !== 'tasy') { lb.msg = 'Informe o RH do paciente.'; return 'top'; }
    const dup = db.registros.find((r) => r.id !== f.id && isDup(f, r));
    if (dup && !confirm('Possível duplicata: ' + mask(dup.rh) + ', ' + mes(dup.mes) + ', ' + dup.procs.join(' + ') + '. Salvar mesmo assim (ex.: reoperação)?')) return;
    const { q, ...r } = f; r.id = f.id || uid(); r.origem = old ? old.origem : 'manual';
    db = clean({ ...db, registros: old ? db.registros.map((x) => x.id === r.id ? r : x) : [...db.registros, r] }); save();
    lb.form = null; toast(old ? 'Registro atualizado' : 'Registro salvo no logbook'); location.hash = '#/logbook'; return 'keep';
  },
  del(id) { if (confirm('Excluir este registro?')) { db.registros = db.registros.filter((r) => r.id !== id); save(); toast('Registro excluído'); } },
  addmeta() { const proc = $('#mproc').value.trim(), alvo = parseInt($('#malvo').value, 10); if (!proc || !(alvo > 0)) { toast('Informe procedimento e alvo.'); return 'keep'; } db.metas.push({ proc, alvo }); save(); },
  delmeta(i) { db.metas.splice(+i, 1); save(); },
  modo(v) { lb.modo = v === 'Comparar com CNRM' ? 'cnrm' : 'meus'; lb.open = ''; },
  open(v) { lb.open = lb.open === v ? '' : v; },
  rename(old) { const n = (prompt('Novo nome. Se já existir, os dois são juntados.', old) || '').trim(); if (!n || n === old) return; db.registros.forEach((r) => { r.procs = [...new Set(r.procs.map((p) => p === old ? n : p))]; }); db.metas.forEach((m) => { if (m.proc === old) m.proc = n; }); save(); lb.open = ''; },
  medal(i) { lb.medal = +i; },
  per(v) { lb.per = v; },
  mais() { lb.lim += 60; },
  print() { window.print(); return 'keep'; },
  csv() { const q = (s) => { s = String(s ?? ''); if (/^[=+\-@]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; }; download('halsted-logbook-' + today() + '.csv', '﻿' + [[...(lb.anexo ? ['RH'] : []), 'Mês', 'Ano', 'Procedimentos', 'Via', 'Caráter', 'Papel', 'Autonomia', 'Preceptor', 'Minutos', 'Origem'], ...sorted().map((r) => [...(lb.anexo ? [r.rh] : []), r.mes, ano(r.mes), r.procs.join(' + '), r.via, r.carater, r.papel, r.autonomia, r.preceptor, r.duracao, r.origem])].map((l) => l.map(q).join(';')).join('\r\n'), 'text/csv'); return 'keep'; }
});
