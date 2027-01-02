// Cronômetro da leitura: barra embaixo do texto e a folha com as opções quando o tempo acaba.
import * as metas from './metas.js';

document.body.insertAdjacentHTML('beforeend', `<div id="tempo" hidden><b role="timer"></b><span></span><button class="botao claro" type="button"></button></div>
<dialog id="folha" aria-labelledby="t-folha"><h2 id="t-folha"></h2><div class="folha-corpo"></div><div class="folha-botoes"></div></dialog>`);
const barra = document.querySelector('#tempo'), folhaEl = document.querySelector('#folha');

/** botoes: [[rótulo, classe, ação], ...]. Fechar com Esc ou tocando fora só volta para a tela. */
export function folha(titulo, corpo, botoes) {
  folhaEl.querySelector('h2').textContent = titulo;
  folhaEl.querySelector('.folha-corpo').innerHTML = corpo;
  folhaEl.querySelector('.folha-botoes').replaceChildren(...botoes.map(([rotulo, classe, acao]) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = classe; b.textContent = rotulo;
    b.addEventListener('click', () => { folhaEl.close(); acao?.(); });
    return b;
  }));
  if (!folhaEl.open) folhaEl.showModal();
}
folhaEl.addEventListener('click', (e) => { if (e.target === folhaEl) folhaEl.close(); });

let t = null; // { resta, solto (segundos ainda não gravados), rodando, saiu }
let antes = 0, tela = null;
async function acesa(sim) { // a tela não apaga enquanto o tempo corre
  try { if (sim && !tela) tela = await navigator.wakeLock?.request('screen'); else if (!sim) { await tela?.release(); tela = null; } } catch { tela = null; }
}
const guardar = () => { if (t?.solto >= 1) { const s = Math.floor(t.solto); t.solto -= s; metas.somar(s); } };
function pinta() {
  barra.hidden = !t;
  document.body.classList.toggle('com-tempo', !!t);
  if (!t) return;
  const s = Math.max(0, Math.ceil(t.resta)), texto = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  const [b, rotulo, botao] = barra.children;
  if (b.textContent !== texto) b.textContent = texto;
  rotulo.textContent = t.rodando ? 'restantes' : 'em pausa';
  botao.textContent = t.rodando ? 'Pausar' : 'Continuar';
}
function rodar(sim) { if (!t) return; t.rodando = sim; antes = performance.now(); if (!sim) { guardar(); metas.avisar(); } acesa(sim); pinta(); }
function parar() { guardar(); t = null; acesa(false); pinta(); metas.avisar(); }

export function iniciar(segundos) { guardar(); metas.comecar(); t = { resta: segundos, solto: 0, rodando: false, saiu: false }; rodar(true); }
/** Fora da leitura o tempo para; ao voltar para um texto, continua. */
export function aoNavegar(lendo) {
  if (!t) return;
  if (!lendo) { if (t.rodando) { rodar(false); t.saiu = true; } if (metas.situacao().feita) parar(); }
  else if (t.saiu) { t.saiu = false; rodar(true); }
}
function acabou() {
  parar();
  const s = metas.situacao(), n = Math.max(1, Math.round(s.segundos / 60));
  folha(`Você leu ${n} ${n === 1 ? 'minuto' : 'minutos'}`, `<p>${s.feita ? 'Meta de hoje cumprida. ' : ''}Quer aproveitar e seguir mais um pouco?</p>`, [
    ['Continuar lendo', 'botao'],
    ['Ler mais 5 minutos', 'botao claro', () => iniciar(300)],
    ['Parar por hoje', 'texto', () => { location.hash = '#/hoje'; }],
  ]);
}
barra.querySelector('button').addEventListener('click', () => rodar(!t.rodando));
setInterval(() => {
  if (!t?.rodando) return;
  const agora = performance.now(), passou = Math.min(2, (agora - antes) / 1000);
  antes = agora;
  if (document.hidden) return;
  const soma = Math.min(passou, Math.max(0, t.resta));
  t.resta -= soma; t.solto += soma;
  if (t.solto >= 5) guardar();
  // Não interrompe quem está marcando um versículo ou escrevendo uma reflexão
  if (t.resta <= 0 && !document.querySelector('dialog[open]') && !document.body.classList.contains('com-barra')) { t.solto = Math.round(t.solto); acabou(); } else pinta();
}, 500);
document.addEventListener('visibilitychange', () => { if (document.hidden) guardar(); else if (t?.rodando) { antes = performance.now(); tela = null; acesa(true); } });
addEventListener('pagehide', guardar);
