@echo off
setlocal
title Iniciar Comex Connect
cd /d "%~dp0"

powershell.exe -NoLogo -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\start-comex.ps1"
if errorlevel 1 (
  echo.
  echo Nao foi possivel iniciar o Comex Connect.
  echo Consulte a mensagem acima e pressione qualquer tecla para fechar.
  pause >nul
)

endlocal
