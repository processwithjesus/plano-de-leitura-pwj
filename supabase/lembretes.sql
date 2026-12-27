-- Lembrete diário do Plano de Leitura PWJ. Rode depois do banco.sql e de publicar a função "lembretes".
-- No Supabase: SQL Editor > New query > cole tudo > Run. Pode rodar mais de uma vez.

create table if not exists public.lembretes (
  endpoint  text primary key check (char_length(endpoint) <= 1000 and endpoint ~ '^https://(fcm\.googleapis\.com|([a-z0-9-]+\.)*push\.apple\.com|([a-z0-9-]+\.)*push\.services\.mozilla\.com|([a-z0-9-]+\.)*notify\.windows\.com)/'),
  usuario   uuid not null references auth.users (id) on delete cascade,
  hora      time not null,
  fuso      text not null,
  ultimo    date,                             -- último dia em que o lembrete saiu
  testar    boolean not null default false,
  criado_em timestamptz not null default now()
);
create index if not exists lembretes_usuario on public.lembretes (usuario);
-- Chaves que identificam o app nos serviços de notificação. A função cria na primeira vez.
create table if not exists public.lembretes_chaves (
  id boolean primary key default true check (id),
  publica text not null,
  privada jsonb not null
);
alter table public.lembretes enable row level security;
alter table public.lembretes_chaves enable row level security;
revoke all on public.lembretes, public.lembretes_chaves from anon, authenticated;
grant select, insert on public.lembretes_chaves to service_role;

/* O que o app pode fazer, sempre em nome de quem está logado */
create or replace function public.chave_push() returns text
language sql stable security definer set search_path = '' as $$ select publica from public.lembretes_chaves $$;

create or replace function public.salvar_lembrete(p_endpoint text, p_hora time, p_fuso text) returns void
language plpgsql security definer set search_path = '' as $$
declare eu uuid := auth.uid(); aqui timestamp;
begin
  if eu is null then raise exception 'sem login' using errcode = '42501'; end if;
  if not exists (select 1 from pg_catalog.pg_timezone_names where name = p_fuso) then p_fuso := 'America/Sao_Paulo'; end if;
  aqui := now() at time zone p_fuso;
  delete from public.lembretes where endpoint = p_endpoint and usuario <> eu; -- o aparelho trocou de conta
  insert into public.lembretes (endpoint, usuario, hora, fuso, ultimo)
  values (p_endpoint, eu, p_hora, p_fuso, case when aqui::time >= p_hora then aqui::date end) -- horário já passou: começa amanhã
  on conflict (endpoint) do update set hora = excluded.hora, fuso = excluded.fuso, ultimo = excluded.ultimo;
  -- No máximo 10 aparelhos por pessoa
  delete from public.lembretes where usuario = eu and endpoint <> p_endpoint and endpoint not in
    (select l.endpoint from public.lembretes l where l.usuario = eu and l.endpoint <> p_endpoint order by l.criado_em desc limit 9);
end $$;

create or replace function public.testar_lembrete(p_endpoint text) returns void
language sql security definer set search_path = '' as $$
  update public.lembretes set testar = true where endpoint = p_endpoint and usuario = (select auth.uid()) $$;

create or replace function public.parar_lembrete(p_endpoint text) returns void
language sql security definer set search_path = '' as $$
  delete from public.lembretes where endpoint = p_endpoint and usuario = (select auth.uid()) $$;

/* O que só o servidor pode fazer */
create or replace function public.lembrete_devido(l public.lembretes) returns boolean
language sql stable set search_path = '' as $$
  select l.testar or (
    a.aqui::date between date '2027-01-04' and date '2027-12-31'
    and a.aqui >= a.aqui::date + l.hora and a.aqui < a.aqui::date + l.hora + interval '2 hours'
    and l.ultimo is distinct from a.aqui::date
    and (select count(*) from public.progresso p where p.usuario = l.usuario and p.dia = a.aqui::date and p.lida_em is not null) < 3)
  from (select now() at time zone l.fuso as aqui) a $$;

-- Separa até 300 lembretes por vez e já anota o envio, para ninguém receber duas vezes.
create or replace function public.lembretes_a_enviar() returns setof text
language sql security definer set search_path = '' as $$
  update public.lembretes l
  set ultimo = case when l.testar then l.ultimo else (now() at time zone l.fuso)::date end, testar = false
  where l.endpoint in (select d.endpoint from public.lembretes d where public.lembrete_devido(d) limit 300 for update skip locked)
  returning l.endpoint $$;

create or replace function public.lembretes_resultado(p_mortos text[], p_falhas text[]) returns void
language sql security definer set search_path = '' as $$
  delete from public.lembretes where endpoint = any (p_mortos);
  update public.lembretes set ultimo = null where endpoint = any (p_falhas); -- tenta de novo dentro das 2 horas
$$;

revoke all on function public.chave_push(), public.salvar_lembrete(text, time, text), public.testar_lembrete(text), public.parar_lembrete(text),
  public.lembrete_devido(public.lembretes), public.lembretes_a_enviar(), public.lembretes_resultado(text[], text[]) from public, anon, authenticated;
grant execute on function public.chave_push(), public.salvar_lembrete(text, time, text), public.testar_lembrete(text), public.parar_lembrete(text) to authenticated;
grant execute on function public.lembretes_a_enviar(), public.lembretes_resultado(text[], text[]) to service_role;

/* Relógio: a cada minuto, só chama a função se houver lembrete para enviar */
create extension if not exists pg_cron with schema pg_catalog;
create extension if not exists pg_net with schema extensions;
select cron.schedule('lembretes-pwj', '* * * * *', $$
  select net.http_post(url := 'https://hbnlavtexyyloogitxuw.supabase.co/functions/v1/lembretes', body := '{}'::jsonb,
    headers := '{"content-type": "application/json", "apikey": "sb_publishable_MeKuCzfdFTab0DDSG07peg_T-CmGUWc"}'::jsonb) -- chave pública, a mesma do js/config.js
  where not exists (select 1 from public.lembretes_chaves)
     or exists (select 1 from public.lembretes l where public.lembrete_devido(l)) $$);
select cron.schedule('lembretes-pwj-limpeza', '17 6 * * *', $$ delete from cron.job_run_details where end_time < now() - interval '2 days' $$);
