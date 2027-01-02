// Login e sincronização com o Supabase.
import { SUPABASE_URL, SUPABASE_CHAVE } from './config.js';
import * as p from './progresso.js';
import * as mk from './marcacoes.js';
import * as metas from './metas.js';

export const ativa = !!(SUPABASE_URL && SUPABASE_CHAVE);
const SESSAO = 'pwj.sessao', CONTA = 'pwj.conta';
const site = location.origin + location.pathname;

// Volta de um link de e-mail: #access_token=...&type=recovery ou #error_code=...
const volta = new URLSearchParams(location.hash.slice(1));
export const voltaDeEmail = ativa && (volta.has('access_token') || volta.has('error_code') || volta.has('error'));

let conta = null; // { id, email }
try { conta = ativa ? JSON.parse(localStorage.getItem(CONTA)) : null; } catch {}
let expirada = false, saindo = false, situacao = 'sincronizado';
const ouvintes = new Set();
const avisa = () => ouvintes.forEach((f) => f());
export const aoMudarConta = (f) => ouvintes.add(f);
const faltam = () => p.pendentes().length + mk.pendentes().length + metas.pendentes().length;
export const atual = () => conta && { ...conta, expirada, situacao, pendentes: faltam() };

/* Cliente: só é carregado quando alguém entra ou já está em uma conta */
let cliente;
function sb() {
  return (cliente ??= new Promise((ok, erro) => {
    const s = document.createElement('script');
    s.src = 'js/vendor/supabase.js';
    s.onload = () => {
      const c = window.supabase.createClient(SUPABASE_URL, SUPABASE_CHAVE, { auth: { storageKey: SESSAO, flowType: 'implicit' } });
      c.auth.onAuthStateChange((evento, sessao) => setTimeout(() => mudouSessao(evento, sessao)));
      ok(c);
    };
    s.onerror = () => { cliente = null; s.remove(); erro(new TypeError('Failed to fetch')); };
    document.head.append(s);
  }));
}
export const banco = sb;
function mudouSessao(evento, sessao) {
  if (sessao) assume(sessao.user);
  else if (conta && !saindo && !localStorage.getItem(SESSAO) && !expirada) { expirada = true; avisa(); }
}
function assume(u) {
  const nova = conta?.id !== u.id;
  if (!nova && conta.email === u.email && !expirada) return;
  conta = { id: u.id, email: u.email };
  expirada = false;
  localStorage.setItem(CONTA, JSON.stringify(conta));
  if (nova) { p.usarConta(u.id); mk.usarConta(u.id); }
  navigator.storage?.persist?.().catch(() => {}); // pede ao navegador para não limpar o login e as marcações
  avisa();
  sincronizar();
}

/** Prepara a conta ao abrir o app. Devolve a rota e o aviso quando a pessoa chega por um link de e-mail. */
export async function iniciar() {
  if (!ativa || (!conta && !voltaDeEmail)) return null;
  try {
    const { data } = await (await sb()).auth.getSession();
    if (data.session) assume(data.session.user);
    if (voltaDeEmail) {
      if (!data.session || volta.has('error') || volta.has('error_code')) return { rota: '#/conta/vencido' };
      return volta.get('type') === 'recovery' ? { rota: '#/conta/nova-senha' } : { rota: '#/hoje', aviso: 'E-mail confirmado. Sua conta está pronta.' };
    }
    sincronizar();
  } catch (e) {
    console.warn('Conta:', e);
    if (voltaDeEmail) return { rota: '#/conta/entrar', aviso: 'Não foi possível abrir o link. Verifique a conexão e tente de novo.' };
  }
  return null;
}

