// Feed: dicas, devocionais e avisos publicados pela equipe.
import { SUPABASE_URL } from './config.js';
import { banco, atual } from './conta.js';
import { ic } from './icones.js';
import { esc } from './telas.js';

const COPIA = 'pwj.feed', POR_VEZ = 20;
const TIPOS = { dica: 'Dica de leitura', devocional: 'Devocional', aviso: 'Aviso' };
let posts = null, equipe = false, temMais = false, dono = null;

async function busca(de = 0) {
  const c = await banco();
  const [lista, souEquipe] = await Promise.all([
    c.from('publicacoes').select('id,tipo,titulo,texto,fonte,imagens,criado_em').order('criado_em', { ascending: false }).order('id', { ascending: false }).range(de, de + POR_VEZ - 1),
    c.rpc('sou_da_equipe'),
  ]);
  if (lista.error) throw lista.error;
  // Sem as contagens, o Feed abre do mesmo jeito, só que sem o coração.
  const curtidas = lista.data.length ? await c.rpc('contar_curtidas', { p_ids: lista.data.map((x) => x.id) }) : {};
  if (curtidas.data) for (const x of lista.data) { const y = curtidas.data.find((k) => k.publicacao === x.id); x.curtidas = y?.total ?? 0; x.curti = x.curtiNoBanco = y?.minha ?? false; }
  equipe = souEquipe.data === true;
  dono = atual()?.id;
  temMais = lista.data.length === POR_VEZ;
  posts = de ? [...posts, ...lista.data.filter((x) => !posts.some((y) => y.id === x.id))] : lista.data;
  try { localStorage.setItem(COPIA, JSON.stringify(posts.slice(0, POR_VEZ).map(({ enviando, ...x }) => x))); } catch {}
}
export const carregarMais = () => busca(posts.length);

