'use strict';
// Halsted 2.0 · calculadoras. Nada do que se marca aqui é gravado.
// Itens: {l, p} = marcar/desmarcar (desmarcado conta como "não"); {l, o:[[texto, pontos]]} = escolha obrigatória.
const NAO_SIM = null;
const AREAS = [
  ['abd', 'Abdome agudo'], ['hd', 'Hemorragia digestiva'], ['fig', 'Fígado'], ['trauma', 'Trauma e sepse'], ['periop', 'Perioperatório'], ['onco', 'Oncologia']
];
const CALCS = [
 {id:'alvarado', nome:'Alvarado', area:'abd', desc:'Probabilidade de apendicite', busca:'apendicite mantrels',
  itens:[{l:'Dor que migrou para a fossa ilíaca direita',p:1},{l:'Anorexia',p:1},{l:'Náusea ou vômito',p:1},{l:'Dor à palpação na fossa ilíaca direita',p:2},{l:'Descompressão dolorosa',p:1},{l:'Temperatura oral de 37,3 °C ou mais',p:1},{l:'Leucócitos acima de 10.000/mm³',p:2},{l:'Desvio à esquerda: segmentados acima de 75% ou bastões acima de 5%',p:1}],
  res:(t)=>({v:t+' de 10', lv:t<5?'ok':t<7?'mid':'high', t:t<5?'Abaixo de 5: apendicite pouco provável (corte usado pela WSES para afastar).':t<7?'5 a 6: compatível; observar e reavaliar.':t<9?'7 a 8: apendicite provável.':'9 a 10: apendicite muito provável.', n:'O escore sozinho não confirma o diagnóstico (WSES 2020).'}),
  fonte:'Alvarado A. Ann Emerg Med 1986; revisão do autor em World J Emerg Surg 2016. WSES 2016 e 2020.'},
 {id:'air', nome:'AIR', area:'abd', desc:'Appendicitis Inflammatory Response', busca:'apendicite andersson pcr inflammatory',
  itens:[{l:'Vômito',p:1},{l:'Dor na fossa ilíaca direita',p:1},{l:'Descompressão dolorosa ou defesa',o:[['Ausente',0],['Leve',1],['Moderada',2],['Intensa',3]]},{l:'Temperatura de 38,5 °C ou mais',p:1},{l:'Neutrófilos',o:[['Abaixo de 70%',0],['70 a 84%',1],['85% ou mais',2]]},{l:'Leucócitos por mm³',o:[['Abaixo de 10.000',0],['10.000 a 14.900',1],['15.000 ou mais',2]]},{l:'PCR (confira a unidade do laboratório)',o:[['Abaixo de 10 mg/L (1,0 mg/dL)',0],['10 a 49 mg/L (1,0 a 4,9 mg/dL)',1],['50 mg/L ou mais (5,0 mg/dL)',2]]}],
  res:(t)=>({v:t+' de 12', lv:t<=4?'ok':t<=8?'mid':'high', t:t<=4?'0 a 4: baixa probabilidade; seguimento ambulatorial se o estado geral permitir.':t<=8?'5 a 8: indeterminado; observar, repetir o escore, imagem ou videolaparoscopia conforme o serviço.':'9 a 12: alta probabilidade; exploração cirúrgica indicada no artigo original.', n:'A validação de 2021 propôs baixar o corte de baixo risco para menos de 4.'}),
  fonte:'Andersson M, Andersson RE. World J Surg 2008;32:1843-9. Validação: World J Surg 2021.'},
 {id:'tg18col', nome:'Tóquio 2018: colecistite', area:'abd', desc:'Gravidade da colecistite aguda', busca:'tokyo tg18 colecistite vesicula',
  itens:[{l:'Disfunção cardiovascular: hipotensão que exige dopamina 5 µg/kg/min ou mais, ou noradrenalina em qualquer dose',p:100},{l:'Disfunção neurológica: rebaixamento do nível de consciência',p:100},{l:'Disfunção respiratória: PaO₂/FiO₂ abaixo de 300',p:100},{l:'Disfunção renal: oligúria ou creatinina acima de 2,0 mg/dL',p:100},{l:'Disfunção hepática: INR acima de 1,5',p:100},{l:'Disfunção hematológica: plaquetas abaixo de 100.000/mm³',p:100},{l:'Leucócitos acima de 18.000/mm³',p:1},{l:'Massa dolorosa palpável no hipocôndrio direito',p:1},{l:'Sintomas há mais de 72 horas',p:1},{l:'Inflamação local acentuada: gangrena, abscesso pericolecístico ou hepático, peritonite biliar, colecistite enfisematosa',p:1}],
  res:(t)=>t>=100?{v:'Grau III, grave',lv:'high',t:'Há disfunção orgânica.'}:t>=1?{v:'Grau II, moderada',lv:'mid',t:'Sem disfunção orgânica, com pelo menos um critério local ou de gravidade.'}:{v:'Grau I, leve',lv:'ok',t:'Não preenche critérios de grau II nem III.'},
  fonte:'Yokoe M et al. Tokyo Guidelines 2018. J Hepatobiliary Pancreat Sci 2018;25:41-54.'},
 {id:'tg18ang', nome:'Tóquio 2018: colangite', area:'abd', desc:'Gravidade da colangite aguda', busca:'tokyo tg18 colangite via biliar',
  itens:[{l:'Disfunção cardiovascular: hipotensão que exige dopamina 5 µg/kg/min ou mais, ou noradrenalina em qualquer dose',p:100},{l:'Disfunção neurológica: alteração da consciência',p:100},{l:'Disfunção respiratória: PaO₂/FiO₂ abaixo de 300',p:100},{l:'Disfunção renal: oligúria ou creatinina acima de 2,0 mg/dL',p:100},{l:'Disfunção hepática: INR acima de 1,5',p:100},{l:'Disfunção hematológica: plaquetas abaixo de 100.000/mm³',p:100},{l:'Leucócitos acima de 12.000 ou abaixo de 4.000/mm³',p:1},{l:'Febre de 39 °C ou mais',p:1},{l:'Idade de 75 anos ou mais',p:1},{l:'Bilirrubina total de 5 mg/dL ou mais',p:1},{l:'Hipoalbuminemia: abaixo de 0,7 vez o limite inferior do laboratório',p:1}],
  res:(t)=>t>=100?{v:'Grau III, grave',lv:'high',t:'Há disfunção orgânica.'}:t>=2?{v:'Grau II, moderada',lv:'mid',t:'Dois ou mais fatores, sem disfunção orgânica.'}:{v:'Grau I, leve',lv:'ok',t:'Não preenche critérios de grau II nem III.'},
  fonte:'Kiriyama S et al. Tokyo Guidelines 2018. J Hepatobiliary Pancreat Sci 2018;25:17-30.'},
 {id:'atlanta', nome:'Atlanta revisada', area:'abd', desc:'Gravidade da pancreatite aguda', busca:'pancreatite atlanta 2012',
  itens:[{l:'Falência orgânica (Marshall modificado 2 ou mais em sistema respiratório, renal ou cardiovascular)',o:[['Ausente',0],['Transitória, até 48 h',1],['Persistente, mais de 48 h',100]]},{l:'Complicação local (coleção, necrose)',p:1},{l:'Exacerbação de comorbidade prévia',p:1}],
  res:(t)=>t>=100?{v:'Grave',lv:'high',t:'Falência orgânica persistente por mais de 48 horas.'}:t>=1?{v:'Moderadamente grave',lv:'mid',t:'Falência orgânica transitória, complicação local ou exacerbação de comorbidade, sem falência persistente.'}:{v:'Leve',lv:'ok',t:'Sem falência orgânica nem complicações locais ou sistêmicas.'},
  fonte:'Banks PA et al. Classification of acute pancreatitis 2012. Gut 2013;62:102-11.'},
 {id:'bisap', nome:'BISAP', area:'abd', desc:'Mortalidade na pancreatite aguda (primeiras 24 h)', busca:'pancreatite bisap',
  itens:[{l:'Ureia acima de 53 mg/dL (BUN acima de 25 mg/dL)',p:1},{l:'Alteração do estado mental',p:1},{l:'SIRS: 2 ou mais entre T abaixo de 36 ou acima de 38 °C, FR acima de 20 ou PaCO₂ abaixo de 32, FC acima de 90, leucócitos abaixo de 4.000 ou acima de 12.000',p:1},{l:'Idade acima de 60 anos',p:1},{l:'Derrame pleural na imagem',p:1}],
  res:(t)=>({v:t+' de 5',lv:t<=2?'ok':'high',t:t<=2?'0 a 2: menor mortalidade (abaixo de 2%).':'3 a 5: maior mortalidade (acima de 15%).'}),
  fonte:'Wu BU et al. Gut 2008;57:1698-703. Conversão BUN para ureia: multiplicar por 2,14.'},
 {id:'hinchey', nome:'Hinchey modificada', area:'abd', desc:'Diverticulite aguda complicada', busca:'diverticulite wasvary',
  tipo:'classe', classes:[['0','Diverticulite clínica leve.',''],['Ia','Inflamação pericólica confinada ou fleimão.',''],['Ib','Abscesso pericólico ou mesocólico.',''],['II','Abscesso pélvico, intra-abdominal distante ou retroperitoneal.',''],['III','Peritonite purulenta generalizada.',''],['IV','Peritonite fecal generalizada.','']],
  fonte:'Wasvary H et al. Am Surg 1999;65:632-5 (modificação da classificação de Hinchey, 1978).'},
 {id:'boey', nome:'Boey', area:'abd', desc:'Risco na úlcera péptica perfurada', busca:'ulcera perfurada boey',
  itens:[{l:'Doença clínica grave associada',p:1},{l:'Choque pré-operatório (PAS abaixo de 100 mmHg)',p:1},{l:'Perfuração há mais de 24 horas',p:1}],
  res:(t)=>({v:t+' de 3',lv:t===0?'ok':t===1?'mid':'high',t:['Sem fatores de risco.','Um fator de risco.','Dois fatores de risco.','Três fatores de risco.'][t],n:'A mortalidade cresce a cada fator. Na série original: 0%, 10%, 45,5% e 100% para 0, 1, 2 e 3 fatores; séries recentes mostram valores menores.'}),
  fonte:'Boey J et al. Ann Surg 1987. WSES 2013 (posição sobre úlcera perfurada e sangrante).'},
 {id:'gbs', nome:'Glasgow-Blatchford', area:'hd', desc:'Necessidade de intervenção na HDA, antes da endoscopia', busca:'hda hemorragia blatchford gbs',
  itens:[{l:'Ureia (BUN = ureia ÷ 2,14)',o:[['Abaixo de 39 mg/dL',0],['39 a 47 mg/dL',2],['48 a 59 mg/dL',3],['60 a 149 mg/dL',4],['150 mg/dL ou mais',6]]},{l:'Sexo',o:[['Masculino',0],['Feminino',0]]},
   {l:'Hemoglobina (g/dL), homem',o:[['13 ou mais',0],['12 a 12,9',1],['10 a 11,9',3],['Abaixo de 10',6]],show:(r)=>r[1]===0},
   {l:'Hemoglobina (g/dL), mulher',o:[['12 ou mais',0],['10 a 11,9',1],['Abaixo de 10',6]],show:(r)=>r[1]===1},
   {l:'Pressão sistólica (mmHg)',o:[['110 ou mais',0],['100 a 109',1],['90 a 99',2],['Abaixo de 90',3]]},{l:'Frequência cardíaca de 100 ou mais',p:1},{l:'Melena',p:1},{l:'Síncope',p:2},{l:'Doença hepática',p:2},{l:'Insuficiência cardíaca',p:2}],
  res:(t)=>({v:t+(t===1?' ponto':' pontos'),lv:t===0?'ok':t<6?'mid':'high',t:t===0?'Escore 0: baixo risco de precisar de transfusão, endoscopia terapêutica ou cirurgia.':t<6?'Risco presente; quanto maior o escore, maior a chance de intervenção.':'6 ou mais: no estudo de validação, risco acima de 50% de precisar de intervenção.'}),
  fonte:'Blatchford O et al. Lancet 2000;356:1318-21. Cortes de ureia convertidos de mmol/L (6,5; 8; 10; 25).'},
 {id:'rockall', nome:'Rockall', area:'hd', desc:'Risco de ressangramento e morte na HDA', busca:'hda hemorragia rockall',
  itens:[{l:'Idade',o:[['Abaixo de 60',0],['60 a 79',1],['80 ou mais',2]]},{l:'Choque',o:[['Sem choque: PAS 100 ou mais e FC abaixo de 100',0],['Taquicardia: PAS 100 ou mais e FC 100 ou mais',1],['Hipotensão: PAS abaixo de 100',2]]},{l:'Comorbidade',o:[['Nenhuma maior',0],['Insuficiência cardíaca, doença coronariana ou outra comorbidade maior',2],['Insuficiência renal, insuficiência hepática ou câncer disseminado',3]]},
   {l:'Diagnóstico endoscópico',o:[['Endoscopia ainda não feita',0],['Mallory-Weiss ou sem lesão e sem sinais de sangramento recente',0],['Todos os outros diagnósticos',1],['Neoplasia do trato digestivo alto',2]]},{l:'Sinais de sangramento recente',o:[['Endoscopia ainda não feita',0],['Nenhum ou só mancha escura',0],['Sangue, coágulo aderido, vaso visível ou em jato',2]]}],
  res:(t,r)=>{const pre=[0,1,2].reduce((s,i)=>s+[[0,1,2],[0,1,2],[0,2,3]][i][r[i]],0);const endo=r[3]>0&&r[4]>0;return endo?{v:'Completo: '+t,lv:t<=2?'ok':'high',t:(t<=2?'0 a 2: baixo risco de ressangramento e morte.':'Acima de 2: risco aumentado.')+' Pré-endoscópico: '+pre+'.'}:{v:'Pré-endoscópico: '+pre,lv:pre===0?'ok':'mid',t:pre===0?'0: baixo risco.':'Complete com os achados da endoscopia para o escore completo.'};},
  check:(r)=>(r[3]===0)!==(r[4]===0)?'Preencha os dois itens endoscópicos, ou marque os dois como não feitos.':'',
  fonte:'Rockall TA et al. Gut 1996;38:316-21.'},
 {id:'forrest', nome:'Forrest', area:'hd', desc:'Aspecto endoscópico da úlcera sangrante', busca:'hda ulcera forrest endoscopia',
  tipo:'classe', classes:[['Ia','Sangramento ativo em jato.','Alto risco; ressangramento sem tratamento endoscópico de cerca de 55% (Ia e Ib juntos). Tratar na endoscopia.','high'],['Ib','Sangramento ativo em babação.','Alto risco. Tratar na endoscopia.','high'],['IIa','Vaso visível sem sangramento.','Alto risco; cerca de 43%. Tratar na endoscopia.','high'],['IIb','Coágulo aderido.','Alto risco; cerca de 22%. Tratar após remover o coágulo.','mid'],['IIc','Mancha pigmentada plana.','Baixo risco; cerca de 10%.','ok'],['III','Úlcera de base limpa.','Baixo risco; cerca de 5%.','ok']],
  fonte:'Forrest JA et al. Lancet 1974. Taxas de ressangramento: revisões recentes (ACG e ESGE).'},
 {id:'child', nome:'Child-Pugh', area:'fig', desc:'Reserva hepática na cirrose', busca:'cirrose hepatopatia figado ascite',
  itens:[{l:'Bilirrubina total (mg/dL)',o:[['Abaixo de 2',1],['2 a 3',2],['Acima de 3',3]]},{l:'Albumina (g/dL)',o:[['Acima de 3,5',1],['2,8 a 3,5',2],['Abaixo de 2,8',3]]},{l:'INR',o:[['Abaixo de 1,7',1],['1,7 a 2,3',2],['Acima de 2,3',3]]},{l:'Ascite',o:[['Ausente',1],['Leve, controlada com diurético',2],['Moderada a volumosa, refratária',3]]},{l:'Encefalopatia',o:[['Ausente',1],['Graus 1 e 2',2],['Graus 3 e 4',3]]}],
  res:(t)=>({v:'Child '+(t<=6?'A':t<=9?'B':'C')+', '+t+' pontos',lv:t<=6?'ok':t<=9?'mid':'high',t:'A: 5 a 6. B: 7 a 9. C: 10 a 15.'}),
  fonte:'Pugh RNH et al. Br J Surg 1973;60:646-9.'},
 {id:'meld', nome:'MELD e MELD-Na', area:'fig', desc:'Gravidade da doença hepática', busca:'cirrose transplante sodio creatinina', tipo:'meld',
  fonte:'Fórmula da OPTN/UNOS de 2016 (não é o MELD 3.0). Para lista de transplante, use a calculadora oficial.'},
 {id:'glasgow', nome:'Escala de coma de Glasgow', area:'trauma', desc:'Nível de consciência', busca:'ecg glasgow tce coma consciencia',
  itens:[{l:'Abertura ocular',o:[['Espontânea',4],['Ao som',3],['À pressão',2],['Nenhuma',1]]},{l:'Resposta verbal',o:[['Orientada',5],['Confusa',4],['Palavras',3],['Sons',2],['Nenhuma',1]]},{l:'Resposta motora',o:[['Obedece a comandos',6],['Localiza',5],['Flexão normal',4],['Flexão anormal',3],['Extensão',2],['Nenhuma',1]]}],
  res:(t,r)=>({v:'Glasgow '+t,lv:t>=13?'ok':t>=9?'mid':'high',t:(t>=13?'13 a 15: TCE leve.':t>=9?'9 a 12: TCE moderado.':'3 a 8: TCE grave; pensar em via aérea definitiva.')+' Registre por componente: O'+[4,3,2,1][r[0]]+' V'+[5,4,3,2,1][r[1]]+' M'+[6,5,4,3,2,1][r[2]]+'.'}),
  fonte:'Teasdale G, Jennett B. Lancet 1974; nomenclatura da revisão de 2014.'},
 {id:'choque', nome:'Índice de choque', area:'trauma', desc:'Frequência cardíaca dividida pela sistólica', busca:'choque hemorragico indice', tipo:'choque',
  fonte:'Allgöwer M, Burri C, 1967. Interpretação usual em trauma e sepse.'},
 {id:'abc', nome:'ABC', area:'trauma', desc:'Previsão de transfusão maciça no trauma', busca:'trauma transfusao macica abc',
  itens:[{l:'Mecanismo penetrante',p:1},{l:'PAS de 90 mmHg ou menos na chegada',p:1},{l:'FC de 120 ou mais na chegada',p:1},{l:'FAST positivo',p:1}],
  res:(t)=>({v:t+' de 4',lv:t>=2?'high':'ok',t:t>=2?'2 ou mais: considere acionar o protocolo de transfusão maciça (sensibilidade 75% e especificidade 86% no estudo original).':'Abaixo de 2: não prevê transfusão maciça; repetir se o quadro mudar.'}),
  fonte:'Nunez TC et al. J Trauma 2009;66:346-52.'},
 {id:'qsofa', nome:'qSOFA', area:'trauma', desc:'Risco de desfecho ruim na suspeita de infecção', busca:'sepse sepsis qsofa',
  itens:[{l:'Frequência respiratória de 22 ou mais',p:1},{l:'Alteração do estado mental (Glasgow abaixo de 15)',p:1},{l:'Pressão sistólica de 100 mmHg ou menos',p:1}],
  res:(t)=>({v:t+' de 3',lv:t>=2?'high':'ok',t:t>=2?'2 ou mais: maior risco de morte ou UTI prolongada; procurar disfunção orgânica (SOFA).':'Abaixo de 2 não afasta sepse.'}),
  fonte:'Singer M et al. Sepsis-3. JAMA 2016;315:801-10.'},
 {id:'lrinec', nome:'LRINEC', area:'trauma', desc:'Suspeita de fasciíte necrosante', busca:'fasceite fasciite necrosante partes moles fournier',
  itens:[{l:'PCR',o:[['Abaixo de 150 mg/L',0],['150 mg/L ou mais',4]]},{l:'Leucócitos por mm³',o:[['Abaixo de 15.000',0],['15.000 a 25.000',1],['Acima de 25.000',2]]},{l:'Hemoglobina (g/dL)',o:[['Acima de 13,5',0],['11 a 13,5',1],['Abaixo de 11',2]]},{l:'Sódio',o:[['135 mEq/L ou mais',0],['Abaixo de 135',2]]},{l:'Creatinina',o:[['Até 1,6 mg/dL (141 µmol/L)',0],['Acima de 1,6 mg/dL',2]]},{l:'Glicose',o:[['Até 180 mg/dL',0],['Acima de 180 mg/dL',1]]}],
  res:(t)=>({v:t+' de 13',lv:t<=5?'ok':t<=7?'mid':'high',t:t<=5?'5 ou menos: risco baixo. Um escore baixo não afasta fasciíte; a clínica decide.':t<=7?'6 a 7: risco intermediário.':'8 ou mais: risco alto.'}),
  fonte:'Wong CH et al. Crit Care Med 2004;32:1535-41.'},
 {id:'asa', nome:'ASA', area:'periop', desc:'Estado físico pré-anestésico', busca:'estado fisico pre operatorio anestesia risco',
  tipo:'classe', extra:['Cirurgia de emergência (sufixo E)',' E'], classes:[['ASA I','Paciente saudável.','Não fuma, álcool ausente ou mínimo.'],['ASA II','Doença sistêmica leve, sem limitação funcional importante.','Tabagista, etilismo social, gestação, IMC 30 a 40, DM ou HAS controlados, doença pulmonar leve.'],['ASA III','Doença sistêmica grave, com limitação funcional importante.','DM ou HAS mal controlados, DPOC, IMC 40 ou mais, hepatite ativa, marca-passo, diálise regular; IAM, AVC, AIT ou stent há mais de 3 meses.'],['ASA IV','Doença sistêmica grave que é ameaça constante à vida.','IAM, AVC, AIT ou stent há menos de 3 meses, isquemia em curso, sepse, CIVD, SDRA, doença renal terminal sem diálise regular.'],['ASA V','Moribundo, sem expectativa de sobreviver sem a operação.','Aneurisma roto, trauma maciço, hemorragia intracraniana com efeito de massa, isquemia intestinal com disfunção orgânica.'],['ASA VI','Morte encefálica declarada; doador de órgãos.','']],
  fonte:'American Society of Anesthesiologists, Physical Status Classification System (tradução livre e resumida).'},
 {id:'rcri', nome:'Lee (RCRI)', area:'periop', desc:'Risco cardíaco em cirurgia não cardíaca', busca:'risco cardiaco lee rcri goldman pre operatorio',
  itens:[{l:'Cirurgia de alto risco: intraperitoneal, intratorácica ou vascular suprainguinal',p:1},{l:'Doença coronariana',p:1},{l:'Insuficiência cardíaca',p:1},{l:'Doença cerebrovascular (AVC ou AIT)',p:1},{l:'Diabetes em uso de insulina',p:1},{l:'Creatinina acima de 2,0 mg/dL',p:1}],
  res:(t)=>({v:t+(t===1?' fator':' fatores'),lv:t===0?'ok':t===1?'mid':'high',t:'Complicação cardíaca maior na coorte de validação: '+['0,4%','0,9%','6,6%','11%'][Math.min(t,3)]+'.'}),
  fonte:'Lee TH et al. Circulation 1999;100:1043-9.'},
 {id:'apfel', nome:'Apfel', area:'periop', desc:'Risco de náusea e vômito pós-operatórios', busca:'nvpo nausea vomito apfel',
  itens:[{l:'Sexo feminino',p:1},{l:'Não fumante',p:1},{l:'História de NVPO ou cinetose',p:1},{l:'Opioide previsto no pós-operatório',p:1}],
  res:(t)=>({v:t+' de 4',lv:t<=1?'ok':t===2?'mid':'high',t:'Risco aproximado de NVPO: '+['10%','20%','40%','60%','80%'][t]+'.'}),
  fonte:'Apfel CC et al. Anesthesiology 1999;91:693-700.'},
 {id:'clavien', nome:'Clavien-Dindo', area:'periop', desc:'Gravidade de complicação cirúrgica', busca:'complicacao cirurgica grau',
  tipo:'classe', extra:['Sequela presente na alta (sufixo d)','-d'], classes:[['Grau I','Desvio do pós-operatório normal sem necessidade de tratamento específico ou intervenção.','Permite antieméticos, antipiréticos, analgésicos, diuréticos, eletrólitos, fisioterapia e abrir ferida infectada à beira do leito.'],['Grau II','Exige medicamento além dos permitidos no grau I.','Inclui transfusão e nutrição parenteral total.'],['Grau IIIa','Intervenção cirúrgica, endoscópica ou radiológica sem anestesia geral.',''],['Grau IIIb','Intervenção sob anestesia geral.',''],['Grau IVa','Risco de vida com UTI ou semi-intensiva: disfunção de um órgão.','Inclui diálise.'],['Grau IVb','Risco de vida: disfunção de múltiplos órgãos.',''],['Grau V','Óbito.','']],
  fonte:'Dindo D, Demartines N, Clavien PA. Ann Surg 2004;240:205-13.'},
 {id:'ecog', nome:'ECOG', area:'onco', desc:'Capacidade funcional do paciente oncológico', busca:'performance status ecog zubrod',
  tipo:'classe', classes:[['ECOG 0','Totalmente ativo, sem restrição.',''],['ECOG 1','Restrito para esforço intenso, mas deambula e faz trabalho leve ou sedentário.',''],['ECOG 2','Deambula e cuida de si, mas não trabalha; fora da cama mais de 50% do tempo acordado.',''],['ECOG 3','Autocuidado limitado; na cama ou cadeira mais de 50% do tempo acordado.',''],['ECOG 4','Totalmente incapacitado; restrito à cama ou cadeira.',''],['ECOG 5','Óbito.','']],
  fonte:'Oken MM et al. Am J Clin Oncol 1982;5:649-55 (ECOG-ACRIN, domínio público).'}
];
const CALC = Object.fromEntries(CALCS.map((c) => [c.id, c]));

