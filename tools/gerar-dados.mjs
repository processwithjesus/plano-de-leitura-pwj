// Gera data/plano.json e data/biblia/*.json.
// Uso: node tools/gerar-dados.mjs <texto-do-pdf.txt> <pasta-usfm> [arquivo-vpl.txt para conferência]
import fs from 'node:fs';
import path from 'node:path';

const [planoTxt, usfmDir, vplFile] = process.argv.slice(2);
const root = path.resolve(import.meta.dirname, '..');

// id, sigla do plano, nome, arquivo USFM
const LIVROS = `gn|Gn|Gênesis|gen
ex|Êx|Êxodo|exod
lv|Lv|Levítico|lev
nm|Nm|Números|num
dt|Dt|Deuteronômio|deut
js|Js|Josué|jos
jz|Jz|Juízes|juiz
rt|Rt|Rute|rute
1sm|1 Sm|1 Samuel|1sa
2sm|2 Sm|2 Samuel|2sa
1rs|1 Rs|1 Reis|1rs
2rs|2 Rs|2 Reis|2rs
1cr|1 Cr|1 Crônicas|1crn
2cr|2 Cr|2 Crônicas|2crn
ed|Ed|Esdras|esd
ne|Ne|Neemias|nee
et|Et|Ester|est
job|Jó|Jó|jo
sl|Sl|Salmos|sal
pv|Pv|Provérbios|prov
ec|Ec|Eclesiastes|ecl
ct|Ct|Cânticos|cant
is|Is|Isaías|isa
jr|Jr|Jeremias|jer
lm|Lm|Lamentações|lam
ez|Ez|Ezequiel|eze
dn|Dn|Daniel|dan
os|Os|Oseias|ose
jl|Jl|Joel|joel
am|Am|Amós|amos
ob|Ob|Obadias|oba
jn|Jn|Jonas|jon
mq|Mq|Miqueias|miq
na|Na|Naum|naum
hc|Hc|Habacuque|hab
sf|Sf|Sofonias|sof
ag|Ag|Ageu|ageu
zc|Zc|Zacarias|zac
ml|Ml|Malaquias|mal
mt|Mt|Mateus|mat
mc|Mc|Marcos|mar
lc|Lc|Lucas|luc
jo|Jo|João|joao
at|At|Atos|atos
rm|Rm|Romanos|rom
1co|1 Co|1 Coríntios|1cor
2co|2 Co|2 Coríntios|2cor
gl|Gl|Gálatas|gal
ef|Ef|Efésios|efes
fp|Fp|Filipenses|fil
cl|Cl|Colossenses|col
1ts|1 Ts|1 Tessalonicenses|1tes
2ts|2 Ts|2 Tessalonicenses|2tes
1tm|1 Tm|1 Timóteo|1tim
2tm|2 Tm|2 Timóteo|2tim
tt|Tt|Tito|tito
fm|Fm|Filemom|flm
hb|Hb|Hebreus|heb
tg|Tg|Tiago|tiag
1pe|1 Pe|1 Pedro|1ped
2pe|2 Pe|2 Pedro|2ped
1jo|1 Jo|1 João|1joao
2jo|2 Jo|2 João|2joao
3jo|3 Jo|3 João|3joao
jd|Jd|Judas|jud
ap|Ap|Apocalipse|apo`.split('\n').map((l) => l.split('|'));

