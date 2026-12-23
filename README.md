# Monitoramento

Um painel com o mapa de toda a sua infraestrutura: sistemas, bancos de dados, hospedagem, servidores, automações, IAs, máquinas, quanto custa cada coisa e o que está ligado em quê. Ele também tem um cofre de senhas cifrado, e o seu Claude consegue ler e atualizar o mapa pelo terminal.

Serve pra duas coisas:

1. **Você enxergar tudo num lugar só.** Clicou numa peça, o painel apaga o resto e mostra só o que está ligado nela.
2. **O seu Claude ter contexto.** Antes de mexer em qualquer sistema, ele lê o mapa e sabe onde cada coisa roda, que banco usa e quanto custa.

Custo: zero. Roda no plano grátis da Cloudflare e do Supabase.

---

## Para o Claude que vai instalar isto

Você vai guiar uma pessoa que pode não ser técnica. Regras:

- **Uma etapa por vez.** Explique em uma ou duas frases o que a etapa faz, faça o que der pra fazer pelo terminal e só peça à pessoa o que exige ela (criar conta, clicar num botão, copiar uma chave da tela). Confirme que deu certo antes de ir pra próxima.
- **Nunca mostre segredo no chat** (service_role key, SESSION_SECRET, AGENT_TOKEN, senha). Eles moram no `.dev.vars`, que nunca vai pro Git.
- **A senha do painel não tem recuperação.** Avise antes da etapa 5 e peça pra pessoa guardar num gerenciador de senhas.
- Se a pessoa usa Windows, os comandos são os mesmos no PowerShell. Onde aparece `bash install.sh`, use `install.cmd`.
- Deu erro: leia a mensagem, conserte e siga. Não pule etapa.

---

## Etapa 1. Instalar