const paragrafos = (s) => esc(s).split(/\n\s*\n/).map((p) => `<p>${p.trim().replace(/\n/g, '<br>').replace(/https?:\/\/[^\s<]+[^\s<.,;:!?)]/g, (u) => `<a href="${u}" target="_blank" rel="noopener">${u}</a>`)}</p>`).join('');
const endereco = (f) => f.url ?? `${SUPABASE_URL}/storage/v1/object/public/feed/${encodeURIComponent(f.c)}`;
const relativo = new Intl.RelativeTimeFormat('pt-BR', { numeric: 'auto' });
function quando(iso) {
  const d = new Date(iso), min = Math.round((Date.now() - d) / 60000);
  if (min < 1) return 'agora';
  if (min < 60) return relativo.format(-min, 'minute');
  if (min < 1440) return relativo.format(-Math.floor(min / 60), 'hour');
  if (min < 10080) return relativo.format(-Math.floor(min / 1440), 'day');
  return d.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', ...(d.getFullYear() === new Date().getFullYear() ? {} : { year: 'numeric' }) });
}
// A moldura segue a primeira imagem, entre 3:4 e 1,91:1. Nada é cortado: o que não couber ganha fundo.
function galeria(x, primeiro) {
  const n = x.imagens.length, m = x.imagens[0], prop = Math.max(0.75, Math.min(1.91, m.l / m.a || 1));
  return `<div class="galeria"><div class="fotos" style="aspect-ratio:${prop.toFixed(4)}" ${n > 1 ? `tabindex="0" role="group" aria-label="${n} imagens, deslize para ver"` : ''}>
    ${x.imagens.map((f, i) => `<img src="${esc(endereco(f))}" width="${+f.l}" height="${+f.a}" alt="${esc([x.titulo || 'Imagem da publicação', n > 1 ? `${i + 1} de ${n}` : ''].filter(Boolean).join(', '))}" decoding="async" ${primeiro && !i ? '' : 'loading="lazy"'}>`).join('')}</div>
    ${n > 1 ? `<button class="passa antes" type="button" data-passa="-1" aria-label="Imagem anterior" hidden>${ic.antes}</button><button class="passa depois" type="button" data-passa="1" aria-label="Próxima imagem">${ic.depois}</button>
    <div class="pontos" aria-hidden="true">${x.imagens.map((_, i) => `<i ${i ? '' : 'class="aqui"'}></i>`).join('')}</div>` : ''}</div>`;
}
export function pintaGaleria(fotos) {
  const g = fotos.parentElement, i = Math.round(fotos.scrollLeft / fotos.clientWidth), n = fotos.children.length;
  if (n < 2) return;
  g.querySelectorAll('.pontos i').forEach((p, k) => p.classList.toggle('aqui', k === i));
  g.querySelector('.antes').hidden = i === 0; g.querySelector('.depois').hidden = i === n - 1;
}
const coracao = (x) => `<button class="curtir" type="button" data-curtir="${x.id}" aria-pressed="${x.curti}" aria-label="Curtir">${ic.coracao}</button><span>${x.curtidas ? `${x.curtidas.toLocaleString('pt-BR')} ${x.curtidas === 1 ? 'curtida' : 'curtidas'}` : 'Seja a primeira pessoa a curtir'}</span>`;
const post = (x, i) => {
  const foto = x.imagens?.length > 0, longo = x.texto.length > (foto ? 180 : 420) || x.texto.split('\n').length > (foto ? 4 : 9);
  return `<article class="post"><header><span class="perfil"><img src="img/icone-claro.png" alt="" width="26" height="26"></span>
    <p><b>pwj.esus</b><time datetime="${x.criado_em}">${quando(x.criado_em)}</time></p><span class="tipo ${x.tipo}">${x.tipo === 'dica' ? 'Dica' : TIPOS[x.tipo]}</span></header>
  ${foto ? galeria(x, i === 0) : x.titulo ? `<h2 class="cartaz ${x.tipo}">${esc(x.titulo)}</h2>` : ''}
  ${Number.isInteger(x.curtidas) ? `<div class="curtidas">${coracao(x)}</div>` : ''}
  ${x.texto || x.fonte || (foto && x.titulo) ? `<div class="legenda-post ${longo ? 'curta' : ''}">${foto && x.titulo ? `<h2>${esc(x.titulo)}</h2>` : ''}
    ${x.texto ? `<div class="corpo">${paragrafos(x.texto)}</div>` : ''}${longo ? '<button class="texto" type="button" data-ler-mais>Ler mais</button>' : ''}${x.fonte ? `<p class="fonte">${esc(x.fonte)}</p>` : ''}</div>` : ''}
  ${equipe ? `<div class="acoes"><a class="botao claro" href="#/feed/editar/${x.id}">Editar</a><button class="botao claro" type="button" data-excluir-post="${x.id}">Excluir</button></div>` : ''}</article>`;
};

