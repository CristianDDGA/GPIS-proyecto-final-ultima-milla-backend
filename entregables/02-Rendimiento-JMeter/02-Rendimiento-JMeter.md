# Entregable 2 â€” Pruebas de rendimiento con Apache JMeter (Estudiante A)

Herramienta: **Apache JMeter 5.6.3** (modo no grÃ¡fico), Java 27. Objetivo: API local `http://localhost:3000` (Docker). Ejecutado el 04-12-2026 entre 13:32 y 13:41.

Equipo: Intel Core i5-12450HX (12 hilos), 16 GB de RAM, Windows 11 Home. API, base de datos y JMeter corren en la **misma PC**.

## Archivos

| Archivo | Contenido |
|---|---|
| `carga.jmx` | ESC-01 Carga |
| `estres.jmx` | ESC-02 EstrÃ©s |
| `volumen.jmx` | ESC-03 Volumen |
| `rendimiento/generar-jmx.mjs` | Script que genera los tres `.jmx` (diseÃ±o reproducible) |
| `rendimiento/Ejecutar-Rendimiento.ps1` | Ejecuta los tres escenarios y genera los reportes (busca o crea una zona con cobertura) |
| `resultados/*.jtl` | Resultados crudos (una fila por peticiÃ³n) |
| `resultados/<escenario>/index.html` | Reporte HTML de JMeter (grÃ¡ficas, percentiles, errores) |

DiseÃ±o comÃºn: un **setUp Thread Group** inicia sesiÃ³n una vez como administrador y comparte el token JWT. AsÃ­ se evita el lÃ­mite de 20 logins por minuto por IP (riesgo R8). Las credenciales se pasan con `-JADMIN_EMAIL` y `-JADMIN_PASSWORD` y no quedan guardadas en los `.jmx`. Cada peticiÃ³n tiene una aserciÃ³n del cÃ³digo HTTP esperado (`200` o `201`). `POST /orders` envÃ­a un `Idempotency-Key` UUID distinto en cada peticiÃ³n.

Mezcla de uso (carga y estrÃ©s): 30 % `GET /store/products`, 15 % `GET /store/categories`, 15 % `GET /zones`, 20 % `GET /orders`, 20 % `POST /orders`.

CÃ³mo reproducir:

```powershell
cd deploy\local\pruebas-no-funcionales\rendimiento
.\Ejecutar-Rendimiento.ps1 -JMeter C:\ruta\apache-jmeter-5.6.3
```

## Cargas aplicadas

| Escenario | Usuarios | Subida | DuraciÃ³n | Pausa | Peticiones totales |
|---|---|---|---|---|---|
| ESC-01 Carga | 25 | 30 s | 3 min | 0,5â€“1,5 s | 3.275 |
| ESC-02 EstrÃ©s | 50 â†’ 100 â†’ 150 â†’ 200 (escalÃ³n de +50 cada 60 s) | 10 s por escalÃ³n | 4 min | ninguna | 29.886 |
| ESC-03 Volumen | Fase 1: 10 (200 altas c/u = **2.000 pedidos**). Fase 2: 20 | 5 s / 10 s | ~6 s + 2 min | 0 / 0,5â€“1 s | 4.264 |

## Resultados

### ESC-01 Carga (25 usuarios)

| PeticiÃ³n | n | Error % | Media (ms) | p90 | p95 | p99 | MÃ¡x |
|---|---|---|---|---|---|---|---|
| GET /store/products | 985 | 0,00 | 6 | 8 | 9 | 14 | 72 |
| GET /store/categories | 492 | 0,00 | 3 | 5 | 5 | 14 | 24 |
| GET /zones | 488 | 0,00 | 4 | 5 | 6 | 11 | 32 |
| GET /orders | 658 | 0,00 | 9 | 11 | 13 | 19 | 87 |
| POST /orders | 651 | 0,00 | 19 | 25 | 33 | 151 | 228 |
| **Total** | **3.275** | **0,00** | **8** | **17** | **22** | **40** | **228** |

Rendimiento: **18,1 peticiones/s**.

### ESC-02 EstrÃ©s (hasta 200 usuarios)

| PeticiÃ³n | n | Error % | Media (ms) | p90 | p95 | p99 | MÃ¡x |
|---|---|---|---|---|---|---|---|
| GET /store/products | 8.983 | 0,13 | 1.143 | 2.805 | 3.190 | 4.609 | 15.003 |
| GET /store/categories | 4.492 | 0,18 | 717 | 1.541 | 1.872 | 6.134 | 15.003 |
| GET /zones | 4.467 | 0,02 | 657 | 1.535 | 1.834 | 2.589 | 15.001 |
| GET /orders | 5.989 | 0,18 | 763 | 1.667 | 2.026 | 4.942 | 15.650 |
| POST /orders | 5.954 | 1,01 | 1.395 | 3.261 | 3.650 | 4.264 | 15.003 |
| **Total** | **29.886** | **0,31** | **980** | **2.815** | **3.346** | **6.162** | **15.650** |