Precisa do [Node.js](https://nodejs.org) 20 ou mais novo.

- **Mac ou Linux:** `bash install.sh`
- **Windows:** dois cliques em `install.cmd` (ou rode no terminal)

O instalador baixa as dependências e cria o arquivo `.dev.vars` já com três segredos aleatórios (`SESSION_SECRET`, `SETUP_CODE` e `AGENT_TOKEN`). Faltam só os dois do Supabase.

## Etapa 2. Banco de dados (Supabase)

1. A pessoa cria uma conta em [supabase.com](https://supabase.com) e um projeto novo (plano Free serve). Pode ser um projeto que ela já tem: as tabelas começam com `eco_` e não mexem em nada.
2. No projeto: **SQL Editor > New query**, cole o conteúdo de `supabase/001_eco.sql` e clique em **Run**. Isso cria as tabelas com RLS ligada e sem nenhuma policy: só a chave de serviço do painel toca nelas.
3. Em **Project Settings > API** (ou **API Keys**), copie:
   - a **Project URL** pro `SUPABASE_URL` do `.dev.vars`;
   - a **service_role key** (secreta, não é a anon) pro `SUPABASE_SERVICE_ROLE_KEY`.

Claude: peça pra pessoa colar as duas no `.dev.vars` ela mesma, ou cole você sem repetir o valor no chat.

## Etapa 3. Hospedagem (Cloudflare Pages)

1. A pessoa cria uma conta grátis em [cloudflare.com](https://dash.cloudflare.com/sign-up).
2. `npx wrangler login` abre o navegador pra ela autorizar.
3. Escolha o nome do painel (vira o endereço `https://NOME.pages.dev`) e troque o `name` no `wrangler.toml`. Exemplo: `monitoramento-joao`.
4. Crie o projeto: `npx wrangler pages project create NOME --production-branch main`
5. Mande os segredos: `npm run segredos -- --enviar`
6. Publique: `npm run publicar`

No fim aparece o endereço. Abra pra conferir que a tela de entrada carrega.

## Etapa 4. Ligar o Claude ao painel

`node scripts/segredos.mjs --claude https://NOME.pages.dev`

Isso grava `~/.config/monitoramento/credentials` (endereço e token do Claude) e mostra o **link de primeiro acesso**, que já vem com o código.

Teste: `node scripts/monitoramento.mjs resumo` responde (o mapa ainda está vazio, isso é normal).

## Etapa 5. Primeiro acesso

A pessoa abre o link de primeiro acesso no navegador e cria a senha do painel (mínimo de 12 caracteres). **Essa senha abre o painel e o cofre e não tem como recuperar.**

Depois aparece "Mapa vazio": clique em **Começar com o exemplo**. O exemplo mostra como o mapa fica (zonas, peças, ligações, um achado). Ele é só um ponto de partida.

## Etapa 6. Montar o mapa de verdade (a parte mais importante)

Claude: agora você entrevista a pessoa e troca o exemplo pela infra real dela. Pergunte, uma área por vez:

1. Que sistemas você tem no ar? (site, app, painel, landing page) Onde cada um está hospedado? Usa qual banco?
2. Que bancos de dados você usa? (Supabase, outro)
3. Onde você hospeda? (Vercel, Cloudflare, Hostinger, outro) Quais contas?
4. Tem servidor (VPS)? O que roda nele? (n8n, Evolution, outro)
5. Que automações você tem? (n8n, Make, Zapier)
6. Que IAs você assina e quanto paga? (Claude, ChatGPT, outras)
7. Por onde você fala com o público? (WhatsApp, Instagram, e-mail)
8. Que máquinas você usa?
9. O que você paga todo mês em cada ferramenta?

Se der, confira em vez de só perguntar: leia o `package.json` e o `.env` dos projetos dela (sem mostrar valores), `vercel ls`, `gh repo list`.

Comandos da CLI (rode da pasta do painel):

```bash
node scripts/monitoramento.mjs resumo                 # o mapa em texto, com o código de cada peça
node scripts/monitoramento.mjs criar '{"n":"Meu site","tipo":"sistema","desc":"Página de vendas","url":"meusite.com","tec":"Next.js","g":["empresa"]}'
node scripts/monitoramento.mjs ligar <codigo-de> <codigo-para> [rótulo]
node scripts/monitoramento.mjs mudar <codigo> '{"plano":"Pro","custo":20}'   # null apaga o campo
node scripts/monitoramento.mjs achado '{"t":"Risco","n":"Título","x":"Explicação","ids":["codigo"]}'
echo -n "VALOR" | node scripts/monitoramento.mjs guardar <codigo> "Rótulo" [usuario] [link]
```

- **Peça nova nasce na zona "Bancada".** A pessoa arrasta pro lugar certo no painel (ou você ajusta `position` pelo `ler` e `mudar`).
- **Apagar peça do exemplo:** no painel, selecione e aperte Delete. Ou peça pra pessoa fazer isso enquanto você cria as reais.
- **Ligar sistema na hospedagem:** `ligar <sistema> <hospedagem>` vira linha tracejada de hospedagem sozinho.
- **Credencial:** `guardar` cifra no seu terminal com a chave pública do cofre. Nem você nem o servidor conseguem ler depois: só a pessoa, no painel, com a senha.

### Campos de uma peça

| Campo | O que é |
|---|---|
| `n` | nome (obrigatório) |
| `tipo` | `sistema`, `banco`, `hospedagem`, `servidor`, `automacao`, `canal`, `ia`, `maquina`, `local` (roda na máquina), `servico`, `ferramenta` (em teste) |
| `status` | `no ar`, `pausado`, `desligado`, `teste`, `chegando`, `conferir`, `fora`. Qualquer outro valor é recusado |
| `desc` | uma linha dizendo o que é |
| `tec` | tecnologia (Next.js, Postgres, Hetzner...) |
| `ic` | ícone: `supabase`, `vercel`, `cloudflare`, `hetzner`, `hostinger`, `github`, `n8n`, `claude`, `openai`, `notion`, `instagram`, `apple`, `obsidian`, `resend`, `uazapi`, `evolution`, `zernio`, `openrouter`, `higgsfield`; desenhados: `email`, `funil`, `link`, `lista`, `live`, `financeiro`, `disparo`, `acesso`, `metricas`, `editor`, `saude`, `video`, `formulario`, `copia`; ou `site:dominio.com` pra usar o ícone do site. Sem `ic`, usa o ícone do tipo |
| `g` | frentes do negócio, ex. `["empresa"]` (viram os filtros do topo) |
| `faz` | o que faz: `agentes`, `conversa`, `navega`, `rotina`, `liga`, `midia`, `whats`, `email`, `publica`, `nota`, `dados`, `hospeda`, `venda` |
| `plano`, `custo`, `moeda` | plano contratado, valor por mês e moeda (`USD` padrão ou `BRL`) |
| `url`, `git` | endereço e repositório |
| `alerta` | `["texto do aviso", "ruim"]` (vermelho) ou `["texto", ""]` (laranja) |
| `forma` | só em máquina: `macbook` ou `mini` |

### Trocar as frentes do topo

As frentes (hoje Pessoal, Empresa e Clientes) ficam em `src/tipos.js`, na constante `DONO`. Troque nomes e cores pelas da pessoa (ex.: `{loja:{t:'Loja',cor:'#007aff'}, ...}`), use as mesmas chaves no campo `g` das peças e rode `npm run publicar`.

## Etapa 7. Fazer o Claude usar o mapa sempre

Peça pra pessoa colocar isto no `CLAUDE.md` global dela (`~/.claude/CLAUDE.md`), trocando o caminho da pasta:

```markdown
## Infra: o Monitoramento é a fonte
O mapa de tudo (sistemas, bancos, hospedagem, servidores, IAs, máquinas, custos) fica em https://NOME.pages.dev
e é lido pelo terminal com `node /CAMINHO/DA/PASTA/scripts/monitoramento.mjs`.
- Antes de responder sobre a infra ou mexer em sistema, banco, hospedagem ou servidor: rode `resumo`.
- Depois de mudar qualquer coisa disso: atualize na hora (`mudar`, `criar`, `ligar` ou `achado`).
- Credencial nova entra cifrada por `guardar`. Nunca escreva senha, chave ou IP em campo do mapa.
- Mapa e realidade divergiram: a realidade vence, e o mapa se conserta.
```

## Opcional

- **Domínio próprio:** no painel da Cloudflare, **Workers & Pages > o projeto > Custom domains**.
- **Rodar na máquina pra testar:** `npm run local` (usa o `.dev.vars`; o login precisa de https, então pro dia a dia use o endereço publicado).
- **Atualizar depois de mexer no código:** `npm run publicar`.

## Segurança, em uma lista

- A senha nunca sai do navegador: ele deriva a chave ali (PBKDF2, 600 mil rodadas) e o servidor só guarda um hash.
- O cofre usa chave pública e privada: o Claude guarda credencial com a pública, só a senha abre a privada.
- A service_role key fica só nos segredos da Cloudflare e no `.dev.vars` (que está no `.gitignore`).
- Login trava depois de 8 tentativas erradas em 15 minutos.
- Toda mudança no mapa guarda uma cópia (as últimas 100 ficam em `eco_mapa_hist`).
