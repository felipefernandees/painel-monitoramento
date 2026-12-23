async function chamar(rota, { method = 'GET', body } = {}) {
  const r = await fetch('/api/' + rota, { method, body: body && JSON.stringify(body), headers: { 'content-type': 'application/json', 'x-mon': '1' } });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error(j.erro || 'Falha de conexão.'); e.status = r.status; throw e; }
  return j;
}
export const api = { get: rota => chamar(rota), post: (rota, body) => chamar(rota, { method: 'POST', body: body || {} }), put: (rota, body) => chamar(rota, { method: 'PUT', body }), del: rota => chamar(rota, { method: 'DELETE' }) };
