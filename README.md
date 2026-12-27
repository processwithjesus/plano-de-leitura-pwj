# Plano de Leitura 2027 · PWJ

App web instalável (PWA) para ler a Bíblia inteira em 2027, com checks diários, progresso e a Bíblia Livre integrada, inclusive sem internet. É HTML, CSS e JavaScript puros, sem etapa de build.

## Rodar no computador

No Mac, dê dois cliques em `abrir-no-mac.command`. Em outros sistemas: `python3 -m http.server 8027` e abra `http://localhost:8027`. Para simular outra data: `?hoje=2027-03-10`.

## Contas (Supabase)

Com `js/config.js` vazio, o app funciona sem login. Para ligar as contas:

1. No projeto do Supabase, rode `supabase/banco.sql`, `supabase/feed.sql`, `supabase/feed-imagens.sql`, `supabase/curtidas.sql` e `supabase/marcacoes.sql`, nesta ordem, no SQL Editor. Para liberar quem publica no Feed, use `supabase/adicionar-na-equipe.sql`.
   Para o lembrete diário, publique a função `supabase/functions/lembretes/index.ts` em Edge Functions com o nome `lembretes` e depois rode `supabase/lembretes.sql`.
2. Em Authentication > URL Configuration, ponha o endereço do site em **Site URL** e em **Redirect URLs**.
3. Copie a URL do projeto e a chave **publishable** (Settings > API Keys) para `js/config.js`. A chave **secret** nunca entra neste repositório.
4. Configure um SMTP próprio em Authentication. O e-mail embutido só envia para a equipe do projeto.

Ao publicar mudanças em `data/`, `fonts/` ou `img/`, aumente a versão de `FIXOS` em `sw.js`.

## Créditos

- Texto bíblico: Bíblia Livre (BLIVRE), Copyright © Diego Santos, Mario Sérgio e Marco Teles, http://sites.google.com/site/biblialivre/, fevereiro de 2018. [CC BY 3.0 BR](https://creativecommons.org/licenses/by/3.0/br/). Convertido de formato, com espaços corrigidos depois da pontuação.
- Plano baseado no Plano de Leitura Bíblica 2027 da Zion Church, com datas de 4 a 16 de janeiro adaptadas pelo PWJ.
- Fonte D-DIN, SIL Open Font License (`fonts/OFL.txt`). Cliente Supabase, licença MIT.
- As logos são da PWJ (Process With Jesus).
