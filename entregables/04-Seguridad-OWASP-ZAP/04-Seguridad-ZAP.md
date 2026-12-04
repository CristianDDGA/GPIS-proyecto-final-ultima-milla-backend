# Entregable 4 â€” Pruebas bÃ¡sicas de seguridad con OWASP ZAP (Estudiante B)

- **Responsable:** Jonathan Fabricio Ojeda Castillo (Estudiante B)
- **Plan de referencia:** `PPNF-MILLAST-001` (criterio **CA-09**)
- **Herramienta:** OWASP ZAP Baseline (`ghcr.io/zaproxy/zaproxy:stable`, ejecutado en Docker)
- **Fecha de ejecuciÃ³n:** 04-12-2026
- **Entorno objetivo (exclusivamente local):**
  - API REST: `http://localhost:3000` (escaneada vÃ­a `http://host.docker.internal:3000`, 33 URLs: rutas anÃ³nimas y autenticadas con JWT + pruebas de validaciÃ³n de parÃ¡metros).
  - AplicaciÃ³n Web (React + Vite servida por nginx): `http://localhost:5173` (escaneada vÃ­a `http://host.docker.internal:5173`, 7 URLs).
- **RestricciÃ³n cumplida:** NingÃºn escaneo se ejecutÃ³ contra Render, Supabase ni dominios de terceros.

---

## 1. Archivos y reproducibilidad

| Archivo | Contenido |
|---|---|
| `seguridad/Ejecutar-Seguridad-ZAP.ps1` | Script automatizado que valida Docker y `localhost`, corre ZAP sobre API y Web y guarda reportes |
| `seguridad/zap-baseline-local.conf` | Reglas de clasificaciÃ³n (`WARN`/`FAIL`) para el escaneo local de la API |
| `seguridad/zap-hooks-local.py` | Hook Python que siembra rutas REST de logÃ­stica y tienda COD con y sin JWT |
| `resultados/zap-api-report.html` / `.json` / `.md` | Reporte completo de ZAP sobre la API (`:3000`) |
| `resultados/zap-web-report.html` / `.json` / `.md` | Reporte completo de ZAP sobre la Web (`:5173`) |

CÃ³mo reproducir (con el entorno Docker local encendido mediante `deploy\local\Iniciar-Millast.ps1`):

```powershell
cd deploy\local\pruebas-no-funcionales\seguridad
powershell -ExecutionPolicy Bypass -File .\Ejecutar-Seguridad-ZAP.ps1
```

---

## 2. Resumen cuantitativo del escaneo

| Objetivo | URLs analizadas | Reglas PASS | Alertas **Alto** | Alertas **Medio** | Alertas **Bajo** | Alertas **Informativo** |
|---|---:|---:|---:|---:|---:|---:|
| API local (`:3000`) | 33 | 66 | **0** | 0 | 1 | 2 |
| Web local (`:5173`) | 7 | 60 | **0** | 3 | 5 | 2 |
| **Total consolidado** | **40** | **126** | **0** | **3** | **6** | **4** |

> **ObservaciÃ³n positiva en controles crÃ­ticos:** No se detectaron vulnerabilidades de InyecciÃ³n SQL (`40018`), XSS Reflejado (`40012`), exposiciÃ³n de mensajes de depuraciÃ³n (`10023`), fuga de PII (`10062`), librerÃ­as JS vulnerables (`10003`), ni falta de `X-Content-Type-Options` (`10021`). Las rutas protegidas respondieron `401` sin token y validaron entradas maliciosas en pruebas con JWT.

---

## 3. AnÃ¡lisis propio de hallazgos relacionados con OWASP Top 10:2021

Se analizan **7 hallazgos reales** (superando el mÃ­nimo de 5 exigido por la rÃºbrica), priorizados de mayor a menor riesgo:

### Hallazgo 1 â€” Ausencia de cabecera Content-Security-Policy (CSP) en la Web
- **Plugin ZAP / CWE / WASC:** `10038` Â· `CWE-693` Â· `WASC-15`
- **Riesgo / Confianza ZAP:** **Medio** (Confianza Alta)
- **CategorÃ­a OWASP Top 10:2021:** **A05:2021 â€“ Security Misconfiguration** (y mitigaciÃ³n de defensa en profundidad frente a **A03:2021 â€“ Injection / XSS**)
- **Evidencia:** `http://localhost:5173/`, `/robots.txt`, `/sitemap.xml` (3 ocurrencias en `zap-web-report.html`).
- **AnÃ¡lisis propio:** El archivo `deploy/local/nginx.conf` (y el servidor estÃ¡tico) entrega la aplicaciÃ³n React sin cabecera `Content-Security-Policy`. Aunque React escapa contenido por defecto, si apareciera un punto de inyecciÃ³n XSS o un script de terceros comprometido, el navegador permitirÃ­a ejecutar scripts arbitrarios y exfiltrar el token JWT guardado en `localStorage`.
- **Mejora propuesta (P-06):** Configurar `add_header Content-Security-Policy "default-src 'self'; script-src 'self' https://accounts.google.com/gsi/client; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: blob: https://tile.openstreetmap.org; connect-src 'self' http://localhost:3000 https://router.project-osrm.org https://nominatim.openstreetmap.org; frame-ancestors 'none';" always;` en `nginx.conf` y en las cabeceras de producciÃ³n.