// MELD (OPTN 2016)
function meldCalc(cr, bili, inr, na, dialise) {
  const lo = (x) => Math.max(1, x);
  const c = dialise ? 4 : Math.min(4, lo(cr));
  const i = 0.957 * Math.log(c) + 0.378 * Math.log(lo(bili)) + 1.120 * Math.log(lo(inr)) + 0.643;
  const meld = Math.min(40, Math.round(Math.round(i * 10)));
  let mna = null;
  if (na !== null) { const s = Math.min(137, Math.max(125, na)); mna = meld > 11 ? Math.round(meld + 1.32 * (137 - s) - 0.033 * meld * (137 - s)) : meld; mna = Math.max(6, Math.min(40, mna)); }
  return { meld, na: mna };
}
const MFIELDS = [['cr', 'Creatinina (mg/dL)', 0.1, 25], ['bili', 'Bilirrubina total (mg/dL)', 0.1, 80], ['inr', 'INR', 0.5, 20], ['na', 'Sódio (mEq/L), para o MELD-Na', 100, 180]];
const CFIELDS = [['fc', 'Frequência cardíaca (bpm)', 20, 250], ['pas', 'Pressão sistólica (mmHg)', 30, 260]];
const num = (s) => { s = String(s || '').trim().replace(',', '.'); return /^\d+(\.\d+)?$/.test(s) ? Number(s) : NaN; };

