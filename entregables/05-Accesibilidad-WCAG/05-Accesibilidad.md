# Entregable 5 â€” AuditorÃ­a de accesibilidad WCAG 2.1 AA (Estudiante B)

- **Responsable:** Jonathan Fabricio Ojeda Castillo (Estudiante B)
- **Plan de referencia:** `PPNF-MILLAST-001` (criterio **CA-10**)
- **Herramientas:** Google Lighthouse (`12.6`) + `@axe-core/playwright` (`4.10`, etiquetas `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`) sobre Google Chrome headless en escritorio (`1366Ã—768`)
- **Fecha de ejecuciÃ³n:** 04-12-2026
- **Objetivo:** AplicaciÃ³n web local `http://localhost:5173` (Docker `deploy/local`, frontend `develop` `cf67e19`)

---

## 1. Archivos y reproducibilidad

| Archivo | Contenido |
|---|---|
| `accesibilidad/Ejecutar-Accesibilidad.ps1` | Script automatizado que verifica la web local, instala dependencias si faltan y ejecuta la auditorÃ­a |
| `accesibilidad/accesibilidad.mjs` | Audita las 5 pantallas con `axe-core` (Playwright) y Google Lighthouse (conservando el JWT en `localStorage`) |
| `accesibilidad/package.json` | Dependencias reproducibles (`playwright`, `@axe-core/playwright`, `lighthouse`) |
| `resultados/resumen-accesibilidad.json` | Consolidado automÃ¡tico de puntajes y violaciones de las 5 pantallas |
| `resultados/lighthouse-<pantalla>.html` / `.json` | Reportes individuales de Google Lighthouse (5 pantallas) |
| `resultados/axe-<pantalla>.json` | Reportes individuales de `axe-core` WCAG 2.1 AA (5 pantallas) |

CÃ³mo reproducir (con el entorno Docker local encendido mediante `deploy\local\Iniciar-Millast.ps1`):

```powershell
cd deploy\local\pruebas-no-funcionales\accesibilidad
powershell -ExecutionPolicy Bypass -File .\Ejecutar-Accesibilidad.ps1
```

---

## 2. Resultados por pantalla (5 pantallas auditadas)

| # | Pantalla | Ruta local | Puntaje Lighthouse | Umbral (â‰¥ 90) | Violaciones axe CrÃ­ticas | Violaciones axe Serias | Violaciones axe Moderadas / Menores | Estado CA-10 | Evidencia |
|---|---|---|---:|:---:|---:|---:|---:|:---:|---|
| 1 | Inicio de sesiÃ³n | `/` | **96 / 100** | âœ… | **0** | 1 | 0 / 0 | âœ… Cumple | [HTML](resultados/lighthouse-01-login.html) Â· [axe](resultados/axe-01-login.json) |
| 2 | Admin â€“ Zonas | `/?tab=zones` | **100 / 100** | âœ… | **0** | 1 | 0 / 0 | âœ… Cumple | [HTML](resultados/lighthouse-02-admin-zonas.html) Â· [axe](resultados/axe-02-admin-zonas.json) |
| 3 | Admin â€“ Pedidos | `/?tab=orders` | **100 / 100** | âœ… | **0** | 1 | 0 / 0 | âœ… Cumple | [HTML](resultados/lighthouse-03-admin-pedidos.html) Â· [axe](resultados/axe-03-admin-pedidos.json) |
| 4 | Cliente â€“ Tienda | `/?tab=store` | **100 / 100** | âœ… | **0** | 1 | 0 / 0 | âœ… Cumple | [HTML](resultados/lighthouse-04-cliente-tienda.html) Â· [axe](resultados/axe-04-cliente-tienda.json) |
| 5 | Cliente â€“ Mis pedidos | `/?tab=my-orders` | **100 / 100** | âœ… | **0** | 1 | 0 / 0 | âœ… Cumple | [HTML](resultados/lighthouse-05-cliente-mis-pedidos.html) Â· [axe](resultados/axe-05-cliente-mis-pedidos.json) |

**Resumen:** Las 5 pantallas superan ampliamente el umbral de Lighthouse (**96 a 100 / 100**) y registran **0 violaciones crÃ­ticas** en `axe-core`. No obstante, las auditorÃ­as detectaron 3 hallazgos reales de mejora WCAG 2.1 AA que se analizan a continuaciÃ³n.

---

## 3. AnÃ¡lisis tÃ©cnico de hallazgos WCAG 2.1

