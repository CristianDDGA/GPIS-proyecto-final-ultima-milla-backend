<#
  Ejecuta la auditoría de accesibilidad WCAG 2.1 AA (Lighthouse + axe-core) sobre 5 pantallas
  de la web local de Millast levantada con deploy/local/Iniciar-Millast.ps1.

  Uso:
    powershell -ExecutionPolicy Bypass -File .\Ejecutar-Accesibilidad.ps1
#>
param(
  [string]$EnvFile = (Join-Path $PSScriptRoot '..\..\.env')
)

$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot

if (-not (Test-Path $EnvFile)) {
  throw 'No existe deploy/local/.env. Enciende primero el sistema con deploy/local/Iniciar-Millast.ps1.'
}
$vars = @{}
Get-Content $EnvFile | Where-Object { $_ -match '^\s*([A-Z_]+)=(.*)$' } | ForEach-Object { $vars[$Matches[1]] = $Matches[2].Trim() }
$webPort = if ($vars['WEB_PORT']) { $vars['WEB_PORT'] } else { '5173' }

try {
  $resp = Invoke-WebRequest "http://localhost:$webPort" -UseBasicParsing -TimeoutSec 5
  if ($resp.StatusCode -ne 200) { throw "HTTP $($resp.StatusCode)" }
} catch {
  throw "La web local no responde en http://localhost:$webPort. Enciende Millast con Iniciar-Millast.ps1."
}

if (-not (Test-Path (Join-Path $PSScriptRoot 'node_modules'))) {
  Write-Host 'Instalando dependencias de accesibilidad (Playwright, axe-core, Lighthouse)...' -ForegroundColor Cyan
  npm install
  if ($LASTEXITCODE -ne 0) { throw 'Falló npm install en accesibilidad/.' }
}

Write-Host "=== Auditoria de accesibilidad WCAG (5 pantallas) — $(Get-Date -Format T) ===" -ForegroundColor Green
node accesibilidad.mjs
if ($LASTEXITCODE -ne 0) { throw 'La auditoria de accesibilidad termino con error.' }
Write-Host "=== Fin $(Get-Date -Format T). Reportes en resultados\ ===" -ForegroundColor Green
