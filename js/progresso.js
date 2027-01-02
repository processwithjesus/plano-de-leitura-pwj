// Progresso de leitura guardado no aparelho, separado por conta.
// conta.js cuida do login e de enviar e receber estas marcas.
import { dias, livros, livro, hoje, diaAtual, PRIMEIRO, somaDias } from './dados.js';

const VISITANTE = 'visitante';
const chave = (dono) => `pwj.progresso.${dono}`;
const vazio = () => ({ marcas: {}, cursor: null });
// marcas: { "2027-01-04/0": [lidaEm (0 = não lida), alteradoEm, pendente (1 = falta enviar)] }

function abrir(dono) {
  try { return { ...vazio(), ...JSON.parse(localStorage.getItem(chave(dono))) }; } catch { return vazio(); }
}
function contaSalva() {
  try { return JSON.parse(localStorage.getItem('pwj.conta'))?.id; } catch { return null; }
}
// Primeira versão do app: { "2027-01-04": [quando, quando, 0] }
(() => {
  try {
    const antigo = JSON.parse(localStorage.getItem('pwj.leitura.2027'));
    if (!antigo) return;
    const e = abrir(VISITANTE);
    for (const [d, l] of Object.entries(antigo)) l.forEach((q, i) => { if (q) e.marcas[`${d}/${i}`] ??= [q, q, 1]; });
    localStorage.setItem(chave(VISITANTE), JSON.stringify(e));
    localStorage.removeItem('pwj.leitura.2027');
  } catch {}
})();

let dono = contaSalva() ?? VISITANTE;
let estado = abrir(dono);
const ouvintes = new Set();

function gravar(avisar = true) {
  let ok = true;
  try { localStorage.setItem(chave(dono), JSON.stringify(estado)); } catch { ok = false; }
  if (avisar) ouvintes.forEach((f) => f(ok));
}
addEventListener('storage', (e) => { if (e.key === chave(dono)) { estado = abrir(dono); ouvintes.forEach((f) => f(true)); } });

export const aoMudar = (f) => ouvintes.add(f);
export const lida = (d, i) => !!estado.marcas[`${d}/${i}`]?.[0];
export const quantas = (d) => [0, 1, 2].filter((i) => lida(d, i)).length;
/** [["2027-01-04/0", quando foi lida], ...] */
export const marcas = () => Object.entries(estado.marcas).filter(([, m]) => m[0]).map(([k, m]) => [k, m[0]]);
export const donoAtual = () => dono;
export const completo = (d) => quantas(d) === 3;

function mudar(d, i, sim) {
  if (lida(d, i) === sim) return;
  const agora = Date.now();
  estado.marcas[`${d}/${i}`] = [sim ? agora : 0, agora, 1];
}
export function marcar(d, i, sim) { mudar(d, i, sim); gravar(); }
export function marcarDia(d, sim) { [0, 1, 2].forEach((i) => mudar(d, i, sim)); gravar(); }

/* ---------- Onde a pessoa parou ---------- */
const chaveParada = () => `pwj.parada.${dono}`;
/** { d, i, v } da última leitura do plano que ficou aberta pela metade, ou null. */
export function parada() {
  try { const x = JSON.parse(localStorage.getItem(chaveParada())); return x && !lida(x.d, x.i) ? x : null; } catch { return null; }
}
export function guardarParada(x) { try { localStorage.setItem(chaveParada(), JSON.stringify(x)); } catch {} }

/* ---------- Conta e sincronização ---------- */
/** Passa a usar o progresso desta conta e leva junto o que foi marcado sem login. Devolve quantas marcas vieram. */
export function usarConta(id) {
  const visita = abrir(VISITANTE);
  dono = id;
  estado = abrir(id);
  let vieram = 0;
  for (const [k, m] of Object.entries(visita.marcas)) if (m[0] && !estado.marcas[k]?.[0]) { estado.marcas[k] = [m[0], m[1], 1]; vieram++; }
  gravar();
  localStorage.removeItem(chave(VISITANTE));
  return vieram;
}
/** Volta ao modo sem login. As marcas da conta só saem do aparelho se já foram enviadas. */
export function sairDaConta({ apagar }) {
  if (apagar) { localStorage.removeItem(chave(dono)); localStorage.removeItem(chaveParada()); }
  dono = VISITANTE;
  estado = abrir(dono);
  ouvintes.forEach((f) => f(true));
}
export const pendentes = () => Object.entries(estado.marcas).filter(([, m]) => m[2]).map(([k, m]) => { const [dia, i] = k.split('/'); return { k, dia, leitura: +i, lida: m[0], alterado: m[1] }; });
export const cursor = () => estado.cursor;
export function enviadas(lista) {
  for (const { k, alterado } of lista) if (estado.marcas[k]?.[1] === alterado) estado.marcas[k][2] = 0;
  gravar(false);
}
export function receber(linhas) {
  let mudou = false;
  for (const l of linhas) {
    const k = `${l.dia}/${l.leitura}`, m = estado.marcas[k];
    if (m?.[2]) continue; // mudou aqui durante a sincronização; vai no próximo envio
    const em = l.lida_em ? Date.parse(l.lida_em) : 0;
    if (!!m?.[0] !== !!em) mudou = true;
    estado.marcas[k] = [em, Date.parse(l.alterado_em), 0];
    if (!estado.cursor || l.sincronizado_em > estado.cursor) estado.cursor = l.sincronizado_em;
  }
  gravar(mudou);
}

/** Versículos lidos por capítulo: { gn: [31, 25, 0, ...] } */
function versiculos() {
  const r = Object.fromEntries(livros.map((l) => [l.id, l.v.map(() => 0)]));
  for (const { d, l } of dias) l.forEach(([id, , trechos], i) => {
    if (lida(d, i)) for (const [c, a, b] of trechos) r[id][c - 1] += b - a + 1;
  });
  return r;
}

export function resumo() {
  const v = versiculos();
  const porLivro = {}; // { gn: { fracao, capitulos: [true, false...] } }
  let capitulos = 0;
  for (const l of livros) {
    const caps = l.v.map((total, i) => v[l.id][i] >= total);
    capitulos += caps.filter(Boolean).length;
    porLivro[l.id] = { fracao: v[l.id].reduce((a, b) => a + b, 0) / l.v.reduce((a, b) => a + b, 0), capitulos: caps };
  }
  const h = hoje();
  const inteiros = dias.filter((x) => completo(x.d)).length;
  const atrasados = dias.filter((x) => x.d < h && !completo(x.d)).map((x) => x.d);
  let sequencia = 0;
  let d = diaAtual();
  if (!completo(d)) d = somaDias(d, -1);
  while (d >= PRIMEIRO && completo(d)) { sequencia++; d = somaDias(d, -1); }
  return { capitulos, porLivro, inteiros, atrasados, sequencia };
}

export const livrosCompletos = (r) => livros.filter((l) => r.porLivro[l.id].capitulos.every(Boolean)).length;
export const capituloLido = (r, id, c) => !!livro[id] && r.porLivro[id].capitulos[c - 1];
