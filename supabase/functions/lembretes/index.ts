// Envia os lembretes do Plano de Leitura PWJ. Chamada pelo relógio do banco (supabase/lembretes.sql).
// Pode ser chamada por qualquer um com a chave pública: só envia o que está na hora, uma vez por dia, e não devolve dados.
const URL_BANCO = Deno.env.get('SUPABASE_URL');
const chaves = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}');
const CHAVE = chaves.default ?? Object.values(chaves)[0] ?? Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
const SITE = 'https://processwithjesus.github.io/plano-de-leitura-pwj/';

async function banco(caminho, corpo, extra = {}) {
  const r = await fetch(`${URL_BANCO}/rest/v1/${caminho}`, {
    method: corpo ? 'POST' : 'GET',
    headers: { apikey: CHAVE, 'content-type': 'application/json', ...(CHAVE.startsWith('sb_') ? {} : { authorization: `Bearer ${CHAVE}` }), ...extra },
    body: corpo && JSON.stringify(corpo),
  });
  if (!r.ok) throw new Error(`Banco ${r.status}: ${await r.text()}`);
  const t = await r.text();
  return t ? JSON.parse(t) : null;
}

const b64 = (x) => btoa(typeof x === 'string' ? x : String.fromCharCode(...new Uint8Array(x))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const EC = { name: 'ECDSA', namedCurve: 'P-256' };

async function minhasChaves() {
  const ler = async () => (await banco('lembretes_chaves?select=publica,privada'))[0];
  const ja = await ler();
  if (ja) return ja;
  const par = await crypto.subtle.generateKey(EC, true, ['sign', 'verify']);
  await banco('lembretes_chaves', {
    publica: b64(await crypto.subtle.exportKey('raw', par.publicKey)), privada: await crypto.subtle.exportKey('jwk', par.privateKey),
  }, { prefer: 'resolution=ignore-duplicates' });
  return await ler();
}

Deno.serve(async () => {
  try {
    const { publica, privada } = await minhasChaves();
    const lista = await banco('rpc/lembretes_a_enviar', {});
    const chave = await crypto.subtle.importKey('jwk', privada, EC, false, ['sign']);
    const passes = {};
    const passe = (origem) => (passes[origem] ??= (async () => {
      const t = `${b64('{"typ":"JWT","alg":"ES256"}')}.${b64(JSON.stringify({ aud: origem, exp: Math.floor(Date.now() / 1000) + 43200, sub: SITE }))}`;
      return `vapid t=${t}.${b64(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, chave, new TextEncoder().encode(t)))}, k=${publica}`;
    })());
    const mortos = [], falhas = [];
    let enviados = 0;
    for (let i = 0; i < lista.length; i += 50) {
      await Promise.all(lista.slice(i, i + 50).map(async (endpoint) => {
        try {
          const r = await fetch(endpoint, { method: 'POST', redirect: 'error', signal: AbortSignal.timeout(10000), headers: { authorization: await passe(new URL(endpoint).origin), ttl: '7200', urgency: 'normal' } });
          if (r.ok) enviados++;
          else if (r.status === 404 || r.status === 410) mortos.push(endpoint);
          else {
            console.error('Envio recusado', new URL(endpoint).host, r.status, (await r.text()).slice(0, 200));
            if (r.status === 429 || r.status >= 500) falhas.push(endpoint);
          }
        } catch (e) { console.error('Envio falhou', String(e)); falhas.push(endpoint); }
      }));
    }
    if (mortos.length || falhas.length) await banco('rpc/lembretes_resultado', { p_mortos: mortos, p_falhas: falhas });
    return Response.json({ enviados });
  } catch (e) {
    console.error(e);
    return Response.json({ erro: 'Falha ao enviar' }, { status: 500 });
  }
});
