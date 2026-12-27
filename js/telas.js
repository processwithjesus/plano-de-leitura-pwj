import {
  livros, livro, meses, dias, indiceDia, TOTAL_CAPITULOS, MESES, SEM, SEMANA, PRIMEIRO, ULTIMO,
  hoje, diaAtual, somaDias, diasEntre, paraData, nomeLeitura, dataLonga, carregaLivro, refVerso,
} from './dados.js';
import { lida, quantas, completo, resumo, livrosCompletos, capituloLido, parada } from './progresso.js';
import { CORES, lista as marcados } from './marcacoes.js';
import { ic } from './icones.js';
import { ativa as temContas } from './conta.js';
import { convidar, situacao as situacaoLembrete } from './lembrete.js';

const num = (n) => n.toLocaleString('pt-BR');
const pl = (n, um, varios) => `${num(n)} ${n === 1 ? um : varios}`;
const maiuscula = (s) => s[0].toUpperCase() + s.slice(1);
const mesDe = (d) => paraData(d).getMonth();
const barra = (f, rotulo) => `<div class="barra" role="progressbar" aria-label="${rotulo}" aria-valuenow="${Math.round(f * 100)}" aria-valuemin="0" aria-valuemax="100"><span style="width:${f ? Math.max(f * 100, 2.5) : 0}%"></span></div>`;

// Cada uma das três leituras do dia tem a sua cor da PWJ em todas as telas
const sigla = (l, k) => `<i class="sigla t${k}" aria-hidden="true">${livro[l[0]].sigla}</i>`;
const nomeHtml = (l) => nomeLeitura(l).replace(/ (\S*\d\S*)$/, ' <b>$1</b>');
const check = (d, i, nome) => `<button class="check" type="button" role="checkbox" aria-checked="${lida(d, i)}" data-ler="${d}/${i}" aria-label="${nome} lida">${ic.check}</button>`;
const checkDia = (d) => {
  const n = quantas(d);
  return `<button class="check" type="button" role="checkbox" aria-checked="${n === 3 ? 'true' : n ? 'mixed' : 'false'}" data-dia="${d}" aria-label="Dia ${dataLonga(d)} completo">${ic.check}</button>`;
};
const situacao = (d) => {
  if (completo(d)) return 'completo';
  if (quantas(d)) return 'parte';
  return d < hoje() ? 'atras' : 'aler';
};
const SITUACAO = { completo: 'completo', parte: 'lido em parte', atras: 'ficou para trás', aler: 'a ler' };

