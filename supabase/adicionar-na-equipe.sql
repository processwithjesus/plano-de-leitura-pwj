-- Dá permissão para publicar no Feed. A pessoa precisa já ter conta no app.
-- Troque o e-mail e clique em Run. O resultado deve mostrar uma linha.
insert into public.equipe (usuario)
select id from auth.users where email = lower('email-da-pessoa@exemplo.com')
on conflict do nothing
returning usuario;

-- Para retirar a permissão:
-- delete from public.equipe where usuario = (select id from auth.users where email = lower('email-da-pessoa@exemplo.com'));
