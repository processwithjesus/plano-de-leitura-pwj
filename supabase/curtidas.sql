-- Curtidas no Feed. Rode depois do feed.sql.
-- No Supabase: SQL Editor > New query > cole tudo > Run. Pode rodar mais de uma vez.

create table if not exists public.curtidas (
  publicacao bigint not null references public.publicacoes (id) on delete cascade,
  usuario    uuid   not null default auth.uid() references auth.users (id) on delete cascade,
  criado_em  timestamptz not null default now(),
  primary key (publicacao, usuario)
);
create index if not exists curtidas_usuario on public.curtidas (usuario);

-- Cada pessoa só vê, cria e tira a própria curtida.
alter table public.curtidas enable row level security;
revoke all on public.curtidas from anon, authenticated;
grant select, delete on public.curtidas to authenticated;
grant insert (publicacao) on public.curtidas to authenticated;

drop policy if exists "ve a propria" on public.curtidas;
create policy "ve a propria" on public.curtidas for select to authenticated using (usuario = (select auth.uid()));
drop policy if exists "curte por si" on public.curtidas;
create policy "curte por si" on public.curtidas for insert to authenticated with check (usuario = (select auth.uid()));
drop policy if exists "descurte por si" on public.curtidas;
create policy "descurte por si" on public.curtidas for delete to authenticated using (usuario = (select auth.uid()));

-- Total de cada publicação, sem revelar quem curtiu.
create or replace function public.contar_curtidas(p_ids bigint[])
returns table (publicacao bigint, total bigint, minha boolean)
language sql stable security definer set search_path = '' as $$
  select c.publicacao, count(*), bool_or(c.usuario = (select auth.uid()))
  from public.curtidas c where c.publicacao = any (p_ids[1:100]) group by c.publicacao;
$$;
revoke all on function public.contar_curtidas(bigint[]) from public, anon;
grant execute on function public.contar_curtidas(bigint[]) to authenticated;
