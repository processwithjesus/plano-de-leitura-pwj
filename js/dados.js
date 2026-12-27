// Plano, livros e datas.
const plano = await (await fetch('data/plano.json')).json();

export const { livros, meses, dias } = plano;
export const livro = Object.fromEntries(livros.map((l) => [l.id, l]));
export const indiceDia = Object.fromEntries(dias.map((d, i) => [d.d, i]));
export const TOTAL_CAPITULOS = livros.reduce((s, l) => s + l.v.length, 0);

export const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
export const SEMANA = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
export const SEM = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];

export const paraData = (iso) => new Date(iso + 'T12:00');
export const paraIso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const somaDias = (iso, n) => { const d = paraData(iso); d.setDate(d.getDate() + n); return paraIso(d); };
export const diasEntre = (a, b) => Math.round((paraData(b) - paraData(a)) / 864e5);

// ?hoje=2027-03-10 simula outra data, para testes.
const simulada = new URLSearchParams(location.search).get('hoje');
export const hoje = () => (/^\d{4}-\d\d-\d\d$/.test(simulada ?? '') ? simulada : paraIso(new Date()));

export const PRIMEIRO = dias[0].d;
export const ULTIMO = dias.at(-1).d;
/** O dia do plano que vale agora: hoje, ou o primeiro/último se estivermos fora do período. */
export const diaAtual = () => { const h = hoje(); return h < PRIMEIRO ? PRIMEIRO : h > ULTIMO ? ULTIMO : h; };

export function nomeLeitura([id, r]) {
  const l = livro[id], ref = r.replace('–', '\u2060–\u2060'); // não quebra "17–18" em duas linhas
  if (l.v.length === 1) return l.nome;
  if (id === 'sl' && !/^\d+–\d+$/.test(r)) return `Salmo ${ref}`;
  return `${l.nome} ${ref}`;
}
/** "lc/5/27" vira "Lucas 5:27" */
export const refVerso = (v) => { const [id, c, n] = v.split('/'); return `${id === 'sl' ? 'Salmo' : livro[id].nome} ${c}:${n}`; };
export const dataLonga = (iso) => { const d = paraData(iso); return `${SEMANA[d.getDay()]}, ${d.getDate() === 1 ? '1º' : d.getDate()} de ${MESES[d.getMonth()]}`; };

const cache = {};
export function carregaLivro(id) {
  return (cache[id] ??= fetch(`data/biblia/${id}.json`)
    .then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .catch((e) => { delete cache[id]; throw e; }));
}