/* ---------- Hoje ---------- */
export function telaDia(d) {
  const dia = dias[indiceDia[d]];
  if (!dia) return telaPerdida();
  const h = hoje(), r = resumo(), i = indiceDia[d];
  const n = quantas(d), proxima = [0, 1, 2].find((k) => !lida(d, k));
  const mes = meses[mesDe(d)];

  // Semana de segunda a domingo; 4/1/2027 é segunda.
  const ini = somaDias(d, -((paraData(d).getDay() + 6) % 7));
  const semana = [...Array(7)].map((_, k) => somaDias(ini, k));
  const navega = (alvo, icone, rotulo) => {
    const a = alvo < PRIMEIRO ? PRIMEIRO : alvo > ULTIMO ? ULTIMO : alvo;
    const pode = diasEntre(ini, a) < 0 || diasEntre(ini, a) > 6;
    return pode ? `<a class="redondo" href="#/dia/${a}" aria-label="${rotulo}">${icone}</a>` : `<span class="redondo" aria-hidden="true">${icone}</span>`;
  };

  let apoio = d === h ? 'Leitura de hoje' : d < h ? 'Leitura de um dia que passou' : d === somaDias(h, 1) ? 'Leitura de amanhã' : 'Leitura de um dia que ainda vem';
  if (h < PRIMEIRO && d === PRIMEIRO) { const f = diasEntre(h, PRIMEIRO); apoio = `O plano começa ${f === 1 ? 'amanhã' : `em ${f} dias`}. Se quiser, pode ir na frente.`; }
  if (h > ULTIMO && d === ULTIMO) apoio = 'O plano de 2027 terminou. Você ainda pode completar os dias que faltam.';

  const seguinte = dias[i + 1]?.d, parou = parada();
  const acao = n === 3
    ? `<div class="fim"><p><strong>Dia completo.</strong> ${d === ULTIMO ? 'Você chegou ao último dia do plano.' : d < h ? 'Um a menos para trás.' : 'Volte amanhã.'}</p>${d !== h && d < h && r.atrasados.length ? `<a class="botao claro" href="#/dia/${r.atrasados[0]}">Próximo dia pendente ${ic.seta}</a>` : seguinte ? `<a class="botao claro" href="#/dia/${seguinte}">Ver ${dataLonga(seguinte).split(',')[0]} ${ic.seta}</a>` : ''}</div>`
    : parou?.d === d ? `<a class="botao" href="#/ler/${d}/${parou.i}">Continuar em ${refVerso(parou.v)} ${ic.seta}</a>`
    : `<a class="botao" href="#/ler/${d}/${proxima}">${n ? 'Continuar' : 'Começar'} por ${nomeLeitura(dia.l[proxima])} ${ic.seta}</a>`;

  return `<div class="dupla">
  <section class="painel dia">
    <div class="cabeca">
      <div><h1>${maiuscula(dataLonga(d))}</h1><p class="apoio">${apoio}</p></div>
      ${d !== diaAtual() ? `<a class="botao claro" href="#/hoje">Voltar para hoje</a>` : ''}
    </div>
    <nav class="semana" aria-label="Dias da semana">
      ${navega(somaDias(d, -7), ic.antes, 'Semana anterior')}
      <ol>${semana.map((x) => { const s = situacao(x), nome = SEM[paraData(x).getDay()], num = paraData(x).getDate();
        return indiceDia[x] === undefined ? `<li><span class="diazinho fora"><small>${nome}</small><b>${num}</b></span></li>`
          : `<li><a class="diazinho ${s}${x === h ? ' ehoje' : ''}" href="#/dia/${x}" ${x === d ? 'aria-current="date"' : ''} aria-label="${dataLonga(x)}, ${SITUACAO[s]}"><small>${nome}</small><b>${num}</b><i style="--n:${quantas(x)}"></i></a></li>`; }).join('')}</ol>
      ${navega(somaDias(d, 7), ic.depois, 'Próxima semana')}
    </nav>
    ${parou && parou.d !== d && d === diaAtual() ? `<a class="retomar" href="#/ler/${parou.d}/${parou.i}"><span>Você parou em <strong>${refVerso(parou.v)}</strong>, leitura de ${dataLonga(parou.d).split(', ')[1]}</span><em>Continuar ${ic.seta}</em></a>` : ''}
    <ul class="leituras">${dia.l.map((l, k) => `<li class="${lida(d, k) ? 'lida' : ''}">${check(d, k, nomeLeitura(l))}<a href="#/ler/${d}/${k}">${sigla(l, k)}<span>${nomeHtml(l)}</span><em>${lida(d, k) ? 'Reler' : 'Ler'} ${ic.seta}</em></a></li>`).join('')}</ul>
    ${acao}
  </section>
  <aside>
    <a class="balao verde" href="#/progresso">
      <h2>${r.inteiros ? `${pl(r.inteiros, 'dia completo', 'dias completos')} de ${dias.length}` : `${dias.length} dias pela frente`}</h2>
      ${barra(r.capitulos / TOTAL_CAPITULOS, 'Bíblia lida')}
      <p>${num(r.capitulos)} de ${num(TOTAL_CAPITULOS)} capítulos${r.sequencia > 1 ? `, ${r.sequencia} dias seguidos` : ''}</p>
      <span class="ir">Ver progresso ${ic.seta}</span>
    </a>
    ${r.atrasados.length ? `<div class="aviso"><h2>${r.atrasados.length === 1 ? 'Um dia ficou' : `${num(r.atrasados.length)} dias ficaram`} para trás</h2><p>Continue no de hoje e siga junto com o grupo. O resto pode esperar um dia mais calmo.</p><a href="#/dia/${r.atrasados[0]}">Abrir ${dataLonga(r.atrasados[0])}</a></div>` : ''}
    ${convidar() ? `<div class="convite"><h2>Quer um lembrete para ler?</h2><p>${situacaoLembrete() === 'instalar' ? 'Instale o app na Tela de Início e escolha o melhor horário.' : 'Uma notificação por dia, no horário que você escolher.'}</p><div class="acoes"><a class="botao" href="#/conta">Escolher horário</a><button class="texto" type="button" data-adiar>Agora não</button></div></div>` : ''}
    <div class="balao marrom">
      <h2>Para conversar em ${MESES[mesDe(d)]}</h2>
      <p class="pergunta">${mes.conversa}</p>
    </div>
  </aside></div>`;
}

