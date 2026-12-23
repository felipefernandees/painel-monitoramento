// API do Monitoramento (Cloudflare Pages Functions).
// Duas entradas: o navegador do dono (cookie) e o Claude (token), que nunca recebe o conteúdo do cofre.
const enc = new TextEncoder();
const json = (o, status = 200, h = {}) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...h } });
const erro = (msg, status) => json({ erro: msg }, status);
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const sha = async t => hex(await crypto.subtle.digest('SHA-256', enc.encode(t)));
const hmac = async (seg, t) => { const k = await crypto.subtle.importKey('raw', enc.encode(seg), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']); return hex(await crypto.subtle.sign('HMAC', k, enc.encode(t))); };
const igual = (a, b) => { if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; };
const DIAS = 30, COOKIE = '__Host-mon';

function banco(env) {
  return async (caminho, { method = 'GET', body, prefer } = {}) => {
    const r = await fetch(`${env.SUPABASE_URL}/rest/v1/${caminho}`, { method, body: body && JSON.stringify(body),
      headers: { apikey: env.SUPABASE_SERVICE_ROLE_KEY, authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`, 'content-type': 'application/json', ...(prefer ? { prefer } : {}) } });
    const t = await r.text();
    if (!r.ok) { const e = new Error(`banco ${r.status}`); e.status = r.status; throw e; }
    return t ? JSON.parse(t) : null;
  };
}

export async function onRequest({ request, env, params }) {
  const db = banco(env), rota = (params.rota || []).join('/'), metodo = request.method, url = new URL(request.url);
  try {
    if (metodo !== 'GET' && !request.headers.get('authorization')) {
      const origem = request.headers.get('origin');
      if (origem !== url.origin || request.headers.get('x-mon') !== '1') return erro('origem inválida', 403);
    }
    const corpo = metodo === 'GET' || metodo === 'DELETE' ? null : await request.json().catch(() => null);
    const [cfg] = await db('eco_config?select=*&id=eq.1');

    // quem está chamando
    const bearer = (request.headers.get('authorization') || '').replace(/^Bearer /, '');
    const claude = !!bearer && !!env.AGENT_TOKEN && igual(await sha(bearer), await sha(env.AGENT_TOKEN));
    let dono = false;
    const ck = (request.headers.get('cookie') || '').split(/;\s*/).find(c => c.startsWith(COOKIE + '='))?.slice(COOKIE.length + 1);
    if (cfg && ck) { const [ate, ass] = ck.split('.'); dono = +ate > Date.now() && igual(ass, await hmac(env.SESSION_SECRET + cfg.auth_hash, ate)); }
    const sessao = async hash => { const ate = String(Date.now() + DIAS * 864e5); return { 'set-cookie': `${COOKIE}=${ate}.${await hmac(env.SESSION_SECRET + hash, ate)}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${DIAS * 86400}` }; };

    if (rota === 'estado' && metodo === 'GET') return json({ configurado: !!cfg, salt: cfg?.salt, iter: cfg?.iter, logado: dono });

    if ((rota === 'login' || rota === 'criar') && metodo === 'POST') {
      const ip = (await sha((request.headers.get('cf-connecting-ip') || 'local') + env.SESSION_SECRET)).slice(0, 24);
      const desde = new Date(Date.now() - 15 * 6e4).toISOString();
      const falhas = await db(`eco_tentativas?select=ip&em=gte.${desde}&limit=200`);
      if (falhas.filter(f => f.ip === ip).length >= 8 || falhas.length >= 100) return erro('Muitas tentativas. Espere 15 minutos.', 429);
      const falhou = async msg => { await db('eco_tentativas', { method: 'POST', body: { ip } }); return erro(msg, 401); };
      if (rota === 'criar') {
        if (cfg) return erro('O acesso já foi criado.', 409);
        const { codigo, salt, iter, auth, pub, priv_cifra } = corpo || {};
        if (!igual(await sha(codigo || ''), await sha(env.SETUP_CODE))) return falhou('Código de primeiro acesso errado.');
        if (!salt || !(iter >= 600000) || !auth || !pub || !priv_cifra?.c) return erro('dados incompletos', 400);
        const auth_hash = await sha(auth);
        await db('eco_config', { method: 'POST', body: { id: 1, salt, iter, auth_hash, pub, priv_cifra } });
        return json({ ok: true }, 200, await sessao(auth_hash));
      }
      if (!cfg) return erro('Acesso ainda não criado.', 409);
      if (!igual(await sha(corpo?.auth || ''), cfg.auth_hash)) return falhou('Senha errada.');
      await db(`eco_tentativas?ip=eq.${ip}`, { method: 'DELETE' });
      return json({ ok: true }, 200, await sessao(cfg.auth_hash));
    }
    if (rota === 'sair' && metodo === 'POST') return json({ ok: true }, 200, { 'set-cookie': `${COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0` });

    if (!dono && !claude) return erro('sem acesso', 401);
    const por = dono ? 'dono' : 'claude';

    if (rota === 'mapa' && metodo === 'GET') {
      const v = url.searchParams.get('v');
      const [m] = await db(`eco_mapa?select=versao,por,atualizado_em&id=eq.1`);
      const uso = await db('eco_uso?select=*');
      const base = { versao: m?.versao || 0, por: m?.por, em: m?.atualizado_em, uso };
      if (!m || (v && +v === m.versao)) return json(base);
      const [d] = await db('eco_mapa?select=versao,dados&id=eq.1');
      return json({ ...base, versao: d.versao, dados: d.dados });
    }
    if (rota === 'mapa' && metodo === 'PUT') {
      const { versao, dados } = corpo || {};
      if (!Array.isArray(dados?.nodes) || !dados.nodes.length || !Array.isArray(dados?.edges)) return erro('mapa inválido', 400);
      if (JSON.stringify(dados).length > 2e6) return erro('mapa grande demais', 413);
      const r = versao ? await db(`eco_mapa?id=eq.1&versao=eq.${+versao}`, { method: 'PATCH', prefer: 'return=representation', body: { versao: +versao + 1, dados, por, atualizado_em: new Date().toISOString() } })
        : await db('eco_mapa', { method: 'POST', prefer: 'return=representation', body: { id: 1, versao: 1, dados, por } });
      return r?.length ? json({ versao: r[0].versao }) : erro('o mapa mudou enquanto isso', 409);
    }
    if (rota === 'uso' && metodo === 'POST') {
      const itens = (corpo?.itens || []).map(({ peca, medida, usado, limite, unidade }) => ({ peca, medida, usado, limite, unidade: unidade || '', conferido_em: new Date().toISOString() }));
      if (!itens.length) return erro('nada pra gravar', 400);
      await db('eco_uso?on_conflict=peca', { method: 'POST', prefer: 'resolution=merge-duplicates', body: itens });
      return json({ ok: itens.length });
    }
    if (rota === 'chave' && metodo === 'GET') return json(claude ? { pub: cfg?.pub } : { pub: cfg?.pub, priv_cifra: cfg?.priv_cifra, salt: cfg?.salt, iter: cfg?.iter });
    if (rota === 'credenciais' && metodo === 'GET') return json(await db(`eco_credenciais?select=id,peca,rotulo,link,por,criado_em${dono ? ',cifra' : ''}&order=criado_em`));
    if (rota === 'credenciais' && metodo === 'POST') {
      const { peca, rotulo, link, cifra } = corpo || {};
      if (!peca || !rotulo || !cifra?.c || !cifra?.k || !cifra?.iv) return erro('credencial incompleta', 400);
      const r = await db('eco_credenciais', { method: 'POST', prefer: 'return=representation', body: { peca, rotulo: String(rotulo).slice(0, 80), link: link || null, cifra, por } });
      return json(r[0]);
    }
    const alvo = rota.match(/^credenciais\/([0-9a-f-]{36})$/);
    if (alvo && metodo === 'DELETE' && dono) { await db(`eco_credenciais?id=eq.${alvo[1]}`, { method: 'DELETE' }); return json({ ok: true }); }
    return erro('rota não existe', 404);
  } catch (e) {
    console.error(rota, e.message);
    return erro('Falha no servidor.', 500);
  }
}
