# Prompt / Guía Ejecutable para IA — Levantar Millast y Completar Trabajo Supletorio (Estudiante B)

> **Instrucción para la IA:** Actúa como ingeniero de QA y DevOps en Windows (PowerShell). Ejecuta los pasos en orden en la PC local de **Jonathan Fabricio Ojeda Castillo (Estudiante B)** para clonar el proyecto **Millast**, levantar **PostgreSQL + API + Web con Docker Compose**, verificar `.env` y dependencias, correr las pruebas no funcionales exigidas en el PDF (**OWASP ZAP** y **Accesibilidad WCAG**) y verificar todos los entregables.

---

## Reglas obligatorias (NO romper)

1. **Solo entorno local:** Ejecutar pruebas de seguridad y rendimiento **únicamente** contra `http://localhost:3000` y `http://localhost:5173`. **NUNCA** contra Render, Supabase ni sitios de terceros.
2. **Nunca subir secretos:** Jamás hagas `git add` de `deploy/local/.env` ni de carpetas `node_modules/`.
3. **Respetar las ramas:**
   - Backend: `branch/trabajo-recuperación`
   - Frontend: `develop`
4. **No ejecutar suites en paralelo:** Correr Accesibilidad primero y OWASP ZAP después.

---

## Paso 1 — Verificar requisitos del equipo

Ejecuta en PowerShell y detente solo si falta algún requisito (indica cómo instalarlo/abrirlo):

```powershell
git --version
docker --version; docker compose version; docker info --format '{{.ServerVersion}}'
node -v; npm -v
Test-Path "C:\Program Files\Google\Chrome\Application\chrome.exe"
Get-NetTCPConnection -LocalPort 3000,5173 -ErrorAction SilentlyContinue
```

Requisitos esperados:
- **Docker Desktop** abierto (*Engine running*).
- **Node.js 24+** y **npm** instalados.
- **Google Chrome** instalado (`True`).
- Puertos **3000** y **5173** libres (salida vacía; si están ocupados, usar `-ApiPort 3100 -WebPort 5273`).

---

## Paso 2 — Clonar ambos repositorios hermanos y cambiar de rama

Ambos repositorios **deben quedar en la misma carpeta padre** (ej. `C:\Millast`) porque `docker compose` busca el frontend junto al backend. Activa `core.longpaths true` en Windows antes del checkout (los reportes HTML de JMeter tienen rutas > 260 caracteres).

```powershell
mkdir C:\Millast -Force | Out-Null
Set-Location C:\Millast

if (-not (Test-Path GPIS-proyecto-final-ultima-milla-backend)) {
  git clone https://github.com/CristianDDGA/GPIS-proyecto-final-ultima-milla-backend.git
}
if (-not (Test-Path GPIS-proyecto-final-ultima-milla-frontend)) {
  git clone https://github.com/CristianDDGA/GPIS-proyecto-final-ultima-milla-frontend.git
}

Set-Location C:\Millast\GPIS-proyecto-final-ultima-milla-backend
git config core.longpaths true
git fetch origin
git checkout -B "branch/trabajo-recuperación" "origin/branch/trabajo-recuperación"
Test-Path .ci\database-package.zip   # Debe devolver True

Set-Location C:\Millast\GPIS-proyecto-final-ultima-milla-frontend
git checkout develop
git pull origin develop
```

---

## Paso 3 — Levantar Base de Datos + API + Web con Docker Compose

El proyecto requiere PostgreSQL (20 migraciones incluidas en `.ci\database-package.zip`). `Iniciar-Millast.ps1` extrae las migraciones, genera `deploy\local\.env`, levanta los 3 contenedores definidos en `deploy\local\compose.yaml` (`millast_local-db-1`, `millast_local-api-1`, `millast_local-web-1`) y crea `admin@millast.local`.

```powershell
Set-Location C:\Millast\GPIS-proyecto-final-ultima-milla-backend\deploy\local
powershell -ExecutionPolicy Bypass -File .\Iniciar-Millast.ps1
docker compose ps
```

