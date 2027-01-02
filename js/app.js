import { hoje, diaAtual } from './dados.js';
import { marcar, marcarDia, lida, completo, aoMudar, parada, guardarParada } from './progresso.js';
import * as mk from './marcacoes.js';
import * as versos from './versos.js';
import * as t from './telas.js';
import * as conta from './conta.js';
import { telaFeed, publicar, excluirPost, carregarMais, pintaGaleria, juntaFotos, mexeFoto, curtir } from './feed.js';
import { telaConta, telaConfirme, telaLinkEnviado } from './telas-conta.js';
import * as lembrete from './lembrete.js';
import * as metas from './metas.js';
import * as cronometro from './cronometro.js';
import { ic } from './icones.js';
import './tema.js';
import { primeiraVez } from './tutorial.js';

const $ = (s) => document.querySelector(s);
const main = $('#conteudo'), notaEl = $('#nota'), avisoEl = $('#aviso');
const MENU = [['hoje', 'Hoje'], ['plano', 'Plano'], ['biblia', 'Bíblia'], ['feed', 'Feed'], ['progresso', 'Progresso']];
$('.ajuda').innerHTML = `${ic.ajuda}<span>Como usar</span>`;
$('.menu').innerHTML = MENU.map(([k, n]) => `<a href="#/${k}" data-aba="${k}">${ic[k]}<span>${n}</span></a>`).join('');

/* Rotas */
let vez = 0;
async function tela() {
  const [a = 'hoje', b, c, modo] = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  const aba = { dia: 'hoje', ler: 'hoje', meta: 'hoje', retomar: 'hoje', marcados: 'biblia' }[a] ?? a;
  document.querySelectorAll('[data-aba]').forEach((x) => (x.dataset.aba === aba ? x.setAttribute('aria-current', 'page') : x.removeAttribute('aria-current')));
  const visitante = conta.ativa && !conta.atual();
  document.body.classList.toggle('visitante', visitante);
  document.body.classList.toggle('lendo', !visitante && (a === 'ler' || (a === 'biblia' && !!c))); // leitura sem distrações
  try {
    if (visitante && a !== 'conta' && a !== 'sobre') return t.telaBoasVindas();
    switch (a) {
      case 'hoje': return t.telaDia(diaAtual());
      case 'dia': return t.telaDia(b);
      case 'plano': return t.telaPlano(b ? b - 1 : +diaAtual().slice(5, 7) - 1);
      case 'progresso': return t.telaProgresso();
      case 'biblia': return c ? await t.telaCapitulo(b, +c) : b ? t.telaLivro(b) : t.telaBiblia();
      case 'marcados': return await t.telaMarcados(b);
      case 'ler': return await t.telaLer(b, +c, modo === 'retomar');
      case 'meta': return t.telaMeta();
      case 'retomar': return t.telaRetomar();
      case 'feed': return conta.ativa ? await telaFeed(b, c) : t.telaPerdida();
      case 'sobre': return t.telaSobre();
      case 'conta': return conta.ativa ? telaConta(b, c) : t.telaPerdida();
      default: return t.telaPerdida();
    }
  } catch (e) { console.error(e); return t.telaErro(); }
}
/* Onde parou: guarda o primeiro versículo visível da leitura do plano */
let naTela = '';
const leitura = () => { const [, a, d, i] = naTela.split('/'); return a === 'ler' ? { d, i: +i } : null; };
function irAoVerso() {
  const [, a, id, c, n] = naTela.split('/'), l = leitura(), p = l && parada();
  const v = a === 'biblia' && n ? `${id}/${c}/${n}` : p && p.d === l.d && p.i === l.i ? p.v : null;
  if (v) main.querySelector(`[data-v="${v}"]`)?.scrollIntoView({ block: 'start', behavior: 'instant' });
}
let rolou;
function guardaLugar() {
  clearTimeout(rolou);
  const l = leitura();
  if (!l || naTela !== location.hash || lida(l.d, l.i)) return;
  const vs = [...main.querySelectorAll('[data-v]')], k = vs.findIndex((x) => x.getBoundingClientRect().bottom > 100), p = parada();
  if (k > 0 || (k === 0 && p?.d === l.d && p.i === l.i)) guardarParada({ ...l, v: vs[k].dataset.v });
}
addEventListener('scroll', () => { clearTimeout(rolou); rolou = setTimeout(guardaLugar, 400); }, { passive: true });
document.addEventListener('visibilitychange', () => { if (document.hidden) guardaLugar(); });

