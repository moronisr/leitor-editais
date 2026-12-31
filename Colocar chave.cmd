@echo off
cd /d "%~dp0"
title Colocar a chave do Claude
echo Cole a chave com Ctrl+V e aperte Enter. Ela nao aparece na tela.
powershell -NoProfile -Command "$s=Read-Host 'Chave' -AsSecureString; $k=[Runtime.InteropServices.Marshal]::PtrToStringBSTR([Runtime.InteropServices.Marshal]::SecureStringToBSTR($s)).Trim(); if($k -like 'sk-ant-*'){[IO.File]::WriteAllText((Join-Path (Get-Location) '.env'),'ANTHROPIC_API_KEY='+$k); 'Pronto. Pode fechar esta janela.'}else{'Isso nao parece uma chave do Claude. Abra de novo e tente outra vez.'}"
pause
