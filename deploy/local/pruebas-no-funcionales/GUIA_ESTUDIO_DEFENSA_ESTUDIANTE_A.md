# Guía y Guión de Defensa en Tiempo Real — Estudiante A (Matías Morales)

**Aplicación evaluada:** Sistema de pedidos y logística de última milla **Millast**  
**Rama del repositorio (backend):** `branch/trabajo-recuperación` (frontend en `develop`)  
**Alcance que defiendes:** Entorno local Docker, Plan de Pruebas No Funcionales (riesgos y umbrales), **Rendimiento (Apache JMeter)**, **Compatibilidad (Playwright / navegadores reales)** y problemas `P-01`–`P-05`.

> **Regla obligatoria de la defensa:** Esta defensa **NO se basa en leer los PDFs entregados**. Todo se demuestra **en tiempo real** sobre el sistema ejecutándose localmente en Docker (`localhost:3000` API, `localhost:5173` Web y PostgreSQL), el código fuente de los scripts y las herramientas en vivo (terminal, JMeter, Playwright y Chrome DevTools).

---

## 1. Preparación previa (2 minutos antes de empezar)

1. Verifica que Docker Desktop esté abierto y el stack local corriendo:
   ```powershell
   docker ps
   Invoke-RestMethod http://localhost:3000/health
   ```
   Si no está encendido, levántalo desde `deploy\local`:
   ```powershell
   powershell -ExecutionPolicy Bypass -File .\Iniciar-Millast.ps1
   ```
2. Deja abiertas **3 ventanas** listas para alternar rápido:
   - **Terminal PowerShell** ubicada en `deploy\local\pruebas-no-funcionales`.
   - **Navegador (Chrome)** con `http://localhost:5173` abierto (sin iniciar sesión todavía, con DevTools listo para abrir con `F12`).
   - **VS Code** con estas 3 pestañas abiertas:
     - `deploy/local/compose.yaml`
     - `deploy/local/pruebas-no-funcionales/rendimiento/generar-jmx.mjs`
     - `deploy/local/pruebas-no-funcionales/compatibilidad/compatibilidad.mjs`

---

## 2. Guión literal para la defensa en tiempo real (~7 minutos)

### Bloque 1 — Sistema real corriendo en Docker (`0:00 – 1:00`)
`[ACCIÓN EN PANTALLA: En PowerShell ejecuta docker ps y Invoke-RestMethod http://localhost:3000/health]`

```powershell
docker ps --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}"
Invoke-RestMethod http://localhost:3000/health
```

> “Buenas tardes Ingeniero, soy Matías Morales. Para demostrar todo en tiempo real sobre el sistema y cumpliendo estrictamente la restricción de no ejecutar pruebas contra producción ni sitios de terceros, aquí tenemos el entorno **Millast** levantado localmente con Docker: base de datos PostgreSQL 18.6 con las 20 migraciones, la API REST respondiendo `status: ok` en `http://localhost:3000/health` y la aplicación web React en `http://localhost:5173`.”

`[ACCIÓN EN PANTALLA: Cambia a VS Code y muestra brevemente deploy/local/compose.yaml]`

> “Desde el **Plan de Pruebas No Funcionales (ISO/IEC/IEEE 29119-3)** definimos este despliegue local como entorno de pruebas, identificamos **8 riesgos** (`R1` a `R8`) —incluyendo la saturación bajo picos concurrentes (`R1`), el crecimiento del listado de pedidos (`R2`), desbordamientos en navegadores (`R3`) y el límite de 20 inicios de sesión por minuto por IP (`R8`)— y establecimos **10 criterios de aceptación medibles** (`CA-01` a `CA-10`).”

---

### Bloque 2 — Rendimiento en tiempo real con Apache JMeter (`1:00 – 3:50`)
`[ACCIÓN EN PANTALLA: Abre en VS Code deploy/local/pruebas-no-funcionales/rendimiento/generar-jmx.mjs]`

