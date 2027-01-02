import {
  livros, livro, meses, dias, indiceDia, TOTAL_CAPITULOS, MESES, SEM, SEMANA, PRIMEIRO, ULTIMO,
  hoje, diaAtual, somaDias, diasEntre, paraData, nomeLeitura, dataLonga, carregaLivro, refVerso,
} from './dados.js';
import { lida, quantas, completo, resumo, livrosCompletos, capituloLido, parada } from './progresso.js';
import { CORES, lista as marcados } from './marcacoes.js';
import { ic } from './icones.js';
import { METAS, versiculosDe, minutos, situacao as situacaoMeta, retomar } from './metas.js';
import { fraseDoDia } from './frases.js';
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

const topoTela = (titulo, apoio, acoes = '') => `<header class="topo-tela"><div><h1>${titulo}</h1>${apoio ? `<p class="apoio">${apoio}</p>` : ''}</div>${acoes}</header>`;

/* ---------- Metas e leituras para retomar ---------- */
function blocoMeta(d, vez, n) {
  const m = situacaoMeta(), h = hoje(), ontem = somaDias(h, -1), feitos = Math.floor(m.segundos / 60);
  const volta = !m.segundos && !n && ontem >= PRIMEIRO && !quantas(ontem);
  const recado = volta ? '<section class="recado"><p><strong>Que bom ter você de volta.</strong></p><p>Leia o que conseguir hoje, mesmo que não dê para ler tudo. O importante é continuar lendo.</p></section>' : '';
  if (!m.min) return recado + (m.semMeta || volta || n === 3 ? '' : `<section class="cartao meta"><h2>Quer uma meta de leitura?</h2><p>Comece com 5 minutos por dia e aumente quando quiser.</p><div class="acoes"><a class="botao" href="#/meta">Escolher meta</a><button class="texto" type="button" data-meta="sem">Agora não</button></div></section>`);
  if (m.feita) return `<section class="cartao meta-feita"><i>${ic.check}</i><div><h2>Meta cumprida</h2><p>Cerca de ${pl(Math.max(1, Math.round(m.segundos / 60)), 'minuto', 'minutos')} de leitura hoje.</p></div></section>${m.subir && !(n === 3 && retomar().length)
    ? `<section class="recado"><p><strong>Você cumpriu sua meta em ${m.cumpridos} dias.</strong></p><p>${m.subir === 10 ? 'Quer tentar 10 minutos e fazer as três leituras?' : 'Quer tentar 15 minutos e escrever uma reflexão?'}</p><div class="acoes"><button class="botao" type="button" data-meta="${m.subir}">Tentar ${m.subir} minutos</button><button class="texto" type="button" data-meta="${m.min}">Ficar em ${m.min}</button></div></section>` : ''}`;
  const falta = Math.max(10, m.min * 60 - m.segundos);
  const apoio = n === 3 ? 'Falta marcar um versículo ou escrever uma reflexão.' : !m.segundos && m.quando && !volta ? `${esc(m.quando)}, abra a leitura e comece.` : '';
  return `${recado}<section class="cartao meta"><div class="linha-titulo"><h2>Meta de hoje</h2><p>${feitos} de ${m.min} min</p></div>${barra(Math.min(1, m.segundos / 60 / m.min), 'Meta de hoje')}${apoio ? `<p>${apoio}</p>` : ''}
    <div class="acoes"><button class="botao" type="button" data-tempo="${falta}" data-destino="#/ler/${d}/${vez ?? 2}">${m.segundos ? `Continuar, ${Math.ceil(falta / 60) === 1 ? 'falta 1 min' : `faltam ${Math.ceil(falta / 60)} min`}` : `Ler ${volta ? '' : 'por '}${m.min} minutos`}</button>${volta ? `<button class="texto" type="button" data-versiculo="${d}">Só um versículo</button>` : '<a class="texto" href="#/meta">Mudar meta</a>'}</div></section>`;
}
const nomeMin = ({ l }) => `${nomeLeitura(l)}, ${minutos([l])} min`;
const rotaRetomar = ({ d, k }) => `#/ler/${d}/${k}/retomar`;
const blocoRetomar = (r) => `<section class="cartao meta"><h2>Quer retomar uma leitura?</h2><p>${r.length === 1 ? 'Há uma esperando por você.' : `Há ${num(r.length)} esperando por você. Uma curta já ajuda.`}</p><a class="botao" href="${rotaRetomar(r[0])}">Ler ${nomeMin(r[0])} ${ic.seta}</a><div class="acoes">${r.length > 1 ? '<a class="texto" href="#/retomar">Escolher outra</a>' : ''}<button class="texto" type="button" data-agora-nao>Agora não</button></div></section>`;