const cs = { id: '', r: {}, t: {}, v: {}, k: undefined, x: false, q: '' };
function resetCalc(id) { cs.id = id; cs.r = {}; cs.t = {}; cs.v = {}; cs.k = undefined; cs.x = false; }

// Estado atual: {ok, faltam, v, t, n, lv, erro}
function calcResult(c) {
  if (c.tipo === 'classe') {
    if (cs.k === undefined) return { ok: false, faltam: 1, msg: 'Escolha uma opção' };
    const k = c.classes[cs.k];
    return { ok: true, v: k[0] + (cs.x && c.extra && !(c.id === 'clavien' && cs.k === 6) ? c.extra[1] : ''), t: k[1], lv: k[3] || 'info' };
  }
  if (c.tipo === 'meld' || c.tipo === 'choque') {
    const F = c.tipo === 'meld' ? MFIELDS : CFIELDS, n = {}, bad = [];
    for (const [k, l, mi, ma] of F) { const s = (cs.v[k] || '').trim(); if (!s) { n[k] = null; continue; } const x = num(s); if (!(x >= mi && x <= ma)) bad.push(l.split(' (')[0]); else n[k] = x; }
    if (bad.length) return { ok: false, erro: 'Confira o valor e a unidade: ' + bad.join(', ') + '.' };
    if (c.tipo === 'choque') {
      if (n.fc == null || n.pas == null) return { ok: false, faltam: 1, msg: 'Preencha FC e PAS' };
      const si = n.fc / n.pas;
      return { ok: true, v: si.toFixed(2).replace('.', ','), lv: si >= 1 ? 'high' : si > 0.7 ? 'mid' : 'ok', t: si >= 1 ? '1,0 ou mais sugere choque e maior necessidade de transfusão.' : si > 0.7 ? 'Acima da faixa usual de 0,5 a 0,7: reavaliar e repetir.' : 'Dentro da faixa usual de 0,5 a 0,7 em adultos.', n: 'Betabloqueador, idade e dor alteram o índice.' };
    }
    const miss = ['cr', 'bili', 'inr'].filter((k) => n[k] == null).length + (cs.r.dial === undefined ? 1 : 0);
    if (miss) return { ok: false, faltam: miss, msg: miss === 1 ? 'Falta 1 dado' : 'Faltam ' + miss + ' dados' };
    const m = meldCalc(n.cr, n.bili, n.inr, n.na, cs.r.dial === 1);
    return { ok: true, v: 'MELD ' + m.meld + (m.na === null ? '' : ', MELD-Na ' + m.na), lv: 'info', t: m.na === null ? 'Informe o sódio para o MELD-Na.' : 'Faixa de 6 a 40.', meld: m };
  }
  let total = 0, faltam = 0;
  c.itens.forEach((it, i) => {
    if (it.show && !it.show(cs.r)) return;
    if (it.o) { if (cs.r[i] === undefined) faltam++; else total += it.o[cs.r[i]][1]; } else if (cs.t[i]) total += it.p;
  });
  if (faltam) return { ok: false, faltam, msg: faltam === 1 ? 'Falta 1 item' : 'Faltam ' + faltam + ' itens' };
  const er = c.check && c.check(cs.r); if (er) return { ok: false, erro: er };
  return { ok: true, total, ...c.res(total, cs.r) };
}

