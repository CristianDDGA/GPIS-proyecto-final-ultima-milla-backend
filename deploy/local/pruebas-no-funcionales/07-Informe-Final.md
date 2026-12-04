# Informe final de pruebas no funcionales y recomendación de implantación

| Campo | Valor |
|---|---|
| Sistema | Sistema de pedidos "Millast" (logística de última milla) |
| Plan de referencia | PPNF-MILLAST-001 (ISO/IEC/IEEE 29119-3) |
| Fecha | 04-12-2026 |
| Entorno | Local con Docker (API `:3000`, web `:5173`, PostgreSQL). No se probó contra producción ni contra terceros |
| Autores | Estudiante A (Cristian Ango), Estudiante B |

## 1. Resumen ejecutivo

El sistema **soporta con holgura la carga esperada** (25 usuarios: p95 de 22 ms, 0 % de errores) y **maneja grandes volúmenes de datos** (2.000 pedidos nuevos sin errores, listado con p95 de 764 ms). **No se cae bajo estrés:** con 200 usuarios simultáneos sin pausa la tasa de error fue de solo 0,31 % y la API siguió viva. Pero los tiempos se degradan a partir de ~100 usuarios (p95 de 3,3 s). La web funciona en Chrome, Edge, Firefox y WebKit, en escritorio y en móvil, sin desbordamientos ni errores en las pantallas internas. El único fallo transversal es el botón de Google en el entorno local.

## 2. Resultados comparados con su umbral

| ID | Característica | Métrica | Umbral | Resultado | Estado |
|---|---|---|---|---|---|
| CA-01 | Rendimiento (carga) | p95 | ≤ 500 ms | 22 ms | ✅ |
| CA-02 | Rendimiento (carga) | Tasa de error | < 1 % | 0,00 % | ✅ |
| CA-03 | Rendimiento (carga) | Rendimiento | ≥ 20 pet/s | 18,1 pet/s | ❌ (defecto del diseño de la prueba, P-05) |
| CA-04 | Rendimiento (estrés) | Error y disponibilidad | < 5 % y `/health` 200 | 0,31 % y 200 | ✅ |
| CA-05 | Rendimiento (estrés) | p95 | ≤ 2.000 ms | 3.346 ms | ❌ (P-01) |
| CA-06 | Rendimiento (volumen) | Tasa de error | < 1 % | 0,00 % | ✅ |
| CA-07 | Rendimiento (volumen) | p95 del listado | ≤ 1.000 ms | 764 ms | ✅ (margen bajo, P-02) |
| CA-08 | Compatibilidad | Combinaciones correctas | 100 % | 83 % (40/48); 100 % de las pantallas internas | ❌ en local (P-03) |
| CA-09 | Seguridad (ZAP) | Alertas de riesgo Alto | 0 | *(Estudiante B)* | |
| CA-10 | Accesibilidad | Lighthouse ≥ 90 y 0 críticas de axe, en 5 pantallas | ≥ 90 | *(Estudiante B)* | |

Resultado parcial (Estudiante A): **5 de 8 criterios cumplidos**. Los 3 no cumplidos tienen causa identificada y mejora propuesta. Ninguno es crítico.

## 3. Análisis

- **Capacidad:** ~257 peticiones/s de pico en una sola PC. La carga normal estimada (25 usuarios) usa menos del 10 % de esa capacidad.
- **Cuello de botella:** la base de datos. Los errores del estrés son `503 PERSISTENCE_UNAVAILABLE` (conexiones o tiempo de consulta agotados) y se concentran en `POST /orders`, la operación que escribe. El sistema **falla de forma controlada**: responde un error claro y no se cae.
- **Volumen:** escribir es muy rápido (353 altas/s), pero leer listados empeora cuando la tabla crece. Hay que indexar y paginar antes de que los datos reales lleguen a ese tamaño.
- **Compatibilidad:** la aplicación es responsiva y estable en los 4 motores. WebKit carga más lento; conviene confirmarlo en Safari real.

## 4. Recomendación de implantación

**Decisión: IMPLANTAR CON CONDICIONES** (go condicionado).

Justificación:

1. Los criterios que protegen al usuario en operación normal (tiempo de respuesta y errores con la carga esperada, volumen e integridad bajo estrés) **se cumplen**.
2. Los incumplimientos aparecen solo con cargas **8 veces mayores** que la esperada (P-01), son de configuración local (P-03) o de diseño de la prueba (P-05). Ninguno bloquea el uso diario.
3. La implantación prevista es **Render (API y web) + Supabase (PostgreSQL y almacenamiento)**. Las pruebas se hicieron en un entorno local equivalente (mismo código y mismas 20 migraciones) para cumplir la regla de no probar contra terceros.

Condiciones antes de abrir a todos los usuarios o para campañas de alta demanda (por ejemplo, San Valentín):

| # | Condición | Problema |
|---|---|---|
| 1 | Ajustar el pool de conexiones y agregar caché a lecturas estáticas; repetir ESC-02 hasta p95 ≤ 2 s con 200 usuarios | P-01 |
| 2 | Agregar el índice y la paginación por cursor al listado de pedidos | P-02 |
| 3 | Verificar que los orígenes de Google OAuth estén configurados en cada entorno donde se use la web | P-03 |
| 4 | Corregir los hallazgos de riesgo Alto de ZAP y las violaciones críticas de accesibilidad, si los hay | Estudiante B |
| 5 | Monitorear p95 y tasa de `503` en producción las primeras semanas | P-01 |

*(El Estudiante B completa CA-09 y CA-10. Si hay alertas Altas de ZAP sin mitigar, la decisión pasa a **NO IMPLANTAR** hasta corregirlas.)*
