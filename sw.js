// Funciona sem internet: o app e a Bíblia inteira ficam guardados no aparelho.
// Ao mudar arquivos em data/, fonts/ ou img/, aumente FIXOS para baixar tudo de novo.
const APP = 'pwj-app-v15', FIXOS = 'pwj-fixos-v1';
const CASCA = ['./', 'css/app.css', 'js/app.js', 'js/dados.js', 'js/progresso.js', 'js/metas.js', 'js/cronometro.js', 'js/telas.js', 'js/frases.js', 'js/icones.js', 'js/tema.js', 'js/tutorial.js', 'js/config.js', 'js/conta.js', 'js/feed.js', 'js/marcacoes.js', 'js/versos.js', 'js/lembrete.js', 'js/telas-conta.js', 'js/vendor/supabase.js', 'manifest.webmanifest'];
const ESSENCIAIS = ['data/plano.json', 'fonts/d-din-400.woff2', 'fonts/d-din-700.woff2', 'fonts/d-din-400italic.woff2', 'img/logo-pwj-claro.png', 'img/favicon-64.png', 'img/app-192.png', 'img/icone-claro.png'];

self.addEventListener('install', (e) => e.waitUntil((async () => {
  await (await caches.open(APP)).addAll(CASCA.map((u) => new Request(u, { cache: 'reload' })));
  await (await caches.open(FIXOS)).addAll(ESSENCIAIS);
  self.skipWaiting();
})()));

self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('pwj-') && k !== APP && k !== FIXOS) await caches.delete(k);
  await self.clients.claim();
  // A Bíblia (4 MB) baixa em segundo plano; um livro que falhar é guardado quando for aberto.
  const c = await caches.open(FIXOS);
  const { livros } = await (await c.match('data/plano.json')).json();
  await Promise.allSettled(livros.map(async ({ id }) => { const u = `data/biblia/${id}.json`; if (!(await c.match(u))) await c.add(u); }));
})()));

self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const fixo = /\/(data|fonts|img)\//.test(u.pathname);
  e.respondWith((async () => {
    const c = await caches.open(fixo ? FIXOS : APP);
    const guardado = () => c.match(e.request, { ignoreSearch: true });
    if (fixo) { const g = await guardado(); if (g) return g; }
    const rede = fetch(e.request, fixo ? undefined : { cache: 'no-cache' }).then((r) => { if (r.ok && !u.search) c.put(e.request, r.clone()); return r; });
    if (fixo) return rede;
    // Código: rede primeiro, com até 3 s de espera antes de usar a cópia guardada.
    const espera = new Promise((ok) => setTimeout(async () => { const g = await guardado(); if (g) ok(g); }, 3000));
    try { return await Promise.race([rede, espera]); } catch { return (await guardado()) ?? (await c.match('./')) ?? Response.error(); }
  })());
});

const INCENTIVOS = [
  'Leia mesmo que não consiga ler tudo.',
  'Hoje é um bom dia para retomar a leitura.',
  'Cinco minutos já contam. Vamos?',
  'Comece por uma leitura. As outras podem vir depois.',
  'Um pouco da Palavra hoje vale mais do que esperar o dia ideal.',
  'Sua leitura está esperando por você.',
  'Não precisa estar em dia para abrir a Bíblia hoje.',
  'Separe um momento tranquilo e leia um trecho.',
  'O importante é continuar lendo, no seu ritmo.',
  'Que tal começar pela leitura mais curta de hoje?',
  'Ore, abra a Bíblia e leia o que conseguir.',
  'Dia corrido? Leia um versículo e volte mais tarde.',
  'Hoje todo mundo no plano lê este mesmo trecho.',
  'Leia com calma. Não é uma corrida.',
  'Um dia de cada vez. Vamos ao de hoje?',
];
/* Lembrete diário: a notificação chega vazia e o texto é montado aqui, com o plano guardado no aparelho */
async function lembrar() {
  let corpo = 'Abra o app para ver as leituras.', titulo = 'Sua leitura de hoje';
  try {
    const { livros, dias } = await ((await (await caches.open(FIXOS)).match('data/plano.json')) ?? (await fetch('data/plano.json'))).json();
    const d = new Date(), iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const dia = dias.find((x) => x.d === iso), nome = ([id, r]) => { const l = livros.find((x) => x.id === id); return l.v.length === 1 ? l.nome : `${l.nome} ${r}`; };
    if (dia) corpo = dia.l.map(nome).join(', ').replace(/, ([^,]*)$/, ' e $1');
    if (dia) corpo = `${INCENTIVOS[dias.indexOf(dia) % INCENTIVOS.length]}\n${corpo}`;
    else if (iso < dias[0].d) { titulo = 'Lembrete funcionando'; corpo = 'O plano começa em 4 de janeiro. Você vai receber as leituras do dia por aqui.'; }
    else { titulo = 'Plano de Leitura PWJ'; corpo = 'O plano de 2027 terminou.'; }
  } catch {}
  await self.registration.showNotification(titulo, { body: corpo, icon: 'img/app-192.png', badge: 'img/icone-claro.png', tag: 'leitura', lang: 'pt-BR' });
}
self.addEventListener('push', (e) => e.waitUntil(lembrar()));
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil((async () => {
    const url = new URL('./#/hoje', self.registration.scope).href;
    const aberta = (await self.clients.matchAll({ type: 'window', includeUncontrolled: true })).find((c) => c.url.startsWith(self.registration.scope));
    if (!aberta) return self.clients.openWindow(url);
    await aberta.focus();
    return aberta.navigate(url).catch(() => {});
  })());
});
