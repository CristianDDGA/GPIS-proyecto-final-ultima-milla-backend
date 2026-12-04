# Guía de Estudio y Defensa — Estudiante B (Jonathan Fabricio Ojeda Castillo)

**Trabajo supletorio:** Gestión de Pruebas e Implantación de Software  
**Aplicación:** Sistema de pedidos y logística de última milla **Millast**  
**Rama del repositorio (backend):** `branch/trabajo-recuperación` (frontend en `develop`)  
**Rol:** Estudiante B — Plan de pruebas (compartido), **Seguridad básica con OWASP ZAP (OWASP Top 10)**, **Accesibilidad WCAG 2.1 AA (Lighthouse + axe-core)**, Registro de problemas (`P-06`–`P-11`) e Informe final (compartido).

---

## 1. Mapa de cumplimiento frente al PDF (qué archivo demuestra cada requisito)

| Requisito del PDF | Mínimo exigido | Archivo principal y secciones clave | Evidencia cruda verificable | Estado |
|---|---|---|---|---|
| **Plan de pruebas no funcionales (ISO/IEC/IEEE 29119-3)** | 1 plan, ≥ 5 riesgos, métricas y umbrales | `01-Plan-de-Pruebas-No-Funcionales.md` → **§1.2 Alcance**, **§3 Riesgos (`R4` seguridad, `R5` accesibilidad)**, **§4.5 Umbrales (`CA-09` y `CA-10`)**, **§6 Roles** | Documento completo versionado | ✅ Cumple |
| **Seguridad básica con OWASP ZAP (OWASP Top 10)** | ≥ 1 escaneo en local, ≥ 5 hallazgos analizados | `04-Seguridad-ZAP.md` → **§1 Archivos**, **§2 Resumen cuantitativo**, **§3 Análisis de 7 hallazgos mapeados a OWASP Top 10:2021**, **§4 Comparación `CA-09`** | `seguridad/Ejecutar-Seguridad-ZAP.ps1`, `zap-baseline-local.conf`, `zap-hooks-local.py`, `seguridad/resultados/zap-api-report.{html,json,md}` y `zap-web-report.{html,json,md}` | ✅ Cumple |
| **Accesibilidad con Lighthouse o axe (WCAG)** | ≥ 5 pantallas | `05-Accesibilidad.md` → **§1 Archivos**, **§2 Tabla de 5 pantallas**, **§3 Análisis técnico WCAG 2.1 (`A-01`–`A-03`)**, **§4 Comparación `CA-10`** | `accesibilidad/Ejecutar-Accesibilidad.ps1`, `accesibilidad.mjs`, `resultados/resumen-accesibilidad.json`, 5 `lighthouse-*.html/.json` y 5 `axe-*.json` | ✅ Cumple |
| **Registro de problemas (tu parte)** | Severidad, evidencia y mejora propuesta | `06-Registro-de-Problemas.md` → filas **`P-06` a `P-11`** | Enlaces directos a `zap-web-report.html`, `zap-api-report.html`, `lighthouse-01-login.html` y `axe-*.json` | ✅ Cumple |
| **Solo entorno local** | Nunca contra terceros/producción | `04-Seguridad-ZAP.md` encabezado y `Ejecutar-Seguridad-ZAP.ps1` | ZAP escanea **únicamente** `http://host.docker.internal:3000` (API local) y `http://host.docker.internal:5173` (Web local) | ✅ Cumple |

---

## 2. Repaso técnico: Seguridad básica con OWASP ZAP (`04-Seguridad-ZAP.md`)

### Cómo se ejecutó el escaneo (y por qué es técnicamente sólido)
- Se usó **OWASP ZAP Baseline (`ghcr.io/zaproxy/zaproxy:stable`)** en contenedor Docker mediante `seguridad/Ejecutar-Seguridad-ZAP.ps1`.
- Como la API REST devuelve JSON puro (no tiene enlaces HTML que un spider normal siga), se diseñó **`seguridad/zap-hooks-local.py`**, que:
  1. Recorre rutas anónimas de logística y tienda COD (`/health`, `/zones`, `/orders`, `/store/products`, `/store/categories`, `/store/orders`, etc.) incluyendo payloads de validación (SQLi/XSS/UUID inválidos).
  2. Registra un usuario temporal, obtiene un **JWT válido** y repite el barrido autenticado (`Authorization: Bearer <token>`) para que ZAP evalúe respuestas reales `200`/`201`/`400`/`404` y no solo rechazos `401`.
- También se escaneó la **aplicación Web (`http://localhost:5173`)** servida por `nginx`.

### Cifras clave del escaneo (criterio `CA-09`: **0 alertas de riesgo Alto**)

