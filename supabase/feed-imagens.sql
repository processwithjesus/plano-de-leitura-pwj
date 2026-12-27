-- Imagens no Feed. Rode depois do feed.sql.
-- No Supabase: SQL Editor > New query > cole tudo > Run. Pode rodar mais de uma vez.

-- Cada publicação guarda até 10 imagens: [{"c": "arquivo.jpg", "l": largura, "a": altura}]
alter table public.publicacoes add column if not exists imagens jsonb not null default '[]'::jsonb;
alter table public.publicacoes drop constraint if exists publicacoes_imagens_check;
alter table public.publicacoes add constraint publicacoes_imagens_check
  check (case when jsonb_typeof(imagens) = 'array' then jsonb_array_length(imagens) <= 10 else false end);

-- Com imagem, título e legenda são opcionais. Sem imagem, o texto continua obrigatório.
alter table public.publicacoes drop constraint if exists publicacoes_titulo_check;
alter table public.publicacoes add constraint publicacoes_titulo_check check (char_length(titulo) <= 120);
alter table public.publicacoes drop constraint if exists publicacoes_texto_check;
alter table public.publicacoes add constraint publicacoes_texto_check
  check (char_length(texto) <= 8000 and (char_length(texto) > 0 or imagens <> '[]'::jsonb));

grant insert (imagens), update (imagens) on public.publicacoes to authenticated;

-- Pasta das imagens: só JPEG, até 2 MB. Quem tem o endereço de uma imagem consegue abrir.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('feed', 'feed', true, 2097152, array['image/jpeg'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- Só a equipe envia, lista e apaga.
drop policy if exists "feed: equipe envia" on storage.objects;
create policy "feed: equipe envia" on storage.objects for insert to authenticated
  with check (bucket_id = 'feed' and (select public.sou_da_equipe()));
drop policy if exists "feed: equipe lista" on storage.objects;
create policy "feed: equipe lista" on storage.objects for select to authenticated
  using (bucket_id = 'feed' and (select public.sou_da_equipe()));
drop policy if exists "feed: equipe apaga" on storage.objects;
create policy "feed: equipe apaga" on storage.objects for delete to authenticated
  using (bucket_id = 'feed' and (select public.sou_da_equipe()));
