# E-mails do app

No Supabase: Authentication > Email Templates. Em cada modelo, troque o assunto (Subject) e o corpo (Body) e salve.

## Confirm signup

Assunto:

```
Confirme sua conta no Plano de Leitura PWJ
```

Corpo:

```html
<h2>Falta só confirmar seu e-mail</h2>
<p>Clique no botão para ativar sua conta no Plano de Leitura 2027 da PWJ.</p>
<p><a href="{{ .ConfirmationURL }}" style="display:inline-block;padding:14px 28px;border-radius:99px;background:#46b35b;color:#17150f;font-weight:bold;text-decoration:none">Confirmar minha conta</a></p>
<p>Se você não criou esta conta, ignore este e-mail.</p>
```

## Reset password

Assunto:

```
Crie uma nova senha no Plano de Leitura PWJ
```

Corpo:

```html
<h2>Crie uma nova senha</h2>
<p>Recebemos um pedido para trocar a senha da sua conta no Plano de Leitura da PWJ.</p>
<p><a href="{{ .ConfirmationURL }}" style="display:inline-block;padding:14px 28px;border-radius:99px;background:#46b35b;color:#17150f;font-weight:bold;text-decoration:none">Criar nova senha</a></p>
<p>Se você não pediu isso, ignore este e-mail. Sua senha continua a mesma.</p>
```