| Objetivo local | URLs | PASS | **Alto** | Medio | Bajo | Informativo |
|---|---:|---:|---:|---:|---:|---:|
| API (`:3000`) | 33 | 66 | **0** | 0 | 1 | 2 |
| Web (`:5173`) | 7 | 60 | **0** | 3 | 5 | 2 |
| **Total** | **40** | **126** | **0** | **3** | **6** | **4** |

- **Controles críticos que PASARON en verde:** 0 Inyección SQL (`40018`), 0 XSS Reflejado (`40012`), 0 librerías JS vulnerables (`10003`), 0 fugas de stack-trace/depuración (`10023`), 0 PII expuesta (`10062`), `X-Content-Type-Options: nosniff` presente (`10021`), `X-Powered-By` oculto en Express (`10037`).
- **Resultado frente a `CA-09`:** **✅ CUMPLE** (`0` alertas de riesgo Alto; 7 hallazgos reales analizados con mitigación).

### Los 7 hallazgos analizados y su relación con **OWASP Top 10:2021** (mínimo exigido: 5)

| # | Hallazgo ZAP (Plugin / CWE) | Riesgo | Categoría OWASP Top 10:2021 | Causa en Millast y solución concreta | ID Problema |
|---|---|---|---|---|---|
| 1 | **CSP Header Not Set** (`10038` / `CWE-693`) | **Medio** | **A05:2021 – Security Misconfiguration** *(defensa vs. A03 Injection/XSS)* | `deploy/local/nginx.conf` no envía `Content-Security-Policy`; si hubiese XSS podría exfiltrarse el JWT de `localStorage`. Solución: agregar `add_header Content-Security-Policy` restrictiva. | `P-06` |
| 2 | **Missing Anti-clickjacking Header** (`10020` / `CWE-1021`) | **Medio** | **A05:2021 – Security Misconfiguration** | Falta `X-Frame-Options: DENY` / `frame-ancestors 'none'`; la consola podría incrustarse en un `<iframe>` malicioso. Solución: añadir ambas cabeceras en `nginx.conf` y `render.yaml`. | `P-07` |
| 3 | **Subresource Integrity (SRI) Missing** (`90003` / `CWE-345`) | **Medio** | **A08:2021 – Software and Data Integrity Failures** | `index.html` carga fuentes/script externos sin hash `integrity`. Solución: empaquetar fuentes localmente con Vite y restringir Google GSI vía CSP. | `P-08` |
| 4 | **Server Version Leak (`nginx`)** (`10036` / `CWE-497`) | **Bajo** | **A05:2021 – Security Misconfiguration** | `nginx` expone su versión exacta en la cabecera `Server` (facilita fingerprinting). Solución: añadir `server_tokens off;` en `nginx.conf`. | `P-09` |
| 5 | **Sitio sin aislamiento COOP/COEP/CORP** (`90004` / `CWE-693`) | **Bajo** | **A05:2021 – Security Misconfiguration** | Faltan cabeceras de aislamiento cruzado en API (5 rutas) y Web (3 rutas). Solución: `Cross-Origin-Opener-Policy: same-origin-allow-popups` y `Cross-Origin-Resource-Policy: same-site`. | `P-09` |
| 6 | **Permissions-Policy Header Not Set** (`10063` / `CWE-693`) | **Bajo** | **A05:2021 – Security Misconfiguration** | No limita APIs del navegador sin uso (cámara, micrófono, pago). Solución: `Permissions-Policy: geolocation=(self), camera=(), microphone=(), payment=()`. | `P-09` |
| 7 | **Directivas de caché** (`10049` / `CWE-524`) | **Info** | **A05:2021 – Security Misconfiguration** | En Web los bundles con hash deben cachearse (solo poner `no-cache` a `index.html`); en API el `Non-Storable Content` es correcto para proteger datos de pedidos. | *(Buena práctica)* |

---

## 3. Repaso técnico: Accesibilidad WCAG 2.1 AA (`05-Accesibilidad.md`)

### Cómo se ejecutó la auditoría (`accesibilidad/accesibilidad.mjs`)
- **Doble motor complementario:**
  1. **Fase 1 (`@axe-core/playwright`):** evalúa reglas automatizables de **WCAG 2.0 y 2.1 niveles A y AA** (`wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`) en Playwright sobre las 5 pantallas reales (autenticando Admin y Cliente con JWT).
  2. **Fase 2 (Google Lighthouse 12.6):** calcula el puntaje oficial de Accesibilidad (`0–100`) en escritorio (`1366×768`) conservando el JWT en `localStorage` (`disableStorageReset: true`).

### Resultados de las 5 pantallas (criterio `CA-10`: Lighthouse **≥ 90** y **0 violaciones críticas** de axe)