/* ---------- Boas-vindas ---------- */
export function telaBoasVindas() {
  const h = hoje(), falta = diasEntre(h, PRIMEIRO), dia = dias[indiceDia[diaAtual()]];
  const quando = falta > 1 ? `Começa em ${falta} dias, na ${dataLonga(PRIMEIRO)}.` : falta === 1 ? 'Começa amanhã.' : falta === 0 ? 'Começa hoje.'
    : h > ULTIMO ? 'O plano de 2027 terminou.' : `Já começou, e dá para entrar agora. Hoje é ${dataLonga(h)}.`;
  const guardadas = dias.some((x) => quantas(x.d));
  return `<div class="dupla boas-vindas">
    <section class="painel verde capa"><div><h1>A Bíblia inteira em 2027, todo mundo no mesmo trecho</h1>
      <p class="lide">De 4 de janeiro a 31 de dezembro, um pouco por dia. Você não precisa ter lido antes nem entender tudo de primeira.</p></div>
      <div><p class="quando">${quando}</p>
      <div class="acoes"><a class="botao" href="#/conta/criar">Criar minha conta ${ic.seta}</a><a class="botao claro" href="#/conta/entrar">Já tenho conta</a></div>
      ${guardadas ? '<p class="junto-vai">O que você já marcou neste aparelho vai junto para a sua conta.</p>' : ''}</div></section>
    <div class="lado"><section class="painel"><h2>Como funciona</h2>
      <dl><dt>Três leituras por dia</dt><dd>Duas do Antigo Testamento e uma do Novo, com o texto aqui no app.</dd>
        <dt>Marque o que leu</dt><dd>Seu progresso fica igual no celular e no computador.</dd>
        <dt>Perdeu um dia?</dt><dd>Continue no de hoje e siga junto com o grupo.</dd></dl></section>
    <section class="painel amarelo"><h2>${falta > 0 ? 'O primeiro dia' : 'A leitura de hoje'}</h2>
      <ul class="amostra">${dia.l.map((l, k) => `<li>${sigla(l, k)}<span>${nomeHtml(l)}</span></li>`).join('')}</ul></section></div></div>`;
}

