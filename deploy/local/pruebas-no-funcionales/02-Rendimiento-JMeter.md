# Entregable 2 — Pruebas de rendimiento con Apache JMeter (Estudiante A)

Herramienta: **Apache JMeter 5.6.3** (modo no gráfico), Java 27. Objetivo: API local `http://localhost:3000` (Docker). Ejecutado el 04-12-2026 entre 13:32 y 13:41.

Equipo: Intel Core i5-12450HX (12 hilos), 16 GB de RAM, Windows 11 Home. API, base de datos y JMeter corren en la **misma PC**.

## Archivos

| Archivo | Contenido |
|---|---|
| `rendimiento/carga.jmx` | ESC-01 Carga |
| `rendimiento/estres.jmx` | ESC-02 Estrés |
| `rendimiento/volumen.jmx` | ESC-03 Volumen |
| `rendimiento/generar-jmx.mjs` | Script que genera los tres `.jmx` (diseño reproducible) |
| `rendimiento/Ejecutar-Rendimiento.ps1` | Ejecuta los tres escenarios y genera los reportes (busca o crea una zona con cobertura) |
| `rendimiento/resultados/*.jtl` | Resultados crudos (una fila por petición) |
| `rendimiento/resultados/<escenario>/index.html` | Reporte HTML de JMeter (gráficas, percentiles, errores) |

Diseño común: un **setUp Thread Group** inicia sesión una vez como administrador y comparte el token JWT. Así se evita el límite de 20 logins por minuto por IP (riesgo R8). Las credenciales se pasan con `-JADMIN_EMAIL` y `-JADMIN_PASSWORD` y no quedan guardadas en los `.jmx`. Cada petición tiene una aserción del código HTTP esperado (`200` o `201`). `POST /orders` envía un `Idempotency-Key` UUID distinto en cada petición.

Mezcla de uso (carga y estrés): 30 % `GET /store/products`, 15 % `GET /store/categories`, 15 % `GET /zones`, 20 % `GET /orders`, 20 % `POST /orders`.

Cómo reproducir:

```powershell
cd deploy\local\pruebas-no-funcionales\rendimiento
.\Ejecutar-Rendimiento.ps1 -JMeter C:\ruta\apache-jmeter-5.6.3
```

## Cargas aplicadas

| Escenario | Usuarios | Subida | Duración | Pausa | Peticiones totales |
|---|---|---|---|---|---|
| ESC-01 Carga | 25 | 30 s | 3 min | 0,5–1,5 s | 3.275 |
| ESC-02 Estrés | 50 → 100 → 150 → 200 (escalón de +50 cada 60 s) | 10 s por escalón | 4 min | ninguna | 29.886 |
| ESC-03 Volumen | Fase 1: 10 (200 altas c/u = **2.000 pedidos**). Fase 2: 20 | 5 s / 10 s | ~6 s + 2 min | 0 / 0,5–1 s | 4.264 |

## Resultados

### ESC-01 Carga (25 usuarios)

| Petición | n | Error % | Media (ms) | p90 | p95 | p99 | Máx |
|---|---|---|---|---|---|---|---|
| GET /store/products | 985 | 0,00 | 6 | 8 | 9 | 14 | 72 |
| GET /store/categories | 492 | 0,00 | 3 | 5 | 5 | 14 | 24 |
| GET /zones | 488 | 0,00 | 4 | 5 | 6 | 11 | 32 |
| GET /orders | 658 | 0,00 | 9 | 11 | 13 | 19 | 87 |
| POST /orders | 651 | 0,00 | 19 | 25 | 33 | 151 | 228 |
| **Total** | **3.275** | **0,00** | **8** | **17** | **22** | **40** | **228** |

Rendimiento: **18,1 peticiones/s**.

### ESC-02 Estrés (hasta 200 usuarios)

