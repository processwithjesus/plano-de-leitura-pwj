-- Marca-texto e reflexões do Plano de Leitura PWJ. Rode depois do banco.sql.
-- No Supabase: SQL Editor > New query > cole tudo > Run. Pode rodar mais de uma vez.

create table if not exists public.marcacoes (
  usuario         uuid        not null default auth.uid() references auth.users (id) on delete cascade,
  livro           text        not null check (livro ~ '^[a-z0-9]{2,3}$'),
  capitulo        smallint    not null check (capitulo between 1 and 150),
  versiculo       smallint    not null check (versiculo between 1 and 176),
  tipo            text        not null,
  valor           text,                                -- vazio = apagada
  alterado_em     timestamptz not null default now(),
  sincronizado_em timestamptz not null default now(),
  primary key (usuario, livro, capitulo, versiculo, tipo),
  constraint marcacao_valida check (
    (tipo = 'cor' and (valor is null or valor in ('amarelo', 'verde', 'azul', 'rosa', 'laranja')))
    or (tipo = 'nota' and (valor is null or char_length(valor) between 1 and 4000)))
);
create index if not exists marcacoes_sincronia on public.marcacoes (usuario, sincronizado_em);

-- Cada pessoa só enxerga e altera as próprias marcações.
alter table public.marcacoes enable row level security;
revoke all on public.marcacoes from anon, authenticated;
grant select, insert, update on public.marcacoes to authenticated;

drop policy if exists "ver as proprias" on public.marcacoes;
create policy "ver as proprias" on public.marcacoes for select to authenticated
  using (usuario = (select auth.uid()));
drop policy if exists "criar as proprias" on public.marcacoes;
create policy "criar as proprias" on public.marcacoes for insert to authenticated
  with check (usuario = (select auth.uid()));
drop policy if exists "alterar as proprias" on public.marcacoes;
create policy "alterar as proprias" on public.marcacoes for update to authenticated
  using (usuario = (select auth.uid())) with check (usuario = (select auth.uid()));

-- Mesma regra do progresso: vale a mudança mais recente.
drop trigger if exists marcacao_mais_recente on public.marcacoes;
create trigger marcacao_mais_recente before insert or update on public.marcacoes
  for each row execute function public.progresso_mais_recente();