- **Señala líneas `126–151` (`setUp Thread Group`):**
  > “Para las pruebas de rendimiento con **Apache JMeter 5.6.3**, diseñamos los tres planes de forma reproducible en `generar-jmx.mjs`. Primero, en este `setUp Thread Group` la herramienta inicia sesión **una sola vez** y comparte el token JWT entre todos los usuarios virtuales; así mitigamos el riesgo `R8` sin desactivar el límite de intentos de login de la API.”
- **Señala líneas `70–86` y `186–218` (mezcla 80/20 y los 3 escenarios):**
  > “La mezcla realista combina **80 % lecturas** (`GET /store/products`, `/store/categories`, `/zones`, `/orders`) y **20 % escrituras** (`POST /orders` enviando un `Idempotency-Key` UUID único por petición y aserción HTTP `200`/`201`). Con esto generamos las tres cargas aplicadas:
  > - **Carga (`carga.jmx`):** 25 usuarios concurrentes durante 3 minutos con pausa de 0,5 a 1,5 segundos.
  > - **Estrés (`estres.jmx`):** escalones de +50 usuarios cada 60 segundos hasta 200 usuarios sin pausa durante 4 minutos.
  > - **Volumen (`volumen.jmx`):** fase 1 donde 10 usuarios crean 2.000 pedidos nuevos y fase 2 donde 20 usuarios consultan el listado paginado de 100 registros.”

`[ACCIÓN EN PANTALLA: En PowerShell ejecuta esta prueba real en vivo contra la API local y consulta los resultados reales de los .jtl]`

```powershell
# 1) Verificación en vivo de latencia real de la API (login + lecturas + creación de pedido)
$envMap = @{}; Get-Content ..\..\.env | Where-Object { $_ -match '^([A-Z_]+)=(.*)$' } | ForEach-Object { $envMap[$Matches[1]] = $Matches[2].Trim() }
$login = Invoke-RestMethod -Method Post http://localhost:3000/auth/login -ContentType 'application/json' -Body (@{ email=$envMap['ADMIN_EMAIL']; password=$envMap['ADMIN_PASSWORD'] } | ConvertTo-Json)
$hdr = @{ Authorization = "Bearer $($login.token)" }
Measure-Command { Invoke-RestMethod http://localhost:3000/store/products -Headers $hdr | Out-Null } | Select-Object TotalMilliseconds
Measure-Command { Invoke-RestMethod "http://localhost:3000/orders?pageSize=100" -Headers $hdr | Out-Null } | Select-Object TotalMilliseconds

# 2) Métricas reales calculadas en vivo desde los archivos .jtl generados por JMeter
python -c "import csv, numpy as np; [print(n, 'n=', len(r), 'err%=', round(100*sum(not x for _,x in r)/len(r),2), 'media=', round(np.mean([e for e,_ in r])), 'p95=', round(np.percentile([e for e,_ in r],95))) for n,f in [('CARGA','rendimiento/resultados/carga.jtl'),('ESTRES','rendimiento/resultados/estres.jtl'),('VOLUMEN','rendimiento/resultados/volumen.jtl')] for r in [[(int(row['elapsed']), row['success']=='true') for row in csv.DictReader(open(f,encoding='utf-8')) if '(setUp)' not in row['label']]]]"
```