### Hallazgo A-01 â€” Contraste insuficiente en el encabezado superior del login (`color-contrast`)
- **Criterio WCAG 2.1:** **1.4.3 Contraste (MÃ­nimo) â€” Nivel AA** (relaciÃ³n mÃ­nima `4.5:1` para texto normal)
- **Impacto axe / Lighthouse:** **Serio** (reportado tanto en `axe-01-login.json` como en `lighthouse-01-login.html`)
- **Pantallas afectadas:** `01-login` (`/`).
- **Elemento detectado:** `<p class="mlg-enter mlg-delay-1 mlg-eyebrow">Plataforma de logÃ­stica y tienda COD</p>`.
- **AnÃ¡lisis:** El azul `#1668f3` en tamaÃ±o pequeÃ±o (`12 px`, mayÃºsculas) sobre el fondo celeste `#e8f0f9` queda ligeramente por debajo del ratio `4.5:1` exigido por WCAG AA, dificultando la lectura para usuarios con baja visiÃ³n o pantallas con alto brillo ambiental.
- **Mejora propuesta (P-10):** Oscurecer el color de texto del eyebrow a `#0b49c6` (o eliminar ese texto decorativo redundante) para superar el ratio `6.5:1`.

### Hallazgo A-02 â€” Uso de `role="tabpanel"` directamente en elemento `<form>` (`aria-allowed-role`)
- **Criterio WCAG 2.1:** **4.1.2 Nombre, FunciÃ³n, Valor â€” Nivel A**
- **Impacto Lighthouse:** Fallo de auditorÃ­a `aria-allowed-role` en `lighthouse-01-login.html`.
- **Pantallas afectadas:** `01-login` (`/`).
- **Elemento detectado:** `<form id="auth-panel-login" role="tabpanel" aria-labelledby="auth-tab-login" class="mlg-form" novalidate="">`.
- **AnÃ¡lisis:** SegÃºn la especificaciÃ³n ARIA in HTML, un elemento `<form>` ya tiene semÃ¡ntica de regiÃ³n de formulario y no permite sobrescribirse directamente con `role="tabpanel"`. Esto puede confundir a lectores de pantalla (NVDA/JAWS/VoiceOver) al anunciar el rol del contenedor.
- **Mejora propuesta (P-10):** Envolver el `<form>` dentro de un `<div id="auth-panel-login" role="tabpanel" aria-labelledby="auth-tab-login">` y quitar `role="tabpanel"` de la etiqueta `<form>`.

### Hallazgo A-03 â€” Desajuste entre etiqueta visible y nombre accesible (`label-content-name-mismatch`)
- **Criterio WCAG 2.1:** **2.5.3 Etiqueta en el nombre (Label in Name) â€” Nivel A**
- **Impacto axe / Lighthouse:** **Serio** (reportado en `axe-02` a `axe-05` y en `lighthouse-02` a `lighthouse-05`, 2 nodos por pantalla).
- **Pantallas afectadas:** `02-admin-zonas`, `03-admin-pedidos`, `04-cliente-tienda`, `05-cliente-mis-pedidos`.
- **Elementos detectados:**
  1. BotÃ³n del menÃº de cuenta `.wl-account__trigger` (texto visible `"Hola, Administrador"` / `"Hola, Cliente"` vs. `aria-label="Abrir el menÃº de la cuenta de ..."`).
  2. BotÃ³n de refrescar (`"â†» Actualizar"` vs. `aria-label` distinto) en vistas de administrador, y botÃ³n de carrito `.client-topbar__cart` (`"Carrito"` vs. `aria-label="Ver carrito..."`) en vistas de cliente.
- **AnÃ¡lisis:** WCAG 2.5.3 exige que el texto visible de un botÃ³n estÃ© contenido literalmente dentro de su nombre accesible (`aria-label`). Cuando no coincide, los usuarios que navegan por reconocimiento de voz (p. ej. Dragon NaturallySpeaking o Voice Control) dicen *"Clic en Actualizar"* o *"Clic en Carrito"* y el comando no reconoce el control.
- **Mejora propuesta (P-11):** Alinear el `aria-label` para que incluya el texto visible al inicio (p. ej. `aria-label="Carrito (0 productos)"`, `aria-label="Actualizar listado"`), o eliminar el `aria-label` redundante cuando el texto interno del botÃ³n ya es descriptivo.

---

## 4. ComparaciÃ³n con el umbral del Plan (`CA-10`)

| ID | Criterio | Umbral | Resultado obtenido | Estado |
|---|---|---|---|---|
| **CA-10** | Accesibilidad WCAG 2.1 AA (5 pantallas) | Puntaje Lighthouse **â‰¥ 90** en cada una de las 5 pantallas y **0 violaciones crÃ­ticas** de axe | **96/100** en Login y **100/100** en las 4 pantallas internas; **0 violaciones crÃ­ticas** de axe en las 5 pantallas (hallazgos serios registrados en `P-10` y `P-11`) | âœ… **Cumple (5/5)** |