| Petición | n | Error % | Media (ms) | p90 | p95 | p99 | Máx |
|---|---|---|---|---|---|---|---|
| GET /store/products | 8.983 | 0,13 | 1.143 | 2.805 | 3.190 | 4.609 | 15.003 |
| GET /store/categories | 4.492 | 0,18 | 717 | 1.541 | 1.872 | 6.134 | 15.003 |
| GET /zones | 4.467 | 0,02 | 657 | 1.535 | 1.834 | 2.589 | 15.001 |
| GET /orders | 5.989 | 0,18 | 763 | 1.667 | 2.026 | 4.942 | 15.650 |
| POST /orders | 5.954 | 1,01 | 1.395 | 3.261 | 3.650 | 4.264 | 15.003 |
| **Total** | **29.886** | **0,31** | **980** | **2.815** | **3.346** | **6.162** | **15.650** |

Evolución por tramos de 30 s (el punto de degradación aparece a partir de unos **100 usuarios**):

| Tramo | Usuarios activos aprox. | Peticiones | Media (ms) | Errores |
|---|---|---|---|---|
| 0–30 s | 50 | 7.823 | 157 | 0 |
| 30–60 s | 50 | 5.132 | 292 | 0 |
| 60–90 s | 100 | 3.916 | 706 | 0 |
| 90–120 s | 100 | 3.017 | 1.002 | 0 |
| 120–150 s | 150 | 2.767 | 1.553 | 8 |
| 150–180 s | 150 | 2.173 | 2.061 | 16 |
| 180–210 s | 200 | 2.602 | 2.264 | 40 |
| 210–240 s | 200 | 2.355 | 2.508 | 28 |

El rendimiento máximo fue de **~257 peticiones/s** con 50 usuarios. Con 200 usuarios bajó a ~80 peticiones/s, porque cada petición espera más. Hubo **92 errores** (0,31 %):

- 58 × `503 Service Unavailable` en `POST /orders`. La API responde `PERSISTENCE_UNAVAILABLE` cuando PostgreSQL no atiende a tiempo (pool de conexiones o tiempo límite de la consulta agotados).
- 34 × `SocketTimeoutException` (el cliente esperó más de 15 s).

**La API no se cayó:** `/health` respondió `200` al terminar y la prueba de volumen siguiente se ejecutó sin errores.

### ESC-03 Volumen (2.000 pedidos nuevos en una fecha)

| Petición | n | Error % | Media (ms) | p90 | p95 | p99 | Máx |
|---|---|---|---|---|---|---|---|
| POST /orders (fase 1, 2.000 altas) | 2.000 | 0,00 | 6 | 8 | 8 | 12 | 42 |
| GET /orders página 100 + filtro de fecha (fase 2) | 759 | 0,00 | 439 | 689 | **764** | 953 | 1.361 |
| GET /orders página 20 (fase 2) | 755 | 0,00 | 441 | 677 | 762 | 997 | 1.555 |
| GET /store/products (fase 2) | 749 | 0,00 | 292 | 587 | 675 | 829 | 1.392 |
| **Total** | **4.264** | **0,00** | **210** | **577** | **670** | **863** | **1.555** |

Alta masiva a **353 pedidos/s** sin errores. Con la base crecida, el listado de pedidos pasó de una media de 9 ms (ESC-01) a 441 ms con solo 20 usuarios: **unas 49 veces más lento**.

## Comparación con los umbrales

| ID | Criterio | Umbral | Resultado | Estado |
|---|---|---|---|---|
| CA-01 | p95 en carga | ≤ 500 ms | 22 ms | ✅ Cumple |
| CA-02 | Error en carga | < 1 % | 0,00 % | ✅ Cumple |
| CA-03 | Rendimiento en carga | ≥ 20 pet/s | 18,1 pet/s | ❌ No cumple (ver nota) |
| CA-04 | Error en estrés y API viva | < 5 % y `/health` 200 | 0,31 % y 200 | ✅ Cumple |
| CA-05 | p95 en estrés | ≤ 2.000 ms | 3.346 ms | ❌ No cumple |
| CA-06 | Error en volumen | < 1 % | 0,00 % | ✅ Cumple |
| CA-07 | p95 del listado con volumen | ≤ 1.000 ms | 764 ms | ✅ Cumple |

**Nota CA-03:** el umbral no se alcanzó porque el escenario de carga limita el ritmo a propósito (25 usuarios con ~1 s de pausa dan como máximo unas 20 peticiones/s). No es falta de capacidad: el estrés demostró ~257 peticiones/s. Se registra como **defecto de diseño del caso de prueba** (P-05): el umbral debió fijarse según la carga modelada.