/* Curtidas: a tela muda na hora; vários toques seguidos viram um envio de cada vez */
function pintaCurtida(x) {
  const el = document.querySelector(`[data-curtir="${x.id}"]`)?.parentElement;
  if (!el) return;
  const novo = document.createElement('template');
  novo.innerHTML = coracao(x);
  el.firstElementChild.setAttribute('aria-pressed', x.curti);
  el.lastElementChild.replaceWith(novo.content.lastElementChild);
}
const muda = (x, sim) => { if (x.curti === sim) return; x.curti = sim; x.curtidas += sim ? 1 : -1; pintaCurtida(x); };
export async function curtir(id, sim) {
  const x = posts?.find((y) => y.id === +id);
  if (!x || !Number.isInteger(x.curtidas)) return {};
  muda(x, sim ?? !x.curti);
  if (x.enviando) return {};
  x.enviando = true;
  try {
    while (x.curti !== x.curtiNoBanco) {
      const querer = x.curti, t = (await banco()).from('curtidas');
      const { error } = await (querer ? t.insert({ publicacao: x.id }) : t.delete().eq('publicacao', x.id));
      if (error && error.code !== '23505') throw error; // 23505: já estava curtida, por outro aparelho
      x.curtiNoBanco = querer;
    }
    return {};
  } catch (e) {
    muda(x, x.curtiNoBanco);
    return { erro: e.code === '23503' ? 'Esta publicação foi excluída.' : 'Sem conexão. A curtida não foi salva.' };
  } finally {
    x.enviando = false;
    try { localStorage.setItem(COPIA, JSON.stringify(posts.slice(0, POR_VEZ).map(({ enviando, ...x }) => x))); } catch {}
  }
}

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
  return `<section class="feed">
    <div class="topo-tela"><div><h1>Feed</h1><p class="apoio">Dicas para a leitura, trechos de devocionais e avisos da PWJ.</p></div>
      ${equipe ? `<a class="botao" href="#/feed/nova">Nova publicação</a>` : ''}</div>
    ${falha ? `<div class="recado">${lista.length ? 'Sem conexão. Mostrando o que já estava neste aparelho.' : 'O feed não carregou. Verifique a conexão e tente de novo.'} <button class="texto" type="button" data-recarregar>Tentar de novo</button></div>` : ''}
    ${lista.map(post).join('')}
    ${!lista.length && !falha ? `<div class="cartao"><h2>Nada publicado ainda</h2><p class="apoio">${equipe ? 'Que tal uma dica para começar bem a leitura?' : 'As primeiras dicas da equipe vão aparecer aqui.'}</p></div>` : ''}
    ${temMais && !falha ? '<button class="botao mais" type="button" data-mais-posts>Ver publicações anteriores</button>' : ''}
  </section>`;
}

/* Imagens do formulário: as novas têm { blob, url }, as já publicadas têm { c } */
const LIMITE = 10;
let fotos = [];
const miniaturas = () => fotos.map((f, i) => `<li><img src="${esc(endereco(f))}" alt="Imagem ${i + 1}">
  ${i ? `<button type="button" data-foto-antes="${i}" aria-label="Mover a imagem ${i + 1} para antes">${ic.antes}</button>` : ''}<button type="button" data-foto-tira="${i}" aria-label="Tirar a imagem ${i + 1}">${ic.fechar}</button></li>`).join('')
  + (fotos.length < LIMITE ? `<li><label class="escolher"><input type="file" accept="image/jpeg,image/png,image/webp" multiple data-fotos>${ic.imagem}<span>${fotos.length ? 'Mais' : 'Escolher'}</span></label></li>` : '');
const solta = (f) => f.url && URL.revokeObjectURL(f.url);

async function prepara(arquivo) {
  const img = await createImageBitmap(arquivo), escala = Math.min(1, 1080 / img.width, 1440 / img.height);
  const tela = document.createElement('canvas');
  tela.width = Math.max(1, Math.round(img.width * escala)); tela.height = Math.max(1, Math.round(img.height * escala));
  const g = tela.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, tela.width, tela.height); g.imageSmoothingQuality = 'high'; g.drawImage(img, 0, 0, tela.width, tela.height);
  img.close();
  const jpeg = (q) => new Promise((ok, erro) => tela.toBlob((b) => (b ? ok(b) : erro(new Error('jpeg'))), 'image/jpeg', q));
  let blob = await jpeg(0.82);
  if (blob.size > 400000) blob = await jpeg(0.68);
  return { blob, url: URL.createObjectURL(blob), l: tela.width, a: tela.height };
}
export async function juntaFotos(arquivos) {
  const cabem = [...arquivos].slice(0, LIMITE - fotos.length);
  let ruins = 0;
  for (const a of cabem) try { fotos.push(await prepara(a)); } catch { ruins++; }
  return { html: miniaturas(), erro: ruins ? 'Uma imagem não abriu. Use JPG, PNG ou WebP.' : cabem.length < arquivos.length ? `Cabem até ${LIMITE} imagens por publicação.` : null };
}
export function mexeFoto(i, tira) {
  if (tira) fotos.splice(i, 1).forEach(solta);
  else [fotos[i - 1], fotos[i]] = [fotos[i], fotos[i - 1]];
  return miniaturas();
}