/* ---------- Plano ---------- */
function calendario(m) {
  const h = hoje(), total = new Date(2027, m + 1, 0).getDate(), vazios = (new Date(2027, m, 1).getDay() + 6) % 7;
  const semana = [...SEM.slice(1), SEM[0]];
  return `<div class="calendario" role="group" aria-label="Calendário de ${MESES[m]}">
    ${semana.map((x) => `<small aria-hidden="true">${x}</small>`).join('')}
    ${[...Array(total)].map((_, i) => {
      const d = `2027-${String(m + 1).padStart(2, '0')}-${String(i + 1).padStart(2, '0')}`, pos = i ? '' : `style="grid-column:${vazios + 1}"`;
      if (indiceDia[d] === undefined) return `<span ${pos}>${i + 1}</span>`;
      const s = situacao(d);
      return `<a class="${s}${d === h ? ' ehoje' : ''}" ${pos} href="#/dia/${d}" ${d === h ? 'aria-current="date"' : ''} aria-label="${dataLonga(d)}, ${SITUACAO[s]}">${i + 1}</a>`;
    }).join('')}</div>
    <ul class="legenda"><li class="completo">Completo</li><li class="parte">Em parte</li><li class="atras">Ficou para trás</li><li class="aler">A ler</li></ul>`;
}
export function telaPlano(m) {
  if (!meses[m]) return telaPerdida();
  const doMes = dias.filter((x) => mesDe(x.d) === m), info = meses[m], h = hoje();
  const prontos = doMes.filter((x) => completo(x.d)).length;
  return `<section class="painel">
    <nav class="abas" aria-label="Meses">${MESES.map((x, i) => `<a href="#/plano/${i + 1}" ${i === m ? 'aria-current="page"' : ''} aria-label="${maiuscula(x)}">${maiuscula(x).slice(0, 3)}</a>`).join('')}</nav>
    <div class="mes">
      <div class="mes-resumo">
        <h1>${maiuscula(MESES[m])}</h1>
        <p class="apoio">${prontos ? `${prontos} de ${doMes.length} dias completos` : `${pl(doMes.length, 'dia', 'dias')} de leitura`}</p>
        ${barra(prontos / doMes.length, `Progresso de ${MESES[m]}`)}
        ${calendario(m)}
        <h2>Leituras do mês</h2>
        <ul class="trilhas">${info.leituras.map((l, k) => `<li><i class="t${k}"></i>${l}</li>`).join('')}</ul>
        ${info.nota ? `<p class="recado">${info.nota}</p>` : ''}
      </div>
      <ol class="tabela">${doMes.map((x) => `<li class="${x.d === h ? 'ehoje' : ''} ${completo(x.d) ? 'completo' : ''} ${paraData(x.d).getDay() === 0 ? 'domingo' : ''}">
        <a class="data" href="#/dia/${x.d}" aria-label="${dataLonga(x.d)}"><b>${paraData(x.d).getDate()}</b> ${SEM[paraData(x.d).getDay()]}</a>
        ${x.l.map((l, k) => `<a class="ref ${lida(x.d, k) ? 'lida' : ''}" href="#/ler/${x.d}/${k}" aria-label="${nomeLeitura(l)}${lida(x.d, k) ? ', lida' : ''}"><span class="t${k}">${livro[l[0]].sigla}</span> ${l[1]}${lida(x.d, k) && !completo(x.d) ? ic.check : ''}</a>`).join('')}
        ${checkDia(x.d)}</li>`).join('')}</ol>
    </div></section>`;
}

/* ---------- Progresso ---------- */
export function telaProgresso() {
  const r = resumo(), h = hoje(), lv = livrosCompletos(r);
  const cal = MESES.map((nome, m) => {
    const doMes = dias.filter((x) => mesDe(x.d) === m);
    const vazio = (paraData(`2027-${String(m + 1).padStart(2, '0')}-01`).getDay() + 6) % 7 + (m === 0 ? 3 : 0);
    return `<li><h3><a href="#/plano/${m + 1}">${maiuscula(nome)}</a> <span>${doMes.filter((x) => completo(x.d)).length}/${doMes.length}</span></h3>
      <div class="mini">${doMes.map((x, k) => { const s = situacao(x.d); return `<a class="${s}${x.d === h ? ' ehoje' : ''}" href="#/dia/${x.d}" title="${dataLonga(x.d)}: ${SITUACAO[s]}" aria-label="${dataLonga(x.d)}, ${SITUACAO[s]}" ${k === 0 ? `style="grid-column:${vazio % 7 + 1}"` : ''}></a>`; }).join('')}</div></li>`;
  }).join('');
  const hifens = (n) => n.replace(/^(\d) /, '$1\u00a0').replace('Tessaloni', 'Tessaloni\u00ad').replace('Colos', 'Colos\u00ad');
  const estante = (nt) => livros.filter((l) => l.nt === nt).map((l) => { const x = r.porLivro[l.id], f = x.fracao, c = x.capitulos.filter(Boolean).length;
    return `<li><a class="${f >= 1 ? 'cheio' : ''}" href="#/biblia/${l.id}" style="--f:${(f * 100).toFixed(1)}%" aria-label="${l.nome}, ${c} de ${pl(l.v.length, 'capítulo', 'capítulos')}"><span>${hifens(l.nome)}</span><small>${f >= 1 ? ic.check : `${c}/${l.v.length}`}</small></a></li>`; }).join('');
  const partes = [];
  if (r.inteiros) partes.push(pl(r.inteiros, 'dia completo', 'dias completos'));
  if (r.sequencia > 1) partes.push(`${r.sequencia} seguidos`);
  if (lv) partes.push(pl(lv, 'livro inteiro', 'livros inteiros'));
  return `<section class="painel geral">
      <h1>${r.capitulos ? `Você leu ${num(r.capitulos)} dos ${num(TOTAL_CAPITULOS)} capítulos da Bíblia` : 'Seu progresso aparece aqui'}</h1>
      ${barra(r.capitulos / TOTAL_CAPITULOS, 'Bíblia lida')}
      <p>${partes.length ? partes.join(', ') + '.' : r.capitulos ? 'Bom começo. Termine as três leituras de um dia para completar o primeiro.' : 'Marque a primeira leitura e o ano começa a se preencher.'}</p>
    </section>
    <section class="painel"><div class="cabeca"><h2>O ano</h2>
      <ul class="legenda"><li class="completo">Completo</li><li class="parte">Em parte</li><li class="atras">Ficou para trás</li><li class="aler">A ler</li></ul></div>
      <ol class="ano">${cal}</ol></section>
    <section class="painel"><h2>Antigo Testamento</h2><ul class="estante">${estante(false)}</ul>
      <h2>Novo Testamento</h2><ul class="estante">${estante(true)}</ul></section>`;
}