let animar = null; // seletor do check que acabou de ser marcado
let eraVisitante = null;
async function desenha({ novaPagina = false } = {}) {
  if (!novaPagina && (main.querySelector('form') || ['hora', 'busca'].includes(document.activeElement?.name))) return; // não apaga o que a pessoa está digitando
  const minha = ++vez, html = await tela();
  if (minha !== vez) return;
  const visitante = document.body.classList.contains('visitante');
  if (eraVisitante !== null && eraVisitante !== visitante) novaPagina = true; // entrou ou saiu: começa do topo
  eraVisitante = visitante;
  if (novaPagina && !visitante) primeiraVez();
  const foco = document.activeElement?.closest?.('[data-ler],[data-dia]');
  const chave = foco && (foco.dataset.ler ? `[data-ler="${foco.dataset.ler}"]` : `[data-dia="${foco.dataset.dia}"]`);
  const rolagem = $('.abas')?.scrollLeft;
  main.innerHTML = html;
  naTela = location.hash;
  if (novaPagina) cronometro.aoNavegar(document.body.classList.contains('lendo'));
  versos.pinta();
  if (novaPagina) {
    scrollTo(0, 0);
    irAoVerso();
    main.focus({ preventScroll: true });
    const titulo = main.querySelector('h1, article h2')?.firstChild?.textContent;
    document.title = `${titulo ? titulo + ' · ' : ''}Plano de Leitura PWJ`;
  } else if (chave) main.querySelector(chave)?.focus({ preventScroll: true });
  if (animar) { main.querySelector(animar)?.classList.add('agora'); animar = null; }
  const abas = $('.abas'), atual = abas?.querySelector('[aria-current]');
  if (abas) abas.scrollLeft = novaPagina && atual ? atual.offsetLeft - (abas.clientWidth - atual.offsetWidth) / 2 : rolagem;
}
addEventListener('hashchange', () => { notaEl.hidePopover?.(); versos.fechar(); desenha({ novaPagina: true }); });

/* Avisos */
let relogio;
function avisa(msg) {
  avisoEl.textContent = msg; avisoEl.classList.add('visivel');
  clearTimeout(relogio); relogio = setTimeout(() => avisoEl.classList.remove('visivel'), 4000);
}
aoMudar((ok) => { if (!location.hash.startsWith('#/feed')) desenha(); if (!ok) avisa('Não foi possível salvar. Libere o armazenamento do navegador para este site.'); });

versos.iniciar(avisa);
mk.aoMudar((ok) => { if (location.hash.startsWith('#/marcados')) desenha(); else versos.pinta(); if (!ok) avisa('Não foi possível salvar. Libere o armazenamento do navegador para este site.'); });

