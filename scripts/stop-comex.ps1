Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

$projectRoot = Split-Path -Parent $PSScriptRoot
$pidFile = Join-Path $projectRoot ".next\comex-server.pid"
Set-Location -LiteralPath $projectRoot

try {
  if (Test-Path -LiteralPath $pidFile) {
    $savedPid = 0
    $pidText = (Get-Content -LiteralPath $pidFile -Raw).Trim()
    if ([int]::TryParse($pidText, [ref]$savedPid)) {
      $process = Get-Process -Id $savedPid -ErrorAction SilentlyContinue
      if ($process) {
        $processDetails = Get-CimInstance Win32_Process -Filter "ProcessId = $savedPid" -ErrorAction SilentlyContinue
        if ($processDetails -and $processDetails.CommandLine -like "*.next/standalone/server.js*") {
          Stop-Process -Id $savedPid
          Wait-Process -Id $savedPid -ErrorAction SilentlyContinue
          Write-Host "[COMEX] Servidor encerrado." -ForegroundColor Cyan
        } else {
          Write-Warning "O PID salvo pertence a outro processo; ele nao foi encerrado."
        }
      }
    }
    Remove-Item -LiteralPath $pidFile -Force -ErrorAction SilentlyContinue
  } else {
    Write-Host "[COMEX] Nenhum servidor iniciado pelo atalho foi encontrado." -ForegroundColor Cyan
  }

  $dockerCommand = Get-Command docker.exe -ErrorAction SilentlyContinue
  if ($dockerCommand) {
    & $dockerCommand.Source info *> $null
    if ($LASTEXITCODE -eq 0) {
      & $dockerCommand.Source compose stop db
      if ($LASTEXITCODE -ne 0) {
        throw "Nao foi possivel parar o banco no Docker."
      }
      Write-Host "[COMEX] PostgreSQL no Docker foi parado." -ForegroundColor Cyan
    }
  }

  Write-Host "Comex Connect encerrado com sucesso." -ForegroundColor Green
  exit 0
} catch {
  Write-Host "ERRO: $($_.Exception.Message)" -ForegroundColor Red
  exit 1
}
