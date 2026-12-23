#!/usr/bin/env node
// Cuida dos segredos do painel, sem você precisar copiar nada à mão.
//   node scripts/segredos.mjs                  cria o .dev.vars com SESSION_SECRET, SETUP_CODE e AGENT_TOKEN aleatórios
//   node scripts/segredos.mjs --enviar         manda os segredos do .dev.vars pra Cloudflare (projeto do wrangler.toml)
//   node scripts/segredos.mjs --claude <URL>   grava ~/.config/monitoramento/credentials pro Claude usar a CLI
import { existsSync, readFileSync, writeFileSync, mkdirSync, chmodSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { homedir } from 'node:os';
import { spawnSync } from 'node:child_process';
const raiz = new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'), arq = raiz + '.dev.vars';
const ler = () => Object.fromEntries(readFileSync(arq, 'utf8').split(/\r?\n/).filter(l => l.includes('=')).map(l => [l.slice(0, l.indexOf('=')).trim(), l.slice(l.indexOf('=') + 1).trim()]));
const gravar = o => writeFileSync(arq, Object.entries(o).map(([k, v]) => `${k}=${v}`).join('\n') + '\n', { mode: 0o600 });
const aleatorio = n => randomBytes(n).toString('base64url');
const [cmd, arg] = process.argv.slice(2);
if (!cmd) {
  const o = existsSync(arq) ? ler() : { SUPABASE_URL: 'https://SEU-PROJETO.supabase.co', SUPABASE_SERVICE_ROLE_KEY: 'cole-a-service-role-key' };
  for (const [k, n] of [['SESSION_SECRET', 32], ['SETUP_CODE', 9], ['AGENT_TOKEN', 32]]) if (!o[k] || o[k].startsWith('gere-')) o[k] = aleatorio(n);
  gravar(o);
  console.log('ok: .dev.vars pronto. Falta colar SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY (README, etapa 2).');
} else if (cmd === '--enviar') {
  const o = ler(), falta = ['SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY', 'SESSION_SECRET', 'SETUP_CODE', 'AGENT_TOKEN'].filter(k => !o[k] || /SEU-PROJETO|cole-a|gere-/.test(o[k]));
  if (falta.length) { console.error('erro: falta preencher no .dev.vars: ' + falta.join(', ')); process.exit(1); }
  const nome = readFileSync(raiz + 'wrangler.toml', 'utf8').match(/^name\s*=\s*"([^"]+)"/m)[1];
  const r = spawnSync('npx', ['wrangler', 'pages', 'secret', 'bulk', '--project-name', nome], { input: JSON.stringify(o), stdio: ['pipe', 'inherit', 'inherit'], shell: process.platform === 'win32', cwd: raiz });
  process.exit(r.status ?? 1);
} else if (cmd === '--claude') {
  if (!/^https:\/\//.test(arg || '')) { console.error('erro: passe o endereço do painel, ex.: --claude https://meu-monitoramento.pages.dev'); process.exit(1); }
  const dir = homedir() + '/.config/monitoramento'; mkdirSync(dir, { recursive: true });
  writeFileSync(dir + '/credentials', `URL=${arg.replace(/\/$/, '')}\nAGENT_TOKEN=${ler().AGENT_TOKEN}\n`, { mode: 0o600 }); try { chmodSync(dir + '/credentials', 0o600); } catch {}
  console.log('ok: o Claude já consegue usar a CLI. Teste com: node scripts/monitoramento.mjs resumo');
  console.log('Primeiro acesso (abra no navegador): ' + arg.replace(/\/$/, '') + '/#codigo=' + ler().SETUP_CODE);
} else { console.error('uso: node scripts/segredos.mjs [--enviar | --claude <URL>]'); process.exit(1); }
