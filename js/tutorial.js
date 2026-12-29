// Tutorial em telas que passam para o lado. Abre sozinho uma vez por aparelho e, depois, pelo botão "?".
import { ic } from './icones.js';
import { ativa as temContas } from './conta.js';
import { situacao as situacaoLembrete } from './lembrete.js';

const CHAVE = 'pwj.tutorial';
const instalado = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const sigla = (k, s) => `<i class="sigla t${k}">${s}</i>`;
const visto = (sim) => `<span class="check" aria-checked="${sim}">${ic.check}</span>`;

// As cenas são miniaturas das telas do app, só para ilustrar: ficam fora do leitor de tela e do teclado.
const CENAS = {
  inicio: `<div class="cena-lista">${[[0, 'Gn', 'Gênesis'], [1, 'Sl', 'Salmos'], [2, 'Mt', 'Mateus']].map(([k, s, n]) => `<p class="cena-carta">${sigla(k, s)}<strong>${n}</strong></p>`).join('')}</div>`,
  hoje: `<div class="cena-lista"><p class="cena-carta">${visto(true)}<strong>Gênesis</strong></p>
    <div class="cena-carta cena-vez"><p>${visto(false)}<strong>Salmos</strong></p><span class="cena-botao">Ler agora ${ic.seta}</span></div></div>`,
  leitor: `<div class="cena-carta cena-texto"><p><b>1</b> <span data-cor="amarelo"><span class="tx">O SENHOR é meu pastor, nada me faltará.</span></span></p>
    <div class="cena-cores">${['amarelo', 'verde', 'azul', 'rosa', 'laranja'].map((c, k) => `<i data-cor="${c}">${k ? '' : ic.check}</i>`).join('')}</div>
    <span class="cena-botao claro">${ic.lapis} Escrever reflexão</span></div>`,
  plano: `<div class="cena-carta cena-mes"><div class="mini">${[...Array(28)].map((_, k) => `<i class="${k === 9 ? 'atras' : k < 15 ? 'completo' : k === 15 ? 'parte ehoje' : 'aler'}"></i>`).join('')}</div>
    <ul class="legenda"><li class="completo">Completo</li><li class="parte">Em parte</li><li class="atras">Para trás</li><li class="aler">A ler</li></ul></div>`,
  biblia: `<div class="cena-lista"><p class="cena-carta cena-busca">${ic.busca}<strong>João 3:16</strong></p><span class="cena-botao">Abrir João 3:16 ${ic.seta}</span></div>`,
  progresso: `<div class="cena-carta cena-barras">${[[0, 'Dias completos', 70], [1, 'Capítulos lidos', 55], [2, 'Livros inteiros', 35]].map(([, n, f]) => `<p>${n}<span class="barra"><span style="width:${f}%"></span></span></p>`).join('')}</div>`,
  feed: `<div class="cena-carta cena-post"><span class="tipo devocional">Devocional</span><strong>Uma palavra para hoje</strong><span class="cena-curtir">${ic.coracao}</span></div>`,
  fim: `<div class="cena-aviso"><img src="img/app-192.png" alt="" width="52" height="52"><p><strong>Sua leitura de hoje</strong><br>Gênesis, Salmos e Mateus</p></div>`,
};