/* Ações */
const alvo = (s) => { const [d, i] = s.split('/'); return [d, +i]; };
main.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.ler) {
    const [d, i] = alvo(b.dataset.ler), sim = !lida(d, i);
    if (sim) animar = `[data-ler="${b.dataset.ler}"]`;
    marcar(d, i, sim);
  } else if (b.dataset.dia) {
    const sim = !completo(b.dataset.dia);
    if (sim) animar = `[data-dia="${b.dataset.dia}"]`;
    marcarDia(b.dataset.dia, sim);
  } else if (b.dataset.concluir) {
    const [d, i] = alvo(b.dataset.concluir);
    const destino = b.dataset.destino;
    marcar(d, i, true);
    if ('retomando' in b.dataset) retomou(); else location.hash = destino;
  } else if (b.dataset.nota) {
    notaEl.textContent = b.dataset.nota;
    notaEl.showPopover();
    const r = b.getBoundingClientRect(), n = notaEl.getBoundingClientRect();
    notaEl.style.left = `${Math.max(12, Math.min(r.left + r.width / 2 - n.width / 2, innerWidth - n.width - 12))}px`;
    notaEl.style.top = `${r.top - n.height - 8 < 12 ? r.bottom + 8 : r.top - n.height - 8}px`;
  } else if (b.dataset.tam) tamanho(tam + +b.dataset.tam);
  else if ('recarregar' in b.dataset) desenha();
});
main.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-olho],[data-sair],[data-sincronizar]');
  if (!b) return;
  if ('olho' in b.dataset) {
    const campo = $('#senha'), ver = campo.type === 'password';
    campo.type = ver ? 'text' : 'password'; b.textContent = ver ? 'Ocultar' : 'Mostrar'; b.setAttribute('aria-pressed', ver);
  } else if ('sincronizar' in b.dataset) conta.sincronizar();
  else {
    b.disabled = true;
    await lembrete.desligar();
    await conta.sair();
    location.hash = '#/hoje';
    avisa('Você saiu da conta');
  }
});
main.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-excluir-post],[data-mais-posts]');
  if (!b) return;
  if (b.dataset.excluirPost && !b.classList.contains('perigo')) { b.classList.add('perigo'); b.textContent = 'Excluir para todos?'; return; }
  b.disabled = true;
  try {
    if (b.dataset.excluirPost) { const r = await excluirPost(b.dataset.excluirPost); avisa(r.erro ?? 'Publicação excluída'); await desenha(); }
    else { await carregarMais(); main.innerHTML = await telaFeed('lista'); }
  } catch { b.disabled = false; avisa('Sem conexão. Tente de novo.'); }
});
/* Curtidas: no coração ou com dois toques na imagem, que só curtem */
let toque = {};
main.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-curtir]'), foto = e.target.closest('.fotos, .cartaz');
  let r;
  if (b) r = await curtir(b.dataset.curtir);
  else if (foto) {
    const dois = toque.foto === foto && e.timeStamp - toque.em < 350;
    toque = dois ? {} : { foto, em: e.timeStamp };
    const alvoCurtir = dois && foto.closest('.post')?.querySelector('[data-curtir]');
    if (!alvoCurtir) return;
    const palco = foto.classList.contains('fotos') ? foto.parentElement : foto, c = document.createElement('span');
    c.className = 'estouro'; c.setAttribute('aria-hidden', 'true'); c.innerHTML = ic.coracao;
    palco.append(c); setTimeout(() => c.remove(), 800);
    r = await curtir(alvoCurtir.dataset.curtir, true);
  }
  if (r?.erro) avisa(r.erro);
});
/* Imagens do Feed */
main.addEventListener('scroll', (e) => { if (e.target.classList?.contains('fotos')) pintaGaleria(e.target); }, { capture: true, passive: true });
main.addEventListener('click', (e) => {
  const b = e.target.closest('[data-passa],[data-ler-mais],[data-foto-tira],[data-foto-antes]');
  if (!b) return;
  if (b.dataset.passa) { const f = b.parentElement.querySelector('.fotos'); f.scrollBy({ left: f.clientWidth * b.dataset.passa, behavior: 'smooth' }); }
  else if ('lerMais' in b.dataset) { b.parentElement.classList.remove('curta'); b.remove(); }
  else if (!b.closest('form').hasAttribute('aria-busy')) main.querySelector('.miniaturas').innerHTML = mexeFoto(+(b.dataset.fotoTira ?? b.dataset.fotoAntes), 'fotoTira' in b.dataset);
});
main.addEventListener('change', async (e) => {
  if (!('fotos' in e.target.dataset) || !e.target.files.length) return;
  const f = e.target.form, botao = f.querySelector('[type=submit]'), lista = f.querySelector('.miniaturas');
  botao.disabled = true; f.setAttribute('aria-busy', 'true');
  const r = await juntaFotos(e.target.files);
  if (!f.isConnected) return;
  lista.innerHTML = r.html; botao.disabled = false; f.removeAttribute('aria-busy');
  if (r.erro) avisa(r.erro);
});
/* Metas, cronômetro e leituras para retomar */
metas.aoMudar(() => { if (!/^#\/(ler|biblia|feed|marcados)/.test(location.hash)) desenha(); });
const vai = (rota) => () => { location.hash = rota; };
function retomou() {
  const { proxima, texto } = t.retomada();
  cronometro.folha('Mais uma leitura feita!', `<p>${texto}</p>`, proxima
    ? [[`Ler ${proxima.nome}`, 'botao', vai(proxima.rota)], ['Escolher outra', 'botao claro', vai('#/retomar')], ['Parar por hoje', 'texto', vai('#/hoje')]]
    : [['Voltar para hoje', 'botao', vai('#/hoje')]]);
}
main.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-tempo],[data-meta],[data-agora-nao],[data-versiculo]');
  if (!b) return;
  if (b.dataset.tempo) { cronometro.iniciar(+b.dataset.tempo); location.hash = b.dataset.destino; }
  else if ('agoraNao' in b.dataset) metas.agoraNao();
  else if (b.dataset.versiculo) {
    const d = b.dataset.versiculo;
    try { const v = await t.umVersiculo(d); cronometro.folha(v.titulo, v.html, [['Ler o resto', 'botao', vai(v.rota)], ['Por hoje é só', 'texto']]); } catch { avisa('Não foi possível abrir o versículo. Tente de novo.'); }
  } else {
    const m = b.dataset.meta, igual = +m === metas.ler().min;
    if (m === 'sem') metas.semMeta(); else metas.mudarTempo(+m);
    avisa(m === 'sem' ? 'Você pode escolher uma meta em Sua conta' : igual ? `Sua meta continua em ${m} minutos` : `Sua meta agora é de ${m} minutos`);
    if (location.hash === '#/meta') location.hash = '#/hoje';
  }
});
/* Lembrete diário */
main.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-lembrete],[data-adiar]');
  if (!b) return;
  if ('adiar' in b.dataset) { lembrete.adiar(); return desenha(); }
  const acao = b.dataset.lembrete, h = main.querySelector('[name=hora]').value;
  if (acao === 'ligar' && !h) return avisa('Escolha um horário');
  b.disabled = true;
  const r = acao === 'ligar' ? await lembrete.ligar(h) : acao === 'testar' ? await lembrete.testar() : await lembrete.desligar();
  avisa(r?.erro ?? { ligar: `Lembrete ligado para as ${h}`, testar: 'O teste chega em até 2 minutos. Pode fechar o app.', desligar: 'Lembrete desligado' }[acao]);
  b.disabled = false;
  if (acao !== 'testar') desenha();
});
main.addEventListener('change', async (e) => {
  if (e.target.name !== 'hora' || !e.target.value || lembrete.situacao() !== 'ligado') return;
  const h = e.target.value, r = await lembrete.mudarHora(h);
  avisa(r.erro ?? `Lembrete mudou para as ${h}`);
});
const FORMULARIOS = {
  meta(d) { metas.escolher(+d.min, d.quando.trim()); return { rota: '#/hoje', aviso: 'Meta salva' }; },
  async publicar(d, f) { const b = f.querySelector('[type=submit]'), nome = b.textContent; b.textContent = 'Publicando…'; const r = await publicar(d, f.dataset.id); b.textContent = nome; return r.erro ? r : { rota: '#/feed', aviso: f.dataset.id ? 'Publicação atualizada' : 'Publicado' }; },
  async entrar(d) { const r = await conta.entrar(d.email.trim(), d.senha); return r.codigo === 'email_not_confirmed' ? { html: telaConfirme(d.email.trim()) } : r.erro ? r : { rota: '#/hoje', aviso: 'Você entrou' }; },
  async criar(d) { const r = await conta.criar(d.email.trim(), d.senha); return r.erro ? r : r.confirmar ? { html: telaConfirme(d.email.trim()) } : { rota: '#/hoje', aviso: 'Conta criada' }; },
  async reenviar(d) { const r = await conta.reenviar(d.email.trim()); return r.erro ? r : { html: telaConfirme(d.email.trim(), true) }; },
  async confirmar(_, f) {
    const { tipo, codigo } = f.dataset, r = await conta.confirmar(codigo, tipo);
    if (r.erro && r.codigo !== 'otp_expired') return r;
    history.replaceState(null, '', location.pathname); // tira o código do endereço
    return r.erro ? { rota: '#/conta/vencido' } : tipo === 'recovery' ? { rota: '#/conta/nova-senha' } : { rota: '#/hoje', aviso: 'E-mail confirmado. Sua conta está pronta.' };
  },
  async senha(d) { const r = await conta.pedirSenha(d.email.trim()); return r.erro ? r : { html: telaLinkEnviado(d.email.trim()) }; },
  async 'nova-senha'(d) { const r = await conta.trocarSenha(d.senha); return r.erro ? r : { rota: '#/hoje', aviso: 'Senha alterada' }; },
  async excluir() { const r = await conta.excluir(); if (!r.erro) await lembrete.desligar(); return r.erro ? r : { rota: '#/hoje', aviso: 'Conta excluída' }; },
};
main.addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = e.target, botao = f.querySelector('[type=submit]'), msg = f.querySelector('.erro');
  if (botao.disabled) return;
  botao.disabled = true; f.setAttribute('aria-busy', 'true'); msg.hidden = true;
  const r = await FORMULARIOS[f.dataset.form](Object.fromEntries(new FormData(f)), f);
  if (!f.isConnected) return;
  if (r.erro) { botao.disabled = false; f.removeAttribute('aria-busy'); msg.textContent = r.erro; msg.hidden = false; return; }
  if (r.html) { main.innerHTML = r.html; scrollTo(0, 0); main.focus({ preventScroll: true }); return; }
  if (r.aviso) avisa(r.aviso);
  location.hash = r.rota;
});
addEventListener('scroll', () => { if (notaEl.matches(':popover-open')) notaEl.hidePopover(); }, { passive: true });

