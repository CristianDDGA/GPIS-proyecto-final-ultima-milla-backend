# Entregable 7 — Informe final de pruebas no funcionales y recomendación de implantación

| Campo | Valor |
|---|---|
| Sistema | Sistema de pedidos y logística de última milla **"Millast"** |
| Plan de referencia | `PPNF-MILLAST-001` (ISO/IEC/IEEE 29119-3:2021) |
| Fecha | 04-12-2026 |
| Entorno probado | Local con Docker (`deploy/local/compose.yaml`: PostgreSQL 18.6 con 20 migraciones, API `:3000`, Web nginx `:5173`). No se ejecutó ninguna prueba contra producción ni contra sitios de terceros |
| Rama de referencia | Backend `branch/trabajo-recuperación` (desde `develop` `d7434e1`) · Frontend `develop` (`cf67e19`) |
| Autores | **Estudiante A:** Matías (`@MatiusJBG`) · **Estudiante B:** Jonathan Fabricio Ojeda Castillo |

---

## 1. Resumen ejecutivo

Se ejecutó el conjunto completo de pruebas no funcionales planificadas en `PPNF-MILLAST-001` cubriendo **eficiencia de desempeño (JMeter)**, **compatibilidad (Playwright en 4 motores × 2 tamaños)**, **seguridad dinámica DAST (OWASP ZAP contra OWASP Top 10:2021)** y **accesibilidad WCAG 2.1 AA (Google Lighthouse + axe-core en 5 pantallas)**.

- **Rendimiento:** el sistema **soporta con holgura la carga esperada** (`ESC-01`, 25 usuarios: `p95 = 22 ms`, `0,00 %` de error) y **maneja altos volúmenes de datos** (`ESC-03`, 2.000 pedidos nuevos a `353 ped/s` con `0,00 %` de error y listado `p95 = 764 ms`). Bajo **estrés extremo** (`ESC-02`, hasta 200 usuarios sin pausa) **no se cae** (`0,31 %` de error y `/health` responde `200` al finalizar), aunque el `p95` alcanza `3.346 ms` a partir de ~100 usuarios (`P-01`).
- **Compatibilidad:** las **40/40 (100 %) combinaciones de pantallas internas** funcionan sin pantalla en blanco, sin errores de consola y sin desbordamiento horizontal en Chrome, Edge, Firefox y WebKit, en escritorio (`1366×768`) y móvil (`390×844`). Las 8 fallas de consola ocurren solo en `01-login` por restricción de origen del botón de Google OAuth en `localhost` (`P-03`).
- **Seguridad (OWASP ZAP):** se obtuvieron **0 alertas de riesgo Alto** tanto en la API (`33 URLs`, `66 PASS`, `0 Medio`, `1 Bajo`) como en la Web (`7 URLs`, `60 PASS`, `3 Medio`, `5 Bajo`). No se detectaron vulnerabilidades críticas (SQL Injection, XSS, fuga de PII ni librerías vulnerables). Los 7 hallazgos analizados corresponden a endurecimiento de cabeceras HTTP (`A05:2021`) e integridad de recursos externos (`A08:2021`) (`P-06`–`P-09`).
- **Accesibilidad (WCAG 2.1 AA):** las **5 pantallas** superaron holgadamente el umbral de Lighthouse (**96/100** en Login y **100/100** en las 4 vistas internas) con **0 violaciones críticas** de `axe-core`. Se documentaron 3 mejoras concretas de contraste y semántica ARIA/etiquetas (`P-10` y `P-11`).

**Balance general:** **7 de 10 criterios de aceptación cumplidos al 100 %**, y **0 problemas de severidad Crítica**. Los 3 criterios no cumplidos (`CA-03`, `CA-05`, `CA-08`) tienen causa raíz verificada, son no bloqueantes en operación normal y cuentan con plan de mejora específico.

---

## 2. Comparación consolidada de cada resultado con su umbral

