# Entregable 3 â€” Evidencias de compatibilidad (Estudiante A)

Herramienta: **Playwright** (automatizaciÃ³n de navegadores reales). Objetivo: web local `http://localhost:5173` (Docker), construida desde el frontend `develop` **`cf67e19`** (PR #33, versiÃ³n final). Ejecutado el 04-12-2026.

## Matriz probada

| Navegador | VersiÃ³n | Motor |
|---|---|---|
| Google Chrome | 158.0.8127.108 | Blink (instalado en la PC) |
| Microsoft Edge | 158.0.4370.45 | Blink (instalado en la PC) |
| Mozilla Firefox | 159.0 | Gecko |
| WebKit (extra) | 27.2 | WebKit, el motor de Safari |

| TamaÃ±o | ResoluciÃ³n |
|---|---|
| Escritorio | 1366 Ã— 768 |
| MÃ³vil | 390 Ã— 844 (tamaÃ±o de un iPhone 12â€“15) |

Pantallas (6): inicio de sesiÃ³n, Admin-Zonas, Admin-Pedidos, Admin-Tienda, Cliente-Tienda y Cliente-Mis pedidos.
Total: 4 navegadores Ã— 2 tamaÃ±os Ã— 6 pantallas = **48 combinaciones**, cada una con su captura.

## QuÃ© se verifica en cada combinaciÃ³n

1. La pÃ¡gina carga hasta `networkidle` y muestra contenido (no queda en blanco).
2. **0 errores** de JavaScript o de consola.
3. **Sin desbordamiento horizontal**: `scrollWidth â‰¤ ancho de la ventana`.
4. Tiempo de carga.

## Resultados

| Navegador | Escritorio | MÃ³vil | Carga media | Carga mÃ¡x. |
|---|---|---|---|---|
| Google Chrome | 5/6 âœ… | 5/6 âœ… | 1.449 ms | 2.687 ms |
| Microsoft Edge | 5/6 âœ… | 5/6 âœ… | 1.401 ms | 2.306 ms |
| Mozilla Firefox | 5/6 âœ… | 5/6 âœ… | 1.876 ms | 2.354 ms |
| WebKit (Safari) | 5/6 âœ… | 5/6 âœ… | 1.943 ms | 3.769 ms |

**40 de 48 combinaciones correctas (83 %).** No hubo desbordamiento horizontal ni pantallas en blanco en ningÃºn caso.

### Las 8 fallas tienen una sola causa

En **todos** los navegadores y tamaÃ±os, la pantalla de **inicio de sesiÃ³n** registra errores de consola del botÃ³n "Continuar con Google":

```text
[GSI_LOGGER]: The given origin is not allowed for the given client ID.
Failed to load resource: the server responded with a status of 403
```

El Client ID de Google OAuth solo tiene autorizados los orÃ­genes de producciÃ³n (Render). En el entorno local (`http://localhost:5173`) Google rechaza el botÃ³n. El inicio con correo y contraseÃ±a funciona y el formulario se ve completo (ver captura). No es un fallo del navegador: es configuraciÃ³n del entorno. Se registra como **P-03**.

### Observaciones visuales (revisiÃ³n manual de las capturas)

- En **mÃ³vil**, la barra de pestaÃ±as del administrador (Zonas, Pedidos, Rutas, Despachoâ€¦) se corta a la derecha. Se puede deslizar, pero no hay ninguna seÃ±al visual de que hay mÃ¡s opciones (**P-04**).
- **WebKit** es el mÃ¡s lento (1,9 s de media y 3,8 s de mÃ¡ximo en el inicio de sesiÃ³n). Es aceptable, pero se debe confirmar en un Safari real.
- Se ejecutÃ³ primero con una versiÃ³n anterior de la web (`6d5b388`, PR #27): dio el mismo 40/48, lo que confirma que los resultados no dependen de los Ãºltimos cambios de interfaz.

## Evidencias

- Capturas: `evidencias/<navegador>_<tamaÃ±o>_<pantalla>.png` (48 archivos).
- Tabla detallada por combinaciÃ³n: `resultados-compatibilidad.md` y `.json`.
- Script reproducible: `compatibilidad/compatibilidad.mjs` (`node compatibilidad.mjs` con el entorno local encendido).

## ComparaciÃ³n con el umbral

| ID | Criterio | Umbral | Resultado | Estado |
|---|---|---|---|---|
| CA-08 | Combinaciones sin pantalla en blanco, sin errores JS y sin desbordamiento | 100 % | 83 % (40/48). Las 8 fallas son del botÃ³n de Google en local | âŒ No cumple en local; las 5 pantallas internas cumplen 100 % (40/40) |

