param(
  [switch]$SkipBrowser
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

$projectRoot = Split-Path -Parent $PSScriptRoot
$appUrl = "http://localhost:3000"
$healthUrl = "http://127.0.0.1:3000"
$pidFile = Join-Path $projectRoot ".next\comex-server.pid"
$serverFile = Join-Path $projectRoot ".next\standalone\server.js"
$buildMarker = Join-Path $projectRoot ".next\BUILD_ID"
$envFile = Join-Path $projectRoot ".env"

Set-Location -LiteralPath $projectRoot

function Write-Step([string]$message) {
  Write-Host "[COMEX] $message" -ForegroundColor Cyan
}

function Invoke-Checked([string]$filePath, [string[]]$arguments) {
  & $filePath @arguments
  if ($LASTEXITCODE -ne 0) {
    throw "O comando '$filePath $($arguments -join ' ')' terminou com codigo $LASTEXITCODE."
  }
}

function Test-WebApp {
  try {
    $request = [System.Net.HttpWebRequest]::Create($healthUrl)
    $request.Timeout = 2000
    $request.AllowAutoRedirect = $false
    $response = $request.GetResponse()
    try {
      $statusCode = [int]$response.StatusCode
      return $statusCode -ge 200 -and $statusCode -lt 500
    } finally {
      $response.Dispose()
    }
  } catch {
    return $false
  }
}

function Test-TcpPort([string]$computerName, [int]$port) {
  $client = New-Object System.Net.Sockets.TcpClient
  try {
    $connection = $client.BeginConnect($computerName, $port, $null, $null)
    if (-not $connection.AsyncWaitHandle.WaitOne(750)) {
      return $false
    }
    $client.EndConnect($connection)
    return $true
  } catch {
    return $false
  } finally {
    $client.Dispose()
  }
}

function Ensure-EnvironmentFile {
  if (Test-Path -LiteralPath $envFile) {
    return
  }

  Write-Step "Criando configuracao local em .env..."
  $randomBytes = New-Object byte[] 48
  $randomGenerator = [System.Security.Cryptography.RandomNumberGenerator]::Create()
  try {
    $randomGenerator.GetBytes($randomBytes)
  } finally {
    $randomGenerator.Dispose()
  }
  $secret = [Convert]::ToBase64String($randomBytes)
  $contents = @"
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/comex_connect_joinville?schema=public"
NEXTAUTH_URL="$appUrl"
NEXTAUTH_SECRET="$secret"
TRUST_PROXY="false"
"@
  [System.IO.File]::WriteAllText(
    $envFile,
    $contents,
    (New-Object System.Text.UTF8Encoding($false))
  )
}

function New-AuthenticationSecret {
  $randomBytes = New-Object byte[] 48
  $randomGenerator = [System.Security.Cryptography.RandomNumberGenerator]::Create()
  try {
    $randomGenerator.GetBytes($randomBytes)
  } finally {
    $randomGenerator.Dispose()
  }
  return [Convert]::ToBase64String($randomBytes)
}

function Ensure-StrongAuthenticationSecret {
  $lines = @(Get-Content -LiteralPath $envFile)
  $secretIndex = -1
  $currentSecret = ""

  for ($index = 0; $index -lt $lines.Count; $index++) {
    if ($lines[$index] -match '^\s*NEXTAUTH_SECRET\s*=\s*(.*)$') {
      $secretIndex = $index
      $currentSecret = $Matches[1].Trim().Trim('"').Trim("'")
      break
    }
  }

  $secretIsWeak =
    $currentSecret.Length -lt 32 -or
    $currentSecret -match 'troque|replace|example|changeme|substitua'

  if (-not $secretIsWeak) {
    return $false
  }

  Write-Step "Substituindo o segredo de exemplo por um segredo seguro..."
  $newSecretLine = "NEXTAUTH_SECRET=`"$(New-AuthenticationSecret)`""
  if ($secretIndex -ge 0) {
    $lines[$secretIndex] = $newSecretLine
  } else {
    $lines += $newSecretLine
  }

  [System.IO.File]::WriteAllLines(
    $envFile,
    $lines,
    (New-Object System.Text.UTF8Encoding($false))
  )
  return $true
}

function Import-EnvironmentFile {
  foreach ($rawLine in Get-Content -LiteralPath $envFile) {
    $line = $rawLine.Trim()
    if (-not $line -or $line.StartsWith("#")) {
      continue
    }

    $separator = $line.IndexOf("=")
    if ($separator -lt 1) {
      continue
    }

    $name = $line.Substring(0, $separator).Trim()
    $value = $line.Substring($separator + 1).Trim()
    if ($name -notmatch '^[A-Za-z_][A-Za-z0-9_]*$') {
      continue
    }

    if (
      $value.Length -ge 2 -and
      (($value.StartsWith('"') -and $value.EndsWith('"')) -or
        ($value.StartsWith("'") -and $value.EndsWith("'")))
    ) {
      $value = $value.Substring(1, $value.Length - 2)
    }

    [Environment]::SetEnvironmentVariable($name, $value, "Process")
  }
}

function Test-UsesLocalDatabase {
  $contents = [System.IO.File]::ReadAllText($envFile)
  return $contents -match '(?im)^\s*DATABASE_URL\s*=\s*["'']?postgres(?:ql)?://[^@\r\n]+@(localhost|127\.0\.0\.1)(?=[:/?"''])'
}

function Ensure-DockerDatabase {
  if (Test-TcpPort "localhost" 5432) {
    Write-Step "PostgreSQL local ja esta disponivel; Docker nao precisa iniciar o banco."
    return
  }

  $dockerCommand = Get-Command docker.exe -ErrorAction SilentlyContinue
  if (-not $dockerCommand) {
    throw "Docker nao foi encontrado. Instale ou abra o Docker Desktop e tente novamente."
  }

  & $dockerCommand.Source info *> $null
  if ($LASTEXITCODE -ne 0) {
    $dockerDesktop = Join-Path $env:ProgramFiles "Docker\Docker\Docker Desktop.exe"
    if (-not (Test-Path -LiteralPath $dockerDesktop)) {
      throw "Docker Desktop esta fechado e o executavel nao foi encontrado."
    }

    Write-Step "Abrindo o Docker Desktop..."
    Start-Process -FilePath $dockerDesktop -WindowStyle Hidden | Out-Null

    $dockerReady = $false
    for ($attempt = 0; $attempt -lt 60; $attempt++) {
      Start-Sleep -Seconds 2
      & $dockerCommand.Source info *> $null
      if ($LASTEXITCODE -eq 0) {
        $dockerReady = $true
        break
      }
    }

    if (-not $dockerReady) {
      throw "Docker Desktop nao ficou pronto dentro de dois minutos."
    }
  }

  Write-Step "Iniciando o PostgreSQL no Docker..."
  Invoke-Checked $dockerCommand.Source @("compose", "up", "-d", "db")

  $databaseReady = $false
  for ($attempt = 0; $attempt -lt 30; $attempt++) {
    & $dockerCommand.Source exec comex-connect-postgres pg_isready -U postgres -d comex_connect_joinville *> $null
    if ($LASTEXITCODE -eq 0) {
      $databaseReady = $true
      break
    }
    Start-Sleep -Seconds 1
  }

  if (-not $databaseReady) {
    throw "O PostgreSQL nao ficou pronto dentro de 30 segundos."
  }
}

function Find-OperaGx {
  $candidates = @(
    (Join-Path $env:LOCALAPPDATA "Programs\Opera GX\opera.exe"),
    (Join-Path $env:LOCALAPPDATA "Programs\Opera GX\launcher.exe"),
    (Join-Path $env:ProgramFiles "Opera GX\launcher.exe"),
    (Join-Path ([Environment]::GetFolderPath("ProgramFilesX86")) "Opera GX\launcher.exe")
  )

  foreach ($candidate in $candidates) {
    if ($candidate -and (Test-Path -LiteralPath $candidate)) {
      return $candidate
    }
  }

  return $null
}

function Test-BuildRequired {
  if (-not (Test-Path -LiteralPath $serverFile) -or -not (Test-Path -LiteralPath $buildMarker)) {
    return $true
  }

  $buildTime = (Get-Item -LiteralPath $buildMarker).LastWriteTimeUtc
  $watchedFiles = @(
    (Join-Path $projectRoot "package.json"),
    (Join-Path $projectRoot "package-lock.json"),
    (Join-Path $projectRoot "next.config.ts"),
    (Join-Path $projectRoot "scripts\prepare-standalone.mjs")
  )
  $watchedDirectories = @(
    (Join-Path $projectRoot "src"),
    (Join-Path $projectRoot "prisma")
  )

  foreach ($file in $watchedFiles) {
    if ((Test-Path -LiteralPath $file) -and (Get-Item -LiteralPath $file).LastWriteTimeUtc -gt $buildTime) {
      return $true
    }
  }

  foreach ($directory in $watchedDirectories) {
    $newerFile = Get-ChildItem -LiteralPath $directory -Recurse -File | Where-Object {
      $_.LastWriteTimeUtc -gt $buildTime
    } | Select-Object -First 1
    if ($newerFile) {
      return $true
    }
  }

  return $false
}

try {
  Write-Step "Preparando o Comex Connect..."
  Ensure-EnvironmentFile
  $configurationChanged = Ensure-StrongAuthenticationSecret
  Import-EnvironmentFile

  $nodeCommand = Get-Command node.exe -ErrorAction SilentlyContinue
  $npmCommand = Get-Command npm.cmd -ErrorAction SilentlyContinue
  if (-not $nodeCommand -or -not $npmCommand) {
    throw "Node.js e npm precisam estar instalados e disponiveis no PATH."
  }

  if (Test-UsesLocalDatabase) {
    Ensure-DockerDatabase
  } else {
    Write-Step "Banco remoto configurado; Docker local nao e necessario."
  }

  if (-not (Test-Path -LiteralPath (Join-Path $projectRoot "node_modules\next\package.json"))) {
    Write-Step "Instalando dependencias pela primeira vez..."
    Invoke-Checked $npmCommand.Source @("ci")
  }

  $generatedClient = Join-Path $projectRoot "src\generated\prisma\client.ts"
  $schemaFile = Join-Path $projectRoot "prisma\schema.prisma"
  if (
    -not (Test-Path -LiteralPath $generatedClient) -or
    (Get-Item -LiteralPath $schemaFile).LastWriteTimeUtc -gt (Get-Item -LiteralPath $generatedClient).LastWriteTimeUtc
  ) {
    Write-Step "Gerando o cliente Prisma..."
    Invoke-Checked $npmCommand.Source @("run", "prisma:generate")
  }

  Write-Step "Aplicando atualizacoes seguras do banco..."
  $npxCommand = Get-Command npx.cmd -ErrorAction Stop
  Invoke-Checked $npxCommand.Source @("prisma", "migrate", "deploy")

  $buildRequired = Test-BuildRequired
  if (($buildRequired -or $configurationChanged) -and (Test-Path -LiteralPath $pidFile)) {
    $previousPid = 0
    if ([int]::TryParse((Get-Content -LiteralPath $pidFile -Raw).Trim(), [ref]$previousPid)) {
      $previousProcess = Get-Process -Id $previousPid -ErrorAction SilentlyContinue
      $previousDetails = Get-CimInstance Win32_Process -Filter "ProcessId = $previousPid" -ErrorAction SilentlyContinue
      if (
        $previousProcess -and
        $previousDetails -and
        $previousDetails.CommandLine -like "*.next/standalone/server.js*"
      ) {
        Write-Step "Encerrando o servidor antigo antes da compilacao..."
        Stop-Process -Id $previousPid
        Wait-Process -Id $previousPid -ErrorAction SilentlyContinue
      }
    }
    Remove-Item -LiteralPath $pidFile -Force -ErrorAction SilentlyContinue
  }

  if ($buildRequired) {
    Write-Step "Gerando a versao otimizada do projeto..."
    Invoke-Checked $npmCommand.Source @("run", "build")
  } else {
    Write-Step "Build otimizado ja esta atualizado."
  }

  $trackedProcess = $null
  if (Test-Path -LiteralPath $pidFile) {
    $savedPid = 0
    if ([int]::TryParse((Get-Content -LiteralPath $pidFile -Raw).Trim(), [ref]$savedPid)) {
      $trackedProcess = Get-Process -Id $savedPid -ErrorAction SilentlyContinue
    }
  }

  if (-not $trackedProcess -and -not (Test-WebApp)) {
    Write-Step "Iniciando o servidor..."
    $logsDirectory = Join-Path $projectRoot ".next\logs"
    New-Item -ItemType Directory -Path $logsDirectory -Force | Out-Null
    $standardOutput = Join-Path $logsDirectory "server.out.log"
    $standardError = Join-Path $logsDirectory "server.error.log"
    $env:PORT = "3000"
    $env:HOSTNAME = "127.0.0.1"

    $trackedProcess = Start-Process `
      -FilePath $nodeCommand.Source `
      -ArgumentList ".next/standalone/server.js" `
      -WorkingDirectory $projectRoot `
      -WindowStyle Hidden `
      -RedirectStandardOutput $standardOutput `
      -RedirectStandardError $standardError `
      -PassThru

    [System.IO.File]::WriteAllText($pidFile, [string]$trackedProcess.Id)

    $serverReady = $false
    for ($attempt = 0; $attempt -lt 40; $attempt++) {
      if ($trackedProcess.HasExited) {
        $errorDetails = if (Test-Path -LiteralPath $standardError) {
          (Get-Content -LiteralPath $standardError -Tail 20) -join [Environment]::NewLine
        } else {
          "Sem detalhes no arquivo de log."
        }
        throw "O servidor encerrou durante a inicializacao.`n$errorDetails"
      }
      if (Test-WebApp) {
        $serverReady = $true
        break
      }
      Start-Sleep -Milliseconds 500
    }

    if (-not $serverReady) {
      throw "O servidor nao respondeu em $healthUrl dentro de 20 segundos."
    }
  } else {
    Write-Step "O servidor ja esta em execucao."
  }

  if (-not $SkipBrowser) {
    $operaGx = Find-OperaGx
    if ($operaGx) {
      Write-Step "Abrindo no Opera GX..."
      Start-Process -FilePath $operaGx -ArgumentList $appUrl | Out-Null
    } else {
      Write-Warning "Opera GX nao foi encontrado. Abrindo no navegador padrao."
      Start-Process $appUrl | Out-Null
    }
  }

  Write-Host ""
  Write-Host "Comex Connect iniciado com sucesso em $appUrl" -ForegroundColor Green
  Write-Host "Para encerrar, clique em PARAR_COMEX.bat." -ForegroundColor Green
  exit 0
} catch {
  Write-Host ""
  Write-Host "ERRO: $($_.Exception.Message)" -ForegroundColor Red
  exit 1
}