| ID | Característica (ISO 25010) | Métrica evaluada | Umbral de aceptación | Resultado obtenido | Responsable | Estado | Ref. Problema |
|---|---|---|---|---|---|---:|---|
| **CA-01** | Eficiencia de desempeño (Carga) | Tiempo de respuesta `p95` | ≤ 500 ms | **22 ms** | Estudiante A | ✅ Cumple | — |
| **CA-02** | Eficiencia de desempeño (Carga) | Tasa de error | < 1 % | **0,00 %** | Estudiante A | ✅ Cumple | — |
| **CA-03** | Eficiencia de desempeño (Carga) | Rendimiento (throughput) | ≥ 20 pet/s | **18,1 pet/s** | Estudiante A | ❌ No cumple *(defecto de diseño de prueba)* | `P-05` |
| **CA-04** | Eficiencia de desempeño (Estrés) | Tasa de error y disponibilidad | < 5 % y `/health` = 200 | **0,31 %** y `/health` = **200** | Estudiante A | ✅ Cumple | — |
| **CA-05** | Eficiencia de desempeño (Estrés) | Tiempo de respuesta `p95` (200 VUs) | ≤ 2.000 ms | **3.346 ms** | Estudiante A | ❌ No cumple | `P-01` |
| **CA-06** | Eficiencia de desempeño (Volumen) | Tasa de error (2.000 pedidos + lecturas) | < 1 % | **0,00 %** | Estudiante A | ✅ Cumple | — |
| **CA-07** | Eficiencia de desempeño (Volumen) | `p95` del listado `GET /orders` (pág. 100) | ≤ 1.000 ms | **764 ms** | Estudiante A | ✅ Cumple *(margen bajo)* | `P-02` |
| **CA-08** | Compatibilidad | Combinaciones sin pantalla en blanco, sin errores JS ni desbordamiento | 100 % (48/48) | **83 % (40/48)** global · **100 % (40/40)** en pantallas internas | Estudiante A | ❌ No cumple en local *(Google OAuth 403)* | `P-03`, `P-04` |
| **CA-09** | Seguridad (OWASP ZAP) | Alertas de riesgo Alto y análisis de Medias | **0 Alto**; Medias analizadas y mitigadas/justificadas | **0 Alto** (API + Web); **3 Medio** y **6 Bajo** analizados (OWASP Top 10:2021) | Estudiante B | ✅ Cumple | `P-06`–`P-09` |
| **CA-10** | Usabilidad / Accesibilidad (WCAG) | Lighthouse ≥ 90 y 0 críticas de axe en 5 pantallas | ≥ 90 y 0 críticas (5/5) | **96/100** (Login) y **100/100** (4 pantallas internas); **0 críticas** de axe | Estudiante B | ✅ Cumple (5/5) | `P-10`, `P-11`, `P-12` |

---

## 3. Análisis integrado por dimensión de calidad

1. **Capacidad y cuello de botella (Desempeño):** la capacidad máxima medida en una sola PC fue de **~257 peticiones/s** (50 usuarios). La carga nominal esperada (25 usuarios) consume menos del 10 % de esa capacidad (`p95 = 22 ms`). El cuello de botella aparece en PostgreSQL a partir de **~100 usuarios concurrentes sin pausa**, concentrando los 58 errores `503 PERSISTENCE_UNAVAILABLE` en escrituras (`POST /orders`). Además, el crecimiento de volumen degrada ~49× las lecturas paginadas (`9 ms → 441 ms`), lo que exige indexación antes de escalar datos históricos.
2. **Estabilidad multiplataforma (Compatibilidad):** los 4 motores (Blink en Chrome/Edge, Gecko en Firefox y WebKit) renderizan correctamente sin desbordamientos horizontales ni pantallas en blanco. El único fallo de consola es ambiental (orígenes permitidos del Client ID de Google en `localhost`), y la única observación visual es la falta de indicador de desplazamiento lateral en pestañas de administrador en pantallas de `390 px`.
3. **Postura de seguridad (OWASP Top 10:2021):** la API exhibe controles de aplicación sólidos (0 SQLi, 0 XSS, autenticación JWT validada, `X-Content-Type-Options` presente, `X-Powered-By` oculto). Las brechas encontradas se concentran en **A05:2021 (Security Misconfiguration)** y **A08:2021 (Software and Data Integrity Failures)** del servidor web estático (`nginx.conf` / cabeceras de borde): ausencia de `CSP`, `X-Frame-Options`, `SRI`, `Permissions-Policy`, `COOP/COEP/CORP` y exposición de `Server: nginx`. Todas son corregibles mediante configuración de cabeceras sin cambios arquitectónicos.
4. **Accesibilidad (WCAG 2.1 AA):** la aplicación logra una base sobresaliente (`96–100/100` en Lighthouse y `0` violaciones críticas en `axe-core`). Las 3 oportunidades de mejora (`color-contrast` en `.mlg-eyebrow`, `role="tabpanel"` sobre `<form>` y `label-content-name-mismatch` en 3 botones) son ajustes puntuales de CSS/HTML en el frontend. En la re-ejecución de verificación se detectó además que el contenido del login depende de una animación que arranca en `opacity: 0` (`P-12`): en Chrome headless de un equipo Lighthouse no registró el primer pintado (`NO_FCP`); con `prefers-reduced-motion` el resultado fue idéntico al original (96/100).

