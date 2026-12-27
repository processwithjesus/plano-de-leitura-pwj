// Toque em um versículo: marca-texto em 5 cores e reflexão escrita.
import * as mk from './marcacoes.js';
import { refVerso } from './dados.js';
import { ic } from './icones.js';

const main = document.querySelector('#conteudo');
document.body.insertAdjacentHTML('beforeend', `<div id="barra-verso" role="region" aria-labelledby="barra-ref" hidden>
  <div class="barra-topo"><strong id="barra-ref"></strong><button class="sem-cor" type="button" data-cor="">Tirar cor</button><button class="redondo" type="button" data-fechar aria-label="Fechar">${ic.fechar}</button></div>
  <div class="cores" role="group" aria-label="Cor do marca-texto">${Object.entries(mk.CORES).map(([c, n]) => `<button type="button" data-cor="${c}" aria-label="${n}">${ic.check}</button>`).join('')}</div>
  <button class="botao" type="button" data-escrever></button></div>
<dialog id="reflexao" aria-labelledby="reflexao-ref"><form method="dialog">
  <h2 id="reflexao-ref"></h2><p class="trecho"></p>
  <label class="campo"><span>O que você entendeu? O que quer guardar ou refletir?</span><textarea rows="6" maxlength="${mk.LIMITE}"></textarea></label>
  <div class="acoes"><button class="botao" type="submit">Salvar reflexão</button><button class="texto" type="button" data-apagar>Apagar</button></div></form></dialog>`);
const barra = document.querySelector('#barra-verso'), dialogo = document.querySelector('#reflexao'), campo = dialogo.querySelector('textarea'), apagar = dialogo.querySelector('[data-apagar]');
const no = (v) => main.querySelector(`[data-v="${v}"]`);
let sel = null, editando = null, avisa = () => {};
export const iniciar = (f) => { avisa = f; };

/** Aplica cores e reflexões aos versículos que estão na tela. */
export function pinta() {
  main.querySelectorAll('[data-v]').forEach((p) => {
    const v = p.dataset.v, cor = mk.valor(v, 'cor'), nota = mk.valor(v, 'nota');
    if (cor) p.dataset.cor = cor; else delete p.dataset.cor;
    p.classList.toggle('sel', v === sel);
    p.querySelector('.num').setAttribute('aria-label', `Versículo ${v.split('/')[2]}${cor ? `, marcado em ${mk.CORES[cor].toLowerCase()}` : ''}${nota ? ', com reflexão' : ''}`);
    const b = p.querySelector('[data-reflexao]');
    if (nota && !b) p.insertAdjacentHTML('beforeend', ` <button class="tem-nota" type="button" data-reflexao aria-label="Abrir sua reflexão">${ic.lapis}</button>`);
    else if (!nota) b?.remove();
  });
  const dica = main.querySelector('.dica-verso');
  if (dica) dica.hidden = mk.lista().length > 0;
  if (sel && !no(sel)) sel = null;
  barra.hidden = !sel;
  document.body.classList.toggle('com-barra', !!sel);
  if (!sel) return;
  const cor = mk.valor(sel, 'cor');
  barra.querySelector('#barra-ref').textContent = refVerso(sel);
  barra.querySelectorAll('[data-cor]').forEach((b) => (b.dataset.cor ? b.setAttribute('aria-pressed', b.dataset.cor === cor) : (b.disabled = !cor)));
  barra.querySelector('[data-escrever]').innerHTML = `${ic.lapis} ${mk.valor(sel, 'nota') ? 'Ver ou editar reflexão' : 'Escrever reflexão'}`;
}
export function fechar() {
  if (dialogo.open) dialogo.close();
  sel = null; pinta();
}
let ultima = 'amarelo';
try { ultima = localStorage.getItem('pwj.cor') in mk.CORES ? localStorage.getItem('pwj.cor') : ultima; } catch {}

main.addEventListener('click', (e) => {
  const p = e.target.closest('[data-v]');
  if (!p || e.target.closest('[data-nota]')) return;
  const v = p.dataset.v;
  if (e.target.closest('[data-reflexao]')) return escrever(v);
  if (!getSelection().isCollapsed) return; // está selecionando para copiar
  if (sel === v) return fechar();
  sel = v;
  if (!mk.valor(v, 'cor') && !mk.valor(v, 'nota')) mk.mudar(v, 'cor', ultima);
  pinta();
  const sobra = no(v).getBoundingClientRect().bottom + 16 - barra.getBoundingClientRect().top;
  if (sobra > 0) scrollBy({ top: Math.min(sobra, no(v).getBoundingClientRect().top - 90), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  if (e.detail === 0) barra.querySelector('.cores button').focus({ preventScroll: true }); // veio do teclado
});
barra.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  if ('fechar' in b.dataset) return fechar();
  if ('escrever' in b.dataset) return escrever(sel);
  const cor = b.dataset.cor || null;
  if (cor) { ultima = cor; try { localStorage.setItem('pwj.cor', cor); } catch {} }
  mk.mudar(sel, 'cor', cor);
});
addEventListener('keydown', (e) => {
  if (e.key !== 'Escape' || !sel || dialogo.open) return;
  const n = no(sel)?.querySelector('.num'); fechar(); n?.focus({ preventScroll: true });
});

/* Reflexão: salva ao fechar de qualquer jeito, para ninguém perder o que escreveu */
function escrever(v) {
  editando = v;
  const t = no(v)?.querySelector('.tx').cloneNode(true);
  t?.querySelectorAll('button').forEach((b) => b.remove());
  dialogo.querySelector('h2').textContent = refVerso(v);
  dialogo.querySelector('.trecho').textContent = t?.textContent ?? '';
  campo.value = mk.valor(v, 'nota') ?? '';
  apagar.hidden = !campo.value; apagar.textContent = 'Apagar'; apagar.classList.remove('certeza');
  dialogo.showModal();
  campo.focus(); campo.setSelectionRange(campo.value.length, campo.value.length);
}
let espera, mexeu = false;
function salvar() {
  clearTimeout(espera);
  if (!editando) return;
  const antes = mk.valor(editando, 'nota'), novo = campo.value.trim() || null;
  if (antes !== novo) { mexeu = true; mk.mudar(editando, 'nota', novo); }
}
campo.addEventListener('input', () => { clearTimeout(espera); espera = setTimeout(salvar, 1000); });
document.addEventListener('visibilitychange', () => { if (document.hidden) salvar(); });
addEventListener('pagehide', salvar);
dialogo.addEventListener('click', (e) => { if (e.target === dialogo) dialogo.close(); });
apagar.addEventListener('click', () => {
  if (!apagar.classList.contains('certeza')) { apagar.classList.add('certeza'); apagar.textContent = 'Apagar mesmo?'; return; }
  campo.value = ''; dialogo.close();
});
dialogo.addEventListener('close', () => {
  salvar();
  if (mexeu) avisa(campo.value.trim() ? 'Reflexão salva' : 'Reflexão apagada');
  editando = null; mexeu = false; sel = null; pinta();
});
