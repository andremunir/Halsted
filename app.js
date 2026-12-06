'use strict';
const KEY='diario-cirurgico-v1';
const VIAS=['Aberta','Vídeo','Robótica','Endoscópica','Percutânea'];
const CARS=['Eletiva','Urgência','Emergência','Ambulatorial'];
const PAPEIS=['Principal','1º aux','2º aux','3º aux','4º aux','Instrumentei','Ensinei'];
const AUTO=['Demonstração','Ajuda ativa','Ajuda passiva','Só supervisão'];
const CNRM=[['R1','Traqueostomia',/^traqueostomia/],['R1','Hérnia umbilical ou epigástrica',/umbilical|epigastrica/],['R1','Exéreses',/exerese/],['R2','Laparotomia exploradora',/^laparotomia/],['R2','Apendicectomia',/^apendic/],['R2','Colecistectomia',/^colecist/],['R2','Colostomia',/^colostomia/],['R2','Hemorroidectomia',/^hemorroid/],['R3','Gastrectomia',/^gastrectomia/],['R3','Hérnia recidivada',/recidivada/],['R3','Tireoidectomia',/^tireoidectomia/]];
const $=(s)=>document.querySelector(s);
const esc=(s)=>String(s??'').replace(/[&<>"']/g,(c)=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm=(s)=>String(s).normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().trim();
const empty=()=>({v:1,perfil:{nome:'',crm:'',inicio:'2024-03'},registros:[],metas:[],backup:''});
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const today=()=>new Date().toLocaleDateString('sv-SE');

// Tudo que vem de arquivo ou do armazenamento passa por aqui
function clean(d){
  if(!d||d.v!==1||!Array.isArray(d.registros)) throw new Error('Arquivo não é um backup do Diário.');
  const str=(x,n=80)=>typeof x==='string'?x.slice(0,n):'';
  const one=(x,l)=>l.includes(x)?x:'';
  const o=empty();
  o.perfil={nome:str(d.perfil?.nome),crm:str(d.perfil?.crm,20),inicio:/^\d{4}-\d{2}$/.test(d.perfil?.inicio)?d.perfil.inicio:'2024-03'};
  o.registros=d.registros.filter((r)=>r&&/^\d{4}-(0[1-9]|1[0-2])$/.test(r.mes)&&Array.isArray(r.procs)).map((r)=>({id:/^[\w-]{1,40}$/.test(r.id)?r.id:uid(),mes:r.mes,procs:r.procs.map((p)=>str(p,120).trim()).filter(Boolean),via:one(r.via,VIAS),carater:one(r.carater,CARS),papel:one(r.papel,PAPEIS),autonomia:one(r.autonomia,AUTO),preceptor:str(r.preceptor),rh:typeof r.rh==='string'&&/^\d{1,12}$/.test(r.rh)?r.rh:'',duracao:Number(r.duracao)>0?Math.min(1440,Math.round(Number(r.duracao))):'',origem:r.origem==='tasy'?'tasy':'manual'})).filter((r)=>r.procs.length);
  o.metas=(Array.isArray(d.metas)?d.metas:[]).map((m)=>({proc:str(m.proc,120),alvo:Math.max(1,Math.min(999,parseInt(m.alvo,10)||1))})).filter((m)=>m.proc);
  o.backup=/^\d{4}-\d{2}-\d{2}$/.test(d.backup)?d.backup:'';
  return o;
}
let db=empty(),storageOk=true;
try{const raw=localStorage.getItem(KEY);if(raw)db=clean(JSON.parse(raw));}catch(e){storageOk=false;}
function save(){try{localStorage.setItem(KEY,JSON.stringify(db));storageOk=true;}catch(e){storageOk=false;alert('Não foi possível gravar neste aparelho. Exporte um backup agora.');}}

const ui={tab:'inicio',form:null,msg:'',q:'',modo:'meus',open:'',per:'Tudo',pap:'Todos',car:'Todos',medal:0,anexo:false};
const mask=(rh)=>rh?'RH •••'+rh.slice(-3):'sem RH';
const isDup=(a,b)=>a.rh&&a.rh===b.rh&&a.mes===b.mes&&a.procs.some((p)=>b.procs.some((q)=>norm(p)===norm(q)));
const blank=()=>({id:'',mes:today().slice(0,7),procs:[],q:'',rh:'',via:'Aberta',carater:'Eletiva',papel:'',autonomia:'',preceptor:'',duracao:''});
const ML=['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];
const mes=(m)=>ML[+m.slice(5)-1]+'/'+m.slice(2,4);
const sorted=()=>[...db.registros].sort((a,b)=>a.mes.localeCompare(b.mes));
function ano(m){const [y,mm]=db.perfil.inicio.split('-').map(Number);const n=(+m.slice(0,4)-y)*12+(+m.slice(5)-mm);return n<0?'Antes':'R'+(Math.floor(n/12)+1);}
const names=()=>{const c=new Map();db.registros.forEach((r)=>r.procs.forEach((p)=>c.set(p,(c.get(p)||0)+1)));return [...c].sort((a,b)=>b[1]-a[1]);};
const withProc=(re,list=db.registros)=>list.filter((r)=>r.procs.some((p)=>re.test(norm(p))));
const chips=(act,list,cur)=>'<div class="chips">'+list.map((x)=>`<button type="button" class="chip ${x===cur?'on':''}" aria-pressed="${x===cur}" data-act="${act}" data-v="${esc(x)}">${esc(x)}</button>`).join('')+'</div>';
const bars=(pairs)=>{const max=Math.max(1,...pairs.map((p)=>p[1]));return pairs.map(([l,v])=>`<div style="margin-bottom:8px"><div class="line"><span>${esc(l)}</span><b>${v}</b></div><div class="bar"><i style="width:${v/max*100}%"></i></div></div>`).join('')||'<div class="muted">Sem registros.</div>';};
const card=(t,h)=>`<div class="card">${t?`<h2>${t}</h2>`:''}${h}</div>`;
const rec=(r)=>`<div class="row"><div>${esc(r.procs.join(' + '))}</div><div class="muted">${mes(r.mes)} · ${mask(r.rh)} · ${esc(r.papel||'sem papel')} · ${esc(r.carater||'sem caráter')}${r.autonomia?' · '+esc(r.autonomia):''}${r.origem==='tasy'?' · Tasy':''}</div><button class="link" data-act="edit" data-v="${r.id}">Editar</button><button class="link" data-act="del" data-v="${r.id}">Excluir</button></div>`;

const views={
 inicio(){
  const R=db.registros,days=db.backup?Math.floor((Date.parse(today())-Date.parse(db.backup))/864e5):null;
  let h=`<div class="grid3">${[[R.length,'cirurgias'],[R.filter((r)=>r.papel==='Principal').length,'como principal'],[R.filter((r)=>r.autonomia).length,'com autonomia']].map(([n,l])=>`<div class="card"><div class="big">${n}</div><div class="muted">${l}</div></div>`).join('')}</div>`;
  if(!R.length) h+=card('Comece por aqui','<div>Registre uma cirurgia ou, em Ajustes, importe seu histórico.</div>');
  else if(days===null||days>14) h+=`<div class="warn">${days===null?'Você ainda não fez backup.':'Último backup há '+days+' dias.'} Seus dados ficam só neste aparelho.</div>`;
  h+='<button class="btn" data-act="new">Registrar cirurgia</button>';
  h+=card('Metas',(db.metas.map((m,i)=>{const n=withProc(new RegExp('^'+norm(m.proc).replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'$')).length;return `<div style="margin-bottom:8px"><div class="line"><span>${esc(m.proc)}</span><b>${n} / ${m.alvo}</b></div><div class="bar"><i style="width:${Math.min(100,n/m.alvo*100)}%"></i></div><button class="link" data-act="delmeta" data-v="${i}">Remover</button></div>`;}).join('')||'<div class="muted">Defina quantos casos quer fazer de um procedimento.</div>')+`<label>Procedimento<input id="mproc" list="procs"></label><label>Alvo<input id="malvo" type="number" min="1" inputmode="numeric"></label><button class="btn sec" data-act="addmeta">Adicionar meta</button>`);
  if(R.length) h+=card('Últimos registros',sorted().reverse().slice(0,5).map(rec).join(''));
  return h;
 },
 registrar(){
  const f=ui.form||(ui.form=blank()),all=names().map((x)=>x[0]);
  const f2=(label,act,list,val)=>`<div><label>${label}</label>${chips(act,list,val)}</div>`;
  return `<label>Procedimento<input id="q" value="${esc(f.q)}" placeholder="Digite qualquer procedimento" autocomplete="off"></label><div id="sugg"></div><button class="btn sec" data-act="addtyped">Adicionar à cirurgia</button>
  <div class="chips">${f.procs.map((p,i)=>`<button class="chip on" data-act="rmproc" data-v="${i}" aria-label="Remover ${esc(p)}">${esc(p)} ×</button>`).join('')}</div>
  ${all.length?f2('Seus mais frequentes','addproc',all.slice(0,6),''):''}
  <label>RH do paciente (só números)<input id="rh" inputmode="numeric" autocomplete="off" maxlength="12" value="${esc(f.rh)}"></label>
  <label>Mês<input id="mes" type="month" value="${f.mes}"></label>
  ${f2('Via','f-via',VIAS,f.via)}${f2('Caráter','f-carater',CARS,f.carater)}${f2('Seu papel','f-papel',PAPEIS,f.papel)}${f2('Autonomia (opcional)','f-autonomia',AUTO,f.autonomia)}
  <label>Preceptor (opcional)<input id="preceptor" value="${esc(f.preceptor)}"></label>
  <label>Duração em minutos (opcional)<input id="duracao" type="number" min="1" inputmode="numeric" value="${esc(f.duracao)}"></label>
  <div class="muted">Do paciente, registre só o RH. Nunca nome, iniciais ou leito.</div>
  <button class="btn" data-act="saverec">${f.id?'Salvar alterações':'Salvar'}</button>`;
 },
 progressao(){
  let items;
  if(ui.modo==='meus') items=names().map(([n])=>({n,re:null,list:db.registros.filter((r)=>r.procs.includes(n))}));
  else items=CNRM.map(([a,n,re])=>({n:a+' · '+n,list:withProc(re)}));
  items=items.filter((x)=>norm(x.n).includes(norm(ui.q)));
  const max=Math.max(1,...items.map((x)=>x.list.length));
  return chips('modo',['Meus procedimentos','Comparar com CNRM'],ui.modo==='meus'?'Meus procedimentos':'Comparar com CNRM')+`<label>Buscar<input id="busca" value="${esc(ui.q)}"></label>`+(ui.modo==='cnrm'?'<div class="warn">Exemplos da matriz CNRM, para conferir com a versão vigente.</div>':'')+(items.map((x)=>{
   const l=[...x.list].sort((a,b)=>a.mes.localeCompare(b.mes)),open=ui.open===x.n;
   return `<div class="card"><button data-act="open" data-v="${esc(x.n)}" aria-expanded="${open}" style="width:100%;border:0;background:none;padding:0;text-align:left;font:inherit;color:inherit;min-height:34px"><div class="line"><span>${esc(x.n)}</span><b>${l.length}</b></div><div class="bar"><i style="width:${l.length/max*100}%"></i></div></button>${open&&l.length?`<div class="muted" style="margin-top:8px">Primeira ${mes(l[0].mes)} · última ${mes(l.at(-1).mes)}</div><div style="margin-top:8px">${bars(PAPEIS.map((p)=>[p,l.filter((r)=>r.papel===p).length]).filter((p)=>p[1]))}</div><h2>Autonomia ao longo dos casos</h2>${l.filter((r)=>r.autonomia).map((r,i)=>`<div class="line muted"><span>Caso ${i+1} · ${mes(r.mes)}</span><span>${esc(r.autonomia)}</span></div>`).join('')||'<div class="muted">Sem autonomia registrada.</div>'}${ui.modo==='meus'?'<button class="link" data-act="rename" data-v="'+esc(x.n)+'">Renomear ou juntar</button>':''}`:''}</div>`;}).join('')||'<div class="muted">Nada encontrado.</div>');
 },
 trofeus(){
  const R=db.registros,byM={};R.forEach((r)=>byM[r.mes]=(byM[r.mes]||0)+1);
  const L=[['Primeiro corte','Primeiro registro no diário',R.length,1,'1'],['Centenário','100 cirurgias em sala',R.length,100,'100'],['É com você','Primeira como principal',R.filter((r)=>r.papel==='Principal').length,1,'1º'],['Repertório','20 procedimentos diferentes',names().length,20,'20'],['Via aérea','10 traqueostomias',withProc(/^traqueostomia/).length,10,'TQT'],['Mês insano','12 cirurgias no mesmo mês',Math.max(0,...Object.values(byM)),12,'12'],['Olho na tela','10 cirurgias por vídeo',R.filter((r)=>r.via==='Vídeo'||r.procs.some((p)=>/video/.test(norm(p)))).length,10,'VL'],['Solo','5 casos só com supervisão',R.filter((r)=>r.autonomia==='Só supervisão').length,5,'S'],['Mestre','Ensinou um procedimento',R.filter((r)=>r.papel==='Ensinei').length,1,'M']];
  const [n,d,v,g]=L[ui.medal];
  return `<div class="card" style="background:#12253F;color:#fff"><h2>${n}</h2><div>${d}</div><b>${Math.min(v,g)} / ${g} ${v>=g?'· conquistado':''}</b></div><div class="grid3">${L.map(([n,,v,g,mk],i)=>{const ok=v>=g,p=Math.min(1,v/g);return `<button class="medal" data-act="medal" data-v="${i}" style="${ui.medal===i?'border-color:#12253F':''}"><svg width="70" height="78" viewBox="0 0 72 80" aria-hidden="true"><path d="M20 0h12l8 26H28zM52 0H40l-8 26h12z" fill="${ok?'#B07A00':'#B8C2CF'}"/><circle cx="36" cy="48" r="29" fill="${ok?'#FFD875':'#fff'}"/><circle cx="36" cy="48" r="24" fill="none" stroke="#E1E6EC" stroke-width="4"/><circle cx="36" cy="48" r="24" fill="none" stroke="${ok?'#B07A00':'#1F7A5C'}" stroke-width="4" stroke-dasharray="${p*150.8} 151" transform="rotate(-90 36 48)"/><text x="36" y="54" text-anchor="middle" font-weight="700" font-size="16" fill="#12253F">${mk}</text></svg><div>${n}</div></button>`;}).join('')}</div>`;
 },
 relatorio(){
  const anos=['Tudo',...[...new Set(sorted().map((r)=>ano(r.mes)))]];
  const R=sorted().filter((r)=>(ui.per==='Tudo'||ano(r.mes)===ui.per)&&(ui.pap==='Todos'||r.papel===ui.pap)&&(ui.car==='Todos'||r.carater===ui.car));
  const count=(l,f)=>l.map((x)=>[x,R.filter((r)=>f(r)===x).length]).filter((p)=>p[1]);
  const procs=names().map(([n])=>[n,R.filter((r)=>r.procs.includes(n)).length]).filter((p)=>p[1]).sort((a,b)=>b[1]-a[1]);
  const months=[...new Set(R.map((r)=>r.mes))].map((m)=>[mes(m),R.filter((r)=>r.mes===m).length]);
  const nT=R.filter((r)=>r.origem==='tasy').length;
  return `<div class="noprint">${chips('per',anos,ui.per)}<label>Papel<select id="pap">${['Todos',...PAPEIS].map((x)=>`<option ${x===ui.pap?'selected':''}>${x}</option>`).join('')}</select></label><label>Caráter<select id="car">${['Todos',...CARS].map((x)=>`<option ${x===ui.car?'selected':''}>${x}</option>`).join('')}</select></label></div>
  <div class="print"><h2>Relatório de participação cirúrgica · Cirurgia Geral HCLPM</h2><div>${esc(db.perfil.nome)} · CRM ${esc(db.perfil.crm)}</div><div class="muted">Emitido em ${today().split('-').reverse().join('/')} · Período: ${ui.per} · Papel: ${ui.pap} · Caráter: ${ui.car}</div></div>
  ${card('',`<div class="big">${R.length}</div><div class="muted resumo">cirurgias no filtro${R.length?' · '+mes(R[0].mes)+' a '+mes(R.at(-1).mes):''} · ${nT} importadas do Tasy, ${R.length-nT} autodeclaradas</div>`)}
  ${card('Conferência',`<div>${R.filter((r)=>r.rh).length} com RH · ${R.filter((r)=>!r.rh).length} sem RH</div><div class="muted">${R.filter((r)=>R.some((x)=>x!==r&&isDup(r,x))).length} registros com possível duplicidade (mesmo RH, mês e procedimento)</div><label class="noprint" style="display:flex;gap:10px;align-items:center;min-height:44px"><input id="anexo" type="checkbox" style="width:22px;min-height:22px;margin:0" ${ui.anexo?'checked':''}>Incluir RH no PDF e no CSV (para o preceptor)</label>`)}
  ${card('Papel na equipe',bars(count(PAPEIS,(r)=>r.papel)))}${card('Caráter',bars(count(CARS,(r)=>r.carater)))}${card('Autonomia',bars(count(AUTO,(r)=>r.autonomia)))}${card('Procedimentos',bars(procs))}${card('Mês a mês',bars(months))}
  <div class="print" style="margin-top:16px"><p class="muted">A função importada do Tasy não mede autonomia. Registros autodeclarados dependem da conferência do preceptor.</p><p style="margin-top:36px">______________________________<br>Preceptor responsável (nome, CRM, data)</p></div>
  ${ui.anexo?`<div class="print anexo"><h2>Anexo de conferência · documento confidencial</h2><table><tr><th>RH</th><th>Mês</th><th>Procedimento</th><th>Papel</th><th>Origem</th><th>Conferido</th></tr>${R.map((r)=>`<tr><td>${r.rh||'sem RH'}</td><td>${mes(r.mes)}</td><td>${esc(r.procs.join(' + '))}</td><td>${esc(r.papel)}</td><td>${r.origem==='tasy'?'Tasy':'Manual'}</td><td></td></tr>`).join('')}</table><p style="margin-top:36px">______________________________<br>Preceptor (conferência do anexo)</p></div>`:''}
  <div class="noprint"><button class="btn" data-act="print">Imprimir ou salvar em PDF</button><button class="btn sec" data-act="csv">Exportar planilha (CSV)</button></div>`;
 },
 ajustes(){
  const p=db.perfil;
  return card('Perfil',`<label>Nome<input id="nome" value="${esc(p.nome)}"></label><label>CRM<input id="crm" value="${esc(p.crm)}"></label><label>Início da residência<input id="inicio" type="month" value="${p.inicio}"></label><button class="btn" data-act="perfil">Salvar perfil</button>`)+card('Backup',`<div class="muted">Os dados ficam só neste aparelho. Último backup: ${db.backup?db.backup.split('-').reverse().join('/'):'nunca'}.</div><button class="btn" data-act="export">Exportar backup</button><label style="margin-top:10px">Importar backup ou histórico (.json)<input id="file" type="file" accept=".json,application/json"></label>`)+card('Apagar',`<button class="btn sec" data-act="wipe">Apagar tudo deste aparelho</button>`);
 }
};
const TABS=[['inicio','Início'],['registrar','Registrar'],['progressao','Progresso'],['trofeus','Troféus'],['relatorio','Relatório'],['ajustes','Ajustes']];
const TITLES={inicio:'Diário Cirúrgico',registrar:'Registrar',progressao:'Progressão',trofeus:'Troféus',relatorio:'Relatório',ajustes:'Ajustes'};
function render(top){
  $('#title').textContent=TITLES[ui.tab];
  $('#sub').textContent=(db.perfil.nome||'Cirurgia Geral · HCLPM')+(storageOk?'':' · armazenamento indisponível');
  $('#app').innerHTML=(ui.msg?`<div class="warn noprint" role="status">${esc(ui.msg)}</div>`:'')+views[ui.tab]()+'<datalist id="procs">'+names().map(([n])=>`<option value="${esc(n)}">`).join('')+'</datalist>';
  $('#nav').innerHTML=TABS.map(([k,l])=>`<button data-tab="${k}" ${ui.tab===k?'aria-current="page"':''}>${l}</button>`).join('');
  if(top) scrollTo(0,0);
}
function addProc(n){
  n=n.trim().replace(/\s+/g,' ');if(!n)return;
  const known=names().map((x)=>x[0]).find((x)=>norm(x)===norm(n));
  const f=ui.form;n=known||n;if(!f.procs.includes(n))f.procs.push(n);f.q='';
}
function download(name,text,type){
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
}
const acts={
 new(){ui.form=blank();ui.tab='registrar';},
 addtyped(){addProc(ui.form.q);},
 addproc:addProc,
 rmproc(i){ui.form.procs.splice(+i,1);},
 saverec(){
  const f=ui.form;if(f.q.trim())addProc(f.q);
  if(!f.procs.length){ui.msg='Adicione pelo menos um procedimento.';return;}
  if(!/^\d{4}-\d{2}$/.test(f.mes)){ui.msg='Informe o mês.';return;}
  if(!f.papel){ui.msg='Marque seu papel na cirurgia.';return;}
  const old=db.registros.find((r)=>r.id===f.id);
  if(!f.rh&&old?.origem!=='tasy'){ui.msg='Informe o RH do paciente.';return;}
  const dup=db.registros.find((r)=>r.id!==f.id&&isDup(f,r));
  if(dup&&!confirm('Possível duplicata: '+mask(dup.rh)+', '+mes(dup.mes)+', '+dup.procs.join(' + ')+'. Salvar mesmo assim (ex.: reoperação)?'))return;
  const {q,...r}=f;r.id=f.id||uid();r.origem=old?old.origem:'manual';
  const next={...db,registros:old?db.registros.map((x)=>x.id===r.id?r:x):[...db.registros,r]};
  db=clean(next);save();ui.form=null;ui.tab='inicio';ui.msg='Registro salvo.';
 },
 edit(id){const r=db.registros.find((x)=>x.id===id);ui.form={...r,procs:[...r.procs],q:''};ui.tab='registrar';},
 del(id){if(confirm('Excluir este registro?')){db.registros=db.registros.filter((r)=>r.id!==id);save();}},
 addmeta(){const proc=$('#mproc').value.trim(),alvo=parseInt($('#malvo').value,10);if(!proc||!(alvo>0)){ui.msg='Informe procedimento e alvo.';return;}db.metas.push({proc,alvo});save();},
 delmeta(i){db.metas.splice(+i,1);save();},
 modo(v){ui.modo=v==='Comparar com CNRM'?'cnrm':'meus';ui.open='';},
 open(v){ui.open=ui.open===v?'':v;},
 rename(old){const n=(prompt('Novo nome. Se já existir, os dois são juntados.',old)||'').trim();if(!n||n===old)return;db.registros.forEach((r)=>r.procs=[...new Set(r.procs.map((p)=>p===old?n:p))]);db.metas.forEach((m)=>{if(m.proc===old)m.proc=n;});save();ui.open='';},
 medal(i){ui.medal=+i;},
 per(v){ui.per=v;},
 print(){window.print();},
 csv(){const q=(s)=>{s=String(s??'');if(/^[=+\-@]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"';};download('diario-'+today()+'.csv','﻿'+[[...(ui.anexo?['RH']:[]),'Mês','Ano','Procedimentos','Via','Caráter','Papel','Autonomia','Preceptor','Minutos','Origem'],...sorted().map((r)=>[...(ui.anexo?[r.rh]:[]),r.mes,ano(r.mes),r.procs.join(' + '),r.via,r.carater,r.papel,r.autonomia,r.preceptor,r.duracao,r.origem])].map((l)=>l.map(q).join(';')).join('\r\n'),'text/csv');},
 perfil(){db.perfil={nome:$('#nome').value.trim(),crm:$('#crm').value.trim(),inicio:$('#inicio').value||'2024-03'};save();ui.msg='Perfil salvo.';},
 export(){db.backup=today();save();download('diario-backup-'+today()+'.json',JSON.stringify(db,null,1),'application/json');},
 wipe(){if(confirm('Apagar todos os registros deste aparelho? Não há como desfazer sem backup.')){db=empty();save();}}
};
document.addEventListener('click',(e)=>{
  const t=e.target.closest('[data-tab]');
  if(t){ui.tab=t.dataset.tab;ui.msg='';if(ui.tab==='registrar'&&!ui.form)ui.form=blank();render(true);return;}
  const b=e.target.closest('[data-act]');if(!b)return;
  const a=b.dataset.act,v=b.dataset.v;ui.msg='';const before=ui.tab;
  if(a.startsWith('f-')){const k=a.slice(2);ui.form[k]=k==='autonomia'&&ui.form[k]===v?'':v;}else acts[a](v);
  render(before!==ui.tab);
});
document.addEventListener('input',(e)=>{
  const {id,value}=e.target;
  if(['q','rh','mes','preceptor','duracao'].includes(id)&&ui.form){ui.form[id]=value;
    if(id==='rh'){ui.form.rh=e.target.value=value.replace(/\D/g,'');}
    if(id==='q'){const s=value.trim()?names().map((x)=>x[0]).filter((n)=>norm(n).includes(norm(value))).slice(0,4):[];$('#sugg').innerHTML=s.map((n)=>`<button class="chip" data-act="addproc" data-v="${esc(n)}">${esc(n)}</button>`).join(' ');}}
  if(id==='busca'){ui.q=value;render();const i=$('#busca');i.focus();i.setSelectionRange(value.length,value.length);}
});
document.addEventListener('change',async(e)=>{
  const {id,value,files}=e.target;
  if(id==='pap'){ui.pap=value;render();}
  if(id==='car'){ui.car=value;render();}
  if(id==='anexo'){ui.anexo=e.target.checked;render();}
  if(id==='file'&&files[0]){
    try{const d=clean(JSON.parse(await files[0].text()));
      const have=new Map(db.registros.map((r)=>[r.id,r])),novos=d.registros.filter((r)=>!have.has(r.id));
      const add=novos.filter((r)=>!db.registros.some((x)=>isDup(r,x))),skip=novos.length-add.length;
      const fill=d.registros.filter((r)=>r.rh&&have.has(r.id)&&!have.get(r.id).rh);
      if(confirm('Importar '+add.length+' registros novos, completar o RH de '+fill.length+' e ignorar '+skip+' possíveis duplicatas?')){fill.forEach((r)=>have.get(r.id).rh=r.rh);db.registros.push(...add);if(!db.perfil.nome)db.perfil=d.perfil;const mk=new Set(db.metas.map((m)=>m.proc));db.metas.push(...d.metas.filter((m)=>!mk.has(m.proc)));save();ui.msg=add.length+' importados, '+fill.length+' com RH completado, '+skip+' ignorados.';}
    }catch(err){ui.msg='Falha ao importar: '+err.message;}
    render(true);
  }
});
if(navigator.storage?.persist) navigator.storage.persist();
if('serviceWorker' in navigator && (location.protocol==='https:'||location.hostname==='127.0.0.1')) navigator.serviceWorker.register('sw.js');
render();