/* Busca na Bíblia: filtra os livros e abre direto uma referência, como "João 3:16" */
let destinoBusca = null;
main.addEventListener('input', (e) => {
  if (e.target.name !== 'busca') return;
  const { ids, destino } = t.buscaBiblia(e.target.value), atalho = main.querySelector('.atalho');
  destinoBusca = destino;
  main.querySelectorAll('[data-livro]').forEach((x) => { x.hidden = !ids.has(x.dataset.livro); });
  main.querySelectorAll('.testamento').forEach((x) => { x.hidden = !x.querySelector('[data-livro]:not([hidden])'); });
  atalho.innerHTML = destino ? `<a class="botao" href="${destino.href}">Abrir ${destino.nome} ${ic.seta}</a>` : ids.size ? '' : '<p>Nenhum livro com esse nome. Tente “João 3:16” ou “Salmos”.</p>';
});
main.addEventListener('keydown', (e) => { if (e.target.name === 'busca' && e.key === 'Enter' && destinoBusca) location.hash = destinoBusca.href; });

/* Tamanho do texto */
const TAMANHOS = [17, 19, 21, 24, 28, 32];
let tam = 2;
function tamanho(n) {
  tam = Math.max(0, Math.min(TAMANHOS.length - 1, n));
  document.documentElement.style.setProperty('--escritura', `${TAMANHOS[tam] / 16}rem`);
  try { localStorage.setItem('pwj.texto', tam); } catch {}
}
try { tamanho(+(localStorage.getItem('pwj.texto') ?? 2)); } catch { tamanho(2); }

