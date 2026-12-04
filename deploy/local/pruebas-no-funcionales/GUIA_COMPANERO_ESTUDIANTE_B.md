# Guía completa desde cero para levantar Millast y ejecutar el trabajo supletorio

Esta guía está pensada para **Jonathan Fabricio Ojeda Castillo (Estudiante B)** o cualquier integrante que **nunca haya levantado este proyecto**. Explica desde cero cómo instalar requisitos, clonar los repositorios, levantar **PostgreSQL + API + Web con Docker Compose**, verificar variables de entorno y dependencias, y ejecutar paso a paso todas las pruebas no funcionales exigidas en el PDF (**solo en entorno local**, nunca contra producción ni terceros).

---

## 1. Requisitos previos y verificación

Antes de empezar, verifica en PowerShell qué tienes instalado:

| Herramienta | Requerida para | Verificación en PowerShell |
|---|---|---|
| **Git** | Clonar repositorios y cambiar de rama | `git --version` |
| **Docker Desktop** (abierto, estado *"Engine running"*) | Base de datos PostgreSQL 18.6, API, Web y OWASP ZAP | `docker --version; docker compose version; docker info` |
| **Node.js 24+** y **npm** | Scripts de accesibilidad (Lighthouse + axe) y compatibilidad | `node -v; npm -v` |
| **Google Chrome** | Auditoría Lighthouse / axe y compatibilidad | `Test-Path "C:\Program Files\Google\Chrome\Application\chrome.exe"` |
| **Puertos `3000` y `5173` libres** | API (`:3000`) y Web (`:5173`) | `Get-NetTCPConnection -LocalPort 3000,5173 -ErrorAction SilentlyContinue` |
| **Java 17+ y Apache JMeter 5.6.3** *(opcional)* | Solo si deseas re-ejecutar las pruebas de rendimiento del Estudiante A | `java -version` |

> Si el comando de puertos devuelve algo vacío, significa que **los puertos 3000 y 5173 están libres**.

---

## 2. Clonar los dos repositorios en la misma carpeta padre

