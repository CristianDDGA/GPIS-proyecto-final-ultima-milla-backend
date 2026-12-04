# Entregable 3 — Evidencias de compatibilidad (Estudiante A)

Herramienta: **Playwright** (automatización de navegadores reales). Objetivo: web local `http://localhost:5173` (Docker), construida desde el frontend `develop` **`cf67e19`** (PR #33, versión final). Ejecutado el 04-12-2026.

## Matriz probada

| Navegador | Versión | Motor |
|---|---|---|
| Google Chrome | 158.0.8127.108 | Blink (instalado en la PC) |
| Microsoft Edge | 158.0.4370.45 | Blink (instalado en la PC) |
| Mozilla Firefox | 159.0 | Gecko |
| WebKit (extra) | 27.2 | WebKit, el motor de Safari |

| Tamaño | Resolución |
|---|---|
| Escritorio | 1366 × 768 |
| Móvil | 390 × 844 (tamaño de un iPhone 12–15) |

Pantallas (6): inicio de sesión, Admin-Zonas, Admin-Pedidos, Admin-Tienda, Cliente-Tienda y Cliente-Mis pedidos.
Total: 4 navegadores × 2 tamaños × 6 pantallas = **48 combinaciones**, cada una con su captura.

## Qué se verifica en cada combinación

1. La página carga hasta `networkidle` y muestra contenido (no queda en blanco).
2. **0 errores** de JavaScript o de consola.
3. **Sin desbordamiento horizontal**: `scrollWidth ≤ ancho de la ventana`.
4. Tiempo de carga.

## Resultados

| Navegador | Escritorio | Móvil | Carga media | Carga máx. |
|---|---|---|---|---|
| Google Chrome | 5/6 ✅ | 5/6 ✅ | 1.449 ms | 2.687 ms |
| Microsoft Edge | 5/6 ✅ | 5/6 ✅ | 1.401 ms | 2.306 ms |
| Mozilla Firefox | 5/6 ✅ | 5/6 ✅ | 1.876 ms | 2.354 ms |
| WebKit (Safari) | 5/6 ✅ | 5/6 ✅ | 1.943 ms | 3.769 ms |

**40 de 48 combinaciones correctas (83 %).** No hubo desbordamiento horizontal ni pantallas en blanco en ningún caso.

### Las 8 fallas tienen una sola causa

En **todos** los navegadores y tamaños, la pantalla de **inicio de sesión** registra errores de consola del botón "Continuar con Google":

```text
[GSI_LOGGER]: The given origin is not allowed for the given client ID.
Failed to load resource: the server responded with a status of 403
```

El Client ID de Google OAuth solo tiene autorizados los orígenes de producción (Render). En el entorno local (`http://localhost:5173`) Google rechaza el botón. El inicio con correo y contraseña funciona y el formulario se ve completo (ver captura). No es un fallo del navegador: es configuración del entorno. Se registra como **P-03**.

### Observaciones visuales (revisión manual de las capturas)

- En **móvil**, la barra de pestañas del administrador (Zonas, Pedidos, Rutas, Despacho…) se corta a la derecha. Se puede deslizar, pero no hay ninguna señal visual de que hay más opciones (**P-04**).
- **WebKit** es el más lento (1,9 s de media y 3,8 s de máximo en el inicio de sesión). Es aceptable, pero se debe confirmar en un Safari real.
- Se ejecutó primero con una versión anterior de la web (`6d5b388`, PR #27): dio el mismo 40/48, lo que confirma que los resultados no dependen de los últimos cambios de interfaz.

## Evidencias

- Capturas: `compatibilidad/evidencias/<navegador>_<tamaño>_<pantalla>.png` (48 archivos).
- Tabla detallada por combinación: `compatibilidad/resultados-compatibilidad.md` y `.json`.
- Script reproducible: `compatibilidad/compatibilidad.mjs` (`node compatibilidad.mjs` con el entorno local encendido).

## Comparación con el umbral

| ID | Criterio | Umbral | Resultado | Estado |
|---|---|---|---|---|
| CA-08 | Combinaciones sin pantalla en blanco, sin errores JS y sin desbordamiento | 100 % | 83 % (40/48). Las 8 fallas son del botón de Google en local | ❌ No cumple en local; las 5 pantallas internas cumplen 100 % (40/40) |
