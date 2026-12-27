// Lembrete diário por notificação, neste aparelho.
import { banco, atual, ativa } from './conta.js';

const GUARDADO = 'pwj.lembrete', ADIADO = 'pwj.lembrete.adiado';
const ler = () => { try { return JSON.parse(localStorage.getItem(GUARDADO)); } catch { return null; } };
const apoia = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const instalado = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const fuso = () => Intl.DateTimeFormat().resolvedOptions().timeZone;

export const hora = () => ler()?.hora ?? '07:00';
export function situacao() {
  if (ios && !instalado) return 'instalar';
  if (!apoia) return 'semapoio';
  if (Notification.permission === 'denied') return 'bloqueado';
  const g = ler();
  return g && g.conta === atual()?.id && Notification.permission === 'granted' ? 'ligado' : 'desligado';
}
export const convidar = () => { try { return ativa && !!atual() && !localStorage.getItem(ADIADO) && ['instalar', 'desligado'].includes(situacao()); } catch { return false; } };
export const adiar = () => { try { localStorage.setItem(ADIADO, '1'); } catch {} };

async function rpc(nome, dados) {
  const { data, error } = await (await banco()).rpc(nome, dados);
  if (error) throw error;
  return data;
}
const registro = () => Promise.race([navigator.serviceWorker.ready, new Promise((_, no) => setTimeout(() => no(new Error('sem service worker')), 10000))]);
async function assinar() {
  const r = await registro(), chave = await rpc('chave_push');
  if (!chave) throw Object.assign(new Error('sem chave'), { code: 'PREPARANDO' });
  const bytes = Uint8Array.from(atob(chave.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
  const op = { userVisibleOnly: true, applicationServerKey: bytes };
  try { return await r.pushManager.subscribe(op); } catch (e) {
    if (e.name !== 'InvalidStateError') throw e;
    await (await r.pushManager.getSubscription())?.unsubscribe(); // assinatura antiga, com outra chave
    return r.pushManager.subscribe(op);
  }
}
async function salvar(h) {
  const s = await assinar(), f = fuso();
  await rpc('salvar_lembrete', { p_endpoint: s.endpoint, p_hora: h, p_fuso: f });
  localStorage.setItem(GUARDADO, JSON.stringify({ hora: h, fuso: f, endpoint: s.endpoint, conta: atual().id }));
}
function traduz(e) {
  console.warn('Lembrete:', e);
  if (!navigator.onLine || /fetch|network|load failed/i.test(e.message ?? '')) return 'Sem conexão. Verifique a internet e tente de novo.';
  if (e.code === 'PREPARANDO' || e.code === 'PGRST202') return 'Os lembretes ainda estão sendo preparados. Tente mais tarde.';
  return 'Não foi possível ligar o lembrete neste aparelho.';
}
const tenta = async (f) => { try { await f(); return {}; } catch (e) { return { erro: traduz(e) }; } };

/** Precisa ser chamada direto do toque: o navegador só pergunta nessa hora. */
export async function ligar(h) {
  const p = await Notification.requestPermission();
  if (p !== 'granted') return { erro: p === 'denied' ? 'As notificações foram bloqueadas neste aparelho.' : 'O lembrete precisa da sua permissão para avisar.' };
  return tenta(() => salvar(h));
}
export const mudarHora = (h) => tenta(() => salvar(h));
export const testar = () => tenta(async () => { await conferir(); await rpc('testar_lembrete', { p_endpoint: ler().endpoint }); });
export async function desligar() {
  const g = ler();
  localStorage.removeItem(GUARDADO);
  if (!g) return;
  await Promise.allSettled([
    rpc('parar_lembrete', { p_endpoint: g.endpoint }),
    // Sem internet, cancelar a assinatura já basta para as notificações pararem
    registro().then((r) => r.pushManager.getSubscription()).then((s) => s?.unsubscribe()),
  ]);
}
/** O navegador pode trocar a assinatura, e a pessoa pode viajar de fuso: atualiza ao abrir o app. */
export async function conferir() {
  const g = ler();
  if (!g || situacao() !== 'ligado') return;
  const s = await (await registro()).pushManager.getSubscription();
  if (s?.endpoint !== g.endpoint || fuso() !== g.fuso) await salvar(g.hora);
}
