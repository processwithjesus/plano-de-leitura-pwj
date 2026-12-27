// Feed: dicas, devocionais e avisos publicados pela equipe.
import { banco, atual } from './conta.js';
import { dataLonga, paraIso } from './dados.js';
import { ic } from './icones.js';
import { esc } from './telas.js';

const COPIA = 'pwj.feed', POR_VEZ = 20;
const TIPOS = { dica: 'Dica de leitura', devocional: 'Devocional', aviso: 'Aviso' };
let posts = null, equipe = false, temMais = false, dono = null;

async function busca(de = 0) {
  const c = await banco();
  const [lista, souEquipe] = await Promise.all([
    c.from('publicacoes').select('id,tipo,titulo,texto,fonte,criado_em').order('criado_em', { ascending: false }).order('id', { ascending: false }).range(de, de + POR_VEZ - 1),
    c.rpc('sou_da_equipe'),
  ]);
  if (lista.error) throw lista.error;
  equipe = souEquipe.data === true;
  dono = atual()?.id;
  temMais = lista.data.length === POR_VEZ;
  posts = de ? [...posts, ...lista.data.filter((x) => !posts.some((y) => y.id === x.id))] : lista.data;
  try { localStorage.setItem(COPIA, JSON.stringify(posts.slice(0, POR_VEZ))); } catch {}
}
export const carregarMais = () => busca(posts.length);

const paragrafos = (s) => esc(s).split(/\n\s*\n/).map((p) => `<p>${p.trim().replace(/\n/g, '<br>').replace(/https?:\/\/[^\s<]+[^\s<.,;:!?)]/g, (u) => `<a href="${u}" target="_blank" rel="noopener">${u}</a>`)}</p>`).join('');
const post = (x) => `<article class="post"><h2>${esc(x.titulo)}</h2>
  <p class="meta"><span class="tipo ${x.tipo}">${TIPOS[x.tipo]}</span> <time datetime="${x.criado_em}">${dataLonga(paraIso(new Date(x.criado_em)))}</time></p>
  <div class="corpo">${paragrafos(x.texto)}</div>${x.fonte ? `<p class="fonte">${esc(x.fonte)}</p>` : ''}
  ${equipe ? `<div class="acoes"><a class="botao claro" href="#/feed/editar/${x.id}">Editar</a><button class="botao claro" type="button" data-excluir-post="${x.id}">Excluir</button></div>` : ''}</article>`;

export async function telaFeed(acao, id) {
  if (dono !== atual()?.id) { posts = null; equipe = false; }
  let falha = false;
  if (acao && posts) { /* já carregado: abre o formulário direto */ }
  else try { await busca(); } catch (e) {
    console.warn('Feed:', e); falha = true;
    if (!posts) try { posts = JSON.parse(localStorage.getItem(COPIA)); } catch {}
  }
  if (acao) {
    const x = acao === 'editar' ? posts?.find((y) => y.id === +id) : null;
    if (equipe && (acao === 'nova' || x)) return formulario(x);
  }
  const lista = posts ?? [];
  return `<section class="painel feed"><div class="coluna">
    <div class="cabeca"><div><h1>Feed</h1><p class="apoio">Dicas para a leitura, trechos de devocionais e avisos da PWJ.</p></div>
      ${equipe ? `<a class="botao" href="#/feed/nova">Nova publicação</a>` : ''}</div>
    ${falha ? `<div class="recado">${lista.length ? 'Sem conexão. Mostrando o que já estava neste aparelho.' : 'O feed não carregou. Verifique a conexão e tente de novo.'} <button class="texto" type="button" data-recarregar>Tentar de novo</button></div>` : ''}
    ${lista.map(post).join('')}
    ${!lista.length && !falha ? `<div class="vazio"><h2>Nada publicado ainda</h2><p>${equipe ? 'Que tal uma dica para começar bem a leitura?' : 'As primeiras dicas da equipe vão aparecer aqui.'}</p></div>` : ''}
    ${temMais && !falha ? '<button class="botao claro mais" type="button" data-mais-posts>Ver publicações anteriores</button>' : ''}
  </div></section>`;
}
const formulario = (x) => `<section class="painel"><div class="conta larga"><a class="voltar" href="#/feed">${ic.volta} Feed</a><h1>${x ? 'Editar publicação' : 'Nova publicação'}</h1>
  <form data-form="publicar" ${x ? `data-id="${x.id}"` : ''}>
    <fieldset class="tipos"><legend>Tipo</legend>${Object.entries(TIPOS).map(([k, n]) => `<label><input type="radio" name="tipo" value="${k}" ${(x?.tipo ?? 'dica') === k ? 'checked' : ''}><span>${n}</span></label>`).join('')}</fieldset>
    <label class="campo"><span>Título</span><input name="titulo" maxlength="120" required value="${esc(x?.titulo ?? '')}"></label>
    <label class="campo"><span>Texto</span><textarea name="texto" maxlength="8000" rows="9" required aria-describedby="dica-texto">${esc(x?.texto ?? '')}</textarea><small id="dica-texto">Deixe uma linha em branco para separar parágrafos.</small></label>
    <label class="campo"><span>Autor ou fonte (opcional)</span><input name="fonte" maxlength="160" value="${esc(x?.fonte ?? '')}"><small>Em trechos de devocionais, cite o livro e o autor.</small></label>
    <p class="erro" role="alert" hidden></p><button class="botao" type="submit">${x ? 'Salvar alterações' : 'Publicar para todos'}</button></form></div></section>`;

const traduz = (e) => (/fetch|network|load failed/i.test(e.message ?? '') ? 'Sem conexão. Verifique a internet e tente de novo.' : e.code === '42501' ? 'Sua conta não tem permissão para publicar.' : 'Não foi possível salvar. Tente de novo.');
export async function publicar(d, id) {
  const linha = { tipo: d.tipo, titulo: d.titulo.trim(), texto: d.texto.trim(), fonte: d.fonte.trim() || null };
  if (!linha.titulo || !linha.texto) return { erro: 'Preencha o título e o texto.' };
  try {
    const t = (await banco()).from('publicacoes');
    const { error } = await (id ? t.update(linha).eq('id', id) : t.insert(linha));
    return error ? { erro: traduz(error) } : {};
  } catch (e) { return { erro: traduz(e) }; }
}
export async function excluirPost(id) {
  try { const { error } = await (await banco()).from('publicacoes').delete().eq('id', id); return error ? { erro: traduz(error) } : {}; } catch (e) { return { erro: traduz(e) }; }
}