/* Virada do dia com o app aberto */
let ultimo = hoje();
const virou = () => { if (hoje() !== ultimo) { ultimo = hoje(); desenha(); } };
document.addEventListener('visibilitychange', () => { if (!document.hidden) virou(); });
setInterval(virou, 60000);

/* Instalação */
const instalar = $('.instalar');
let convite;
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); convite = e; instalar.hidden = false; });
addEventListener('appinstalled', () => { instalar.hidden = true; avisa('Aplicativo instalado'); });
instalar.addEventListener('click', async () => { convite?.prompt(); await convite?.userChoice; convite = null; instalar.hidden = true; });
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch((e) => console.warn('Sem modo offline:', e));

/* Conta */
const contaLink = $('.conta-link');
function pintaConta() {
  const c = conta.atual();
  contaLink.hidden = !conta.ativa;
  contaLink.classList.toggle('dentro', !!c && !c.expirada);
  contaLink.innerHTML = c && !c.expirada ? `<b aria-hidden="true">${t.esc(c.email[0].toUpperCase())}</b><span>Sua conta</span>` : 'Entrar';
  contaLink.setAttribute('aria-label', c && !c.expirada ? `Sua conta, ${c.email}` : 'Entrar na conta');
}
conta.aoMudarConta(() => { pintaConta(); if (!location.hash.startsWith('#/feed') || !conta.atual()) desenha(); });
pintaConta();

if (conta.voltaDeEmail) {
  const r = await conta.iniciar();
  history.replaceState(null, '', location.pathname + (r?.rota ?? '#/hoje'));
  if (r?.aviso) avisa(r.aviso);
} else conta.iniciar().then(() => lembrete.conferir()).catch((e) => console.warn('Lembrete:', e));
desenha({ novaPagina: true });