/* ---------- Bíblia ---------- */
export function telaBiblia() {
  const r = resumo();
  const lista = (nt) => livros.filter((l) => l.nt === nt).map((l) => `<li><a class="${r.porLivro[l.id].fracao >= 1 ? 'cheio' : ''}" href="#/biblia/${l.id}"><span>${l.nome}</span><small>${l.v.length}</small></a></li>`).join('');
  return `<section class="painel"><h1>Bíblia</h1><p class="apoio">Bíblia Livre, completa e disponível sem internet.</p>
    <a class="retomar" href="#/marcados"><span><strong>Marcações e reflexões</strong></span><em>${marcados().length ? pl(marcados().length, 'versículo', 'versículos') : 'Ver'} ${ic.seta}</em></a>
    <h2>Antigo Testamento</h2><ul class="estante simples">${lista(false)}</ul>
    <h2>Novo Testamento</h2><ul class="estante simples">${lista(true)}</ul></section>`;
}
export function telaLivro(id) {
  const l = livro[id];
  if (!l) return telaPerdida();
  const r = resumo();
  return `<section class="painel"><a class="voltar" href="#/biblia">${ic.volta} Todos os livros</a><h1>${l.nome}</h1>
    <p class="apoio">${pl(l.v.length, 'capítulo', 'capítulos')}. Em verde, os que você já leu no plano.</p>
    <ol class="capitulos">${l.v.map((_, i) => `<li><a class="${capituloLido(r, id, i + 1) ? 'cheio' : ''}" href="#/biblia/${id}/${i + 1}" aria-label="Capítulo ${i + 1}${capituloLido(r, id, i + 1) ? ', lido' : ''}">${i + 1}</a></li>`).join('')}</ol></section>`;
}

/* ---------- Leitor ---------- */
export const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const texto = (s) => esc(s)
  .replace(/⟦(.*?)⟧/g, '<i>$1</i>')
  .replace(/⟪(.*?)⟫/g, (_, n) => `<button class="nota" type="button" data-nota="${n}" aria-label="Nota de rodapé">*</button>`);

const versos = (l, cap, c, de, ate) => `<article><h2>${l.id === 'sl' ? 'Salmo' : l.nome} ${c}${de > 1 || ate < cap.v.length ? `<small>versículos ${de} a ${ate}</small>` : ''}</h2>
  ${cap.t && de === 1 ? `<p class="titulo-salmo">${texto(cap.t)}</p>` : ''}
  ${cap.v.slice(de - 1, ate).map((v, k) => `<p class="v" data-v="${l.id}/${c}/${de + k}"><button class="num" type="button">${de + k}</button><span class="tx">${texto(v)}</span></p>`).join('')}</article>`;

