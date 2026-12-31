@echo off
cd /d "%~dp0"
title Leitor de editais - feche esta janela para desligar
curl -s -o nul http://localhost:4321 && goto abrir
start "Leitor de editais - feche para desligar" /min cmd /c "npm run -s tela"
echo Ligando o leitor...
:espera
timeout /t 2 /nobreak >nul
curl -s -o nul http://localhost:4321 || goto espera
:abrir
start chrome http://localhost:4321
