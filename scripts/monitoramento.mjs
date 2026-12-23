#!/usr/bin/env node
// Linha de comando do Monitoramento: é por aqui que o Claude lê e mexe no mapa.
// Credenciais em ~/.config/monitoramento/credentials (URL=https://seu-painel e AGENT_TOKEN=...).
//   monitoramento semear exemplo.json              grava o primeiro mapa (só funciona com o mapa vazio)
//   monitoramento resumo                           o mapa em texto, com o código de cada peça (comece por aqui)
//   monitoramento ler                              imprime o mapa (JSON)
//   monitoramento criar '{"n":"Nome","tipo":"sistema","desc":"..."}'   peça nova; nasce na Bancada e devolve o código
//   monitoramento ligar <de> <para> [rótulo]       liga duas peças
//   monitoramento mudar <peca> '{"plano":"Pro"}'   altera campos de uma peça (null apaga o campo)
//   monitoramento achado '{"t":"Risco","n":"...","x":"...","ids":["sbp"]}'
//   echo -n "$VALOR" | monitoramento guardar <peca> "Rótulo" [usuario] [link]   cifra aqui e guarda; só o dono do painel lê
import { readFileSync } from 'node:fs';
import { homedir } from 'node:os';
const env = f => Object.fromEntries(readFileSync(homedir() + '/.config/' + f, 'utf8').split('\n').map(l => l.replace(/^export /, '').match(/^([A-Z_]+)=["']?([^"']*)/)).filter(Boolean).map(m => [m[1], m[2].trim()]));
let C = {}; try { C = env('monitoramento/credentials'); } catch { if (process.argv[2]) { console.error('erro: falta o arquivo ~/.config/monitoramento/credentials (veja o README, etapa 6)'); process.exit(1); } }
const pede = async (url, token, body, method) => { const r = await fetch(url, { method: method || (body ? 'POST' : 'GET'), headers: { authorization: 'Bearer ' + token, 'content-type': 'application/json' }, body: body && JSON.stringify(body), signal: AbortSignal.timeout(60000) });
  const j = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(`${r.status} ${j.erro || j.message || ''}`), { status: r.status }); return j; };
const api = (rota, body, method) => pede(C.URL + '/api/' + rota, C.AGENT_TOKEN, body, method);
async function editar(f) { for (let i = 0; i < 4; i++) { const m = await api('mapa'); f(m.dados); try { return await api('mapa', { versao: m.versao, dados: m.dados }, 'PUT'); } catch (e) { if (e.status !== 409) throw e; } } throw new Error('o mapa não parou de mudar, tente de novo'); }

async function guardar(peca, rotulo, usuario = '', link = '') {
  const valor = readFileSync(0, 'utf8').replace(/\n$/, ''); if (!peca || !rotulo || !valor) throw new Error('faltou peça, rótulo ou valor');
  const m = await api('mapa'); if (!m.dados.nodes.some(n => n.id === peca)) throw new Error('não existe a peça ' + peca);
  const { pub } = await api('chave'); if (!pub) throw new Error('o dono ainda não criou o acesso no painel');
  const b = x => Buffer.from(x).toString('base64'), pk = await crypto.subtle.importKey('spki', Buffer.from(pub, 'base64'), { name: 'RSA-OAEP', hash: 'SHA-256' }, false, ['encrypt']);
  const k = crypto.getRandomValues(new Uint8Array(32)), iv = crypto.getRandomValues(new Uint8Array(12)), aes = await crypto.subtle.importKey('raw', k, 'AES-GCM', false, ['encrypt']);
  await api('credenciais', { peca, rotulo, link, cifra: { k: b(await crypto.subtle.encrypt({ name: 'RSA-OAEP' }, pk, k)), iv: b(iv), c: b(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, aes, new TextEncoder().encode(JSON.stringify({ usuario, valor })))) } });
  console.log('guardada:', rotulo);
}
async function tipos() { return import(new URL('../src/tipos.js', import.meta.url)); }
async function resumo() {
  const { markdown } = await tipos(), { dados: d } = await api('mapa');
  console.log(markdown(d.nodes, d.edges, d.achados || []) + '\n## Código de cada peça\n\n' + d.nodes.filter(n => n.type === 'obj').map(n => `${n.id} = ${n.data.n}`).join(' · '));
}
async function checaStatus(x) { const { ST } = await tipos(); if (x.status != null && !ST[x.status]) throw new Error('status inválido: ' + x.status + ' (use: ' + Object.keys(ST).join(', ') + ')'); }
async function criar(x) {
  await checaStatus(x); const { TIPOS } = await tipos(); if (!x.n || !TIPOS[x.tipo]) throw new Error('faltou nome (n) ou tipo: ' + Object.keys(TIPOS).join(', '));
  const id = 'p' + Date.now().toString(36);
  await editar(d => { const os = d.nodes.filter(n => n.type === 'obj'), ja = os.find(n => n.data.n.toLowerCase() === x.n.toLowerCase()); if (ja) throw new Error(`já existe: ${ja.id} = ${ja.data.n}`);
    const livre = p => os.every(o => Math.abs(o.position.x - p.x) > 250 || Math.abs(o.position.y - p.y) > 130), vagas = []; for (let y = 1940; y < 4000; y += 140) for (const q of [1210, 1477, 1740]) vagas.push({ x: q, y });
    d.nodes.push({ id, type: 'obj', position: vagas.find(livre), data: { g: [], faz: [], desc: '', status: x.tipo === 'ferramenta' ? 'teste' : 'no ar', ...x } }); });
  console.log('ok', id);
}
async function ligar(de, para, rotulo = '') {
  await editar(d => { const p = i => d.nodes.find(n => n.type === 'obj' && n.id === i) || (() => { throw new Error('não existe a peça ' + i); })(), a = p(de), b = p(para);
    if (de === para || d.edges.some(e => e.source === de && e.target === para)) throw new Error('já ligadas, ou é a mesma peça');
    d.edges.push({ id: 'e' + Date.now().toString(36), source: de, target: para, type: 'linha', data: a.data.tipo === 'sistema' && b.data.tipo === 'hospedagem' ? { r: 'hospeda', host: true } : { r: rotulo } }); });
  console.log('ok', de, '→', para);
}
const [cmd, ...a] = process.argv.slice(2);
try {
  if (cmd === 'semear') { const d = JSON.parse(readFileSync(a[0], 'utf8')); const m = await api('mapa'); if (m.dados) throw new Error('o mapa já existe; use criar, ligar e mudar'); for (const n of d.nodes) if (n.type === 'obj') await checaStatus(n.data); await api('mapa', { versao: 0, dados: d }, 'PUT'); console.log('ok, mapa semeado:', d.nodes.filter(n => n.type === 'obj').length, 'peças'); }
  else if (cmd === 'resumo') await resumo();
  else if (cmd === 'criar') await criar(JSON.parse(a[0]));
  else if (cmd === 'ligar') await ligar(...a);
  else if (cmd === 'ler') console.log(JSON.stringify((await api('mapa')).dados, null, 1));
  else if (cmd === 'mudar') { const x = JSON.parse(a[1]); await checaStatus(x); await editar(d => { const n = d.nodes.find(n => n.id === a[0]); if (!n) throw new Error('não existe a peça ' + a[0]); for (const [k, v] of Object.entries(x)) v === null ? delete n.data[k] : n.data[k] = v; }); console.log('ok', a[0]); }
  else if (cmd === 'achado') { const x = JSON.parse(a[0]); await editar(d => { d.achados = [...(d.achados || []).filter(y => y.n !== x.n), x]; }); console.log('ok', x.n); }
  else if (cmd === 'guardar') await guardar(...a);
  else console.log(readFileSync(new URL(import.meta.url), 'utf8').split('\n').slice(1, 12).join('\n'));
} catch (e) { console.error('erro:', e.message); process.exitCode = 1; }