const NA_LISTA = 20;
export function telaRetomar() {
  const r = retomar(), voltar = `<a class="voltar" href="#/hoje">${ic.volta} Leitura de hoje</a>`;
  if (!r.length) return `${voltar}${topoTela('Leituras para retomar', 'Tudo em dia. Não há nada para retomar.')}`;
  return `${voltar}${topoTela('Leituras para retomar', 'Leia o que der. Não precisa fazer tudo de uma vez.')}
    <section class="dia"><div class="acoes"><button class="botao claro" type="button" data-tempo="300" data-destino="${rotaRetomar(r[0])}">Ler por 5 minutos</button></div>
    <ol class="leituras">${r.slice(0, NA_LISTA).map((x) => `<li>${check(x.d, x.k, nomeLeitura(x.l))}<a href="${rotaRetomar(x)}">${sigla(x.l, x.k)}<span class="nome"><strong>${nomeHtml(x.l)}</strong><small>${dataLonga(x.d).split(', ')[1]}, ${minutos([x.l])} min</small></span><em>Ler ${ic.seta}</em></a></li>`).join('')}</ol>
    ${r.length > NA_LISTA ? `<p class="apoio">Estas são as ${NA_LISTA} mais curtas de ${num(r.length)}. As outras estão no <a href="#/plano">Plano</a>.</p>` : ''}</section>`;
}
/** Título, texto e próxima leitura da folha que aparece ao terminar uma leitura retomada. */
export function retomada() {
  const r = retomar();
  return { proxima: r[0] && { rota: rotaRetomar(r[0]), nome: nomeMin(r[0]) }, texto: !r.length ? 'Você retomou todas. Está em dia com o plano.' : `${r.length === 1 ? 'Há mais uma' : `Há mais ${num(r.length)}`} esperando por você. Quer seguir para a próxima?` };
}
export function telaMeta() {
  const m = situacaoMeta();
  return `<a class="voltar" href="#/hoje">${ic.volta} Leitura de hoje</a><section class="cartao quadro"><div class="conta"><h1>Quanto você quer ler por dia?</h1><p class="apoio">Comece pequeno. Dá para mudar quando quiser.</p>
    <form data-form="meta"><fieldset class="opcoes"><legend class="so-leitor">Tempo por dia</legend>${Object.entries(METAS).map(([n, [nome, o]]) => `<label><input type="radio" name="min" value="${n}" ${+n === (m.min || 5) ? 'checked' : ''}><b>${n} min</b><span>${nome}<small>${o}</small></span></label>`).join('')}</fieldset>
    <label class="campo"><span>Quando você vai ler?</span><input name="quando" maxlength="40" autocomplete="off" placeholder="Ex.: Depois do café" value="${esc(m.quando ?? '')}"></label>
    <p class="apoio">Com 5 minutos por dia, você não termina a Bíblia em 2027. Mas lê todos os dias, e pode aumentar depois.</p>
    <p class="erro" role="alert" hidden></p><button class="botao" type="submit">Salvar minha meta</button></form>${m.min ? '<p class="troca"><button class="texto" type="button" data-meta="sem">Ficar sem meta</button></p>' : ''}</div></section>`;
}
/** O primeiro versículo do salmo ou provérbio do dia; sem eles, o do Novo Testamento. */
export async function umVersiculo(d) {
  const ls = dias[indiceDia[d]].l, k = ['sl', 'pv'].includes(ls[1][0]) ? 1 : 2, [id, , [[c, de]]] = ls[k], b = await carregaLivro(id);
  return { rota: `#/ler/${d}/${k}`, titulo: refVerso(`${id}/${c}/${de}`), html: `<p class="um-verso">${texto(b[c - 1].v[de - 1].replace(/⟪.*?⟫/g, ''))}</p>` };
}

