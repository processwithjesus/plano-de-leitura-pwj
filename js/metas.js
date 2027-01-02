// Meta de leitura por dia e leituras para retomar. A meta fica só neste aparelho, separada por conta.
import { dias, indiceDia, hoje, paraIso } from './dados.js';
import { lida, completo, marcas, donoAtual } from './progresso.js';
import { lista as marcados } from './marcacoes.js';

export const METAS = { 5: ['Começar', 'Uma ou duas leituras'], 10: ['Plano completo', 'As três leituras do dia'], 15: ['Ir mais fundo', 'As três e uma reflexão'] };
const PARA_SUBIR = 7; // dias cumpridos antes do convite para aumentar

// Estimativa: cerca de 23 palavras por versículo, a 200 palavras por minuto.
export const versiculosDe = (l) => l[2].reduce((s, [, a, b]) => s + b - a + 1, 0);
export const minutos = (ls) => Math.max(1, Math.round(ls.reduce((s, l) => s + versiculosDe(l), 0) * 23 / 200));

// { min, quando, desde, semMeta, agoraNao, dias: { "2027-01-12": segundos de cronômetro } }
const chave = (dono = donoAtual()) => `pwj.meta.${dono}`;
export const ler = () => { try { return { dias: {}, ...JSON.parse(localStorage.getItem(chave())) }; } catch { return { dias: {} }; } };
const gravar = (x) => { try { localStorage.setItem(chave(), JSON.stringify({ ...ler(), ...x })); } catch {} };
export const apagar = (dono) => { try { localStorage.removeItem(chave(dono)); } catch {} };

export const escolher = (min, quando) => gravar({ min, quando, desde: hoje() });
export const semMeta = () => gravar({ min: null, quando: '', semMeta: 1 });
export const agoraNao = () => gravar({ agoraNao: hoje() });
/** Mudar o tempo, ou ficar no mesmo, recomeça a contagem dos dias cumpridos. */
export const mudarTempo = (min) => gravar({ min, desde: hoje() });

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
/** Soma tempo de cronômetro ao dia de hoje e devolve o total em segundos. */
export function somar(segundos) {
  const m = ler(), h = hoje(), total = (m.dias[h] ?? 0) + segundos;
  gravar({ dias: { ...m.dias, [h]: total } });
  return total;
}
/** Ao ligar o cronômetro, o que já foi marcado hoje entra na conta. */
export function comecar() { const s = situacao().segundos; somar(s - (ler().dias[hoje()] ?? 0)); return s; }

/** Leituras de dias anteriores ainda não feitas, das mais curtas para as mais longas. */
export function retomar() {
  const h = hoje();
  return dias.filter((x) => x.d < h).flatMap((x) => x.l.map((l, k) => ({ d: x.d, k, l, n: versiculosDe(l) })).filter((x) => !lida(x.d, x.k))).sort((a, b) => a.n - b.n);
}
