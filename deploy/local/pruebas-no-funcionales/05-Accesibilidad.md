# Entregable 5 — Auditoría de accesibilidad WCAG 2.1 AA (Estudiante B)

- **Responsable:** Jonathan Fabricio Ojeda Castillo (Estudiante B)
- **Plan de referencia:** `PPNF-MILLAST-001` (criterio **CA-10**)
- **Herramientas:** Google Lighthouse (`12.6`) + `@axe-core/playwright` (`4.10`, etiquetas `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`) sobre Google Chrome headless en escritorio (`1366×768`)
- **Fecha de ejecución:** 04-12-2026
- **Re-ejecución de verificación (PC del Estudiante B):** 04-12-2026. En este equipo Lighthouse abortaba la pantalla de login con `NO_FCP` (puntaje 0) porque su contenido arranca en `opacity: 0` y se revela con animaciones CSS (`mlg-reveal`) que Chrome headless no llegaba a pintar. Se agregó `--force-prefers-reduced-motion` al Chrome de Lighthouse en `accesibilidad.mjs` (no cambia las reglas WCAG evaluadas; la fase axe no se modificó). Resultado: mismos puntajes y mismas auditorías fallidas que la corrida original (Login **96/100**, internas **100/100**, 0 críticas axe). Registrado como **P-12**.
- **Objetivo:** Aplicación web local `http://localhost:5173` (Docker `deploy/local`, frontend `develop` `cf67e19`)

---

## 1. Archivos y reproducibilidad

| Archivo | Contenido |
|---|---|
| `accesibilidad/Ejecutar-Accesibilidad.ps1` | Script automatizado que verifica la web local, instala dependencias si faltan y ejecuta la auditoría |
| `accesibilidad/accesibilidad.mjs` | Audita las 5 pantallas con `axe-core` (Playwright) y Google Lighthouse (conservando el JWT en `localStorage`) |
| `accesibilidad/package.json` | Dependencias reproducibles (`playwright`, `@axe-core/playwright`, `lighthouse`) |
| `accesibilidad/resultados/resumen-accesibilidad.json` | Consolidado automático de puntajes y violaciones de las 5 pantallas |
| `accesibilidad/resultados/lighthouse-<pantalla>.html` / `.json` | Reportes individuales de Google Lighthouse (5 pantallas) |
| `accesibilidad/resultados/axe-<pantalla>.json` | Reportes individuales de `axe-core` WCAG 2.1 AA (5 pantallas) |

Cómo reproducir (con el entorno Docker local encendido mediante `deploy\local\Iniciar-Millast.ps1`):

```powershell
cd deploy\local\pruebas-no-funcionales\accesibilidad
powershell -ExecutionPolicy Bypass -File .\Ejecutar-Accesibilidad.ps1
```

---

## 2. Resultados por pantalla (5 pantallas auditadas)

| # | Pantalla | Ruta local | Puntaje Lighthouse | Umbral (≥ 90) | Violaciones axe Críticas | Violaciones axe Serias | Violaciones axe Moderadas / Menores | Estado CA-10 | Evidencia |
|---|---|---|---:|:---:|---:|---:|---:|:---:|---|
| 1 | Inicio de sesión | `/` | **96 / 100** | ✅ | **0** | 1 | 0 / 0 | ✅ Cumple | [HTML](accesibilidad/resultados/lighthouse-01-login.html) · [axe](accesibilidad/resultados/axe-01-login.json) |
| 2 | Admin – Zonas | `/?tab=zones` | **100 / 100** | ✅ | **0** | 1 | 0 / 0 | ✅ Cumple | [HTML](accesibilidad/resultados/lighthouse-02-admin-zonas.html) · [axe](accesibilidad/resultados/axe-02-admin-zonas.json) |
| 3 | Admin – Pedidos | `/?tab=orders` | **100 / 100** | ✅ | **0** | 1 | 0 / 0 | ✅ Cumple | [HTML](accesibilidad/resultados/lighthouse-03-admin-pedidos.html) · [axe](accesibilidad/resultados/axe-03-admin-pedidos.json) |
| 4 | Cliente – Tienda | `/?tab=store` | **100 / 100** | ✅ | **0** | 1 | 0 / 0 | ✅ Cumple | [HTML](accesibilidad/resultados/lighthouse-04-cliente-tienda.html) · [axe](accesibilidad/resultados/axe-04-cliente-tienda.json) |
| 5 | Cliente – Mis pedidos | `/?tab=my-orders` | **100 / 100** | ✅ | **0** | 1 | 0 / 0 | ✅ Cumple | [HTML](accesibilidad/resultados/lighthouse-05-cliente-mis-pedidos.html) · [axe](accesibilidad/resultados/axe-05-cliente-mis-pedidos.json) |

