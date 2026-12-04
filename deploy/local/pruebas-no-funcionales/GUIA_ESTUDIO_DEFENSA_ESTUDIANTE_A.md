# Guía de Estudio y Defensa — Estudiante A (Matías / `@MatiusJBG`)

**Trabajo supletorio:** Gestión de Pruebas e Implantación de Software  
**Aplicación:** Sistema de pedidos y logística de última milla **Millast**  
**Rama del repositorio (backend):** `branch/trabajo-recuperación` (frontend en `develop`)  
**Rol:** Estudiante A — Plan de pruebas (compartido), **Rendimiento con Apache JMeter**, **Compatibilidad**, Registro de problemas (`P-01`–`P-05`) e Informe final (compartido).

---

## 1. Mapa de cumplimiento frente al PDF (qué archivo demuestra cada requisito)

| Requisito del PDF | Mínimo exigido | Archivo principal y secciones clave | Evidencia cruda verificable | Estado |
|---|---|---|---|---|
| **Plan de pruebas no funcionales (ISO/IEC/IEEE 29119-3)** | 1 plan, ≥ 5 riesgos, métricas y umbrales | `01-Plan-de-Pruebas-No-Funcionales.md` → **§1 Contexto**, **§3 Registro de riesgos** (8 riesgos `R1`–`R8`), **§4.3 Escenarios y cargas**, **§4.4 Matriz**, **§4.5 Umbrales (`CA-01`–`CA-10`)** | Todo el documento versionado en Git | ✅ Cumple |
| **Rendimiento con JMeter (carga, estrés y volumen)** | 3 escenarios + cargas aplicadas + `.jmx` y resultados | `02-Rendimiento-JMeter.md` → **Archivos**, **Cargas aplicadas**, **Resultados ESC-01/02/03**, **Comparación con umbrales (`CA-01`–`CA-07`)** | `rendimiento/carga.jmx`, `estres.jmx`, `volumen.jmx`, `generar-jmx.mjs`, `Ejecutar-Rendimiento.ps1`, `resultados/*.jtl` y `resultados/{carga,estres,volumen}/index.html` | ✅ Cumple |
| **Compatibilidad en navegadores y tamaños** | ≥ 3 navegadores, ≥ 2 tamaños + evidencias | `03-Compatibilidad.md` → **Matriz probada**, **Qué se verifica**, **Resultados**, **Las 8 fallas tienen una sola causa**, **Comparación con umbral (`CA-08`)** | `compatibilidad/compatibilidad.mjs`, `resultados-compatibilidad.md` / `.json` y **48 capturas** en `compatibilidad/evidencias/` | ✅ Cumple |
| **Registro de problemas (tu parte)** | Severidad, evidencia y mejora propuesta | `06-Registro-de-Problemas.md` → filas **`P-01` a `P-05`** | Enlaces directos a `estres/index.html`, `volumen/index.html` y `evidencias/*.png` | ✅ Cumple |
| **Solo entorno local** | Nunca contra terceros/producción | `01-Plan...` §1.3 y `02-Rendimiento-JMeter.md` encabezado | Todas las pruebas apuntan a `http://localhost:3000` y `http://localhost:5173` (Docker `deploy/local`) | ✅ Cumple |

---

## 2. Qué debes dominar del Plan de Pruebas (`01-Plan-de-Pruebas-No-Funcionales.md`)

- **Norma base:** **ISO/IEC/IEEE 29119-3:2021** (secciones: Contexto, Alcance basado en ISO/IEC 25010, Supuestos/Restricciones, Comunicación, Riesgos, Estrategia, Entorno, Cronograma y Roles).
- **Riesgos clave que debes explicar (8 en total, mínimo eran 5):**
  - `R1` (Exp. 6): lentitud/errores ante picos concurrentes (p. ej. campaña San Valentín) → cubierto por `ESC-01` y `ESC-02`.
  - `R2` (Exp. 6): degradación del listado de pedidos con miles de filas → cubierto por `ESC-03` (2.000 pedidos).
  - `R3` (Exp. 4): fallos visuales/JS o desbordamiento en navegadores y móvil → cubierto por matriz de compatibilidad.
  - `R6` (Exp. 6): sesgo del hardware local (una sola PC corre DB + API + JMeter) → se mitiga ejecutando pruebas aisladas y midiendo degradación relativa.
  - `R8` (Exp. 3): el rate-limit de login (`20 intentos/min por IP`) bloquearía a JMeter → mitigado con un **`setUp Thread Group`** que inicia sesión **una sola vez** y comparte el JWT.