| # | Pantalla | Ruta | Lighthouse | axe Críticas | axe Serias | Hallazgo principal | Estado `CA-10` |
|---|---|---|---:|---:|---:|---|:---:|
| 1 | Inicio de sesión | `/` | **96 / 100** | **0** | 1 | `color-contrast` + `aria-allowed-role` | ✅ Cumple |
| 2 | Admin – Zonas | `/?tab=zones` | **100 / 100** | **0** | 1 | `label-content-name-mismatch` | ✅ Cumple |
| 3 | Admin – Pedidos | `/?tab=orders` | **100 / 100** | **0** | 1 | `label-content-name-mismatch` | ✅ Cumple |
| 4 | Cliente – Tienda | `/?tab=store` | **100 / 100** | **0** | 1 | `label-content-name-mismatch` | ✅ Cumple |
| 5 | Cliente – Mis pedidos | `/?tab=my-orders` | **100 / 100** | **0** | 1 | `label-content-name-mismatch` | ✅ Cumple |

### Los 3 hallazgos reales WCAG 2.1 para explicar en tu defensa
1. **`A-01` — Contraste mínimo (`WCAG 1.4.3 AA`, `P-10`):** en `01-login`, el texto superior `.mlg-eyebrow` (`#1668f3` en 12 px sobre `#e8f0f9`) cae ligeramente debajo del ratio `4.5:1`. Solución: oscurecer a `#0b49c6` (ratio > `6.5:1`) o retirarlo.
2. **`A-02` — Rol ARIA inválido (`WCAG 4.1.2 A`, `P-10`):** en `01-login`, `<form id="auth-panel-login" role="tabpanel">` sobrescribe la semántica nativa del formulario. Solución: mover `role="tabpanel"` a un `<div>` contenedor que envuelva al `<form>`.
3. **`A-03` — Etiqueta visible vs. nombre accesible (`WCAG 2.5.3 Label in Name A`, `P-11`):** en las 4 vistas internas (`02`–`05`), botones como `.wl-account__trigger`, Actualizar y `.client-topbar__cart` tienen un `aria-label` que no contiene literalmente el texto visible, afectando a usuarios de control por voz. Solución: alinear el `aria-label` con el texto visible o quitar el `aria-label` redundante.

---

## 4. Checklist rápido para tu parte del video y preguntas probables de defensa

### Qué mostrar en pantalla (aprox. 7–8 min de los 15 min totales)
1. Mostrar que el sistema corre **en tu PC local con Docker** (`docker compose ps`, `http://localhost:3000/health` y `http://localhost:5173`).
2. Abrir `seguridad/resultados/zap-api-report.html` y `zap-web-report.html` en el navegador, señalando **0 alertas Altas**, las **3 Medias** de la Web (`CSP`, `Clickjacking`, `SRI`) y cómo `04-Seguridad-ZAP.md` las relaciona con **OWASP Top 10:2021 (`A05` y `A08`)**.
3. Abrir al menos 2 reportes HTML de Lighthouse (`accesibilidad/resultados/lighthouse-01-login.html` con **96/100** y `lighthouse-02-admin-zonas.html` con **100/100**) + `resumen-accesibilidad.json`, explicando las 0 violaciones críticas y los 3 hallazgos WCAG (`1.4.3`, `4.1.2`, `2.5.3`).
4. Mostrar tus filas **`P-06` a `P-11`** en `06-Registro-de-Problemas.md`.

### Preguntas típicas del docente y respuesta directa
- **¿Por qué usaron un hook Python en ZAP para la API?** Porque una API REST JSON no expone hipervínculos HTML; sin `zap-hooks-local.py` el spider de ZAP casi no vería rutas ni probaría endpoints autenticados con JWT.
- **¿Por qué no aparecieron alertas de SQL Injection o XSS?** Porque el backend usa consultas parametrizadas con Prisma/PostgreSQL, validación estricta de UUID/esquemas y React escapa el DOM por defecto; las alertas reales son de **endurecimiento de cabeceras HTTP** (`A05:2021`) e **integridad de recursos externos** (`A08:2021`).
- **¿Por qué Lighthouse dio 100/100 en las 4 vistas internas pero axe reportó 1 violación seria?** Porque Lighthouse y axe ponderan distinto las reglas: la regla `label-content-name-mismatch` (WCAG 2.5.3) es de peso informativo/no penalizante en el score de Lighthouse, pero `axe-core` la marca como `serious` al afectar a usuarios de dictado por voz. Usar **ambas herramientas** dio cobertura más completa.
- **¿Qué criterio decide si se aprueba o bloquea la implantación desde tu parte?** `CA-09` (0 alertas Altas en ZAP) y `CA-10` (Lighthouse ≥ 90 y 0 críticas de axe en 5 pantallas). Al cumplirse ambos, **no hay bloqueantes críticos de seguridad ni accesibilidad**, y las mejoras `P-06`–`P-11` quedan como condiciones/mejoras planificadas.
