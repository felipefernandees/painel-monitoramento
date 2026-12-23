#!/bin/bash
# Instalação do Monitoramento no Mac ou Linux. Rode: bash install.sh
set -e; cd "$(dirname "$0")"
command -v node >/dev/null || { echo "Falta o Node.js 20 ou mais novo: https://nodejs.org (instale e rode de novo)"; exit 1; }
[ "$(node -p 'process.versions.node.split(".")[0]')" -ge 20 ] || { echo "Seu Node é antigo. Instale o 20 ou mais novo: https://nodejs.org"; exit 1; }
npm install
node scripts/segredos.mjs
echo ""
echo "Pronto o começo. Agora abra o Claude Code nesta pasta e diga:"
echo "  Leia o README.md e me guie na instalação do Monitoramento, etapa por etapa."
