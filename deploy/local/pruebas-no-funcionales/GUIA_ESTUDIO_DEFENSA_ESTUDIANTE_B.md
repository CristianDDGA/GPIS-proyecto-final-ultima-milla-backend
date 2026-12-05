# Guía y Guión de Defensa en Tiempo Real — Estudiante B (Jonathan Fabricio Ojeda Castillo)

**Aplicación evaluada:** Sistema de pedidos y logística de última milla **Millast**  
**Rama del repositorio (backend):** `branch/trabajo-recuperación` (frontend en `develop`)  
**Alcance que defiendes:** **Seguridad básica con OWASP ZAP (OWASP Top 10:2021)**, **Accesibilidad WCAG 2.1 AA (Lighthouse + axe-core)**, problemas `P-06`–`P-11` y **Recomendación Final de Implantación**.

> **Regla obligatoria de la defensa:** Esta defensa **NO se basa en leer los PDFs entregados**. Todo se demuestra **en tiempo real** sobre el sistema corriendo localmente en Docker (`localhost:3000` API y `localhost:5173` Web), inspeccionando cabeceras HTTP en vivo, corriendo OWASP ZAP en Docker, inspeccionando el DOM real y ejecutando Google Lighthouse en tiempo real desde Chrome DevTools.

---

## 1. Preparación previa (2 minutos antes de empezar)

1. Verifica que Docker Desktop y Millast estén levantados localmente:
   ```powershell
   docker ps
   Invoke-RestMethod http://localhost:3000/health
   ```
   Si no está encendido, ejecútalo desde `deploy\local`:
   ```powershell
   powershell -ExecutionPolicy Bypass -File .\Iniciar-Millast.ps1
   ```
2. Deja abiertas **3 ventanas** listas para alternar rápido:
   - **Terminal PowerShell** en `deploy\local\pruebas-no-funcionales\seguridad`.
   - **Navegador (Chrome)** con `http://localhost:5173` en pantalla de inicio de sesión (con DevTools listo con `F12` en las pestañas **Elements** y **Lighthouse**).
   - **VS Code** con estas 4 pestañas abiertas:
     - `deploy/local/nginx.conf`
     - `deploy/local/pruebas-no-funcionales/seguridad/Ejecutar-Seguridad-ZAP.ps1`
     - `deploy/local/pruebas-no-funcionales/seguridad/zap-hooks-local.py`
     - `deploy/local/pruebas-no-funcionales/accesibilidad/accesibilidad.mjs`

---

## 2. Guión literal para la defensa en tiempo real (~7 minutos)

### Bloque 1 — Verificación del entorno local seguro (`0:00 – 0:45`)
`[ACCIÓN EN PANTALLA: En PowerShell ejecuta docker ps y prueba el endpoint protegido sin JWT]`

```powershell
docker ps --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}"
curl.exe -i http://localhost:3000/orders
```

> “Buenas tardes Ingeniero, soy Jonathan Ojeda. Continuando sobre el mismo entorno 100 % local en Docker —nunca contra producción ni terceros— voy a demostrar en tiempo real las pruebas de **Seguridad básica con OWASP ZAP**, la auditoría de **Accesibilidad WCAG 2.1 AA** con Lighthouse y axe-core, los hallazgos `P-06` a `P-11` y la **decisión final de implantación**.
>
> Como se observa en vivo, al consultar `GET /orders` sin token la API rechaza inmediatamente con **`401 Unauthorized`** y no expone la cabecera `X-Powered-By`.”

---

### Bloque 2 — Seguridad básica con OWASP ZAP en tiempo real (`0:45 – 3:30`)
`[ACCIÓN EN PANTALLA: En PowerShell inspecciona en vivo las cabeceras HTTP de la Web y de la API]`

```powershell
curl.exe -I http://localhost:5173
curl.exe -I http://localhost:3000/health
```

> “Al inspeccionar en tiempo real las cabeceras HTTP que entrega `http://localhost:5173`, se comprueban directamente los hallazgos de **OWASP Top 10:2021** que detectó OWASP ZAP:
> - Aparece `Server: nginx/...`, exponiendo la versión exacta del servidor (**A05:2021 – Security Misconfiguration**, `P-09`).
> - Faltan **`Content-Security-Policy` (CSP)** (`P-06`), **`X-Frame-Options` / `frame-ancestors`** contra clickjacking (`P-07`), **`Permissions-Policy`** y las cabeceras de aislamiento **`COOP / COEP / CORP`** (`P-09`), todas clasificadas en **A05:2021**.
> - Además, en `index.html` se cargan fuentes y el script de Google GSI sin atributo **Subresource Integrity (SRI)** (**A08:2021 – Software and Data Integrity Failures**, `P-08`).”

`[ACCIÓN EN PANTALLA: Muestra brevemente deploy/local/nginx.conf en VS Code señalando el bloque server donde se agregan las cabeceras, y luego muestra seguridad/zap-hooks-local.py]`