function telas() {
  const iphone = situacaoLembrete() === 'instalar';
  const instalar = instalado() ? [] : [iphone ? 'Para instalar no iPhone: no Safari, toque em Compartilhar e em “Adicionar à Tela de Início”' : 'Para instalar: abra o menu do navegador e toque em instalar'];
  return [
    { cena: 'inicio', cor: 'verde', titulo: 'A Bíblia inteira em 2027', texto: 'São três leituras por dia, de 4 de janeiro a 31 de dezembro, com todo mundo no mesmo trecho. Veja como o app funciona.' },
    { cena: 'hoje', cor: 'marrom', titulo: 'Leia e marque', texto: 'Em Hoje, a próxima leitura fica em verde. Toque em “Ler agora” e, no fim do texto, marque como lida.', pontos: ['Leu na Bíblia de papel? Toque só no quadradinho'] },
    { cena: 'leitor', cor: 'amarelo', titulo: 'Toque em um versículo', texto: 'Ele ganha uma cor, e você pode escrever o que entendeu.', pontos: ['Os botões A, no alto do texto, mudam o tamanho da letra', 'Suas marcações ficam guardadas na aba Bíblia'] },
    { cena: 'plano', cor: 'coral', titulo: 'Perdeu um dia?', texto: 'Continue no de hoje e siga junto com o grupo. No Plano, o dia que ficou para trás aparece em amarelo, para ler com calma depois.', ir: '#/plano', rotulo: 'Abrir o Plano' },
    { cena: 'biblia', cor: 'verde', titulo: 'Ache qualquer passagem', texto: 'Na aba Bíblia, digite “João 3:16” ou só o nome do livro. O texto completo também abre sem internet, depois de baixado.', ir: '#/biblia', rotulo: 'Abrir a Bíblia' },
    { cena: 'progresso', cor: 'marrom', titulo: 'Veja o quanto já leu', texto: 'O Progresso soma seus dias, capítulos e livros. Toque em um mês para abrir os dias dele.', ir: '#/progresso', rotulo: 'Abrir o Progresso' },
    temContas && { cena: 'feed', cor: 'coral', titulo: 'Acompanhe o Feed', texto: 'Dicas, devocionais e avisos do PWJ ficam aqui. Toque duas vezes na imagem ou no coração para curtir.', ir: '#/feed', rotulo: 'Abrir o Feed' },
    temContas ? { cena: 'fim', cor: 'amarelo', titulo: 'Receba um lembrete', texto: 'Escolha um horário em Sua conta e receba uma notificação por dia com as leituras.', pontos: [...instalar, 'Para rever este tutorial, toque no “?”'], ir: '#/conta', rotulo: 'Escolher horário' }
      : { cena: 'fim', cor: 'amarelo', titulo: 'Deixe o app à mão', texto: 'Com o app na tela inicial, a leitura do dia fica a um toque.', pontos: [...instalar, 'Para rever este tutorial, toque no “?”'] },
  ].filter(Boolean);
}

document.body.insertAdjacentHTML('beforeend', `<dialog id="tutorial" aria-label="Como usar o app" tabindex="-1">
  <div class="tut-topo"><span class="tut-conta" aria-hidden="true"></span><p class="so-leitor" role="status"></p><button class="texto" type="button" data-fecha></button></div>
  <div class="tut-faixa"></div>
  <div class="tut-pe"><div class="tut-pontos" aria-hidden="true"></div><div class="tut-nav"><button class="botao claro" type="button" data-volta>Voltar</button><button class="botao" type="button" data-segue></button></div></div></dialog>`);
const el = document.querySelector('#tutorial'), $ = (s) => el.querySelector(s), faixa = $('.tut-faixa');
let lista = [], i = 0, alvo = null, dedo = false, parou; // alvo: tela pedida pelos botões, enquanto a faixa ainda desliza