/* ---------- Hoje ---------- */
export function telaDia(d) {
  const dia = dias[indiceDia[d]];
  if (!dia) return telaPerdida();
  const h = hoje(), r = resumo(), i = indiceDia[d];
  const n = quantas(d), parou = parada();
  const vez = parou?.d === d ? parou.i : [0, 1, 2].find((k) => !lida(d, k)); // a leitura em destaque
  const [autor, frase] = fraseDoDia(indiceDia[d]);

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

  const aRetomar = d === h && n === 3 && situacaoMeta().agoraNao !== h ? retomar() : [];
  const seguinte = dias[i + 1]?.d;
  const fim = n < 3 ? '' : `<div class="fim"><p><strong>Dia completo.</strong> ${d === ULTIMO ? 'Você chegou ao último dia do plano.' : d < h ? 'Um a menos para trás.' : 'Volte amanhã.'}</p>${d !== h && d < h && r.atrasados.length ? `<a class="botao" href="#/dia/${r.atrasados[0]}">Próximo dia pendente ${ic.seta}</a>` : seguinte ? `<a class="botao" href="#/dia/${seguinte}">Ver ${dataLonga(seguinte).split(',')[0]} ${ic.seta}</a>` : ''}</div>`;
  const leitura = (l, k) => {
    const ja = lida(d, k), destaque = k === vez, nv = versiculosDe(l);
    const acao = ja ? 'Reler' : !destaque ? 'Ler' : parou?.d === d ? `Continuar em ${refVerso(parou.v)}` : 'Ler agora';
    return `<li class="${ja ? 'lida' : ''} ${destaque ? 'vez' : ''}">${check(d, k, nomeLeitura(l))}<a href="#/ler/${d}/${k}">${sigla(l, k)}<span class="nome"><strong>${nomeHtml(l)}</strong><small>${pl(nv, 'versículo', 'versículos')}, ${minutos([l])} min</small></span><em>${acao} ${ic.seta}</em></a></li>`;
  };

  return `${topoTela(maiuscula(dataLonga(d)), apoio, `<div class="navega">${navega(somaDias(d, -7), ic.antes, 'Semana anterior')}${d !== diaAtual() ? '<a class="botao claro" href="#/hoje">Hoje</a>' : ''}${navega(somaDias(d, 7), ic.depois, 'Próxima semana')}</div>`)}
  <nav class="semana" aria-label="Dias da semana"><ol>${semana.map((x) => { const s = situacao(x), nome = SEM[paraData(x).getDay()], num = paraData(x).getDate();
    return indiceDia[x] === undefined ? `<li><span class="diazinho fora"><small>${nome}</small><b>${num}</b></span></li>`
      : `<li><a class="diazinho ${s}${x === h ? ' ehoje' : ''}" href="#/dia/${x}" ${x === d ? 'aria-current="date"' : ''} aria-label="${dataLonga(x)}, ${SITUACAO[s]}"><small>${nome}</small><b>${num}</b><i style="--n:${quantas(x)}">${s === 'completo' ? ic.check : ''}</i></a></li>`; }).join('')}</ol></nav>
  <div class="dupla">
  <section class="dia" aria-labelledby="t-leituras">
    ${parou && parou.d !== d && d === diaAtual() ? `<a class="retomar" href="#/ler/${parou.d}/${parou.i}"><span>Você parou em <strong>${refVerso(parou.v)}</strong>, leitura de ${dataLonga(parou.d).split(', ')[1]}</span><em>Continuar ${ic.seta}</em></a>` : ''}
    ${fim}
    ${d === diaAtual() && h <= ULTIMO ? blocoMeta(d, vez, n) : ''}
    ${aRetomar.length ? blocoRetomar(aRetomar) : ''}
    <div class="linha-titulo"><h2 id="t-leituras">Três leituras</h2><p>${n === 3 ? 'Todas lidas' : `${n ? `${n} de 3 lidas, faltam` : 'Ao todo,'} uns ${minutos(dia.l.filter((_, k) => !lida(d, k)))} min`}</p></div>
    <ol class="leituras">${dia.l.map(leitura).join('')}</ol>
    <div class="conversa">
      <h2>${autor}</h2>
      <p>“${frase}”</p>
    </div>
  </section>
  <aside>
    <a class="cartao ano-resumo" href="#/progresso">
      <h2>Seu ano</h2>
      <p class="grande"><b>${num(r.inteiros)}</b> de ${dias.length} dias completos</p>
      ${barra(r.capitulos / TOTAL_CAPITULOS, 'Bíblia lida')}
      <p>${num(r.capitulos)} de ${num(TOTAL_CAPITULOS)} capítulos${r.sequencia > 1 ? `<br>${r.sequencia} dias seguidos` : ''}</p>
      <span class="ir">Ver progresso ${ic.seta}</span>
    </a>
    ${r.atrasados.length && !aRetomar.length ? `<div class="cartao pendente"><h2>${pl(r.atrasados.length, 'dia', 'dias')} para retomar</h2><p>Continue no de hoje e siga junto com o grupo. O resto pode esperar um dia mais calmo.</p><a class="ir" href="#/dia/${r.atrasados[0]}">Abrir ${dataLonga(r.atrasados[0]).split(', ')[1]} ${ic.seta}</a></div>` : ''}
    ${convidar() ? `<div class="cartao convite"><h2>Quer um lembrete para ler?</h2><p>${situacaoLembrete() === 'instalar' ? 'Instale o app na Tela de Início e escolha o melhor horário.' : 'Uma notificação por dia, no horário que você escolher.'}</p><div class="acoes"><a class="botao" href="#/conta">Escolher horário</a><button class="texto" type="button" data-adiar>Agora não</button></div></div>` : ''}
  </aside></div>`;
}