### Hallazgo 2 â€” Ausencia de cabecera anti-clickjacking (`X-Frame-Options` / `frame-ancestors`)
- **Plugin ZAP / CWE / WASC:** `10020` Â· `CWE-1021` Â· `WASC-15`
- **Riesgo / Confianza ZAP:** **Medio** (Confianza Media)
- **CategorÃ­a OWASP Top 10:2021:** **A05:2021 â€“ Security Misconfiguration** (riesgo de UI Redressing / Clickjacking)
- **Evidencia:** `http://localhost:5173/` (3 ocurrencias en `zap-web-report.html`).
- **AnÃ¡lisis propio:** La aplicaciÃ³n web no declara ni `X-Frame-Options: DENY` ni la directiva CSP `frame-ancestors 'none'`. Un sitio malicioso podrÃ­a incrustar la consola de administraciÃ³n o el formulario de inicio de sesiÃ³n dentro de un `<iframe>` transparente para engaÃ±ar a un administrador o repartidor y hacerle ejecutar acciones no deseadas (p. ej., confirmar cobros o desactivar zonas).
- **Mejora propuesta (P-07):** Agregar `add_header X-Frame-Options "DENY" always;` junto con `frame-ancestors 'none'` en `nginx.conf` y `render.yaml`.

### Hallazgo 3 â€” Ausencia de Subresource Integrity (SRI) en recursos externos
- **Plugin ZAP / CWE / WASC:** `90003` Â· `CWE-345` Â· `WASC-15`
- **Riesgo / Confianza ZAP:** **Medio** (Confianza Alta)
- **CategorÃ­a OWASP Top 10:2021:** **A08:2021 â€“ Software and Data Integrity Failures**
- **Evidencia:** `http://localhost:5173/` (3 ocurrencias en `zap-web-report.html`).
- **AnÃ¡lisis propio:** El documento `index.html` carga hojas de estilo externas (Google Fonts) y el cliente carga el script externo de Google Identity Services sin atributo `integrity` (`sha384-...`) ni `crossorigin="anonymous"`. Si el CDN externo sufriera manipulaciÃ³n o un ataque de cadena de suministro, el navegador ejecutarÃ­a el recurso modificado sin verificar su hash. En el caso de Google GSI el script es dinÃ¡mico (Google no publica hash estÃ¡tico), por lo que debe mitigarse mediante CSP estricta; en fuentes/assets estÃ¡ticos conviene auto-hospedarlos dentro del bundle de Vite.
- **Mejora propuesta (P-08):** Empaquetar las fuentes localmente con Vite (eliminando la dependencia de CDN externo) y restringir explÃ­citamente `https://accounts.google.com/gsi/client` mediante CSP.

### Hallazgo 4 â€” ExposiciÃ³n de versiÃ³n del servidor en cabecera `Server` (`nginx`)
- **Plugin ZAP / CWE / WASC:** `10036` Â· `CWE-497` Â· `WASC-13`
- **Riesgo / Confianza ZAP:** **Bajo** (Confianza Alta)
- **CategorÃ­a OWASP Top 10:2021:** **A05:2021 â€“ Security Misconfiguration**
- **Evidencia:** 5 respuestas en `http://localhost:5173` (`/`, CSS y JS en `zap-web-report.html`) devuelven `Server: nginx/<versiÃ³n>`.
- **AnÃ¡lisis propio:** Divulgar la versiÃ³n exacta de `nginx` facilita la fase de reconocimiento (*fingerprinting*) para buscar CVEs especÃ­ficos de esa compilaciÃ³n. En la API de Express ya se deshabilitÃ³ `X-Powered-By` (regla `10037` en PASS), pero el contenedor `nginx` del frontend mantiene `server_tokens on` por defecto.
- **Mejora propuesta (P-09):** AÃ±adir `server_tokens off;` en el bloque `server` de `deploy/local/nginx.conf`.