function pinta(n) {
  i = n;
  const fim = i === lista.length - 1;
  [...$('.tut-pontos').children].forEach((x, k) => x.classList.toggle('aqui', k <= i));
  $('.tut-conta').textContent = `${i + 1} de ${lista.length}`;
  $('[data-fecha]').textContent = fim ? 'Fechar' : 'Pular';
  $('[data-segue]').innerHTML = fim ? 'Começar a ler' : `Próximo ${ic.seta}`;
  if (!i && document.activeElement === $('[data-volta]')) $('[data-segue]').focus();
  $('[data-volta]').hidden = !i;
}
/** Só com a faixa parada: desativar a tela que está sob o dedo cancela o gesto no meio do caminho. */
function assenta() {
  if (dedo || !el.open) return;
  alvo = null;
  [...faixa.children].forEach((x, k) => { x.inert = k !== i; });
  if (Math.abs(faixa.scrollLeft - i * faixa.clientWidth) > 2) faixa.scrollTo({ left: i * faixa.clientWidth, behavior: 'instant' });
  const fala = `${i + 1} de ${lista.length}: ${lista[i].titulo}. ${lista[i].texto}`, status = $('[role=status]');
  if (status.textContent !== fala) status.textContent = fala;
}
const agenda = () => { clearTimeout(parou); parou = setTimeout(assenta, 180); };
function ir(n) {
  n = Math.max(0, Math.min(n, lista.length - 1));
  if (n === i) return;
  alvo = n;
  pinta(n);
  faixa.scrollTo({ left: n * faixa.clientWidth, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
}
faixa.addEventListener('scroll', () => {
  agenda();
  const n = Math.round(faixa.scrollLeft / faixa.clientWidth);
  if (alvo !== null) { if (Math.abs(faixa.scrollLeft - alvo * faixa.clientWidth) < 2) alvo = null; return; }
  if (n !== i && lista[n]) pinta(n);
}, { passive: true });
faixa.addEventListener('touchstart', () => { dedo = true; alvo = null; }, { passive: true });
for (const x of ['touchend', 'touchcancel']) faixa.addEventListener(x, (e) => { dedo = e.touches.length > 0; agenda(); }, { passive: true });
addEventListener('resize', () => { if (el.open) { alvo = null; faixa.scrollTo({ left: i * faixa.clientWidth, behavior: 'instant' }); } });

export function abrir() {
  if (el.open || document.querySelector('dialog[open]')) return;
  lista = telas();
  faixa.innerHTML = lista.map((t) => `<section class="tut-tela"><div class="tut-cena ${t.cor}" aria-hidden="true">${CENAS[t.cena]}</div>
    <div class="tut-texto"><h2>${t.titulo}</h2><p>${t.texto}</p>${t.pontos ? `<ul>${t.pontos.map((p) => `<li>${p}</li>`).join('')}</ul>` : ''}${t.ir ? `<a class="ir" href="${t.ir}">${t.rotulo} ${ic.seta}</a>` : ''}</div></section>`).join('');
  $('.tut-pontos').innerHTML = '<i></i>'.repeat(lista.length);
  el.showModal();
  document.body.classList.add('com-tutorial');
  el.focus();
  alvo = null; dedo = false;
  faixa.scrollTo({ left: 0, behavior: 'instant' });
  pinta(0); assenta();
  try { localStorage.setItem(CHAVE, '1'); } catch {}
}
/** Primeira visita à tela Hoje: mostra uma vez por aparelho. */
export function primeiraVez() {
  try { if (localStorage.getItem(CHAVE)) return; } catch { return; } // sem armazenamento, abriria toda vez
  setTimeout(() => { if (/^(#\/?(hoje)?)?$/.test(location.hash) && !document.body.classList.contains('visitante')) abrir(); }, 600);
}

el.addEventListener('click', (e) => {
  const b = e.target.closest('button, a');
  if (e.target === el || b?.matches('[data-fecha], a')) el.close(); // fora da janela, no computador, também fecha
  else if (b?.matches('[data-volta]')) ir(i - 1);
  else if (b?.matches('[data-segue]')) { if (i === lista.length - 1) el.close(); else ir(i + 1); }
});
el.addEventListener('keydown', (e) => {
  const passo = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
  if (passo) { e.preventDefault(); ir(i + passo); }
});
el.addEventListener('close', () => document.body.classList.remove('com-tutorial'));
addEventListener('hashchange', () => { if (el.open) el.close(); });
document.addEventListener('click', (e) => { if (e.target.closest('[data-tutorial]')) abrir(); });