/* Ações da conta: devolvem uma mensagem de erro, ou null se deu certo */
const MENSAGENS = {
  otp_expired: 'O link venceu ou já foi usado.',
  invalid_credentials: 'E-mail ou senha não conferem.',
  email_not_confirmed: 'Falta confirmar o e-mail. Procure a mensagem que enviamos, inclusive no spam.',
  user_already_exists: 'Já existe uma conta com este e-mail. Entre com sua senha.',
  email_exists: 'Já existe uma conta com este e-mail. Entre com sua senha.',
  weak_password: 'Essa senha é fácil de adivinhar. Use uma mais longa, com letras e números.',
  same_password: 'Escolha uma senha diferente da atual.',
  over_email_send_rate_limit: 'O app chegou ao limite de e-mails por hora. Tente de novo em uma hora.',
  over_request_rate_limit: 'Muitas tentativas seguidas. Espere alguns minutos e tente de novo.',
  email_address_invalid: 'Este e-mail não parece válido. Confira se digitou certo.',
  email_address_not_authorized: 'O envio de e-mails ainda não foi configurado. Fale com a equipe PWJ.',
  signup_disabled: 'O cadastro está fechado no momento.',
  session_not_found: 'Sua sessão terminou. Entre de novo.',
  session_expired: 'Sua sessão terminou. Entre de novo.',
};
function traduz(e) {
  if (!navigator.onLine || e.name === 'AuthRetryableFetchError' || /failed to fetch|networkerror|load failed/i.test(e.message)) return 'Sem conexão com o servidor. Verifique a internet e tente de novo.';
  console.warn('Conta:', e);
  // Intervalo entre dois e-mails para a mesma pessoa: "...only request this after 42 seconds."
  const s = e.message?.match(/after (\d+) seconds?/)?.[1];
  if (s) return `Já enviamos um e-mail há pouco. Procure no spam ou peça outro em ${s} ${s === '1' ? 'segundo' : 'segundos'}.`;
  return MENSAGENS[e.code] ?? 'Algo deu errado. Tente de novo em alguns minutos.';
}
async function tenta(f) {
  try { const { data, error } = await f(await sb()); return error ? { erro: traduz(error), codigo: error.code } : { data }; } catch (e) { return { erro: traduz(e) }; }
}
export async function entrar(email, senha) {
  const r = await tenta((c) => c.auth.signInWithPassword({ email, password: senha }));
  if (r.data) assume(r.data.user);
  return r;
}
export async function criar(email, senha) {
  const r = await tenta((c) => c.auth.signUp({ email, password: senha, options: { emailRedirectTo: site } }));
  if (r.erro) return r;
  if (r.data.session) { assume(r.data.user); return { entrou: true }; }
  return { confirmar: true }; // com a confirmação ligada, o Supabase não revela se o e-mail já existia
}
// O link do e-mail só vale depois do toque no botão do app: assim, quem verifica links automaticamente não gasta a confirmação.
export async function confirmar(token_hash, type) {
  const r = await tenta((c) => c.auth.verifyOtp({ token_hash, type }));
  if (r.data) assume(r.data.user);
  return r;
}
export const reenviar = (email) => tenta((c) => c.auth.resend({ type: 'signup', email, options: { emailRedirectTo: site } }).then((r) => ({ ...r, data: true })));
export const pedirSenha = (email) => tenta((c) => c.auth.resetPasswordForEmail(email, { redirectTo: site }).then((r) => ({ ...r, data: true })));
export const trocarSenha = (senha) => tenta((c) => c.auth.updateUser({ password: senha }));

export async function sair() {
  await sincronizar();
  saindo = true;
  const apagar = faltam() === 0;
  try { await (await sb()).auth.signOut({ scope: 'local' }); } catch {}
  esquece(apagar);
}
export async function excluir() {
  const r = await tenta((c) => c.rpc('excluir_conta').then((x) => ({ ...x, data: true })));
  if (r.erro) return r;
  saindo = true;
  try { await (await sb()).auth.signOut({ scope: 'local' }); } catch {}
  esquece(true);
  return r;
}
function esquece(apagar) {
  localStorage.removeItem(SESSAO); localStorage.removeItem(CONTA); localStorage.removeItem('pwj.feed');
  conta = null; expirada = false; saindo = false;
  if (apagar) metas.apagar();
  p.sairDaConta({ apagar }); mk.sairDaConta({ apagar });
  avisa();
}