> “Aquí en `deploy/local/nginx.conf` se ve exactamente dónde añadir `add_header Content-Security-Policy`, `X-Frame-Options "DENY"`, `Permissions-Policy`, `COOP/CORP` y `server_tokens off;` sin cambiar la arquitectura del sistema.
>
> Y para escanear la API REST —que devuelve JSON y no enlaces HTML— escribimos `zap-hooks-local.py`, que siembra rutas anónimas y también obtiene un JWT real para evaluar endpoints autenticados y validación de entradas.”

`[ACCIÓN EN PANTALLA: Ejecuta EN VIVO el escaneo OWASP ZAP Baseline sobre la Web local en PowerShell (~25 s)]`

```powershell
powershell -ExecutionPolicy Bypass -File .\Ejecutar-Seguridad-ZAP.ps1 -Objetivos web
```

> “Aquí vemos correr en vivo el contenedor oficial de **OWASP ZAP Baseline** contra `http://host.docker.internal:5173`. Al finalizar imprime el resumen real en consola: **0 alertas de riesgo Alto**, **3 Medias** (`CSP`, `Anti-clickjacking`, `SRI`) y **5 Bajas** (`COEP`, `COOP`, `CORP`, `Permissions-Policy`, `Server`). Sumando el escaneo de la API (`33 URLs`, `0 Alto`, `0 Medio`, `1 Bajo`), consolidamos **0 alertas Altas**, **126 reglas PASS** —sin SQL Injection, sin XSS reflejado ni fuga de PII— y **7 hallazgos analizados** frente a OWASP Top 10:2021, cumpliendo el criterio **`CA-09`**.”

---

### Bloque 3 — Accesibilidad WCAG 2.1 AA en tiempo real (`3:30 – 5:55`)
`[ACCIÓN EN PANTALLA: Cambia a Chrome en http://localhost:5173 (Inicio de sesión) → F12 → pestaña Lighthouse → selecciona solo "Accessibility" y "Desktop" → clic en "Analyze page load"]`

> “Ahora demostramos en tiempo real la auditoría de **accesibilidad WCAG 2.1 AA**. Al ejecutar **Google Lighthouse** en vivo sobre la pantalla de **Inicio de sesión** (`http://localhost:5173/`), obtenemos un puntaje de **`96 / 100`**, superando el umbral de `90`, y aparecen en pantalla los dos hallazgos exactos que documentamos en **`P-10`**:
> 1. **Contraste insuficiente (`WCAG 1.4.3 AA`):** en el texto superior `Plataforma de logística y tienda COD` (`.mlg-eyebrow`), cuyo azul `#1668f3` sobre `#e8f0f9` queda ligeramente por debajo del ratio `4.5:1`. Se corrige oscureciéndolo a `#0b49c6` (ratio > `6.5:1`).
> 2. **Rol ARIA incompatible (`WCAG 4.1.2 A`):** el formulario declara `<form id="auth-panel-login" role="tabpanel">`; se corrige moviendo `role="tabpanel"` a un `<div>` contenedor externo.”

`[ACCIÓN EN PANTALLA: En DevTools → Elements, haz clic derecho → Inspeccionar sobre "Plataforma de logística y tienda COD" y señala <form id="auth-panel-login" role="tabpanel"> en el DOM real]`

`[ACCIÓN EN PANTALLA: Inicia sesión en vivo como Admin en http://localhost:5173 → ve a Zonas (/?tab=zones) → vuelve a ejecutar Lighthouse → Accessibility (Desktop) y señala el 100/100; luego inspecciona en Elements el botón de cuenta .wl-account__trigger o Actualizar]`

> “Al iniciar sesión y auditar en vivo la vista interna **Admin – Zonas** (`/?tab=zones`), Lighthouse marca **`100 / 100`** —puntaje que se repite en **Admin – Pedidos**, **Cliente – Tienda** y **Cliente – Mis pedidos**— con **0 violaciones críticas** en `axe-core`, cumpliendo **`CA-10`** en las 5 pantallas.
>
> Además, al inspeccionar aquí en el DOM el botón de cuenta o `Actualizar`, comprobamos nuestro hallazgo **`P-11`** detectado por `axe-core` (**WCAG 2.5.3 Label in Name**): el texto visible no coincide con el inicio del `aria-label`, lo que dificulta el control por voz. Se resuelve haciendo que el `aria-label` comience por el texto visible exacto o eliminando el `aria-label` redundante.”

*(Si el docente pide correr la auditoría automatizada completa de las 5 pantallas con `axe-core` + `Lighthouse` en vivo, ejecuta en PowerShell:)*
```powershell
cd ..\accesibilidad
powershell -ExecutionPolicy Bypass -File .\Ejecutar-Accesibilidad.ps1
```

---

### Bloque 4 — Cierre conjunto y Recomendación de Implantación (`5:55 – 7:00`)