/* ---------- Boas-vindas ---------- */
export function telaBoasVindas() {
  const h = hoje(), falta = diasEntre(h, PRIMEIRO), dia = dias[indiceDia[diaAtual()]];
  const quando = falta > 1 ? `Começa em ${falta} dias, na ${dataLonga(PRIMEIRO)}.` : falta === 1 ? 'Começa amanhã.' : falta === 0 ? 'Começa hoje.'
    : h > ULTIMO ? 'O plano de 2027 terminou.' : `Já começou, e dá para entrar agora. Hoje é ${dataLonga(h)}.`;
  const guardadas = dias.some((x) => quantas(x.d));
  return `<div class="boas-vindas">
    <section class="capa"><h1>A Bíblia inteira em 2027, todo mundo no mesmo trecho</h1>
      <p class="lide">De 4 de janeiro a 31 de dezembro, um pouco por dia. Você não precisa ter lido antes nem entender tudo de primeira.</p>
      <div class="acoes"><a class="botao" href="#/conta/criar">Criar minha conta ${ic.seta}</a><a class="botao claro" href="#/conta/entrar">Já tenho conta</a></div>
      <p class="quando">${quando}</p>
      ${guardadas ? '<p class="junto-vai">O que você já marcou neste aparelho vai junto para a sua conta.</p>' : ''}</section>
    <section class="cartao amostra"><h2>${falta > 0 ? 'O primeiro dia' : 'A leitura de hoje'}</h2><p class="apoio">${maiuscula(dataLonga(dia.d))}, cerca de ${minutos(dia.l)} min</p>
      <ul>${dia.l.map((l, k) => `<li>${sigla(l, k)}<span class="nome"><strong>${nomeHtml(l)}</strong><small>${pl(versiculosDe(l), 'versículo', 'versículos')}</small></span></li>`).join('')}</ul></section>
    <section class="como"><h2>Como funciona</h2>
      <dl><div><dt>Três leituras por dia</dt><dd>Duas do Antigo Testamento e uma do Novo, com o texto aqui no app.</dd></div>
        <div><dt>Marque o que leu</dt><dd>Seu progresso fica igual no celular e no computador.</dd></div>
        <div><dt>Perdeu um dia?</dt><dd>Continue no de hoje e siga junto com o grupo.</dd></div></dl></section></div>`;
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
  const vizinho = (x, icone, rotulo) => (MESES[x] ? `<a class="redondo" href="#/plano/${x + 1}" aria-label="${rotulo}, ${MESES[x]}">${icone}</a>` : `<span class="redondo" aria-hidden="true">${icone}</span>`);
  const semanas = [];
  for (const x of doMes) { if (!semanas.length || paraData(x.d).getDay() === 1) semanas.push([]); semanas.at(-1).push(x); }
  const linha = (x) => `<li class="${x.d === h ? 'ehoje' : ''} ${completo(x.d) ? 'completo' : ''}">
    <a class="data" href="#/dia/${x.d}" aria-label="${dataLonga(x.d)}"><b>${paraData(x.d).getDate()}</b><small>${x.d === h ? 'hoje' : SEM[paraData(x.d).getDay()]}</small></a>
    <div class="refs">${x.l.map((l, k) => `<a class="ref ${lida(x.d, k) ? 'lida' : ''}" href="#/ler/${x.d}/${k}" aria-label="${nomeLeitura(l)}${lida(x.d, k) ? ', lida' : ''}"><i class="t${k}">${livro[l[0]].sigla}</i>${livro[l[0]].v.length === 1 ? '' : l[1]}${lida(x.d, k) ? ic.check : ''}</a>`).join('')}</div>
    ${checkDia(x.d)}</li>`;
  return `${topoTela(maiuscula(MESES[m]), prontos ? `${prontos} de ${doMes.length} dias completos` : `${pl(doMes.length, 'dia', 'dias')} de leitura`,
    `<div class="navega">${vizinho(m - 1, ic.antes, 'Mês anterior')}${m !== mesDe(diaAtual()) ? '<a class="botao claro" href="#/plano">Mês atual</a>' : ''}${vizinho(m + 1, ic.depois, 'Próximo mês')}</div>`)}
    <nav class="abas" aria-label="Meses">${MESES.map((x, i) => `<a href="#/plano/${i + 1}" ${i === m ? 'aria-current="page"' : ''} aria-label="${maiuscula(x)}">${maiuscula(x).slice(0, 3)}</a>`).join('')}</nav>
    <div class="mes">
      <div class="mes-resumo">
        <section class="cartao">${barra(prontos / doMes.length, `Progresso de ${MESES[m]}`)}${calendario(m)}</section>
        <section class="cartao do-mes"><h2>Leituras do mês</h2>
          <ul class="trilhas">${info.leituras.map((l, k) => `<li><i class="t${k}"></i>${l}</li>`).join('')}</ul>
          ${info.nota ? `<p class="recado">${info.nota}</p>` : ''}</section>
      </div>
      <div class="semanas">${semanas.map((s) => { const [a, z] = [s[0], s.at(-1)].map((x) => paraData(x.d).getDate());
        return `<section class="cartao"><h2>${a === z ? `Dia ${a}` : `${a} a ${z} de ${MESES[m]}`}</h2><ol class="tabela">${s.map(linha).join('')}</ol></section>`; }).join('')}</div>
    </div>`;
}

