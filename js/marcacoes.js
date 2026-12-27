// Marca-texto e reflexões, guardados no aparelho e separados por conta.
// Cor e reflexão são registros separados: mudar uma num aparelho não apaga a outra feita em outro.
export const CORES = { amarelo: 'Amarelo', verde: 'Verde', azul: 'Azul', rosa: 'Rosa', laranja: 'Laranja' };
export const LIMITE = 4000;

const chave = (d) => `pwj.marcacoes.${d}`;
const abrir = (d) => { try { return { itens: {}, cursor: null, ...JSON.parse(localStorage.getItem(chave(d))) }; } catch { return { itens: {}, cursor: null }; } };
// itens: { "lc/5/27/cor": [valor (null = apagada), alteradoEm, pendente] }
let dono = 'visitante';
try { dono = JSON.parse(localStorage.getItem('pwj.conta'))?.id ?? dono; } catch {}
let estado = abrir(dono);
const ouvintes = new Set();
function gravar(avisar = true) {
  let ok = true;
  try { localStorage.setItem(chave(dono), JSON.stringify(estado)); } catch { ok = false; }
  if (avisar) ouvintes.forEach((f) => f(ok));
}
addEventListener('storage', (e) => { if (e.key === chave(dono)) { estado = abrir(dono); ouvintes.forEach((f) => f(true)); } });

export const aoMudar = (f) => ouvintes.add(f);
export const valor = (v, tipo) => estado.itens[`${v}/${tipo}`]?.[0] ?? null;
export function mudar(v, tipo, novo) {
  if (valor(v, tipo) === novo) return;
  estado.itens[`${v}/${tipo}`] = [novo, Date.now(), 1];
  gravar();
}
/** Versículos marcados ou com reflexão: [{ v: "lc/5/27", cor, nota, em }] */
export function lista() {
  const r = {};
  for (const [k, [val, em]] of Object.entries(estado.itens)) {
    if (!val) continue;
    const i = k.lastIndexOf('/'), v = k.slice(0, i);
    r[v] ??= { v, cor: null, nota: null, em: 0 };
    r[v][k.slice(i + 1)] = val;
    r[v].em = Math.max(r[v].em, em);
  }
  return Object.values(r).sort((a, b) => b.em - a.em);
}

/* Conta e sincronização */
export function usarConta(id) { dono = id; estado = abrir(id); ouvintes.forEach((f) => f(true)); }
export function sairDaConta({ apagar }) {
  if (apagar) localStorage.removeItem(chave(dono));
  usarConta('visitante');
}
export const pendentes = () => Object.entries(estado.itens).filter(([, m]) => m[2]).map(([k, m]) => {
  const [livro, capitulo, versiculo, tipo] = k.split('/');
  return { k, livro, capitulo: +capitulo, versiculo: +versiculo, tipo, valor: m[0], alterado: m[1] };
});
export const cursor = () => estado.cursor;
export function enviadas(lote) {
  for (const { k, alterado } of lote) if (estado.itens[k]?.[1] === alterado) estado.itens[k][2] = 0;
  gravar(false);
}
export function receber(linhas) {
  let mudou = false;
  for (const l of linhas) {
    const k = `${l.livro}/${l.capitulo}/${l.versiculo}/${l.tipo}`, m = estado.itens[k];
    if (m?.[2]) continue; // mudou aqui durante a sincronização; vai no próximo envio
    if ((m?.[0] ?? null) !== l.valor) mudou = true;
    estado.itens[k] = [l.valor, Date.parse(l.alterado_em), 0];
    if (!estado.cursor || l.sincronizado_em > estado.cursor) estado.cursor = l.sincronizado_em;
  }
  gravar(mudou);
}