function calcBody(c) {
  let h = '';
  if (c.tipo === 'classe') {
    h += '<div class="stack">' + c.classes.map(([n, d, ex], i) => `<button class="cls ${cs.k === i ? 'on' : ''}" aria-pressed="${cs.k === i}" data-act="ck" data-v="${i}"><b>${esc(n)}</b><span>${esc(d)}</span>${ex ? `<span class="muted">${esc(ex)}</span>` : ''}</button>`).join('') + '</div>';
    if (c.extra) h += `<div class="list"><button class="tog" aria-pressed="${cs.x}" data-act="cx"><span class="bx">${ic('check')}</span><span>${esc(c.extra[0])}</span></button></div>`;
  } else if (c.tipo === 'meld' || c.tipo === 'choque') {
    const F = c.tipo === 'meld' ? MFIELDS : CFIELDS;
    h += '<div class="card stack">' + F.map(([k, l]) => `<label>${l}<input class="mf" id="m-${k}" inputmode="decimal" autocomplete="off" value="${esc(cs.v[k] || '')}"></label>`).join('') + '</div>';
    if (c.tipo === 'meld') h += `<div class="q ${cs.r.dial !== undefined ? 'done' : ''}"><div class="ql">Duas ou mais diálises, ou 24 h de hemodiálise contínua, nos últimos 7 dias?</div><div class="opts">${[['Não', 0], ['Sim', 1]].map(([l, v]) => `<button class="opt ${cs.r.dial === v ? 'on' : ''}" aria-pressed="${cs.r.dial === v}" data-act="cdial" data-v="${v}">${l}</button>`).join('')}</div></div>`;
  } else {
    const tg = [], ch = [];
    c.itens.forEach((it, i) => {
      if (it.show && !it.show(cs.r)) return;
      const semPts = it.o && (it.o.every((x) => x[1] === 0) || it.o.some((x) => x[1] >= 100));
      if (it.o) ch.push(`<div class="q ${cs.r[i] !== undefined ? 'done' : ''}"><div class="ql">${esc(it.l)}</div><div class="opts">${it.o.map(([t, p], j) => `<button class="opt ${cs.r[i] === j ? 'on' : ''}" aria-pressed="${cs.r[i] === j}" data-act="co" data-v="${i}:${j}">${esc(t)}${semPts ? '' : ` <small>${p}</small>`}</button>`).join('')}</div></div>`);
      else tg.push(`<button class="tog" aria-pressed="${!!cs.t[i]}" data-act="ct" data-v="${i}"><span class="bx">${ic('check')}</span><span>${esc(it.l)}</span><span class="pts">${it.p >= 100 ? '' : '+' + it.p}</span></button>`);
    });
    h += ch.join('');
    if (tg.length) h += `<div><div class="muted" style="margin:0 2px 6px">Marque o que estiver presente; o que ficar desmarcado conta como ausente.</div><div class="list">${tg.join('')}</div></div>`;
  }
  return h;
}