EvoluciÃ³n por tramos de 30 s (el punto de degradaciÃ³n aparece a partir de unos **100 usuarios**):

| Tramo | Usuarios activos aprox. | Peticiones | Media (ms) | Errores |
|---|---|---|---|---|
| 0â€“30 s | 50 | 7.823 | 157 | 0 |
| 30â€“60 s | 50 | 5.132 | 292 | 0 |
| 60â€“90 s | 100 | 3.916 | 706 | 0 |
| 90â€“120 s | 100 | 3.017 | 1.002 | 0 |
| 120â€“150 s | 150 | 2.767 | 1.553 | 8 |
| 150â€“180 s | 150 | 2.173 | 2.061 | 16 |
| 180â€“210 s | 200 | 2.602 | 2.264 | 40 |
| 210â€“240 s | 200 | 2.355 | 2.508 | 28 |

El rendimiento mÃ¡ximo fue de **~257 peticiones/s** con 50 usuarios. Con 200 usuarios bajÃ³ a ~80 peticiones/s, porque cada peticiÃ³n espera mÃ¡s. Hubo **92 errores** (0,31 %):

- 58 Ã— `503 Service Unavailable` en `POST /orders`. La API responde `PERSISTENCE_UNAVAILABLE` cuando PostgreSQL no atiende a tiempo (pool de conexiones o tiempo lÃ­mite de la consulta agotados).
- 34 Ã— `SocketTimeoutException` (el cliente esperÃ³ mÃ¡s de 15 s).

**La API no se cayÃ³:** `/health` respondiÃ³ `200` al terminar y la prueba de volumen siguiente se ejecutÃ³ sin errores.

### ESC-03 Volumen (2.000 pedidos nuevos en una fecha)

| PeticiÃ³n | n | Error % | Media (ms) | p90 | p95 | p99 | MÃ¡x |
|---|---|---|---|---|---|---|---|
| POST /orders (fase 1, 2.000 altas) | 2.000 | 0,00 | 6 | 8 | 8 | 12 | 42 |
| GET /orders pÃ¡gina 100 + filtro de fecha (fase 2) | 759 | 0,00 | 439 | 689 | **764** | 953 | 1.361 |
| GET /orders pÃ¡gina 20 (fase 2) | 755 | 0,00 | 441 | 677 | 762 | 997 | 1.555 |
| GET /store/products (fase 2) | 749 | 0,00 | 292 | 587 | 675 | 829 | 1.392 |
| **Total** | **4.264** | **0,00** | **210** | **577** | **670** | **863** | **1.555** |

Alta masiva a **353 pedidos/s** sin errores. Con la base crecida, el listado de pedidos pasÃ³ de una media de 9 ms (ESC-01) a 441 ms con solo 20 usuarios: **unas 49 veces mÃ¡s lento**.

## ComparaciÃ³n con los umbrales

| ID | Criterio | Umbral | Resultado | Estado |
|---|---|---|---|---|
| CA-01 | p95 en carga | â‰¤ 500 ms | 22 ms | âœ… Cumple |
| CA-02 | Error en carga | < 1 % | 0,00 % | âœ… Cumple |
| CA-03 | Rendimiento en carga | â‰¥ 20 pet/s | 18,1 pet/s | âŒ No cumple (ver nota) |
| CA-04 | Error en estrÃ©s y API viva | < 5 % y `/health` 200 | 0,31 % y 200 | âœ… Cumple |
| CA-05 | p95 en estrÃ©s | â‰¤ 2.000 ms | 3.346 ms | âŒ No cumple |
| CA-06 | Error en volumen | < 1 % | 0,00 % | âœ… Cumple |
| CA-07 | p95 del listado con volumen | â‰¤ 1.000 ms | 764 ms | âœ… Cumple |

**Nota CA-03:** el umbral no se alcanzÃ³ porque el escenario de carga limita el ritmo a propÃ³sito (25 usuarios con ~1 s de pausa dan como mÃ¡ximo unas 20 peticiones/s). No es falta de capacidad: el estrÃ©s demostrÃ³ ~257 peticiones/s. Se registra como **defecto de diseÃ±o del caso de prueba** (P-05): el umbral debiÃ³ fijarse segÃºn la carga modelada.

