-- Meta de leitura e minutos lidos do Plano de Leitura PWJ. Rode depois do banco.sql.
-- No Supabase: SQL Editor > New query > cole tudo > Run. Pode rodar mais de uma vez.

create table if not exists public.metas (
  usuario         uuid        not null default auth.uid() references auth.users (id) on delete cascade,
  chave           text        not null,  -- 'meta', 'convite' ou um dia, como '2027-01-12'
  valor           jsonb       not null,  -- a meta escolhida, o dia do "Agora não" ou os segundos lidos no dia
  alterado_em     timestamptz not null default now(),
  sincronizado_em timestamptz not null default now(),
  primary key (usuario, chave),
  constraint meta_valida check (case
    when chave = 'meta' then jsonb_typeof(valor) = 'object' and char_length(valor::text) <= 1000
    when chave = 'convite' then jsonb_typeof(valor) = 'string' and char_length(valor::text) <= 20
    when chave ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' then valor::text ~ '^[0-9]{1,5}$'
    else false end)
);
create index if not exists metas_sincronia on public.metas (usuario, sincronizado_em);

-- Cada pessoa só enxerga e altera a própria meta.
alter table public.metas enable row level security;
revoke all on public.metas from anon, authenticated;
grant select, insert, update on public.metas to authenticated;

drop policy if exists "ver a propria" on public.metas;
create policy "ver a propria" on public.metas for select to authenticated
  using (usuario = (select auth.uid()));
drop policy if exists "criar a propria" on public.metas;
create policy "criar a propria" on public.metas for insert to authenticated
  with check (usuario = (select auth.uid()));
drop policy if exists "alterar a propria" on public.metas;
create policy "alterar a propria" on public.metas for update to authenticated
  using (usuario = (select auth.uid())) with check (usuario = (select auth.uid()));

-- Na meta vale a mudança mais recente; nos minutos do dia, o maior valor entre os aparelhos.
create or replace function public.meta_mais_recente() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.alterado_em := least(new.alterado_em, now());
  if tg_op = 'UPDATE' then
    if new.chave in ('meta', 'convite') then
      if new.alterado_em < old.alterado_em then new := old; end if;
    elsif new.valor::text ~ '^[0-9]{1,5}$' and old.valor::text::int > new.valor::text::int then
      new.valor := old.valor;
    end if;
  end if;
  new.sincronizado_em := clock_timestamp();
  return new;
end $$;
drop trigger if exists meta_mais_recente on public.metas;
create trigger meta_mais_recente before insert or update on public.metas
  for each row execute function public.meta_mais_recente();

-- Avisa a API que há uma tabela nova e mostra a confirmação.
notify pgrst, 'reload schema';
select case when to_regclass('public.metas') is not null then 'TABELA DA META CRIADA' else 'NÃO CRIOU' end as resultado;
