<#
  Ejecuta el escaneo básico de seguridad con OWASP ZAP (Docker) SOLO contra el entorno local
  levantado con deploy/local/Iniciar-Millast.ps1 (API :3000 y/o Web :5173).
  Nunca escanea Render, Supabase ni sitios de terceros.

  Uso:
    powershell -ExecutionPolicy Bypass -File .\Ejecutar-Seguridad-ZAP.ps1
    powershell -ExecutionPolicy Bypass -File .\Ejecutar-Seguridad-ZAP.ps1 -Objetivos api
    powershell -ExecutionPolicy Bypass -File .\Ejecutar-Seguridad-ZAP.ps1 -Objetivos web
#>
param(
  [ValidateSet('api', 'web')]
  [string[]]$Objetivos = @('api', 'web'),
  [string]$ZapImage = 'ghcr.io/zaproxy/zaproxy:stable',
  [string]$EnvFile = (Join-Path $PSScriptRoot '..\..\.env')
)

$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot

# 1) Validar Docker encendido
docker info *> $null
if ($LASTEXITCODE -ne 0) {
  throw 'Docker no responde. Abre Docker Desktop, espera a que arranque y vuelve a ejecutar.'
}

# 2) Leer puertos locales desde deploy/local/.env
if (-not (Test-Path $EnvFile)) {
  throw 'No existe deploy/local/.env. Enciende primero el sistema con deploy/local/Iniciar-Millast.ps1.'
}
$vars = @{}
Get-Content $EnvFile | Where-Object { $_ -match '^\s*([A-Z_]+)=(.*)$' } | ForEach-Object { $vars[$Matches[1]] = $Matches[2].Trim() }
$apiPort = if ($vars['API_PORT']) { $vars['API_PORT'] } else { '3000' }
$webPort = if ($vars['WEB_PORT']) { $vars['WEB_PORT'] } else { '5173' }

# 3) Comprobar que la API y la web locales responden
try {
  $health = Invoke-RestMethod "http://localhost:$apiPort/health" -TimeoutSec 5
  if ($health.status -ne 'ok') { throw 'Estado inesperado en /health' }
} catch {
  throw "La API local no responde en http://localhost:$apiPort/health. Enciende Millast con Iniciar-Millast.ps1."
}

$resultadosDir = Join-Path $PSScriptRoot 'resultados'
New-Item -ItemType Directory -Force $resultadosDir | Out-Null

function Show-ZapSummary([string]$jsonPath, [string]$label) {
  if (-not (Test-Path $jsonPath)) { return }
  $data = Get-Content $jsonPath -Raw | ConvertFrom-Json
  $alerts = @()
  foreach ($site in @($data.site)) {
    foreach ($a in @($site.alerts)) { $alerts += $a }
  }
  Write-Host ""
  Write-Host "Resumen de alertas ZAP ($label): $($alerts.Count) tipo(s)" -ForegroundColor Cyan
  foreach ($a in $alerts) {
    Write-Host ("  [{0}] ({1}) {2} — {3} ocurrencia(s)" -f $a.riskdesc, $a.pluginid, $a.name, $a.count)
  }
}

foreach ($obj in $Objetivos) {
  $containerName = "millast-zap-$obj-$PID"
  Write-Host ""
  Write-Host "=== Escaneo OWASP ZAP Baseline ($obj) — $(Get-Date -Format T) ===" -ForegroundColor Green

  if ($obj -eq 'api') {
    $target = "http://host.docker.internal:$apiPort"
    docker run --rm --name $containerName `
      --add-host=host.docker.internal:host-gateway `
      -v "${resultadosDir}:/zap/wrk:rw" `
      -v "${PSScriptRoot}:/zap/cfg:ro" `
      $ZapImage zap-baseline.py `
      -t $target `
      -c /zap/cfg/zap-baseline-local.conf `
      --hook=/zap/cfg/zap-hooks-local.py `
      -r zap-api-report.html `
      -J zap-api-report.json `
      -w zap-api-report.md `
      -m 2 -I
    if ($LASTEXITCODE -gt 2) { throw "ZAP ($obj) fallo con codigo $LASTEXITCODE." }
    Show-ZapSummary (Join-Path $resultadosDir 'zap-api-report.json') 'API'
  } else {
    $target = "http://host.docker.internal:$webPort"
    docker run --rm --name $containerName `
      --add-host=host.docker.internal:host-gateway `
      -v "${resultadosDir}:/zap/wrk:rw" `
      $ZapImage zap-baseline.py `
      -t $target `
      -r zap-web-report.html `
      -J zap-web-report.json `
      -w zap-web-report.md `
      -m 2 -I
    if ($LASTEXITCODE -gt 2) { throw "ZAP ($obj) fallo con codigo $LASTEXITCODE." }
    Show-ZapSummary (Join-Path $resultadosDir 'zap-web-report.json') 'Web'
  }
}

Write-Host ""
Write-Host "=== Fin $(Get-Date -Format T). Reportes guardados en: $resultadosDir ===" -ForegroundColor Green