const moldura = (voltar, rotulo, corpo, fim) => `<section class="painel leitor">
  <div class="leitor-topo"><a class="voltar" href="${voltar}">${ic.volta} ${rotulo}</a>
    <div class="tamanho" role="group" aria-label="Tamanho do texto"><button type="button" data-tam="-1" aria-label="Diminuir texto">A</button><button type="button" data-tam="1" aria-label="Aumentar texto">A</button></div></div>
  <p class="dica-verso" hidden>Toque em um versículo para marcar com cor ou escrever uma reflexão.</p>
  <div class="escritura">${corpo}</div><div class="leitor-fim">${fim}</div></section>`;

export async function telaLer(d, k) {
  const dia = dias[indiceDia[d]], l = dia?.l[k];
  if (!l) return telaPerdida();
  const b = await carregaLivro(l[0]);
  const ja = lida(d, k);
  const outra = [k + 1, k + 2].map((x) => x % 3).find((x) => !lida(d, x));
  const destino = outra === undefined ? `#/dia/${d}` : `#/ler/${d}/${outra}`;
  const segue = outra === undefined ? 'concluir o dia' : `ir para ${nomeLeitura(dia.l[outra])}`;
  const fim = ja
    ? `<p class="ja">${ic.check} Leitura marcada</p><a class="botao" href="${destino}">${outra === undefined ? 'Voltar para o dia' : `Ir para ${nomeLeitura(dia.l[outra])}`} ${ic.seta}</a><button class="texto" type="button" data-ler="${d}/${k}">Desmarcar</button>`
    : `<button class="botao" type="button" data-concluir="${d}/${k}" data-destino="${destino}">${ic.check} Marcar e ${segue}</button>`;
  return moldura(`#/dia/${d}`, dataLonga(d).split(', ')[1], l[2].map(([c, de, ate]) => versos(livro[l[0]], b[c - 1], c, de, ate)).join(''), fim);
}

export async function telaCapitulo(id, c) {
  const l = livro[id];
  if (!l?.v[c - 1]) return telaPerdida();
  const b = await carregaLivro(id), i = livros.indexOf(l);
  const ant = c > 1 ? [l, c - 1] : i > 0 ? [livros[i - 1], livros[i - 1].v.length] : null;
  const seg = c < l.v.length ? [l, c + 1] : livros[i + 1] ? [livros[i + 1], 1] : null;
  const elo = (x, cls, a, z) => (x ? `<a class="botao ${cls}" href="#/biblia/${x[0].id}/${x[1]}">${a}${x[0].nome} ${x[1]}${z}</a>` : '<span></span>');
  return moldura(`#/biblia/${id}`, l.nome, versos(l, b[c - 1], c, 1, l.v[c - 1]), elo(ant, 'claro', ic.volta + ' ', '') + elo(seg, '', '', ' ' + ic.seta));
}

/* ---------- Marcações e reflexões ---------- */
export async function telaMarcados(filtro = 'tudo') {
  const todos = marcados(), itens = todos.filter((x) => filtro === 'tudo' || (filtro === 'reflexoes' ? x.nota : x.cor === filtro));
  const textos = {};
  await Promise.all([...new Set(itens.map((x) => x.v.split('/')[0]))].map(async (id) => { try { textos[id] = await carregaLivro(id); } catch {} }));
  const aba = (k, nome, cor = '') => `<a href="#/marcados/${k}" ${k === filtro ? 'aria-current="page"' : ''}>${cor ? `<i data-cor="${cor}"></i>` : ''}${nome}</a>`;
  return `<section class="painel"><a class="voltar" href="#/biblia">${ic.volta} Bíblia</a><h1>Marcações e reflexões</h1>
    ${todos.length ? `<nav class="abas filtros" aria-label="Filtrar">${aba('tudo', 'Tudo')}${aba('reflexoes', 'Com reflexão')}${Object.entries(CORES).map(([k, n]) => aba(k, n, k)).join('')}</nav>` : ''}
    ${itens.length ? `<ul class="marcados">${itens.map((x) => { const [id, c, n] = x.v.split('/'), v = textos[id]?.[c - 1]?.v[n - 1];
      return `<li><a href="#/biblia/${x.v}"><strong>${refVerso(x.v)}</strong>${v ? `<p ${x.cor ? `data-cor="${x.cor}"` : ''}><span class="tx">${esc(v.replace(/⟪.*?⟫/g, '').replace(/[⟦⟧]/g, ''))}</span></p>` : ''}</a>${x.nota ? `<p class="minha-nota">${esc(x.nota).replace(/\n/g, '<br>')}</p>` : ''}</li>`; }).join('')}</ul>`
      : `<div class="vazio"><h2>${todos.length ? 'Nada com este filtro' : 'Nenhuma marcação ainda'}</h2><p>Abra uma leitura e toque em um versículo para marcar com cor ou escrever o que entendeu.</p></div>`}</section>`;
}