/* ---------- Progresso ---------- */
export function telaProgresso() {
  const r = resumo(), h = hoje(), lv = livrosCompletos(r);
  // Cada mês é um link só: 12 paradas no teclado em vez de 362. O dia a dia fica no Plano.
  const cal = MESES.map((nome, m) => {
    const doMes = dias.filter((x) => mesDe(x.d) === m), prontos = doMes.filter((x) => completo(x.d)).length;
    const vazio = (paraData(doMes[0].d).getDay() + 6) % 7;
    return `<li><a href="#/plano/${m + 1}" aria-label="${maiuscula(nome)}, ${prontos} de ${doMes.length} dias completos"><h3>${maiuscula(nome)} <span>${prontos}/${doMes.length}</span></h3>
      <div class="mini">${doMes.map((x, k) => `<i class="${situacao(x.d)}${x.d === h ? ' ehoje' : ''}" ${k === 0 ? `style="grid-column:${vazio + 1}"` : ''}></i>`).join('')}</div></a></li>`;
  }).join('');
  const estante = (nt) => livros.filter((l) => l.nt === nt).map((l) => { const x = r.porLivro[l.id], f = x.fracao, c = x.capitulos.filter(Boolean).length;
    return `<li><a class="${f >= 1 ? 'cheio' : ''}" href="#/biblia/${l.id}" style="--f:${(f * 100).toFixed(1)}%" aria-label="${l.nome}, ${c} de ${pl(l.v.length, 'capítulo', 'capítulos')}"><span>${l.nome}</span><small>${f >= 1 ? ic.check : `${c}/${l.v.length}`}</small></a></li>`; }).join('');
  const f = r.capitulos / TOTAL_CAPITULOS, porcento = f && f < .01 ? 'menos de 1' : Math.floor(f * 100);
  return `${topoTela('Progresso', r.capitulos ? '' : 'Marque a primeira leitura e o ano começa a se preencher.')}
    <section class="geral">
      <p class="grande"><b>${num(r.capitulos)}</b> de ${num(TOTAL_CAPITULOS)} capítulos da Bíblia</p>
      ${barra(f, 'Bíblia lida')}
      <p>${porcento}% da Bíblia lida</p>
    </section>
    <dl class="numeros"><div><dt>Dias completos</dt><dd>${num(r.inteiros)}<small> de ${dias.length}</small></dd></div>
      <div><dt>Dias seguidos</dt><dd>${num(r.sequencia)}</dd></div>
      <div><dt>Livros inteiros</dt><dd>${lv}<small> de ${livros.length}</small></dd></div></dl>
    <section class="cartao"><div class="linha-titulo"><h2>O ano</h2>
      <ul class="legenda"><li class="completo">Completo</li><li class="parte">Em parte</li><li class="atras">Ficou para trás</li><li class="aler">A ler</li></ul></div>
      <ol class="ano">${cal}</ol></section>
    <section class="cartao"><h2>Antigo Testamento</h2><ul class="estante">${estante(false)}</ul></section>
    <section class="cartao"><h2>Novo Testamento</h2><ul class="estante">${estante(true)}</ul></section>`;
}

