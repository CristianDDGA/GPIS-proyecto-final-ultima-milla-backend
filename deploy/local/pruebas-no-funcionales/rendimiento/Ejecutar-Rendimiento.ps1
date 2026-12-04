# Ejecuta carga, estrés y volumen con JMeter contra el despliegue local y genera el reporte HTML de cada uno.
# Requisitos: el sistema encendido con deploy/local/Iniciar-Millast.ps1 y JMeter 5.6.x (Java 17 o superior).
# Uso:
#   .\Ejecutar-Rendimiento.ps1 -JMeter C:\herramientas\apache-jmeter-5.6.3
#   .\Ejecutar-Rendimiento.ps1 -Escenarios carga          # solo uno
# Las credenciales se leen de deploy/local/.env; no se guardan en los .jmx ni en los resultados.
param(
  [string]$JMeter = $env:JMETER_HOME,
  [string[]]$Escenarios = @('carga', 'estres', 'volumen'),
  # Otro .env si el sistema se encendió desde otra carpeta.
  [string]$EnvFile = (Join-Path $PSScriptRoot '..\..\.env')
)
$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot

$envFile = $EnvFile
if (-not (Test-Path $envFile)) { throw 'No existe deploy/local/.env. Enciende primero el sistema con Iniciar-Millast.ps1.' }
$vars = @{}
Get-Content $envFile | Where-Object { $_ -match '^\s*([A-Z_]+)=(.*)$' } | ForEach-Object { $vars[$Matches[1]] = $Matches[2].Trim() }
$apiPort = if ($vars['API_PORT']) { $vars['API_PORT'] } else { '3000' }
$api = "http://localhost:$apiPort"

$bat = if ($JMeter) { Join-Path $JMeter 'bin\jmeter.bat' } else { (Get-Command jmeter.bat -ErrorAction SilentlyContinue).Source }
if (-not $bat -or -not (Test-Path $bat)) { throw 'No encuentro JMeter. Pasa -JMeter <carpeta de apache-jmeter-5.6.3> o define JMETER_HOME.' }

# Token del administrador y una zona activa con cobertura (si no hay, se crea una en Quito).
$login = Invoke-RestMethod "$api/auth/login" -Method Post -ContentType 'application/json' `
  -Body (@{ email = $vars['ADMIN_EMAIL']; password = $vars['ADMIN_PASSWORD'] } | ConvertTo-Json)
$h = @{ Authorization = "Bearer $($login.token)" }
$zona = (Invoke-RestMethod "$api/zones" -Headers $h).items | Where-Object { $_.isActive -and $_.coverage } | Select-Object -First 1
if (-not $zona) {
  $zona = Invoke-RestMethod "$api/zones" -Method Post -Headers $h -ContentType 'application/json' -Body (@{ name = 'Zona Pruebas Rendimiento' } | ConvertTo-Json)
  Invoke-RestMethod "$api/zones/$($zona.id)/coverage" -Method Put -Headers $h -ContentType 'application/json' `
    -Body (@{ coverage = @{ latitude = -0.1807; longitude = -78.4678; radiusKm = 5 } } | ConvertTo-Json) | Out-Null
  Write-Host "Zona creada para las pruebas: $($zona.id)"
}
# Fecha de entrega: dentro de 15 días (las pruebas crean pedidos en esa fecha).
$fecha = (Get-Date).AddDays(15).ToString('yyyy-MM-dd')

New-Item -ItemType Directory -Force resultados | Out-Null
foreach ($e in $Escenarios) {
  Remove-Item -Recurse -Force "resultados\$e", "resultados\$e.jtl" -ErrorAction SilentlyContinue
  Write-Host "=== $e $(Get-Date -Format T)"
  # El log de JMeter va fuera del repositorio: JMeter escribe en él las propiedades -J, incluida la clave.
  & $bat -n -t "$e.jmx" -j (Join-Path $env:TEMP 'jmeter-millast.log') -l "resultados\$e.jtl" -e -o "resultados\$e" `
    "-JADMIN_EMAIL=$($vars['ADMIN_EMAIL'])" "-JADMIN_PASSWORD=$($vars['ADMIN_PASSWORD'])" `
    "-JZONE_ID=$($zona.id)" "-JDELIVERY_DATE=$fecha" "-JPORT=$apiPort" | Select-String 'summary =|end of run'
}
Write-Host "=== fin $(Get-Date -Format T). Abre resultados\<escenario>\index.html"