*(Si el docente pide correr JMeter en vivo en ese momento, lanza un escalón corto real desde `rendimiento\` con `.\Ejecutar-Rendimiento.ps1` o `jmeter -n -t carga.jmx ...`.)*

> “Aquí vemos en tiempo real cómo responde la API local ahora mismo y las métricas exactas procesadas directamente desde los logs `.jtl` de JMeter:
> - En **Carga** (3.275 peticiones): **0 % de error** y **`p95 = 22 ms`**, muy por debajo del umbral de `500 ms` (`CA-01` y `CA-02` cumplidos). El rendimiento fue `18,1 pet/s` porque la pausa diseñada de 1 segundo limita matemáticamente el ritmo (`P-05`, defecto de diseño del umbral, no falta de capacidad).
> - En **Estrés** (29.886 peticiones): alcanzamos un pico de **~257 pet/s** con 50 usuarios; a partir de **~100 usuarios sin pausa** aparece la degradación y a 200 usuarios el `p95` sube a **3.346 ms** (`CA-05` incumplido, `P-01`), con **0,31 % de error** (58 errores `503` por saturación del pool de PostgreSQL en `POST /orders` y 34 timeouts). Aun así la API **nunca cayó** y `/health` respondió `200` (`CA-04` cumplido).
> - En **Volumen**: se crearon los **2.000 pedidos** a **353 pedidos/s** con **0 % de error** (`CA-06`). Sin embargo, con miles de registros cargados el listado `GET /orders` pasó de `9 ms` a `441 ms` de media (~49× más lento), cerrando con `p95 = 764 ms`: cumple `CA-07` (`≤ 1.000 ms`), pero con poco margen (`P-02`).”

---

### Bloque 3 — Compatibilidad en tiempo real en navegadores y móvil (`3:50 – 6:05`)
`[ACCIÓN EN PANTALLA: Abre Chrome en http://localhost:5173 y presiona F12 → pestaña Consola]`

> “Ahora demostramos **compatibilidad en tiempo real** directamente en el sistema vivo. Primero, aquí en la pantalla de **Inicio de sesión** abro la Consola de DevTools y se reproduce en vivo el único fallo que registraron los 4 navegadores: el error `403` y `[GSI_LOGGER]: The given origin is not allowed for the given client ID` (`P-03`). Esto ocurre únicamente porque el Client ID de Google OAuth solo autoriza el dominio de producción y no `localhost:5173`. Como voy a comprobar ahora mismo, el inicio de sesión con correo y contraseña funciona perfectamente.”

`[ACCIÓN EN PANTALLA: Inicia sesión en vivo como administrador en http://localhost:5173 → entra a Pedidos → muestra los miles de pedidos reales de la prueba de volumen → presiona Ctrl+Shift+M en DevTools y selecciona tamaño 390×844]`

> “Ya dentro del panel de administrador —donde además se ven los pedidos reales generados en PostgreSQL— activo el modo móvil **`390×844`** y verifico en vivo en la consola que no existe desbordamiento horizontal ejecutando `document.documentElement.scrollWidth <= window.innerWidth`.”

`[ACCIÓN EN PANTALLA: Ejecuta en la Consola de Chrome DevTools:]`
```javascript
document.documentElement.scrollWidth <= window.innerWidth
```

> “Devuelve `true`, confirmando **cero desbordamiento horizontal** y **cero errores de consola** en las vistas internas. Al mismo tiempo, aquí en la parte superior derecha del menú móvil se observa en vivo nuestro hallazgo visual **`P-04`**: la barra de pestañas (*Zonas, Pedidos, Rutas, Despacho...*) se recorta al borde derecho sin flecha ni degradado que indique que se puede deslizar.”

`[ACCIÓN EN PANTALLA: Muestra en VS Code deploy/local/pruebas-no-funcionales/compatibilidad/compatibilidad.mjs líneas 33–52 y 78–93; opcionalmente ejecuta node compatibilidad.mjs si el docente quiere ver los 4 navegadores abriéndose en vivo]`

> “Para automatizar esto en los **4 navegadores reales** —Chrome, Edge, Firefox y WebKit (motor Safari)— en **2 tamaños** (`1366×768` y `390×844`) sobre **6 pantallas** (`48 combinaciones`), usamos `compatibilidad.mjs` con Playwright. El resultado fue **40/48 OK (83 %)** global y **40/40 (100 %)** en todas las pantallas internas, con 0 pantallas en blanco y 0 desbordamientos.”

---

### Bloque 4 — Problemas detectados (`P-01`–`P-05`) y pase a Jonathan (`6:05 – 7:00`)

> “En síntesis, los 5 hallazgos de rendimiento y compatibilidad con su mejora concreta son:
> 1. **`P-01` (Alta):** saturación de PostgreSQL sobre ~100 usuarios en estrés (`p95 = 3.346 ms`); mejora: ajustar `DB_POOL_MAX`, añadir caché corta de 30–60 s en `/zones` y `/store/categories`, y devolver `429 Retry-After`.
> 2. **`P-02` (Media):** `GET /orders` ~49× más lento con volumen; mejora: índice compuesto `orders(delivery_date, created_at)`, paginación por cursor y límite `pageSize ≤ 50`.
> 3. **`P-03` (Media):** origen `localhost` no autorizado en Google OAuth en login; mejora: autorizar origen local o usar Client ID de desarrollo.
> 4. **`P-04` (Baja):** pestañas móviles de administrador sin indicador visual de scroll; mejora: degradado/flecha lateral o menú compacto en `< 480 px`.
> 5. **`P-05` (Baja):** calibrar el umbral `CA-03` al ritmo teórico de la carga modelada.
>
> Con esto demostramos en vivo que el sistema soporta holgadamente la carga normal, el volumen de datos y los 4 navegadores en operación interna. Doy paso a Jonathan para demostrar en tiempo real **seguridad con OWASP ZAP**, **accesibilidad WCAG** y la **recomendación final de implantación**.”

---

## 3. Comandos rápidos si el docente pide ejecutar algo extra en vivo

| Si el docente pide... | Comando exacto en PowerShell |
|---|---|
| Ver los contenedores y salud de la API | `docker ps; Invoke-RestMethod http://localhost:3000/health` |
| Regenerar los 3 archivos `.jmx` en vivo | `cd deploy\local\pruebas-no-funcionales\rendimiento; node generar-jmx.mjs` |
| Ejecutar los 3 escenarios JMeter en vivo | `cd deploy\local\pruebas-no-funcionales\rendimiento; .\Ejecutar-Rendimiento.ps1 -JMeter C:\ruta\apache-jmeter-5.6.3` |
| Ejecutar Playwright en los 4 navegadores en vivo | `cd deploy\local\pruebas-no-funcionales\compatibilidad; node compatibilidad.mjs` |
| Contar pedidos reales en PostgreSQL | `docker exec millast_local-db-1 psql -U logistica_admin -d logistica -c "SELECT count(*) AS total_pedidos FROM logistica.orders;"` |

---

## 4. Preguntas frecuentes de defensa y respuesta en vivo

- **¿Por qué usaron `setUp Thread Group` en JMeter?**  
  Muestra `generar-jmx.mjs` líneas `126–151`: la API bloquea más de 20 logins/min por IP (`R8`). Al iniciar sesión una vez y compartir el JWT, probamos el rendimiento real de `/orders`, `/zones` y `/store/*` sin desactivar la protección contra fuerza bruta.
- **¿Por qué `CA-03` dio 18,1 pet/s si el servidor aguanta más?**  
  Porque `ESC-01` tiene 25 hilos con pausa aleatoria de 0,5–1,5 s (~1 s promedio), cuyo límite matemático es ~20 pet/s. En `ESC-02` (sin pausa) la misma API llegó a **~257 pet/s** con 50 usuarios (`P-05`).
- **¿Dónde está el cuello de botella real del backend?**  
  En PostgreSQL bajo escrituras concurrentes masivas (`POST /orders` sobre 150–200 usuarios sin pausa, generando los 58 `503 PERSISTENCE_UNAVAILABLE`) y en el escaneo/offset de `GET /orders` al crecer el volumen (`P-01`, `P-02`).
- **¿Por qué falló `Inicio de sesión` en los 4 navegadores?**  
  Abre DevTools en `http://localhost:5173` y señala el `403` de Google GSI: es restricción de origen del Client ID de producción en `localhost`, no un defecto de compatibilidad del navegador (`P-03`). Las 40/40 pruebas de vistas internas pasaron al **100 %**.