/* Sincronização: envia o que mudou aqui, depois busca o que mudou nos outros aparelhos */
let rodando = null, denovo = false;
export function sincronizar() {
  if (!conta || expirada) return Promise.resolve();
  if (rodando) { denovo = true; return rodando; }
  rodando = ciclo().finally(() => { rodando = null; if (denovo) { denovo = false; return sincronizar(); } });
  return rodando;
}
const TABELAS = [
  { nome: 'progresso', loja: p, chave: ['dia', 'leitura'], colunas: 'lida_em', linha: (m) => ({ dia: m.dia, leitura: m.leitura, lida_em: m.lida ? new Date(m.lida).toISOString() : null }) },
  { nome: 'marcacoes', loja: mk, chave: ['livro', 'capitulo', 'versiculo', 'tipo'], colunas: 'valor', linha: (m) => ({ livro: m.livro, capitulo: m.capitulo, versiculo: m.versiculo, tipo: m.tipo, valor: m.valor }) },
  { nome: 'metas', loja: metas, chave: ['chave'], colunas: 'valor', linha: (m) => ({ chave: m.k, valor: m.valor }) },
];
/** Devolve false se a pessoa trocou de conta no meio do caminho. */
async function sincronizaTabela(c, { nome, loja, chave, colunas, linha }, id, ainda) {
  const fila = loja.pendentes();
  for (let i = 0; i < fila.length; i += 500) {
    const lote = fila.slice(i, i + 500);
    const { error } = await c.from(nome).upsert(lote.map((m) => ({ usuario: id, ...linha(m), alterado_em: new Date(m.alterado).toISOString() })), { onConflict: ['usuario', ...chave].join() });
    if (error) throw error;
    if (!ainda()) return false;
    loja.enviadas(lote);
  }
  // Volta 10 s no tempo para não perder um envio que terminou junto com a última busca
  const desde = loja.cursor() && new Date(Date.parse(loja.cursor()) - 10000).toISOString();
  const recebidas = [];
  for (let de = 0; ; de += 1000) {
    let q = c.from(nome).select([...chave, colunas, 'alterado_em', 'sincronizado_em'].join()).range(de, de + 999);
    for (const k of chave) q = q.order(k);
    if (desde) q = q.gte('sincronizado_em', desde);
    const { data, error } = await q;
    if (error) throw error;
    recebidas.push(...data);
    if (data.length < 1000) break;
  }
  if (!ainda()) return false;
  loja.receber(recebidas);
  return true;
}
async function ciclo() {
  const id = conta.id, ainda = () => conta?.id === id;
  const marca = (s) => { if (ainda() && situacao !== s) { situacao = s; avisa(); } };
  marca('sincronizando');
  try {
    const c = await sb();
    const { data: { session } } = await c.auth.getSession();
    if (!session) throw new TypeError('Failed to fetch'); // sem internet para renovar a sessão, ou sessão encerrada
    for (const t of TABELAS) {
      try { if (!(await sincronizaTabela(c, t, id, ainda))) return; } catch (e) {
        // Tabela ainda não criada no banco: o progresso continua sincronizando
        if (t.loja !== p && ['PGRST205', '42P01'].includes(e.code)) console.warn(`Falta rodar supabase/${t.nome}.sql`); else throw e;
      }
    }
    marca('sincronizado');
  } catch (e) {
    const rede = !navigator.onLine || /fetch|network|load failed/i.test(e.message ?? '');
    if (!rede) console.error('Sincronização:', e);
    marca(rede ? 'semconexao' : 'erro');
  }
}
if (ativa) {
  let espera;
  for (const loja of [p, mk, metas]) loja.aoMudar(() => { if (conta && loja.pendentes().length) { clearTimeout(espera); espera = setTimeout(sincronizar, 800); } });
  addEventListener('online', sincronizar);
  document.addEventListener('visibilitychange', () => { if (conta && (!document.hidden || faltam())) sincronizar(); });
  // Entrou ou saiu em outra aba
  addEventListener('storage', (e) => {
    if (e.key !== CONTA) return;
    const nova = e.newValue && JSON.parse(e.newValue);
    if (nova?.id !== conta?.id) location.reload();
  });
}