Si necesitas operar los contenedores manualmente después:
- Reconstruir/levantar: `docker compose up -d --build --wait`
- Logs en caso de error: `docker compose logs --tail=80 api` / `db` / `web`
- Apagar conservando datos: `docker compose down`

---

## Paso 4 — Verificar variables de entorno (`.env`), salud y datos mínimos

1. Verifica que `deploy\local\.env` tenga las 12 variables obligatorias y que API y Web respondan:

```powershell
Set-Location C:\Millast\GPIS-proyecto-final-ultima-milla-backend\deploy\local
$req = @(
  'POSTGRES_PASSWORD','APP_PASSWORD','WORKER_PASSWORD','READONLY_PASSWORD',
  'JWT_SECRET','ADMIN_EMAIL','ADMIN_PASSWORD','FRONTEND_DIR','WEB_DOCKERFILE',
  'API_PORT','WEB_PORT','EMAIL_VERIFICATION_REQUIRED'
)
$vars = @{}
Get-Content .env | Where-Object { $_ -match '^\s*([A-Z_]+)=(.*)$' } | ForEach-Object { $vars[$Matches[1]] = $Matches[2].Trim() }
$req | ForEach-Object { "{0,-28}: {1}" -f $_, $(if ($vars[$_]) {'OK'} else {'FALTA'}) }

Invoke-RestMethod http://localhost:3000/health                        # Debe responder: status : ok
(Invoke-WebRequest http://localhost:5173 -UseBasicParsing).StatusCode # Debe responder: 200
```

2. Sembrar 1 zona con cobertura y 2 productos en la base local (si está vacía) para que las pantallas de Admin y Cliente tengan datos reales:

```powershell
$login = Invoke-RestMethod http://localhost:3000/auth/login -Method Post -ContentType 'application/json' `
  -Body (@{ email = $vars['ADMIN_EMAIL']; password = $vars['ADMIN_PASSWORD'] } | ConvertTo-Json)
$h = @{ Authorization = "Bearer $($login.token)" }