/* ---------- Sobre ---------- */
export const telaSobre = () => `<section class="painel sobre"><h1>Os processos não precisam ser vividos sozinhos</h1>
  <p class="apoio">De 4 de janeiro a 31 de dezembro, a gente vai ler a Bíblia inteira. Um pouco por dia, todo mundo no mesmo trecho.</p>
  <div class="colunas">
    <div><h2>Como usar</h2><p>Cada dia tem três leituras: duas do Antigo Testamento e uma do Novo. Toque em uma leitura para abrir o texto e marque quando terminar.</p>
      <dl><dt>Ore</dt><dd>Peça a Deus para falar com você antes de abrir o texto.</dd><dt>Leia</dt><dd>Siga a ordem do dia. Se um nome ou lugar travar, passe adiante.</dd><dt>Guarde</dt><dd>Escolha uma frase e anote onde você vai ver de novo.</dd><dt>Converse</dt><dd>Mande essa frase para alguém e conte por que ela ficou.</dd></dl></div>
    <div><h2>Perdeu um dia?</h2><p>Continue no de hoje e siga junto com o grupo. O que ficou para trás pode esperar um dia mais calmo.</p>
      <dl><dt>Semana difícil</dt><dd>Leia só a terceira leitura do dia, a do Novo Testamento.</dd><dt>Muito tempo parado</dt><dd>Volte no próximo dia 1º. Cada mês abre com um resumo do que vai ser lido.</dd><dt>Começando no meio do ano</dt><dd>Entre no dia de hoje. Os meses anteriores podem ficar para o próximo ano.</dd></dl></div>
  </div>
  ${temContas ? `<div class="creditos"><h2>Seus dados</h2><p>Guardamos seu e-mail, sua senha em formato cifrado, as leituras marcadas, com data e hora, seus marca-textos e reflexões e suas curtidas no Feed, para manter seus aparelhos iguais. Outros leitores não veem nada disso, só o total de curtidas; quem administra o app tem acesso técnico ao banco de dados, inclusive ao que você escreve. Se você ligar o lembrete, guardamos também o horário, o fuso e o endereço de notificação do aparelho. Você pode excluir a conta e tudo o que guardou quando quiser, em <a href="#/conta">Sua conta</a>.</p></div>` : ''}
  <div class="creditos"><h2>Créditos</h2><p>Todas as Escrituras em português citadas são da Bíblia Livre (BLIVRE), Copyright © Diego Santos, Mario Sérgio e Marco Teles, <a href="http://sites.google.com/site/biblialivre/" target="_blank" rel="noopener">sites.google.com/site/biblialivre</a>, fevereiro de 2018. Licença <a href="https://creativecommons.org/licenses/by/3.0/br/" target="_blank" rel="noopener">Creative Commons Atribuição 3.0 Brasil</a>. Neste aplicativo, o texto foi convertido de formato, com espaços corrigidos depois da pontuação.</p>
  <p>Plano de leitura baseado no Plano de Leitura Bíblica 2027 da Zion Church, zionchurch.org.br. Datas de 4 a 16 de janeiro adaptadas pelo PWJ.</p></div></section>`;

export const telaPerdida = () => `<section class="painel"><h1>Esta página não existe</h1><p class="apoio">O endereço pode ter mudado.</p><a class="botao" href="#/hoje">Ir para a leitura de hoje ${ic.seta}</a></section>`;
export const telaErro = () => `<section class="painel"><h1>O texto não abriu</h1><p class="apoio">Este livro ainda não foi baixado neste aparelho. Verifique a conexão e tente de novo.</p><button class="botao" type="button" data-recarregar>Tentar de novo</button></section>`;
