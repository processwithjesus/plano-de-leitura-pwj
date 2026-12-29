// Tema claro, escuro ou automático (segue o aparelho). A primeira pintura é feita no <head> do index.html.
import { ic } from './icones.js';

const ORDEM = ['auto', 'claro', 'escuro'], NOMES = { auto: 'automático', claro: 'claro', escuro: 'escuro' }, ICONES = { auto: ic.auto, claro: ic.sol, escuro: ic.lua };
const sistema = matchMedia('(prefers-color-scheme: dark)');
let tema = 'auto';
try { const t = localStorage.getItem('pwj.tema'); if (ORDEM.includes(t)) tema = t; } catch {}
const botao = document.querySelector('.tema');

function pinta() {
  const escuro = tema === 'escuro' || (tema === 'auto' && sistema.matches);
  document.documentElement.dataset.tema = escuro ? 'escuro' : 'claro';
  document.querySelector('meta[name=theme-color]').content = escuro ? '#17150f' : '#f5f1ed';
  botao.innerHTML = `${ICONES[tema]}<span>Tema ${NOMES[tema]}</span>`;
  botao.setAttribute('aria-label', `Tema ${NOMES[tema]}. Mudar para ${NOMES[ORDEM[(ORDEM.indexOf(tema) + 1) % 3]]}`);
}
botao.addEventListener('click', () => {
  tema = ORDEM[(ORDEM.indexOf(tema) + 1) % 3];
  try { localStorage.setItem('pwj.tema', tema); } catch {}
  pinta();
});
sistema.addEventListener('change', pinta);
pinta();