---

## 3. Repaso técnico: Rendimiento con Apache JMeter (`02-Rendimiento-JMeter.md`)

### Diseño reproducible (`rendimiento/generar-jmx.mjs` y `Ejecutar-Rendimiento.ps1`)
- **Perfil de tráfico realista (80 % lectura / 20 % escritura):**
  - 30 % `GET /store/products` · 15 % `GET /store/categories` · 15 % `GET /zones` · 20 % `GET /orders` · 20 % `POST /orders` (cada alta envía un UUID único en `Idempotency-Key` y aserción de HTTP `200`/`201`).
- **Seguridad en pruebas:** las credenciales se inyectan con `-JADMIN_EMAIL` / `-JADMIN_PASSWORD` desde `deploy/local/.env` y nunca quedan guardadas en los `.jmx` ni en los `.jtl`.

### Cargas aplicadas y resultados clave (memoriza estas cifras)

| Escenario | Carga aplicada | Peticiones | Error % | Media | **p95** | Umbral | Cumple |
|---|---|---:|---:|---:|---:|---|:---:|
| **ESC-01 Carga** | 25 usuarios, subida 30 s, 3 min, pausa 0,5–1,5 s | 3.275 | **0,00 %** | 8 ms | **22 ms** | `CA-01` ≤ 500 ms · `CA-02` < 1 % · `CA-03` ≥ 20 pet/s (dio 18,1 pet/s) | ✅ `CA-01/02` · ❌ `CA-03` *(defecto de diseño `P-05`)* |
| **ESC-02 Estrés** | Escalones `+50` cada 60 s hasta **200 usuarios**, 4 min, sin pausa | 29.886 | **0,31 %** (92 err) | 980 ms | **3.346 ms** | `CA-04` < 5 % + `/health` 200 · `CA-05` ≤ 2.000 ms | ✅ `CA-04` · ❌ `CA-05` (`P-01`) |
| **ESC-03 Volumen** | Fase 1: 10 usuarios crean **2.000 pedidos** (353 ped/s). Fase 2: 20 usuarios listan páginas de 100 y 20 (2 min) | 4.264 | **0,00 %** | 210 ms (`GET /orders` = 441 ms) | **764 ms** (listado pág. 100) | `CA-06` < 1 % · `CA-07` ≤ 1.000 ms | ✅ `CA-06/07` *(margen bajo `P-02`)* |

### Conclusiones fuertes para defender
1. **Punto de degradación identificado:** con 50 usuarios el sistema alcanzó **~257 peticiones/s** y media de 157 ms; la degradación comienza alrededor de **100 usuarios concurrentes sin pausa** (`706–1.002 ms`), y los errores aparecen desde 150 usuarios.
2. **Degradación controlada (no se cae):** los 92 errores (0,31 %) en estrés fueron 58 respuestas `503 PERSISTENCE_UNAVAILABLE` (saturación del pool de PostgreSQL en `POST /orders`) y 34 `SocketTimeoutException` (> 15 s). Al terminar, `/health` respondió `200` inmediatamente.
3. **Impacto del volumen (`P-02`):** escribir 2.000 pedidos fue rapidísimo (media 6 ms, 353/s), pero leer el listado pasó de **9 ms** (en carga) a **441 ms** (**~49× más lento**). Solución: índice compuesto `orders(delivery_date, created_at)`, paginación por cursor en vez de `OFFSET` y tope `pageSize <= 50`.
4. **Explicación honesta de `CA-03` (`P-05`):** no faltó capacidad del servidor (en estrés hizo ~257 pet/s); fue un defecto de diseño del umbral porque 25 usuarios con ~1 s de pausa teóricamente promedian ~18–20 pet/s.

---

## 4. Repaso técnico: Compatibilidad (`03-Compatibilidad.md`)

- **Matriz ejecutada (supera el mínimo del PDF de 3 navegadores × 2 tamaños):**
  - **4 navegadores reales (3 motores):** Google Chrome 158 (Blink), Microsoft Edge 158 (Blink), Mozilla Firefox 159 (Gecko) y WebKit 27.2 (motor Safari, extra).
  - **2 tamaños:** Escritorio `1366×768` y Móvil `390×844`.
  - **6 pantallas:** `01-login`, `02-admin-zonas`, `03-admin-pedidos`, `04-admin-tienda`, `05-cliente-tienda`, `06-cliente-mis-pedidos`.
  - **Total:** `4 × 2 × 6 = 48` combinaciones automatizadas en `compatibilidad/compatibilidad.mjs` con 48 capturas en `compatibilidad/evidencias/`.