> “Para cerrar el **Informe Final**, contrastando los 10 criterios de aceptación medibles del plan:
> - **Cumplen 7 de 10 criterios** y existen **0 problemas de severidad Crítica**.
> - Se cumplen todos los criterios críticos de operación normal (`CA-01`, `CA-02`), estabilidad sin caída bajo estrés (`CA-04`), volumen (`CA-06`, `CA-07`), seguridad base con **0 alertas Altas** (`CA-09`) y accesibilidad con **96–100/100 y 0 críticas** (`CA-10`).
> - Los 3 desvíos (`CA-03`, `CA-05`, `CA-08`) están explicados y acotados: un umbral mal calibrado (`P-05`), latencia bajo 8× la carga nominal sin pausa (`P-01`) y el origen de Google OAuth en `localhost` (`P-03`).
>
> Por todo lo demostrado en tiempo real, nuestra decisión técnica justificada es **IMPLANTAR CON CONDICIONES (GO CONDICIONADO)**:
> 1. **Antes de producción:** configurar las cabeceras de seguridad en `nginx.conf` / borde (`CSP`, `X-Frame-Options: DENY`, `Permissions-Policy`, `COOP/CORP`, `server_tokens off`), auto-hospedar fuentes (`P-06`–`P-09`) y validar orígenes de Google OAuth (`P-03`).
> 2. **Antes de campañas pico:** ajustar `DB_POOL_MAX`, añadir caché corta en catálogos y repetir estrés hasta `p95 ≤ 2.000 ms` (`P-01`).
> 3. **Primer parche operativo:** crear índice compuesto en `orders(delivery_date, created_at)` (`P-02`) y aplicar los ajustes puntuales de contraste, ARIA y scroll móvil (`P-10`, `P-11`, `P-04`).
>
> Muchas gracias Ingeniero.”

---

## 3. Comandos rápidos si el docente pide ejecutar algo extra en vivo

| Si el docente pide... | Comando exacto en PowerShell |
|---|---|
| Comprobar cabeceras HTTP faltantes en Web y API | `curl.exe -I http://localhost:5173; curl.exe -I http://localhost:3000/health` |
| Probar control de acceso sin JWT en API | `curl.exe -i http://localhost:3000/orders` |
| Correr OWASP ZAP en vivo sobre la Web (~25 s) | `cd deploy\local\pruebas-no-funcionales\seguridad; powershell -ExecutionPolicy Bypass -File .\Ejecutar-Seguridad-ZAP.ps1 -Objetivos web` |
| Correr OWASP ZAP en vivo sobre la API (~45 s) | `cd deploy\local\pruebas-no-funcionales\seguridad; powershell -ExecutionPolicy Bypass -File .\Ejecutar-Seguridad-ZAP.ps1 -Objetivos api` |
| Correr Lighthouse + axe-core en vivo sobre las 5 pantallas | `cd deploy\local\pruebas-no-funcionales\accesibilidad; powershell -ExecutionPolicy Bypass -File .\Ejecutar-Accesibilidad.ps1` |
| Ver resumen JSON de accesibilidad en consola | `Get-Content deploy\local\pruebas-no-funcionales\accesibilidad\resultados\resumen-accesibilidad.json` |

---

## 4. Preguntas frecuentes de defensa y respuesta en vivo

- **¿Por qué usaron un hook Python (`zap-hooks-local.py`) para la API?**  
  Abre `seguridad/zap-hooks-local.py`: una API REST devuelve JSON sin enlaces HTML; el hook siembra rutas de logística/tienda y autentica un usuario con JWT para que ZAP inspeccione respuestas reales `200`/`201`/`400`, no solo `401`.
- **¿Por qué no hubo alertas de SQL Injection ni XSS?**  
  Porque el backend usa consultas parametrizadas con Prisma/PostgreSQL y validación estricta de entradas, y React escapa el DOM por defecto. Las brechas reales están en la capa de cabeceras HTTP de `nginx.conf` (**A05:2021**) e integridad de recursos externos (**A08:2021**).
- **¿Por qué Lighthouse dio 100/100 en las 4 vistas internas pero `axe-core` encontró 1 alerta seria?**  
  Porque `label-content-name-mismatch` (WCAG `2.5.3`) no penaliza el puntaje numérico de Lighthouse, pero `axe-core` la reporta como seria al afectar usuarios de dictado por voz. Combinar ambos motores detecta brechas que Lighthouse solo no descontaría.
- **¿Qué criterio define si se aprueba o bloquea la implantación?**  
  `CA-09` (0 alertas Altas en ZAP) y `CA-10` (Lighthouse ≥ 90 y 0 críticas de axe). Al cumplirse ambos sin fallos bloqueantes, procede **IMPLANTAR CON CONDICIONES** aplicando primero el endurecimiento de cabeceras (`P-06`–`P-09`) y orígenes OAuth (`P-03`).