**Resumen:** Las 5 pantallas superan ampliamente el umbral de Lighthouse (**96 a 100 / 100**) y registran **0 violaciones críticas** en `axe-core`. No obstante, las auditorías detectaron 3 hallazgos reales de mejora WCAG 2.1 AA que se analizan a continuación.

---

## 3. Análisis técnico de hallazgos WCAG 2.1

### Hallazgo A-01 — Contraste insuficiente en el encabezado superior del login (`color-contrast`)
- **Criterio WCAG 2.1:** **1.4.3 Contraste (Mínimo) — Nivel AA** (relación mínima `4.5:1` para texto normal)
- **Impacto axe / Lighthouse:** **Serio** (reportado tanto en `axe-01-login.json` como en `lighthouse-01-login.html`)
- **Pantallas afectadas:** `01-login` (`/`).
- **Elemento detectado:** `<p class="mlg-enter mlg-delay-1 mlg-eyebrow">Plataforma de logística y tienda COD</p>`.
- **Análisis:** El azul `#1668f3` en tamaño pequeño (`12 px`, mayúsculas) sobre el fondo celeste `#e8f0f9` queda ligeramente por debajo del ratio `4.5:1` exigido por WCAG AA, dificultando la lectura para usuarios con baja visión o pantallas con alto brillo ambiental.
- **Mejora propuesta (P-10):** Oscurecer el color de texto del eyebrow a `#0b49c6` (o eliminar ese texto decorativo redundante) para superar el ratio `6.5:1`.

### Hallazgo A-02 — Uso de `role="tabpanel"` directamente en elemento `<form>` (`aria-allowed-role`)
- **Criterio WCAG 2.1:** **4.1.2 Nombre, Función, Valor — Nivel A**
- **Impacto Lighthouse:** Fallo de auditoría `aria-allowed-role` en `lighthouse-01-login.html`.
- **Pantallas afectadas:** `01-login` (`/`).
- **Elemento detectado:** `<form id="auth-panel-login" role="tabpanel" aria-labelledby="auth-tab-login" class="mlg-form" novalidate="">`.
- **Análisis:** Según la especificación ARIA in HTML, un elemento `<form>` ya tiene semántica de región de formulario y no permite sobrescribirse directamente con `role="tabpanel"`. Esto puede confundir a lectores de pantalla (NVDA/JAWS/VoiceOver) al anunciar el rol del contenedor.
- **Mejora propuesta (P-10):** Envolver el `<form>` dentro de un `<div id="auth-panel-login" role="tabpanel" aria-labelledby="auth-tab-login">` y quitar `role="tabpanel"` de la etiqueta `<form>`.

### Hallazgo A-03 — Desajuste entre etiqueta visible y nombre accesible (`label-content-name-mismatch`)
- **Criterio WCAG 2.1:** **2.5.3 Etiqueta en el nombre (Label in Name) — Nivel A**
- **Impacto axe / Lighthouse:** **Serio** (reportado en `axe-02` a `axe-05` y en `lighthouse-02` a `lighthouse-05`, 2 nodos por pantalla).
- **Pantallas afectadas:** `02-admin-zonas`, `03-admin-pedidos`, `04-cliente-tienda`, `05-cliente-mis-pedidos`.
- **Elementos detectados:**
  1. Botón del menú de cuenta `.wl-account__trigger` (texto visible `"Hola, Administrador"` / `"Hola, Cliente"` vs. `aria-label="Abrir el menú de la cuenta de ..."`).
  2. Botón de refrescar (`"↻ Actualizar"` vs. `aria-label` distinto) en vistas de administrador, y botón de carrito `.client-topbar__cart` (`"Carrito"` vs. `aria-label="Ver carrito..."`) en vistas de cliente.
- **Análisis:** WCAG 2.5.3 exige que el texto visible de un botón esté contenido literalmente dentro de su nombre accesible (`aria-label`). Cuando no coincide, los usuarios que navegan por reconocimiento de voz (p. ej. Dragon NaturallySpeaking o Voice Control) dicen *"Clic en Actualizar"* o *"Clic en Carrito"* y el comando no reconoce el control.
- **Mejora propuesta (P-11):** Alinear el `aria-label` para que incluya el texto visible al inicio (p. ej. `aria-label="Carrito (0 productos)"`, `aria-label="Actualizar listado"`), o eliminar el `aria-label` redundante cuando el texto interno del botón ya es descriptivo.

---

## 4. Comparación con el umbral del Plan (`CA-10`)

| ID | Criterio | Umbral | Resultado obtenido | Estado |
|---|---|---|---|---|
| **CA-10** | Accesibilidad WCAG 2.1 AA (5 pantallas) | Puntaje Lighthouse **≥ 90** en cada una de las 5 pantallas y **0 violaciones críticas** de axe | **96/100** en Login y **100/100** en las 4 pantallas internas; **0 violaciones críticas** de axe en las 5 pantallas (hallazgos serios registrados en `P-10` y `P-11`) | ✅ **Cumple (5/5)** |