/* ---------- Bíblia ---------- */
const simples = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, '');
/** "joao 3:16" → livros que combinam e, se houver capítulo, o endereço para abrir direto. */
export function buscaBiblia(q) {
  const [, nome = '', cap, ver] = q.trim().match(/^(\d?\s*[^\d]*?)\s*(?:(\d+)(?:\s*[:.,\s]\s*(\d+))?)?$/) ?? [, q];
  const b = simples(nome), acha = (f) => livros.filter(f);
  const ordem = b ? [...new Set([...acha((l) => simples(l.nome) === b), ...acha((l) => simples(l.sigla) === b), ...acha((l) => simples(l.nome).startsWith(b)), ...acha((l) => simples(l.nome).includes(b))])] : livros;
  // "sl" é a sigla, mas quem digita "salmo" ou "salmos" chega no mesmo livro pelo começo do nome.
  const l = ordem.find((x) => x.v[cap - 1]), v = l && ver && ver >= 1 && ver <= l.v[cap - 1] ? `/${+ver}` : '';
  return { ids: new Set(ordem.map((x) => x.id)), destino: /[a-z]/.test(b) && l ? { href: `#/biblia/${l.id}/${+cap}${v}`, nome: v ? refVerso(`${l.id}/${+cap}/${+ver}`) : `${l.id === 'sl' ? 'Salmo' : l.nome} ${+cap}` } : null };
}
export function telaBiblia() {
  const r = resumo(), qtd = marcados().length;
  const lista = (nt) => livros.filter((l) => l.nt === nt).map((l) => `<li data-livro="${l.id}"><a class="${r.porLivro[l.id].fracao >= 1 ? 'cheio' : ''}" href="#/biblia/${l.id}" aria-label="${l.nome}, ${pl(l.v.length, 'capítulo', 'capítulos')}"><span>${l.nome}</span><small>${l.v.length}</small></a></li>`).join('');
  return `${topoTela('Bíblia', 'Bíblia Livre, completa e disponível sem internet.', `<a class="botao claro" href="#/marcados">${ic.lapis} Marcações e reflexões${qtd ? ` (${num(qtd)})` : ''}</a>`)}
    <div class="busca" role="search"><label for="busca">Buscar livro ou referência</label><div>${ic.busca}<input id="busca" name="busca" type="search" placeholder="Ex.: João 3:16" autocomplete="off" autocapitalize="none" spellcheck="false" enterkeyhint="go"></div></div>
    <div class="atalho" aria-live="polite"></div>
    <section class="cartao testamento"><h2>Antigo Testamento</h2><ul class="estante simples">${lista(false)}</ul></section>
    <section class="cartao testamento"><h2>Novo Testamento</h2><ul class="estante simples">${lista(true)}</ul></section>`;
}
export function telaLivro(id) {
  const l = livro[id];
  if (!l) return telaPerdida();
  const r = resumo();
  return `<a class="voltar" href="#/biblia">${ic.volta} Todos os livros</a>${topoTela(l.nome, `${pl(l.v.length, 'capítulo', 'capítulos')}. Em verde, os que você já leu no plano.`)}
    <section class="cartao"><ol class="capitulos">${l.v.map((_, i) => `<li><a class="${capituloLido(r, id, i + 1) ? 'cheio' : ''}" href="#/biblia/${id}/${i + 1}" aria-label="Capítulo ${i + 1}${capituloLido(r, id, i + 1) ? ', lido' : ''}">${i + 1}</a></li>`).join('')}</ol></section>`;
}

