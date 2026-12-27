-- Feed do Plano de Leitura PWJ. Rode depois do banco.sql.
-- No Supabase: SQL Editor > New query > cole tudo > Run. Pode rodar mais de uma vez.

-- Quem pode publicar. Só dá para mudar esta lista aqui no painel do Supabase.
create table if not exists public.equipe (
  usuario uuid primary key references auth.users (id) on delete cascade
);
alter table public.equipe enable row level security;
revoke all on public.equipe from anon, authenticated;

create or replace function public.sou_da_equipe() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.equipe where usuario = (select auth.uid()));
$$;
revoke all on function public.sou_da_equipe() from public, anon;
grant execute on function public.sou_da_equipe() to authenticated;

create table if not exists public.publicacoes (
  id        bigint generated always as identity primary key,
  tipo      text not null check (tipo in ('dica', 'devocional', 'aviso')),
  titulo    text not null check (char_length(titulo) between 1 and 120),
  texto     text not null check (char_length(texto) between 1 and 8000),
  fonte     text check (char_length(fonte) <= 160),
  criado_em timestamptz not null default now()
);
create index if not exists publicacoes_recentes on public.publicacoes (criado_em desc);

-- Quem tem conta lê; só a equipe publica, edita e exclui.
alter table public.publicacoes enable row level security;
revoke all on public.publicacoes from anon, authenticated;
grant select, delete on public.publicacoes to authenticated;
grant insert (tipo, titulo, texto, fonte), update (tipo, titulo, texto, fonte) on public.publicacoes to authenticated;

drop policy if exists "todos leem" on public.publicacoes;
create policy "todos leem" on public.publicacoes for select to authenticated using (true);
drop policy if exists "equipe publica" on public.publicacoes;
create policy "equipe publica" on public.publicacoes for insert to authenticated with check ((select public.sou_da_equipe()));
drop policy if exists "equipe edita" on public.publicacoes;
create policy "equipe edita" on public.publicacoes for update to authenticated
  using ((select public.sou_da_equipe())) with check ((select public.sou_da_equipe()));
drop policy if exists "equipe exclui" on public.publicacoes;
create policy "equipe exclui" on public.publicacoes for delete to authenticated using ((select public.sou_da_equipe()));
