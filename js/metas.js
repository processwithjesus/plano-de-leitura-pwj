// Meta de leitura por dia e leituras para retomar. Guardado no aparelho, separado por conta, e igual em todos eles.
import { dias, indiceDia, hoje, paraIso } from './dados.js';
import { lida, completo, marcas, donoAtual } from './progresso.js';
import { lista as marcados } from './marcacoes.js';

export const METAS = { 5: ['Começar', 'Uma ou duas leituras'], 10: ['Plano completo', 'As três leituras do dia'], 15: ['Ir mais fundo', 'As três e uma reflexão'] };
const PARA_SUBIR = 7; // dias cumpridos antes do convite para aumentar

// Estimativa: cerca de 23 palavras por versículo, a 200 palavras por minuto.
export const versiculosDe = (l) => l[2].reduce((s, [, a, b]) => s + b - a + 1, 0);
export const minutos = (ls) => Math.max(1, Math.round(ls.reduce((s, l) => s + versiculosDe(l), 0) * 23 / 200));

// itens: { meta: [{ min, quando, desde, semMeta }, alteradoEm, pendente], convite: [dia do "Agora não", ...], "2027-01-12": [segundos de cronômetro, ...] }
const chave = (dono = donoAtual()) => `pwj.meta.${dono}`;
function abrir() {
  let g;
  try { g = JSON.parse(localStorage.getItem(chave())); } catch {}
  if (g?.itens) return g;
  const e = { itens: {}, cursor: null }, agora = Date.now();
  if (!g) return e;
  // Primeira versão, sem sincronização: { min, quando, desde, semMeta, agoraNao, dias }
  const { agoraNao: convite, dias: lidos = {}, ...meta } = g;
  if (meta.min || meta.semMeta) e.itens.meta = [meta, agora, 1];
  if (convite) e.itens.convite = [convite, agora, 1];
  for (const [d, seg] of Object.entries(lidos)) e.itens[d] = [Math.round(seg), agora, 1];
  return e;
}
const ouvintes = new Set();
export const aoMudar = (f) => ouvintes.add(f);
export const avisar = () => ouvintes.forEach((f) => f());
const gravar = (e) => { try { localStorage.setItem(chave(), JSON.stringify(e)); } catch {} };
function mudar(k, valor, avisa = true) {
  const e = abrir();
  e.itens[k] = [valor, Date.now(), 1];
  gravar(e);
  if (avisa) avisar();
}
addEventListener('storage', (e) => { if (e.key === chave()) avisar(); });
const ehDia = (k) => /^\d/.test(k);
export function ler() {
  const { itens } = abrir();
  return { ...itens.meta?.[0], agoraNao: itens.convite?.[0], dias: Object.fromEntries(Object.entries(itens).filter(([k]) => ehDia(k)).map(([k, [v]]) => [k, v])) };
}

export const escolher = (min, quando) => mudar('meta', { min, quando, desde: hoje() });
export const semMeta = () => mudar('meta', { semMeta: 1 });
export const agoraNao = () => mudar('convite', hoje());
/** Mudar o tempo, ou ficar no mesmo, recomeça a contagem dos dias cumpridos. */
export const mudarTempo = (min) => escolher(min, ler().quando ?? '');

/* ---------- Sincronização, usada por conta.js ---------- */
export const apagar = (dono) => { try { localStorage.removeItem(chave(dono)); } catch {} };
export const pendentes = () => Object.entries(abrir().itens).filter(([, m]) => m[2]).map(([k, [valor, alterado]]) => ({ k, valor, alterado }));
export const cursor = () => abrir().cursor;
export function enviadas(lote) {
  const e = abrir();
  for (const { k, valor, alterado } of lote) { const m = e.itens[k]; if (m?.[1] === alterado && JSON.stringify(m[0]) === JSON.stringify(valor)) m[2] = 0; }
  gravar(e);
}
export function receber(linhas) {
  const e = abrir();
  let mudou = false;
  for (const l of linhas) {
    const m = e.itens[l.chave];
    if (!e.cursor || l.sincronizado_em > e.cursor) e.cursor = l.sincronizado_em;
    if (m?.[2]) continue; // mudou aqui durante a sincronização; vai no próximo envio
    if (JSON.stringify(m?.[0]) !== JSON.stringify(l.valor)) mudou = true;
    e.itens[l.chave] = [l.valor, Date.parse(l.alterado_em), 0];
  }
  gravar(e);
  if (mudou) avisar();
}

const diaDe = (ms) => paraIso(new Date(ms));
/** Leituras marcadas em cada dia do calendário: { "2027-01-12": [leitura, ...] } */
function marcadasPorDia() {
  const r = {};
  for (const [k, em] of marcas()) { const [d, i] = k.split('/'), l = dias[indiceDia[d]]?.l[i]; if (l) (r[diaDe(em)] ??= []).push(l); }
  return r;
}
/** Segundos lidos no dia: o cronômetro ou a estimativa do que foi marcado, o que for maior. */
const segundosEm = (iso, m, porDia) => Math.max(m.dias[iso] ?? 0, porDia[iso] ? minutos(porDia[iso]) * 60 : 0);
const cumpriu = (iso, m, porDia) => segundosEm(iso, m, porDia) >= m.min * 60
  || (completo(iso) && (m.min <= 10 || marcados().some((x) => diaDe(x.em) === iso)));

export function situacao() {
  const m = ler(), h = hoje(), porDia = marcadasPorDia(), segundos = segundosEm(h, m, porDia);
  const feita = !!m.min && cumpriu(h, m, porDia);
  let seguidos = 0;
  if (feita && m.min < 15) for (const d of new Set([...Object.keys(m.dias), ...Object.keys(porDia), h])) if (d >= m.desde && d <= h && cumpriu(d, m, porDia)) seguidos++;
  return { ...m, segundos, feita, cumpridos: seguidos, subir: seguidos >= PARA_SUBIR ? m.min + 5 : 0 };
}
/** Soma tempo de cronômetro ao dia de hoje. Não avisa: o cronômetro avisa quando para. */
export function somar(segundos) {
  const h = hoje();
  if (segundos > 0) mudar(h, Math.min(86400, Math.round((ler().dias[h] ?? 0) + segundos)), false);
}
/** Ao ligar o cronômetro, o que já foi marcado hoje entra na conta. */
export function comecar() { somar(situacao().segundos - (ler().dias[hoje()] ?? 0)); }

/** Leituras de dias anteriores ainda não feitas, das mais curtas para as mais longas. */
export function retomar() {
  const h = hoje();
  return dias.filter((x) => x.d < h).flatMap((x) => x.l.map((l, k) => ({ d: x.d, k, l, n: versiculosDe(l) })).filter((x) => !lida(x.d, x.k))).sort((a, b) => a.n - b.n);
}