/* ---------- Bíblia ---------- */
// ⟦palavra acrescentada pelos tradutores⟧   ⟪nota de rodapé⟫
const limpa = (s) => s.replace(/\s+/g, ' ').replace(/ ([,.;:?!)])/g, '$1').trim();
const nota = (corpo) => {
  const fq = corpo.match(/\\fq\s+(.*?)\s*\\ft/s)?.[1];
  const ft = limpa(corpo.replace(/^.*?\\ft\s*/s, ''));
  return `⟪${fq ? limpa(fq) + ': ' : ''}${ft}⟫`;
};
const converte = (s) =>
  limpa(
    s
      .replace(/\\f \+(.*?)\\f\*/gs, (_, c) => nota(c.replace(/\\add\*?/g, '')))
      .replace(/\\rq\s+(.*?)\\rq\*/gs, (_, c) => `⟪Citação de ${limpa(c)}⟫`)
      .replace(/\\add\s+(.*?)\\add\*/gs, (_, c) => `⟦${limpa(c)}⟧`)
      .replace(/\\p\b/g, ''),
  ).replace(/ ⟪/g, '⟪').replace(/⟫(?=[\p{L}\d⟦“(])/gu, '⟫ ').replace(/⟧(?=[\p{L}\d“(])/gu, '⟧ ');

// A fonte tem alguns "disse:Vai" sem espaço depois da pontuação
const espaca = (s) => s.split(/(⟪.*?⟫)/).map((p) => (p[0] === '⟪' ? p : p.replace(/(\p{L}[”’)]?[,.;:?!]+[”’)]?)(?=[\p{L}“⟦(])/gu, '$1 '))).join('');

const biblia = {};
for (const [id, , , arq] of LIVROS) {
  const t = fs.readFileSync(path.join(usfmDir, arq + '.txt'), 'utf8').replace(/\r/g, '');
  biblia[id] = t.split(/\\c\s+/).slice(1).map((bloco, i) => {
    if (parseInt(bloco) !== i + 1) throw new Error(`${id}: capítulo fora de ordem ${i + 1}`);
    const [antes, ...vs] = bloco.split(/\\v\s+/);
    const titulo = antes.match(/\\d\s+(.*)/)?.[1];
    const v = vs.map((x, j) => {
      const m = x.match(/^(\d+)\s*(.*)$/s);
      if (+m[1] !== j + 1) throw new Error(`${id} ${i + 1}: versículo ${m[1]} na posição ${j + 1}`);
      const r = espaca(converte(m[2]));
      if (/\\/.test(r)) throw new Error(`marcador restante em ${id} ${i + 1}:${m[1]}: ${r}`);
      return r;
    });
    return titulo ? { t: converte(titulo).replace(/:$/, ''), v } : { v };
  });
}
fs.mkdirSync(path.join(root, 'data/biblia'), { recursive: true });
for (const [id] of LIVROS) fs.writeFileSync(path.join(root, `data/biblia/${id}.json`), JSON.stringify(biblia[id]));

if (vplFile) {
  const vpl = fs.readFileSync(vplFile, 'utf8').replace(/^\uFEFF/, '').trim().split(/\r?\n/);
  const nosso = LIVROS.flatMap(([id]) => biblia[id].flatMap((c, i) => c.v.map((x, j) => [`${id} ${i + 1}:${j + 1}`, x])));
  const letras = (s) => s.replace(/⟪.*?⟫/g, '').replace(/[^\p{L}\d]/gu, '');
  let dif = 0;
  vpl.forEach((l, i) => {
    const txt = l.replace(/^\S+ \S+ ?/, '');
    if (letras(txt) !== letras(nosso[i]?.[1] ?? '')) { if (dif++ < 8) console.log('DIFERENTE', nosso[i], '\n   VPL:', l); }
  });
  console.log(`Bíblia: ${nosso.length} versículos, ${vpl.length} no VPL, ${dif} diferentes`);
}

/* ---------- Plano ---------- */
const porSigla = Object.fromEntries(LIVROS.map(([id, s]) => [s, id]));
const MESES = ['JANEIRO', 'FEVEREIRO', 'MARÇO', 'ABRIL', 'MAIO', 'JUNHO', 'JULHO', 'AGOSTO', 'SETEMBRO', 'OUTUBRO', 'NOVEMBRO', 'DEZEMBRO'];
const DIAS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
const siglas = Object.keys(porSigla).sort((a, b) => b.length - a.length).join('|');
const LEITURA = new RegExp(`(${siglas}) (\\d[\\d:–]*)`, 'g');

function trechos(id, ref) {
  const [a, b] = ref.split('–');
  const [c1, v1] = a.split(':').map(Number);
  let c2 = c1, v2;
  if (b === undefined) v2 = v1;
  else if (b.includes(':')) [c2, v2] = b.split(':').map(Number);
  else if (v1) v2 = +b;
  else c2 = +b;
  const out = [];
  for (let c = c1; c <= c2; c++) {
    const total = biblia[id][c - 1]?.v.length;
    if (!total) throw new Error(`${id} ${c} não existe`);
    const de = c === c1 && v1 ? v1 : 1;
    const ate = c === c2 && v2 ? v2 : total;
    if (de > ate || ate > total) console.log(`ATENÇÃO: ${id} ${ref}: capítulo ${c} tem ${total} versículos`);
    out.push([c, de, Math.min(ate, total)]);
  }
  return out;
}

const dias = [];
let mes = -1;
for (const linha of fs.readFileSync(planoTxt, 'utf8').split('\n')) {
  const cab = linha.match(/^(\S+) \d+ a \d+$/);
  if (cab && MESES.includes(cab[1])) { mes = MESES.indexOf(cab[1]); continue; }
  const d = linha.match(/^(\d+) (seg|ter|qua|qui|sex|sáb|dom) (.*)$/);
  if (!d || mes < 0) continue;
  const data = `2027-${String(mes + 1).padStart(2, '0')}-${d[1].padStart(2, '0')}`;
  if (DIAS[new Date(data + 'T12:00').getDay()] !== d[2]) console.log('Dia da semana errado:', linha);
  const l = [...d[3].matchAll(LEITURA)].map((m) => [porSigla[m[1]], m[2], trechos(porSigla[m[1]], m[2])]);
  if (l.length !== 3 || l.map((x) => `${LIVROS.find((b) => b[0] === x[0])[1]} ${x[1]}`).join(' ') !== d[3].trim()) console.log('Linha não entendida:', linha);
  dias.push({ d: data, l });
}

// Conferência: datas seguidas e cada versículo lido exatamente uma vez
for (let i = 1; i < dias.length; i++) {
  if (new Date(dias[i].d) - new Date(dias[i - 1].d) !== 864e5) console.log('Falha na sequência:', dias[i - 1].d, dias[i].d);
}
const vezes = {};
for (const { d, l } of dias) for (const [id, , ts] of l) for (const [c, a, b] of ts) for (let v = a; v <= b; v++) (vezes[`${id} ${c}:${v}`] ??= []).push(d);
const todos = LIVROS.flatMap(([id]) => biblia[id].flatMap((c, i) => c.v.map((_, j) => `${id} ${i + 1}:${j + 1}`)));
console.log(`Plano: ${dias.length} dias, ${dias[0].d} a ${dias.at(-1).d}`);
console.log('Versículos fora do plano:', todos.filter((k) => !vezes[k]));
console.log('Versículos repetidos:', Object.entries(vezes).filter(([, x]) => x.length > 1).map(([k, x]) => `${k} (${x})`));

const M = (leituras, conversa, nota) => ({ leituras, conversa, ...(nota && { nota }) });
const meses = [
  M(['Gênesis 1 a 40', 'Salmos 1 a 31', 'Lucas 5 a 22'], 'Abraão esperou anos pelo filho que Deus prometeu. O que você está esperando hoje?', 'Lucas começa no capítulo 5. Os primeiros capítulos ficam para dezembro, perto do Natal.'),
  M(['Gênesis 41 a 50 e Êxodo', 'Salmos 32 a 41 e Provérbios 1 a 18', 'Lucas 23 a 24, Hebreus e Mateus 1 a 8'], 'Deus tirou o povo do Egito antes de entregar a lei. O que isso mostra sobre o jeito como Ele cuida de você?'),
  M(['Levítico e Números 1 a 29', 'Provérbios 19 a 31, Eclesiastes e Cânticos', 'Mateus 8 a 24'], 'No deserto, o povo reclamou mesmo recebendo o maná todo dia. Que cuidado de Deus você parou de notar?'),
  M(['Números 30 a 36, Deuteronômio e Josué 1 a 21', 'Jó 1 a 30', 'Mateus 25 a 28 e Atos 1 a 13'], 'Jó levou a dor dele para Deus sem fingir. O que você ainda não contou para Ele?'),
  M(['Josué 22 a 24, Juízes, Rute e 1 Samuel 1 a 15', 'Jó 31 a 42 e Salmos 42 a 60', 'Atos 14 a 28 e Romanos 1 a 6'], 'Rute escolheu não deixar Noemi sozinha. Quem precisa da sua companhia neste mês?'),
  M(['1 Samuel 16 a 31 e 2 Samuel', 'Salmos 61 a 72, Daniel e Oseias 1 a 4', 'Romanos 7 a 16 e Marcos 1 a 10'], 'Davi errou feio e voltou para Deus. O que te impede de voltar quando você erra?'),
  M(['1 Reis e 2 Reis 1 a 11', 'Oseias 4 a 14, Joel, Amós, Obadias, Jonas e Miqueias 1 a 2', 'Marcos 11 a 16 e 1 Coríntios 1 a 15'], 'Elias pediu para desistir, e Deus mandou comida e descanso. Do que você precisa para continuar?'),
  M(['2 Reis 12 a 25, 1 Crônicas e 2 Crônicas 1 a 5', 'Miqueias 3 a 7, Naum, Habacuque, Sofonias, Ageu, Zacarias e Malaquias 1 a 2', '1 Coríntios 16, 2 Coríntios e João 1 a 8'], 'Habacuque perguntou a Deus até quando. Qual é a sua pergunta hoje?'),
  M(['2 Crônicas 6 a 36 e Esdras', 'Malaquias 3 a 4 e Salmos 73 a 95', 'João 9 a 21, 1 João, 2 João, 3 João e Judas'], 'Jesus procurou Pedro depois que ele o negou. Como você recebe quem falhou com você?'),
  M(['Neemias, Ester e Salmos 108 a 119', 'Salmos 96 a 107 e Isaías 1 a 35', 'Apocalipse, 1 Tessalonicenses, 2 Tessalonicenses e 1 Timóteo 1 a 2'], 'Neemias reconstruiu o muro com muita gente ao lado. O que você está tentando carregar sem ajuda?'),
  M(['Salmos 119 a 146', 'Isaías 36 a 39, Jeremias e Lamentações 1 a 4', '1 Timóteo 3 a 6, 2 Timóteo, Tito, Filemom, Tiago, 1 Pedro, 2 Pedro e Gálatas 1 a 4'], 'Jeremias achou esperança no meio do lamento. O que te dá esperança hoje?'),
  M(['Salmos 147 a 150 e Isaías 40 a 66', 'Lamentações 5 e Ezequiel', 'Gálatas 5 a 6, Efésios, Filipenses, Colossenses e Lucas 1 a 5'], 'Em dezembro, a leitura chega ao nascimento de Jesus. O que mudou em você desde janeiro?', 'No dia 25, a leitura é o nascimento de Jesus, em Lucas 2.'),
];
// Confere os textos dos meses com o PDF, ignorando quebras de linha
const pdf = fs.readFileSync(planoTxt, 'utf8').replace(/\s+/g, ' ');
meses.forEach((m, i) => [...m.leituras, m.conversa, m.nota].forEach((s) => { if (s && !pdf.includes(s)) console.log('Conferir no PDF:', MESES[i], '|', s); }));

const livros = LIVROS.map(([id, sigla, nome], i) => ({ id, sigla, nome, nt: i >= 39, v: biblia[id].map((c) => c.v.length) }));
fs.writeFileSync(path.join(root, 'data/plano.json'), JSON.stringify({ livros, meses, dias }));
console.log('Capítulos:', livros.reduce((s, l) => s + l.v.length, 0));