/* ---------- Leitor ---------- */
export const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const texto = (s) => esc(s)
  .replace(/⟦(.*?)⟧/g, '<i>$1</i>')
  .replace(/⟪(.*?)⟫/g, (_, n) => `<button class="nota" type="button" data-nota="${n}" aria-label="Nota de rodapé">*</button>`);

const versos = (l, cap, c, de, ate) => `<article><h2>${l.id === 'sl' ? 'Salmo' : l.nome} ${c}${de > 1 || ate < cap.v.length ? `<small>versículos ${de} a ${ate}</small>` : ''}</h2>
  ${cap.t && de === 1 ? `<p class="titulo-salmo">${texto(cap.t)}</p>` : ''}
  ${cap.v.slice(de - 1, ate).map((v, k) => `<p class="v" data-v="${l.id}/${c}/${de + k}"><button class="num" type="button">${de + k}</button><span class="tx">${texto(v)}</span></p>`).join('')}</article>`;

const moldura = (voltar, rotulo, corpo, fim, trio = '') => `<section class="leitor">
  <div class="leitor-topo"><a class="voltar" href="${voltar}">${ic.volta} ${rotulo}</a>
    <div class="tamanho" role="group" aria-label="Tamanho do texto"><button type="button" data-tam="-1" aria-label="Diminuir texto">A</button><button type="button" data-tam="1" aria-label="Aumentar texto">A</button></div><i class="andamento" aria-hidden="true"></i></div>
  ${trio}
  <p class="dica-verso" hidden>Toque em um versículo para marcar com cor ou escrever uma reflexão.</p>
  <div class="escritura">${corpo}</div><div class="leitor-fim">${fim}</div></section>`;

export async function telaLer(d, k, retomando) {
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
  const fimRetomar = ja ? `<p class="ja">${ic.check} Leitura marcada</p><a class="botao" href="#/retomar">Leituras para retomar ${ic.seta}</a>` : `<button class="botao" type="button" data-concluir="${d}/${k}" data-retomando>${ic.check} Marcar como lida</button>`;
  return moldura(retomando ? '#/retomar' : `#/dia/${d}`, dataLonga(d).split(', ')[1], l[2].map(([c, de, ate]) => versos(livro[l[0]], b[c - 1], c, de, ate)).join(''), retomando ? fimRetomar : fim,
    `<nav class="trio" aria-label="Leituras do dia">${dia.l.map((x, i) => `<a href="#/ler/${d}/${i}" ${i === k ? 'aria-current="page"' : ''} aria-label="${nomeLeitura(x)}${lida(d, i) ? ', lida' : ''}"><i class="t${i}">${livro[x[0]].sigla}</i><span>${livro[x[0]].v.length === 1 ? livro[x[0]].nome : x[1]}</span>${lida(d, i) ? ic.check : ''}</a>`).join('')}</nav>`);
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
  return `<a class="voltar" href="#/biblia">${ic.volta} Bíblia</a>${topoTela('Marcações e reflexões', '')}
    ${todos.length ? `<nav class="abas filtros" aria-label="Filtrar">${aba('tudo', 'Tudo')}${aba('reflexoes', 'Com reflexão')}${Object.entries(CORES).map(([k, n]) => aba(k, n, k)).join('')}</nav>` : ''}
    ${itens.length ? `<ul class="marcados">${itens.map((x) => { const [id, c, n] = x.v.split('/'), v = textos[id]?.[c - 1]?.v[n - 1];
      return `<li><a href="#/biblia/${x.v}"><strong>${refVerso(x.v)}</strong>${v ? `<p ${x.cor ? `data-cor="${x.cor}"` : ''}><span class="tx">${esc(v.replace(/⟪.*?⟫/g, '').replace(/[⟦⟧]/g, ''))}</span></p>` : ''}</a>${x.nota ? `<p class="minha-nota">${esc(x.nota).replace(/\n/g, '<br>')}</p>` : ''}</li>`; }).join('')}</ul>`
      : `<div class="vazio"><h2>${todos.length ? 'Nada com este filtro' : 'Nenhuma marcação ainda'}</h2><p>Abra uma leitura e toque em um versículo para marcar com cor ou escrever o que entendeu.</p></div>`}`;
}