- **Qué verifica el script en cada combinación:** sin pantalla en blanco (`textLength >= 20`), 0 errores JS/consola, sin desbordamiento horizontal (`scrollWidth <= innerWidth + 1`) y tiempo de carga hasta `networkidle`.
- **Resultados (`CA-08`):**
  - **40 / 48 (83 %) OK** global; **40 / 40 (100 %) OK** en todas las pantallas internas.
  - **0 pantallas en blanco y 0 desbordamientos horizontales** en las 48 pruebas.
  - **Las 8 fallas (`P-03`) tienen una sola causa:** en `01-login`, Google Identity Services devuelve `403` (`The given origin is not allowed for the given client ID`) porque el Client ID de OAuth solo autoriza producción (Render), no `http://localhost:5173`. El formulario con correo y contraseña funciona en los 4 navegadores.
  - **Hallazgo visual manual (`P-04`):** en móvil (`390 px`), la barra de pestañas del administrador se recorta a la derecha sin indicador visual de scroll horizontal (ver `chrome_movil_03-admin-pedidos.png`).

---

## 5. Registro de problemas que te corresponden (`06-Registro-de-Problemas.md`)

| ID | Resumen | Severidad | Mejora propuesta |
|---|---|---|---|
| **P-01** | Estrés > 100 usuarios: `p95 = 3.346 ms`, 58×`503` en `POST /orders` | Alta | Ajustar `DB_POOL_MAX`, caché corta (30–60 s) en `/zones` y `/store/categories`, escalado horizontal y `429 Retry-After` |
| **P-02** | Volumen: `GET /orders` se vuelve ~49× más lento (`9 ms → 441 ms`) | Media | Índice compuesto `orders(delivery_date, created_at)`, paginación por cursor, límite `pageSize = 50` |
| **P-03** | Botón de Google devuelve `403` en `localhost` en todos los navegadores | Media | Autorizar `http://localhost:5173` o usar Client ID de desarrollo / ocultar botón si falla |
| **P-04** | Barra de pestañas admin en móvil (`390 px`) sin señal visual de scroll | Baja | Degradado/flecha lateral o menú hamburguesa < 480 px |
| **P-05** | Umbral `CA-03` (≥ 20 pet/s) mal calibrado para 25 usuarios con pausa de 1 s | Baja (proceso) | Calcular el umbral desde el modelo `usuarios / tiempo_iteración` |

---

## 6. Checklist rápido para tu parte del video y preguntas probables de defensa

### Qué mostrar en pantalla (aprox. 7–8 min de los 15 min totales)
1. Abrir `01-Plan-de-Pruebas-No-Funcionales.md`: explicar brevemente ISO 29119-3, los 8 riesgos y la tabla `CA-01`–`CA-10`.
2. Mostrar `rendimiento/generar-jmx.mjs` o `carga.jmx` y abrir los 3 reportes HTML en el navegador (`rendimiento/resultados/{carga,estres,volumen}/index.html`) destacando gráficas de latencia, percentiles y errores.
3. Mostrar `03-Compatibilidad.md` y 2–3 capturas de `compatibilidad/evidencias/` (escritorio vs. móvil, p. ej. Chrome/Firefox/WebKit y el recorte de `P-04`).
4. Explicar `P-01` a `P-05` en `06-Registro-de-Problemas.md`.

### Preguntas típicas del docente y respuesta directa
- **¿Por qué usaron `setUp Thread Group` en JMeter?** Para iniciar sesión una vez y compartir el JWT, evitando disparar el bloqueo anti-fuerza bruta de 20 logins/min (`R8`) y midiendo realmente el negocio (`/orders`, `/zones`, `/store/*`).
- **¿Por qué no probaron en Render?** El PDF prohíbe ejecutar pruebas de rendimiento/seguridad contra sitios de terceros; además, el despliegue local en Docker usa exactamente el mismo código y las 20 migraciones.
- **¿El sistema falló en `CA-03` por falta de rendimiento?** No: el servidor dio ~257 pet/s en estrés. `CA-03` fue un error de diseño del umbral (25 hilos con pausa media de 1 s no pueden superar ~20 pet/s); se documentó honestamente como `P-05`.
- **¿Cuál es el cuello de botella real del backend?** PostgreSQL en operaciones de escritura concurrente (`POST /orders` bajo 150–200 usuarios sin pausa) y la consulta paginada de `GET /orders` cuando la tabla crece (`P-01` y `P-02`).