---

## 4. Recomendación de implantación (decisión justificada)

### Decisión: **IMPLANTAR CON CONDICIONES (GO CONDICIONADO)**

#### Justificación técnica
1. **Ningún criterio bloqueante o crítico falló:** se cumplen al 100 % los criterios que protegen la operación diaria, la integridad de datos, la seguridad base y el acceso inclusivo (`CA-01`, `CA-02`, `CA-04`, `CA-06`, `CA-07`, `CA-09` y `CA-10`).
2. **Cero alertas de riesgo Alto en seguridad y cero violaciones críticas de accesibilidad:** conforme a la regla de decisión del plan, al no existir vulnerabilidades Altas en OWASP ZAP ni barreras críticas WCAG, no corresponde bloquear la salida a producción.
3. **Incumplimientos acotados y explicados:** `CA-05` solo aparece al multiplicar ×8 la carga nominal sin pausas (y aun así el sistema no se cae); `CA-08` falla solo por configuración de origen de Google OAuth en `localhost`; `CA-03` fue un error de formulación del umbral respecto al modelo de carga.
4. **Equivalencia de entorno:** las pruebas se ejecutaron en un entorno local Docker equivalente al despliegue objetivo (**Render + Supabase**, mismo código y mismas 20 migraciones), cumpliendo estrictamente la restricción de no atacar sitios de terceros.

#### Condiciones obligatorias previas o inmediatas a la salida a producción

| Prioridad | Condición de implantación | Problema asociado | Momento de aplicación |
|---|---|---|---|
| **1 (Antes de producción)** | Configurar cabeceras de seguridad en el borde (`Content-Security-Policy`, `X-Frame-Options: DENY`, `Permissions-Policy`, `COOP/CORP` y `server_tokens off`) y auto-hospedar fuentes estáticas | `P-06`, `P-07`, `P-08`, `P-09` | Previo al despliegue público |
| **2 (Antes de producción)** | Verificar orígenes autorizados de Google OAuth para el dominio de producción y entorno local | `P-03` | Previo al despliegue público |
| **3 (Antes de campañas pico)** | Ajustar `DB_POOL_MAX`, añadir caché corta (30–60 s) a `/zones` y `/store/categories`, y repetir `ESC-02` hasta lograr `p95 ≤ 2.000 ms` con 200 usuarios | `P-01` | Antes de eventos de alta demanda (p. ej. San Valentín) |
| **4 (Corto plazo — Sprint 1 post-salida)** | Crear índice compuesto `orders(delivery_date, created_at)`, migrar listado a paginación por cursor y limitar `pageSize ≤ 50` | `P-02` | Primer parche operativo |
| **5 (Corto plazo — Sprint 1 post-salida)** | Corregir contraste en `.mlg-eyebrow`, mover `role="tabpanel"` a un `<div>` contenedor, alinear `aria-label` con texto visible y añadir indicador de scroll móvil en pestañas admin; evitar que el contenido del login dependa de animaciones con `opacity: 0` inicial | `P-10`, `P-11`, `P-12`, `P-04` | Primer parche de UX/accesibilidad |
| **6 (Operación continua)** | Monitorear latencia `p95` y tasa de respuestas `503` durante las primeras 2 semanas en producción | `P-01`, `P-02` | Operación en producción |
