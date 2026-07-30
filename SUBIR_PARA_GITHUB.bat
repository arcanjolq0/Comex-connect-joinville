@echo off
setlocal
chcp 65001 >nul
cd /d "%~dp0"

echo ==============================================
echo  COMEX CONNECT JOINVILLE - ENVIO PARA GITHUB
echo ==============================================
echo.

where git >nul 2>nul
if errorlevel 1 (
  echo ERRO: Git nao foi encontrado neste computador.
  echo Instale o Git for Windows e execute este arquivo novamente.
  echo https://git-scm.com/download/win
  pause
  exit /b 1
)

if exist ".env" (
  echo AVISO: Foi encontrado um arquivo .env.
  echo Ele esta protegido pelo .gitignore e nao sera enviado.
  echo.
)

if not exist ".git" (
  git init
  if errorlevel 1 goto :erro
)

git branch -M main

git remote get-url origin >nul 2>nul
if not errorlevel 1 git remote remove origin

git remote add origin https://github.com/arcanjolq0/Comex-connect-joinville.git
if errorlevel 1 goto :erro

git add .
if errorlevel 1 goto :erro

git diff --cached --quiet
if errorlevel 1 (
  git commit -m "Publica Comex Connect Joinville preparado para Vercel"
  if errorlevel 1 (
    echo.
    echo O Git pode estar pedindo seu nome e e-mail.
    echo Execute os comandos mostrados na tela e rode este arquivo novamente.
    pause
    exit /b 1
  )
) else (
  echo Nenhuma alteracao nova para registrar.
)

echo.
echo Enviando para o GitHub. Uma janela do navegador pode abrir para login...
git push -u origin main
if errorlevel 1 goto :erro

echo.
echo ==============================================
echo  PROJETO ENVIADO COM SUCESSO PARA O GITHUB
echo ==============================================
echo Repositorio:
echo https://github.com/arcanjolq0/Comex-connect-joinville
pause
exit /b 0

:erro
echo.
echo O envio nao foi concluido. Leia a mensagem de erro acima.
echo Se o GitHub pedir autenticacao, conclua o login no navegador e tente novamente.
pause
exit /b 1
