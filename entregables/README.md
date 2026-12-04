# Entregables — Trabajo Supletorio: Gestión de Pruebas e Implantación de Software

- **Aplicación evaluada:** Sistema de pedidos y logística de última milla **Millast**
- **Fecha:** 04-12-2026
- **Estudiantes:**
  - **Estudiante A:** Matías (`@MatiusJBG`) — Plan, Rendimiento (JMeter), Compatibilidad, Registro de problemas (`P-01`–`P-05`), Informe final
  - **Estudiante B:** Jonathan Fabricio Ojeda Castillo — Plan, Seguridad (OWASP ZAP), Accesibilidad (Lighthouse + axe WCAG), Registro de problemas (`P-06`–`P-11`), Informe final
- **Entorno de ejecución:** 100 % local con Docker (`localhost:3000` API y `localhost:5173` Web, PostgreSQL 18.6 con 20 migraciones). Ninguna prueba se ejecutó contra producción ni sitios de terceros.

## Índice de los 7 entregables

| # | Carpeta | Contenido principal | Responsable |
|---|---|---|---|
| 1 | [01-Plan-de-Pruebas-No-Funcionales/](01-Plan-de-Pruebas-No-Funcionales/01-Plan-de-Pruebas-No-Funcionales.md) | Plan ISO/IEC/IEEE 29119-3:2021, 8 riesgos (`R1`–`R8`), escenarios y 10 umbrales medibles (`CA-01`–`CA-10`) | Ambos |
| 2 | [02-Rendimiento-JMeter/](02-Rendimiento-JMeter/02-Rendimiento-JMeter.md) | 3 archivos `.jmx` (`carga`, `estres`, `volumen`), 3 `.jtl`, 3 reportes HTML interactivos y análisis de cargas | Estudiante A |
| 3 | [03-Compatibilidad/](03-Compatibilidad/03-Compatibilidad.md) | Matriz de 4 navegadores × 2 tamaños × 6 pantallas = 48 capturas PNG, tablas `.md`/`.json` y análisis | Estudiante A |
| 4 | [04-Seguridad-OWASP-ZAP/](04-Seguridad-OWASP-ZAP/04-Seguridad-ZAP.md) | Reportes HTML/JSON/MD de OWASP ZAP (API `:3000` + Web `:5173`) y análisis propio de 7 hallazgos con OWASP Top 10:2021 | Estudiante B |
| 5 | [05-Accesibilidad-WCAG/](05-Accesibilidad-WCAG/05-Accesibilidad.md) | Reportes HTML/JSON de Google Lighthouse y JSON de `axe-core` WCAG 2.1 AA sobre 5 pantallas + resumen | Estudiante B |
| 6 | [06-Registro-de-Problemas/](06-Registro-de-Problemas/06-Registro-de-Problemas.md) | Registro consolidado de problemas `P-01`–`P-11` con severidad, evidencia y mejora propuesta | Ambos |
| 7 | [07-Informe-Final/](07-Informe-Final/07-Informe-Final.md) | Comparación de los 10 criterios contra sus umbrales, análisis integrado y recomendación justificada (**IMPLANTAR CON CONDICIONES**) | Ambos |

*(El video de máximo 15 minutos se graba y adjunta por separado.)*