function resultCard(c, R) {
  if (R.erro) return `<div class="warn" id="res" role="status">${esc(R.erro)}</div>`;
  if (!R.ok) return `<div class="muted" id="res" role="status">${esc(R.msg)} para o resultado.</div>`;
  return `<div class="result lv-${R.lv}" id="res" role="status"><div class="rv">${esc(R.v)}</div>${R.t ? `<div class="rt">${esc(R.t)}</div>` : ''}${R.n ? `<div class="muted" style="margin-top:6px">${esc(R.n)}</div>` : ''}</div>`;
}
function resultBar(c, R) {
  if (R.erro) return `<button class="sbar" data-act="tores"><div class="grow"><div class="sv">Confira os valores</div><div class="ss">${esc(c.nome)}</div></div></button>`;
  if (!R.ok) return `<button class="sbar" data-act="tores"><div class="grow"><div class="sv msg">${esc(R.msg)}</div><div class="ss">${esc(c.nome)}</div></div></button>`;
  return `<button class="sbar lv-${R.lv}" data-act="tores"><div class="grow"><div class="ss">${esc(c.nome)}</div><div class="sv">${esc(R.v)}</div></div><span class="pill" style="background:var(--lv)">Ver</span></button>`;
}

VIEWS.calc = (r) => {
  const id = r.parts[1];
  if (id && CALC[id]) {
    const c = CALC[id]; if (cs.id !== id || r.fresh) resetCalc(id); // entrar de novo começa do zero: evita levar respostas de outro paciente
    const R = calcResult(c), fav = prefs.favCalc.includes(id);
    const caps = typeof CAPS !== 'undefined' ? [...CAPS.values()].filter((x) => (x.calcs || []).includes(id) && x.status !== 'escrever') : [];
    const html = `<div class="row"><div class="grow muted">${esc(c.desc)}</div><button class="chip ${fav ? 'sec' : ''}" data-act="favcalc" data-v="${id}" aria-pressed="${fav}">${ic('star', fav ? 'fill' : '')}${fav ? 'Favorita' : 'Favoritar'}</button></div>
      ${calcBody(c)}${resultCard(c, R)}
      <button class="btn ghost" data-act="limpa">Limpar para outro paciente</button>
      ${caps.length ? `<div class="card"><h2>No manual</h2><div class="stack">${caps.map((x) => `<a class="link" href="#/cap/${x.id}">${esc(x.vol.titulo)}: ${esc(x.titulo)}</a>`).join('')}</div></div>` : ''}
      <div class="muted">Fonte: ${esc(c.fonte)}</div><div class="muted">Apoio à decisão; não substitui a avaliação clínica. Nada do que você marca é gravado.</div>`;
    return { sec: 'calc', title: c.nome, sub: AREAS.find((a) => a[0] === c.area)[1], back: '#/calc', html, bar: resultBar(c, R) };
  }
  const q = norm(cs.q), L = CALCS.filter((x) => !q || norm(x.nome + ' ' + x.desc + ' ' + x.busca).includes(q));
  const row = (x) => `<a class="item calc-row" href="#/calc/${x.id}"><span class="num">${ic('calc')}</span><div class="grow"><div class="t">${esc(x.nome)}</div><div class="s">${esc(x.desc)}</div></div>${prefs.favCalc.includes(x.id) ? ic('star', 'fill') : ''}${ic('chev', 'chev')}</a>`;
  const favs = prefs.favCalc.map((i) => CALC[i]).filter((x) => x && L.includes(x));
  let html = `<label class="sr" for="cbusca">Buscar calculadora</label><input id="cbusca" value="${esc(cs.q)}" placeholder="Buscar: apendicite, HDA, fígado..." autocomplete="off" style="margin:0">`;
  if (favs.length && !q) html += `<div class="listh">${ic('star', 'fill')}Favoritas</div><div class="list">${favs.map(row).join('')}</div>`;
  for (const [a, nome] of AREAS) { const g = L.filter((x) => x.area === a); if (g.length) html += `<div class="listh">${esc(nome)}</div><div class="list">${g.map(row).join('')}</div>`; }
  if (!L.length) html += '<div class="empty"><b>Nada encontrado</b>Tente o nome do escore ou da doença.</div>';
  html += '<div class="muted">Apoio à consulta; não substitui a avaliação clínica. Critérios conferidos em fonte publicada e aguardando revisão de um segundo médico.</div>';
  return { sec: 'calc', title: 'Calculadoras', sub: CALCS.length + ' escores e classificações', html };
};
Object.assign(ACTS, {
  co(v) { const [i, j] = v.split(':').map(Number); cs.r[i] = j; },
  ct(v) { cs.t[v] = !cs.t[v]; },
  ck(v) { cs.k = +v; },
  cx() { cs.x = !cs.x; },
  cdial(v) { cs.r.dial = +v; },
  limpa() { resetCalc(cs.id); scrollTo(0, 0); },
  tores() { $('#res')?.scrollIntoView({ behavior: 'smooth', block: 'center' }); return 'keep'; },
  favcalc(v) { toast(toggleIn(prefs.favCalc, v) ? 'Adicionada às favoritas' : 'Removida das favoritas'); savePrefs(); }
});
