// Funciona sem internet: o app e a Bíblia inteira ficam guardados no aparelho.
// Ao mudar arquivos em data/, fonts/ ou img/, aumente FIXOS para baixar tudo de novo.
const APP = 'pwj-app-v6', FIXOS = 'pwj-fixos-v1';
const CASCA = ['./', 'css/app.css', 'js/app.js', 'js/dados.js', 'js/progresso.js', 'js/telas.js', 'js/icones.js', 'js/config.js', 'js/conta.js', 'js/feed.js', 'js/marcacoes.js', 'js/versos.js', 'js/telas-conta.js', 'js/vendor/supabase.js', 'manifest.webmanifest'];
const ESSENCIAIS = ['data/plano.json', 'fonts/d-din-400.woff2', 'fonts/d-din-700.woff2', 'fonts/d-din-400italic.woff2', 'img/logo-pwj-claro.png', 'img/favicon-64.png', 'img/app-192.png'];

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
