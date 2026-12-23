@echo off
REM Instalação do Monitoramento no Windows. Dê dois cliques ou rode: install.cmd
cd /d "%~dp0"
where node >nul 2>nul || (echo Falta o Node.js 20 ou mais novo: https://nodejs.org ^(instale e rode de novo^) & pause & exit /b 1)
call npm install || (pause & exit /b 1)
node scripts\segredos.mjs || (pause & exit /b 1)
echo.
echo Pronto o comeco. Agora abra o Claude Code nesta pasta e diga:
echo   Leia o README.md e me guie na instalacao do Monitoramento, etapa por etapa.
pause