/* ---------- Sobre ---------- */
export const telaSobre = () => `<section class="cartao sobre"><h1>Os processos não precisam ser vividos sozinhos</h1>
  <p class="apoio">De 4 de janeiro a 31 de dezembro, a gente vai ler a Bíblia inteira. Um pouco por dia, todo mundo no mesmo trecho.</p>
  <div class="colunas">
    <div><h2>Como usar</h2><p>Cada dia tem três leituras: duas do Antigo Testamento e uma do Novo. Toque em uma leitura para abrir o texto e marque quando terminar.</p>
      <button class="botao claro" type="button" data-tutorial>Ver o tutorial</button>
      <dl><dt>Ore</dt><dd>Peça a Deus para falar com você antes de abrir o texto.</dd><dt>Leia</dt><dd>Siga a ordem do dia. Se um nome ou lugar travar, passe adiante.</dd><dt>Guarde</dt><dd>Escolha uma frase e anote onde você vai ver de novo.</dd><dt>Converse</dt><dd>Mande essa frase para alguém e conte por que ela ficou.</dd></dl></div>
    <div><h2>Perdeu um dia?</h2><p>Continue no de hoje e siga junto com o grupo. O que ficou para trás pode esperar um dia mais calmo.</p>
      <dl><dt>Semana difícil</dt><dd>Leia só a terceira leitura do dia, a do Novo Testamento.</dd><dt>Muito tempo parado</dt><dd>Volte no próximo dia 1º. Cada mês abre com um resumo do que vai ser lido.</dd><dt>Começando no meio do ano</dt><dd>Entre no dia de hoje. Os meses anteriores podem ficar para o próximo ano.</dd></dl></div>
  </div>
  ${temContas ? `<div class="creditos"><h2>Seus dados</h2><p>Guardamos seu e-mail, sua senha em formato cifrado, as leituras marcadas, com data e hora, seus marca-textos e reflexões, sua meta e os minutos de leitura, e suas curtidas no Feed, para manter seus aparelhos iguais. Outros leitores não veem nada disso, só o total de curtidas; quem administra o app tem acesso técnico ao banco de dados, inclusive ao que você escreve. Se você ligar o lembrete, guardamos também o horário, o fuso e o endereço de notificação do aparelho. Você pode excluir a conta e tudo o que guardou quando quiser, em <a href="#/conta">Sua conta</a>.</p></div>` : ''}
  <div class="creditos"><h2>Créditos</h2><p>Todas as Escrituras em português citadas são da Bíblia Livre (BLIVRE), Copyright © Diego Santos, Mario Sérgio e Marco Teles, <a href="http://sites.google.com/site/biblialivre/" target="_blank" rel="noopener">sites.google.com/site/biblialivre</a>, fevereiro de 2018. Licença <a href="https://creativecommons.org/licenses/by/3.0/br/" target="_blank" rel="noopener">Creative Commons Atribuição 3.0 Brasil</a>. Neste aplicativo, o texto foi convertido de formato, com espaços corrigidos depois da pontuação.</p>
  <p>Plano de leitura baseado no Plano de Leitura Bíblica 2027 da Zion Church, zionchurch.org.br. Datas de 4 a 16 de janeiro adaptadas pelo PWJ.</p></div></section>`;

export const telaPerdida = () => `<section class="cartao solto"><h1>Esta página não existe</h1><p class="apoio">O endereço pode ter mudado.</p><a class="botao" href="#/hoje">Ir para a leitura de hoje ${ic.seta}</a></section>`;
export const telaErro = () => `<section class="cartao solto"><h1>O texto não abriu</h1><p class="apoio">Este livro ainda não foi baixado neste aparelho. Verifique a conexão e tente de novo.</p><button class="botao" type="button" data-recarregar>Tentar de novo</button></section>`;