El archivo `docker compose` busca la carpeta del frontend **al lado** del backend. Ambos repositorios deben quedar hermanos dentro de la misma carpeta (por ejemplo `C:\Millast\` para evitar rutas largas en Windows):

```powershell
mkdir C:\Millast
cd C:\Millast

git clone https://github.com/CristianDDGA/GPIS-proyecto-final-ultima-milla-backend.git
git clone https://github.com/CristianDDGA/GPIS-proyecto-final-ultima-milla-frontend.git
```

Estructura esperada:

```text
C:\Millast\
├── GPIS-proyecto-final-ultima-milla-backend\
└── GPIS-proyecto-final-ultima-milla-frontend\
```

### Cambiar a las ramas correctas (IMPORTANTE: activar `core.longpaths` en Windows)

Los reportes HTML de JMeter tienen rutas profundas que superan los 260 caracteres en Windows. Activa `core.longpaths` antes del `checkout`:

```powershell
# 1) Backend -> rama del trabajo de recuperación
cd C:\Millast\GPIS-proyecto-final-ultima-milla-backend
git config core.longpaths true
git fetch origin
git checkout -B "branch/trabajo-recuperación" "origin/branch/trabajo-recuperación"

# 2) Frontend -> mantener en develop
cd C:\Millast\GPIS-proyecto-final-ultima-milla-frontend
git checkout develop
git pull origin develop
```

Verifica que exista el paquete de base de datos en el backend (contiene las 20 migraciones SQL):

```powershell
Test-Path C:\Millast\GPIS-proyecto-final-ultima-milla-backend\.ci\database-package.zip
# Debe responder: True
```

---

## 3. Levantar los contenedores con Docker Compose (Base de datos + API + Web)

Millast **sí necesita su base de datos PostgreSQL** para funcionar (usuarios, zonas, catálogo, pedidos, rutas). Todo el stack está definido en `deploy\local\compose.yaml` con 3 contenedores conectados entre sí:

1. **`millast_local-db-1`**: PostgreSQL 18.6 Alpine. En el primer arranque crea los roles (`logistica_admin`, `logistica_app`, `logistica_worker`, `logistica_readonly`) y ejecuta automáticamente las **20 migraciones** (`001` a `020`).
2. **`millast_local-api-1`**: Backend Express/TypeScript en `http://localhost:3000`.
3. **`millast_local-web-1`**: Frontend React/Vite compilado y servido por `nginx` en `http://localhost:5173`.

### Opción A (Recomendada — automática con el script oficial)

Con **Docker Desktop abierto**, ejecuta:

```powershell
cd C:\Millast\GPIS-proyecto-final-ultima-milla-backend\deploy\local
powershell -ExecutionPolicy Bypass -File .\Iniciar-Millast.ps1
```

Este script hace todo automáticamente:
1. Comprueba que Docker Desktop responde.
2. Descomprime `.ci\database-package.zip` en `deploy\local\db-package\`.
3. Genera `deploy\local\.env` con contraseñas y `JWT_SECRET` aleatorios seguros.
4. Ejecuta `docker compose up -d --wait --build`.
5. Crea el usuario administrador inicial `admin@millast.local`.

### Opción B (Comandos manuales de Docker Compose para operar/depurar)

Una vez que `deploy\local\.env` y `deploy\local\db-package\` fueron creados en el paso anterior, puedes gestionar los contenedores directamente con `docker compose` desde `deploy\local`:

```powershell
# Levantar / reconstruir y esperar a que db, api y web estén healthy
docker compose up -d --build --wait

# Ver estado de los 3 contenedores (todos deben estar "Up" / "healthy")
docker compose ps

# Ver logs en vivo si algo falla
docker compose logs -f api
docker compose logs -f db
docker compose logs -f web

# Apagar conservando los datos de la base
docker compose down

# Reiniciar de cero borrando la base local (solo si necesitas limpiar todo)
docker compose down -v
powershell -ExecutionPolicy Bypass -File .\Iniciar-Millast.ps1
```

---

## 4. Verificación de variables de entorno (`deploy/local/.env`)

El archivo `deploy\local\.env` es generado por `Iniciar-Millast.ps1` y **no se versiona en Git** (está en `.gitignore`). Comprueba que todas las variables requeridas estén presentes y sin valores vacíos críticos:

```powershell
cd C:\Millast\GPIS-proyecto-final-ultima-milla-backend\deploy\local
$requeridas = @(
  'POSTGRES_PASSWORD','APP_PASSWORD','WORKER_PASSWORD','READONLY_PASSWORD',
  'JWT_SECRET','ADMIN_EMAIL','ADMIN_PASSWORD','FRONTEND_DIR','WEB_DOCKERFILE',
  'API_PORT','WEB_PORT','EMAIL_VERIFICATION_REQUIRED'
)
$vars = @{}
Get-Content .env | Where-Object { $_ -match '^\s*([A-Z_]+)=(.*)$' } | ForEach-Object { $vars[$Matches[1]] = $Matches[2].Trim() }
foreach ($k in $requeridas) {
  $ok = if ($vars[$k]) { 'OK' } else { 'FALTA' }
  Write-Host ("{0,-28} : {1}" -f $k, $ok)
}
```

### Detalle de cada variable en `deploy/local/.env`

| Variable | Propósito | Valor típico |
|---|---|---|
| `POSTGRES_PASSWORD` | Clave del rol administrador de PostgreSQL (`logistica_admin`) | Aleatoria (32 hex) |
| `APP_PASSWORD` | Clave del rol usado por la API (`logistica_app`) | Aleatoria (32 hex) |
| `WORKER_PASSWORD` | Clave del rol `logistica_worker` | Aleatoria (32 hex) |
| `READONLY_PASSWORD` | Clave del rol de solo lectura | Aleatoria (32 hex) |
| `JWT_SECRET` | Secreto para firmar tokens JWT de sesión | Aleatoria (64 hex) |
| `ADMIN_EMAIL` | Correo del administrador local | `admin@millast.local` |
| `ADMIN_PASSWORD` | Contraseña del administrador local | Aleatoria con mayúscula/dígito |
| `FRONTEND_DIR` | Ruta absoluta al repositorio del frontend (con `/`) | `C:/Millast/GPIS-proyecto-final-ultima-milla-frontend` |
| `WEB_DOCKERFILE` | Ruta absoluta a `deploy/local/Dockerfile.web` (con `/`) | `.../deploy/local/Dockerfile.web` |
| `API_PORT` | Puerto local de la API | `3000` |
| `WEB_PORT` | Puerto local de la Web | `5173` |
| `EMAIL_VERIFICATION_REQUIRED` | Desactiva envío SMTP real para registrar clientes locales en pruebas | `false` |
| `VITE_GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_ID` | Opcional (puede quedar vacío en local) | `""` |

Para ver tu contraseña de administrador local:

```powershell
Select-String -Path .\deploy\local\.env -Pattern '^ADMIN_(EMAIL|PASSWORD)='
```

> **Regla de seguridad:** **NUNCA** hagas `git add -f .env` ni compartas tus contraseñas en capturas públicas.

---

## 5. Verificar que el sistema responde y sembrar datos mínimos

1. **Comprobar salud de API y Web:**

   ```powershell
   Invoke-RestMethod http://localhost:3000/health
   # Debe devolver: status : ok

   (Invoke-WebRequest http://localhost:5173 -UseBasicParsing).StatusCode
   # Debe devolver: 200
   ```

2. **Abrir en el navegador:** entra a <http://localhost:5173> e inicia sesión con `admin@millast.local` y tu `ADMIN_PASSWORD`.
3. **Crear datos base** (tu base local arranca vacía, solo con el administrador):
   - Desde la web (o con el siguiente bloque PowerShell), crea **1 zona con cobertura** y **2 productos** para que las pantallas de Admin y Tienda tengan contenido real al auditar:

   ```powershell
   cd C:\Millast\GPIS-proyecto-final-ultima-milla-backend\deploy\local
   $vars = @{}
   Get-Content .env | Where-Object { $_ -match '^\s*([A-Z_]+)=(.*)$' } | ForEach-Object { $vars[$Matches[1]] = $Matches[2].Trim() }
   $login = Invoke-RestMethod http://localhost:3000/auth/login -Method Post -ContentType 'application/json' -Body (@{ email = $vars['ADMIN_EMAIL']; password = $vars['ADMIN_PASSWORD'] } | ConvertTo-Json)
   $h = @{ Authorization = "Bearer $($login.token)" }

   $z = Invoke-RestMethod http://localhost:3000/zones -Method Post -Headers $h -ContentType 'application/json' -Body (@{ name = 'Quito Norte - Inaquito' } | ConvertTo-Json)
   Invoke-RestMethod "http://localhost:3000/zones/$($z.id)/coverage" -Method Put -Headers $h -ContentType 'application/json' -Body (@{ coverage = @{ latitude = -0.1807; longitude = -78.4678; radiusKm = 8 } } | ConvertTo-Json) | Out-Null

   $cat = Invoke-RestMethod http://localhost:3000/store/admin/categories -Method Post -Headers $h -ContentType 'application/json' -Body (@{ name = 'Tecnologia y Hogar' } | ConvertTo-Json)
   Invoke-RestMethod http://localhost:3000/store/admin/products -Method Post -Headers $h -ContentType 'application/json' -Body (@{ sku = 'MILL-AUD-001'; name = 'Audifonos Inalambricos Studio'; description = 'Cancelacion activa de ruido.'; categoryId = $cat.id; priceCents = 6999; stock = 15 } | ConvertTo-Json) | Out-Null
   Invoke-RestMethod http://localhost:3000/store/admin/products -Method Post -Headers $h -ContentType 'application/json' -Body (@{ sku = 'MILL-LAMP-002'; name = 'Lampara LED Inteligente'; description = 'Iluminacion WiFi regulable.'; categoryId = $cat.id; priceCents = 3450; stock = 20 } | ConvertTo-Json) | Out-Null
   Write-Host "Datos base creados correctamente." -ForegroundColor Green
   ```

---

## 6. Instalar y verificar dependencias de las pruebas no funcionales

Todas las pruebas están dentro de `deploy\local\pruebas-no-funcionales\`.

### A. Dependencias de Seguridad (OWASP ZAP — Estudiante B)
No requiere instalar nada extra en Windows aparte de **Docker Desktop**. Para pre-descargar la imagen oficial de OWASP ZAP (opcional; el script la baja automáticamente si no la tienes):

```powershell
docker pull ghcr.io/zaproxy/zaproxy:stable
```

### B. Dependencias de Accesibilidad (Lighthouse + axe-core — Estudiante B)

```powershell
cd C:\Millast\GPIS-proyecto-final-ultima-milla-backend\deploy\local\pruebas-no-funcionales\accesibilidad
npm install
```

Esto instala `playwright`, `@axe-core/playwright` y `lighthouse` (usa tu Google Chrome instalado, así que no descarga navegadores pesados adicionales).

### C. Dependencias de Compatibilidad (Estudiante A — opcional si deseas repetirla)

```powershell
cd C:\Millast\GPIS-proyecto-final-ultima-milla-backend\deploy\local\pruebas-no-funcionales\compatibilidad
npm install
npx playwright install firefox webkit
```

---

## 7. Ejecutar las pruebas exigidas en el PDF (solo en local)

> **Regla obligatoria del PDF:** Todas las pruebas de seguridad y rendimiento se ejecutan **exclusivamente contra `localhost`** (`:3000` y `:5173`). Ejecuta una suite a la vez (no en paralelo).

### 1) Seguridad básica con OWASP ZAP (Estudiante B — Entregable 4)

```powershell
cd C:\Millast\GPIS-proyecto-final-ultima-milla-backend\deploy\local\pruebas-no-funcionales\seguridad
powershell -ExecutionPolicy Bypass -File .\Ejecutar-Seguridad-ZAP.ps1
```

- Escanea automáticamente **API (`:3000`)** con 33 rutas (anónimas y autenticadas con JWT) y **Web (`:5173`)**.
- Genera los reportes en `seguridad\resultados\`:
  - `zap-api-report.html` / `.json` / `.md`
  - `zap-web-report.html` / `.json` / `.md`
- El análisis completo mapeado a **OWASP Top 10:2021** ya está documentado en `04-Seguridad-ZAP.md`.

### 2) Accesibilidad WCAG 2.1 AA con Lighthouse y axe-core (Estudiante B — Entregable 5)

```powershell
cd C:\Millast\GPIS-proyecto-final-ultima-milla-backend\deploy\local\pruebas-no-funcionales\accesibilidad
powershell -ExecutionPolicy Bypass -File .\Ejecutar-Accesibilidad.ps1
```

- Audita las **5 pantallas** exigidas (`01-login`, `02-admin-zonas`, `03-admin-pedidos`, `04-cliente-tienda`, `05-cliente-mis-pedidos`).
- Genera los 5 reportes HTML/JSON de **Lighthouse**, los 5 JSON de **axe-core** y `resumen-accesibilidad.json` en `accesibilidad\resultados\`.
- El análisis consolidado frente al umbral **CA-10** (Lighthouse ≥ 90 y 0 violaciones críticas) ya está documentado en `05-Accesibilidad.md`.

### 3) Pruebas del Estudiante A (ya ejecutadas y versionadas en esta rama)
- **Rendimiento (JMeter):** `rendimiento\carga.jmx`, `estres.jmx`, `volumen.jmx` + resultados en `rendimiento\resultados\` + `02-Rendimiento-JMeter.md`. Para repetirlas: `cd rendimiento; .\Ejecutar-Rendimiento.ps1 -JMeter C:\ruta\apache-jmeter-5.6.3`.
- **Compatibilidad:** `compatibilidad\compatibilidad.mjs` + 48 capturas en `compatibilidad\evidencias\` + `03-Compatibilidad.md`. Para repetirla: `cd compatibilidad; node compatibilidad.mjs`.

---

## 8. Qué entregables ya están listos y qué queda para cerrar juntos

- **Ya completados en `branch/trabajo-recuperación`:**
  1. `01-Plan-de-Pruebas-No-Funcionales.md` (Plan ISO/IEC/IEEE 29119-3, 8 riesgos, 10 criterios medibles)
  2. `02-Rendimiento-JMeter.md` + `rendimiento/` (3 escenarios `.jmx` + `.jtl` + reportes HTML)
  3. `03-Compatibilidad.md` + `compatibilidad/` (4 navegadores × 2 tamaños × 6 pantallas = 48 capturas)
  4. `04-Seguridad-ZAP.md` + `seguridad/` (reportes ZAP API + Web + 7 hallazgos analizados con OWASP Top 10:2021)
  5. `05-Accesibilidad.md` + `accesibilidad/` (Lighthouse 96–100/100 + axe 0 críticas en 5 pantallas)
  6. `06-Registro-de-Problemas.md` (`P-01`–`P-11` consolidados de ambos estudiantes)
- **Pendiente de cierre conjunto:**
  7. Completar `07-Informe-Final.md` (comparación final `CA-01`–`CA-10` y decisión justificada de implantación).
  8. Grabar el **video de máximo 15 minutos** mostrando la ejecución en local, los reportes HTML (JMeter, ZAP, Lighthouse) y el resumen de hallazgos.

---

## 9. Solución de problemas frecuentes

| Síntoma / error | Causa | Solución |
|---|---|---|
| `Filename too long` al hacer `git checkout` | Rutas largas de los assets HTML de JMeter en Windows | Ejecuta `git config core.longpaths true` y luego `git checkout -f "branch/trabajo-recuperación"` |
| `Docker no responde` | Docker Desktop cerrado o iniciando | Abre Docker Desktop, espera a que diga *Engine running* y reintenta |
| `No encuentro el repositorio del frontend` | Frontend y backend no están en la misma carpeta padre | Pon ambos repos en la misma carpeta o ejecuta `$env:FRONTEND_DIR="C:\ruta\al\frontend"` antes de `Iniciar-Millast.ps1` |
| Puerto `3000` o `5173` ocupado | Otro servicio usa esos puertos | Cierra ese proceso o inicia con `.\Iniciar-Millast.ps1 -ApiPort 3100 -WebPort 5273` |
| El botón *"Continuar con Google"* muestra error 403 en local | Google OAuth solo autoriza el dominio de producción | Normal en local; inicia sesión con correo y contraseña (`admin@millast.local`) |
| `npm install` falla en `accesibilidad/` | Node.js antiguo o sin conexión | Verifica `node -v` (recomendado Node 24+) y vuelve a ejecutar `npm install` |
| Contenedor `api` no levanta | Faltó alguna variable en `deploy\local\.env` | Ejecuta `docker compose logs api`; si `.env` está corrupto, bórralo y corre `.\Iniciar-Millast.ps1` de nuevo |