### Hallazgo 5 â€” Ausencia de cabeceras de aislamiento de sitio (COOP, COEP y CORP) en Web y API
- **Plugin ZAP / CWE / WASC:** `90004` Â· `CWE-693` Â· `WASC-14`
- **Riesgo / Confianza ZAP:** **Bajo** (Confianza Media)
- **CategorÃ­a OWASP Top 10:2021:** **A05:2021 â€“ Security Misconfiguration**
- **Evidencia:**
  - En API (`zap-api-report.html`): 5 ocurrencias de `Cross-Origin-Resource-Policy Header Missing` (`/health`, `/zones`, `/orders`, `/store/orders`, `/store/products`).
  - En Web (`zap-web-report.html`): 3 ocurrencias por cada cabecera (`COEP`, `COOP`, `CORP`).
- **AnÃ¡lisis propio:** Sin estas cabeceras de aislamiento de origen cruzado el navegador no activa completamente las defensas contra fugas entre procesos (*Spectre* / ataques laterales de lectura de memoria). En la API las rutas de imÃ¡genes (`/store/images/:key`) ya establecen `Cross-Origin-Resource-Policy: cross-origin`, pero el resto de endpoints JSON y la web no lo declaran.
- **Mejora propuesta (P-09):** Configurar `Cross-Origin-Opener-Policy: same-origin-allow-popups` (compatible con el popup de Google OAuth) y `Cross-Origin-Resource-Policy: same-site` en el proxy/API.

### Hallazgo 6 â€” Ausencia de cabecera `Permissions-Policy` en la Web
- **Plugin ZAP / CWE / WASC:** `10063` Â· `CWE-693` Â· `WASC-15`
- **Riesgo / Confianza ZAP:** **Bajo** (Confianza Media)
- **CategorÃ­a OWASP Top 10:2021:** **A05:2021 â€“ Security Misconfiguration**
- **Evidencia:** 5 ocurrencias en `http://localhost:5173` (`zap-web-report.html`).
- **AnÃ¡lisis propio:** Al no definir `Permissions-Policy`, la web no restringe explÃ­citamente APIs sensibles del navegador que la aplicaciÃ³n no utiliza (cÃ¡mara, micrÃ³fono, pago, USB). Como Millast sÃ­ usa geolocalizaciÃ³n en el selector de mapa (`EcuadorMapPicker` / `RouteStopsMap`), la polÃ­tica debe habilitar `geolocation=(self)` y bloquear el resto.
- **Mejora propuesta (P-09):** AÃ±adir `add_header Permissions-Policy "geolocation=(self), camera=(), microphone=(), payment=()" always;` en `nginx.conf`.

### Hallazgo 7 â€” Directivas de cachÃ© (`Storable and Cacheable Content` / `Non-Storable Content`)
- **Plugin ZAP / CWE / WASC:** `10049` Â· `CWE-524` Â· `WASC-13`
- **Riesgo / Confianza ZAP:** **Informativo** (Confianza Media)
- **CategorÃ­a OWASP Top 10:2021:** **A05:2021 â€“ Security Misconfiguration** (control de cachÃ© en clientes compartidos)
- **Evidencia:** 4 ocurrencias en Web (`zap-web-report.html`) y 3 en API (`zap-api-report.html`).
- **AnÃ¡lisis propio:** En la web, los activos estÃ¡ticos con hash de Vite (`/assets/index-*.js`, `*.css`) **deben** ser cacheables, por lo que no constituyen vulnerabilidad; sin embargo, `index.html` conviene servirse con `Cache-Control: no-cache` para evitar versiones obsoletas. En la API, las respuestas autenticadas con datos de clientes/pedidos ya evitan almacenamiento inseguro (por eso ZAP reporta `Non-Storable Content`), comportamiento correcto para datos sensibles.
- **Mejora propuesta:** Mantener `Cache-Control: no-store` en endpoints autenticados de la API y `Cache-Control: no-cache` en `index.html` de `nginx.conf`.

---

## 4. ComparaciÃ³n con el umbral del Plan (`CA-09`)

| ID | Criterio | Umbral | Resultado obtenido | Estado |
|---|---|---|---|---|
| **CA-09** | Seguridad (OWASP ZAP en local) | **0 alertas de riesgo Alto**; alertas de riesgo Medio analizadas y mitigadas o justificadas | **0 Alto** (API y Web); **3 Medio** y **6 Bajo** analizados con mapeo a OWASP Top 10:2021 y plan de mitigaciÃ³n (`P-06`â€“`P-09`) | âœ… **Cumple** |