if (-not (Invoke-RestMethod http://localhost:3000/zones -Headers $h).items.Count) {
  $z = Invoke-RestMethod http://localhost:3000/zones -Method Post -Headers $h -ContentType 'application/json' -Body (@{ name = 'Quito Norte - Inaquito' } | ConvertTo-Json)
  Invoke-RestMethod "http://localhost:3000/zones/$($z.id)/coverage" -Method Put -Headers $h -ContentType 'application/json' `
    -Body (@{ coverage = @{ latitude = -0.1807; longitude = -78.4678; radiusKm = 8 } } | ConvertTo-Json) | Out-Null
}
if (-not (Invoke-RestMethod http://localhost:3000/store/admin/categories -Headers $h).items.Count) {
  $cat = Invoke-RestMethod http://localhost:3000/store/admin/categories -Method Post -Headers $h -ContentType 'application/json' -Body (@{ name = 'Tecnologia y Hogar' } | ConvertTo-Json)
  Invoke-RestMethod http://localhost:3000/store/admin/products -Method Post -Headers $h -ContentType 'application/json' -Body (@{ sku = 'MILL-AUD-001'; name = 'Audifonos Inalambricos Studio'; description = 'Cancelacion activa de ruido.'; categoryId = $cat.id; priceCents = 6999; stock = 15 } | ConvertTo-Json) | Out-Null
  Invoke-RestMethod http://localhost:3000/store/admin/products -Method Post -Headers $h -ContentType 'application/json' -Body (@{ sku = 'MILL-LAMP-002'; name = 'Lampara LED Inteligente'; description = 'Iluminacion regulable WiFi.'; categoryId = $cat.id; priceCents = 3450; stock = 20 } | ConvertTo-Json) | Out-Null
}
```

*(Credenciales para entrar manualmente a `http://localhost:5173`: usuario `admin@millast.local`, clave en `Select-String -Path .\.env -Pattern '^ADMIN_PASSWORD='`.)*

---

## Paso 5 — Instalar dependencias y ejecutar las pruebas del PDF (Estudiante B)

### A. Accesibilidad WCAG 2.1 AA (Lighthouse + axe-core en 5 pantallas — criterio CA-10)
```powershell
Set-Location C:\Millast\GPIS-proyecto-final-ultima-milla-backend\deploy\local\pruebas-no-funcionales\accesibilidad
npm install
powershell -ExecutionPolicy Bypass -File .\Ejecutar-Accesibilidad.ps1
```
- **Resultado esperado:** `resumen-accesibilidad.json` + 5 reportes `lighthouse-*.html/.json` + 5 `axe-*.json` en `accesibilidad\resultados\`.
- **Umbral CA-10:** Lighthouse ≥ 90 en las 5 pantallas y 0 violaciones críticas de axe.

### B. Seguridad básica con OWASP ZAP (API `:3000` + Web `:5173` — criterio CA-09)
```powershell
Set-Location C:\Millast\GPIS-proyecto-final-ultima-milla-backend\deploy\local\pruebas-no-funcionales\seguridad
powershell -ExecutionPolicy Bypass -File .\Ejecutar-Seguridad-ZAP.ps1
```
- **Resultado esperado:** `zap-api-report.{html,json,md}` y `zap-web-report.{html,json,md}` en `seguridad\resultados\`.
- **Umbral CA-09:** 0 alertas de riesgo Alto; mínimo 5 hallazgos reales analizados con categoría **OWASP Top 10:2021**.

---

## Paso 6 — Verificar entregables y completar el cierre pendiente

Dentro de `deploy\local\pruebas-no-funcionales\` verifica que existan todos los archivos:
1. `01-Plan-de-Pruebas-No-Funcionales.md` (ISO/IEC/IEEE 29119-3, 8 riesgos, 10 criterios `CA-01`–`CA-10`) — **Listo**
2. `02-Rendimiento-JMeter.md` + `rendimiento/` (Estudiante A: 3 `.jmx`, `.jtl`, HTML) — **Listo**
3. `03-Compatibilidad.md` + `compatibilidad/` (Estudiante A: 4 navegadores × 2 tamaños = 48 capturas) — **Listo**
4. `04-Seguridad-ZAP.md` + `seguridad/resultados/` (Estudiante B: 7 hallazgos OWASP Top 10) — **Listo (actualizar si cambian conteos en tu corrida)**
5. `05-Accesibilidad.md` + `accesibilidad/resultados/` (Estudiante B: 5 pantallas WCAG 2.1 AA) — **Listo (actualizar si cambian puntajes en tu corrida)**
6. `06-Registro-de-Problemas.md` (`P-01`–`P-05` de A y `P-06`–`P-11` de B) — **Listo**
7. **`07-Informe-Final.md` (PENDIENTE):** Cuando el usuario lo indique, completa en este archivo los nombres (`Matías / @MatiusJBG` y `Jonathan Fabricio Ojeda Castillo`), las filas **CA-09** (ZAP) y **CA-10** (Accesibilidad), la tabla comparativa completa y la **decisión justificada de implantación** (`IMPLANTAR CON CONDICIONES` si hay 0 alertas Altas de ZAP y 0 críticas de axe).
8. **Video (PENDIENTE):** Preparar guion breve (≤ 15 min) recorriendo Millast local (`:5173`), los reportes HTML de JMeter, compatibilidad, OWASP ZAP, Lighthouse y la recomendación final.

### Subir cambios al finalizar (sin `.env` ni `node_modules`)
```powershell
Set-Location C:\Millast\GPIS-proyecto-final-ultima-milla-backend
git status
git add deploy/local/pruebas-no-funcionales
git commit -m "test(no-funcionales): verificacion local y cierre informe final (Estudiante B)"
git push origin "branch/trabajo-recuperación"
```
