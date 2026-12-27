-- Banco do Plano de Leitura PWJ.
-- No Supabase: SQL Editor > New query > cole tudo > Run. Pode rodar mais de uma vez.

create table if not exists public.progresso (
  usuario         uuid        not null default auth.uid() references auth.users (id) on delete cascade,
  dia             date        not null check (dia between '2027-01-04' and '2027-12-31'),
  leitura         smallint    not null check (leitura between 0 and 2),
  lida_em         timestamptz,                         -- vazio = desmarcada
  alterado_em     timestamptz not null default now(),  -- quando a pessoa tocou no check
  sincronizado_em timestamptz not null default now(),  -- quando chegou aqui
  primary key (usuario, dia, leitura)
);
create index if not exists progresso_sincronia on public.progresso (usuario, sincronizado_em);

-- Cada pessoa só enxerga e altera o próprio progresso.
alter table public.progresso enable row level security;
revoke all on public.progresso from anon, authenticated;
grant select, insert, update on public.progresso to authenticated;

drop policy if exists "ver o proprio" on public.progresso;
create policy "ver o proprio" on public.progresso for select to authenticated
  using (usuario = (select auth.uid()));
drop policy if exists "criar o proprio" on public.progresso;
create policy "criar o proprio" on public.progresso for insert to authenticated
  with check (usuario = (select auth.uid()));
drop policy if exists "alterar o proprio" on public.progresso;
create policy "alterar o proprio" on public.progresso for update to authenticated
  using (usuario = (select auth.uid())) with check (usuario = (select auth.uid()));

-- Vale a mudança mais recente, mesmo que um celular sem internet envie a dele depois.
create or replace function public.progresso_mais_recente() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.alterado_em := least(new.alterado_em, now()); -- relógio adiantado não ganha dos outros
  if tg_op = 'UPDATE' and new.alterado_em < old.alterado_em then
    new := old;
  end if;
  new.sincronizado_em := clock_timestamp();
  return new;
end $$;
drop trigger if exists progresso_mais_recente on public.progresso;
create trigger progresso_mais_recente before insert or update on public.progresso
  for each row execute function public.progresso_mais_recente();

-- A própria pessoa pode apagar a conta; o progresso vai junto.
create or replace function public.excluir_conta() returns void
language sql security definer set search_path = '' as $$
  delete from auth.users where id = (select auth.uid());
$$;
revoke all on function public.excluir_conta() from public, anon;
grant execute on function public.excluir_conta() to authenticated;