function formulario(x) {
  fotos.forEach(solta); fotos = [...(x?.imagens ?? [])];
  return `<section class="cartao quadro larga"><div class="conta larga"><a class="voltar" href="#/feed">${ic.volta} Feed</a><h1>${x ? 'Editar publicação' : 'Nova publicação'}</h1>
  <form data-form="publicar" ${x ? `data-id="${x.id}"` : ''}>
    <fieldset class="tipos imagens"><legend>Imagens (opcional)</legend><ul class="miniaturas">${miniaturas()}</ul><small>Até ${LIMITE}. A primeira define o formato. Artes de Instagram, em pé ou quadradas, funcionam bem.</small></fieldset>
    <label class="campo"><span>Legenda</span><textarea name="texto" maxlength="8000" rows="7" aria-describedby="dica-texto">${esc(x?.texto ?? '')}</textarea><small id="dica-texto">Deixe uma linha em branco para separar parágrafos.</small></label>
    <label class="campo"><span>Título (opcional)</span><input name="titulo" maxlength="120" value="${esc(x?.titulo ?? '')}"><small>Sem imagem, o título vira um cartaz colorido.</small></label>
    <fieldset class="tipos"><legend>Tipo</legend>${Object.entries(TIPOS).map(([k, n]) => `<label><input type="radio" name="tipo" value="${k}" ${(x?.tipo ?? 'dica') === k ? 'checked' : ''}><span>${n}</span></label>`).join('')}</fieldset>
    <label class="campo"><span>Autor ou fonte (opcional)</span><input name="fonte" maxlength="160" value="${esc(x?.fonte ?? '')}"><small>Em trechos de devocionais, cite o livro e o autor.</small></label>
    <p class="erro" role="alert" hidden></p><button class="botao" type="submit">${x ? 'Salvar alterações' : 'Publicar para todos'}</button></form></div></section>`;
}

const traduz = (e) => (/fetch|network|load failed/i.test(e.message ?? '') ? 'Sem conexão. Verifique a internet e tente de novo.' : e.code === '42501' || /row-level security/i.test(e.message ?? '') ? 'Sua conta não tem permissão para publicar.' : 'Não foi possível salvar. Tente de novo.');
// Se a limpeza falhar, sobra só um arquivo sem uso; a publicação não é afetada.
const apaga = async (c, nomes) => { if (nomes.length) try { await c.storage.from('feed').remove(nomes); } catch {} };

export async function publicar(d, id) {
  const linha = { tipo: d.tipo, titulo: d.titulo.trim(), texto: d.texto.trim(), fonte: d.fonte.trim() || null };
  if (!linha.texto && !fotos.length) return { erro: 'Escolha uma imagem ou escreva um texto.' };
  const enviadas = [];
  let c;
  try {
    c = await banco();
    linha.imagens = [];
    for (const f of fotos) {
      let nome = f.c;
      if (!nome) {
        nome = `${crypto.randomUUID()}.jpg`;
        const { error } = await c.storage.from('feed').upload(nome, f.blob, { contentType: 'image/jpeg', cacheControl: '31536000' });
        if (error) throw error;
        enviadas.push(nome);
      }
      linha.imagens.push({ c: nome, l: f.l, a: f.a });
    }
    const t = c.from('publicacoes'), { error } = await (id ? t.update(linha).eq('id', id) : t.insert(linha));
    if (error) throw error;
  } catch (e) { if (c) await apaga(c, enviadas); return { erro: traduz(e) }; }
  const antigas = posts?.find((x) => x.id === +id)?.imagens ?? [];
  await apaga(c, antigas.map((f) => f.c).filter((n) => !linha.imagens.some((f) => f.c === n)));
  fotos.forEach(solta); fotos = [];
  return {};
}
export async function excluirPost(id) {
  try {
    const c = await banco(), { error } = await c.from('publicacoes').delete().eq('id', id);
    if (error) return { erro: traduz(error) };
    await apaga(c, (posts?.find((x) => x.id === +id)?.imagens ?? []).map((f) => f.c));
    return {};
  } catch (e) { return { erro: traduz(e) }; }
}
