@echo off
setlocal
title Parar Comex Connect
cd /d "%~dp0"

powershell.exe -NoLogo -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\stop-comex.ps1"
if errorlevel 1 (
  echo.
  echo Nao foi possivel encerrar o Comex Connect.
  echo Consulte a mensagem acima e pressione qualquer tecla para fechar.
  pause >nul
) else (
  timeout /t 2 /nobreak >nul
)

endlocal
