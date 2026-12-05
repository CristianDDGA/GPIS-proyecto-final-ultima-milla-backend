# Guion del video — Pruebas no funcionales de Millast (≤ 15 min)

- **Presentan:** Matías (`@MatiusJBG`, Estudiante A) · Jonathan Fabricio Ojeda Castillo (Estudiante B)
- **Entorno:** solo local (Docker: API `:3000`, Web `:5173`). Nada contra Render, Supabase ni terceros.
- **Antes de grabar:** Docker Desktop abierto y `deploy\local\Iniciar-Millast.ps1` ejecutado; tener abiertas en pestañas las rutas indicadas en cada bloque.

| # | Tiempo | Quién | Qué se muestra | Qué se dice (idea clave) |
|---|---|---|---|---|
| 1 | 0:00–1:00 | Ambos | Portada: nombre del sistema, integrantes, plan `PPNF-MILLAST-001` | Objetivo: evaluar desempeño, compatibilidad, seguridad y accesibilidad antes de implantar Millast |
| 2 | 1:00–2:30 | B | `docker compose ps` (3 contenedores *healthy*) y `http://localhost:5173` con login de `admin@millast.local`, zonas y tienda | Entorno local equivalente a producción: PostgreSQL 18.6 con 20 migraciones, API y web en contenedores |
| 3 | 2:30–3:30 | A | `01-Plan-de-Pruebas-No-Funcionales.md`: riesgos R1–R8 y criterios CA-01–CA-10 | El plan sigue ISO/IEC/IEEE 29119-3; cada criterio tiene un umbral medible |
| 4 | 3:30–6:30 | A | `rendimiento/resultados/carga/index.html`, `estres/index.html`, `volumen/index.html` | Carga: p95 22 ms y 0 % error. Estrés: no se cae (0,31 % error) pero p95 3.346 ms desde ~100 usuarios (P-01). Volumen: listado p95 764 ms (P-02). CA-03 falló por diseño del umbral (P-05) |
| 5 | 6:30–8:00 | A | `compatibilidad/evidencias/` (48 capturas) y `03-Compatibilidad.md` | 4 motores × 2 tamaños: 40/40 pantallas internas OK; las 8 fallas son Google OAuth en `localhost` (P-03); pestañas cortadas en móvil (P-04) |
| 6 | 8:00–10:30 | B | `seguridad/resultados/zap-web-report.html` y `zap-api-report.html`; `04-Seguridad-ZAP.md` | 0 alertas Altas (CA-09 cumple). 3 Medias en la web: falta CSP, anti-clickjacking y SRI (A05/A08:2021). Sin SQLi ni XSS. Mejoras P-06–P-09 por cabeceras en nginx |
| 7 | 10:30–12:30 | B | `accesibilidad/resultados/lighthouse-01-login.html` y uno interno; `resumen-accesibilidad.json` | Login 96/100 e internas 100/100, 0 críticas de axe (CA-10 cumple). Hallazgos: contraste del eyebrow y `role="tabpanel"` (P-10), `aria-label` (P-11). Caso real de la re-ejecución: animación con `opacity: 0` que provocó `NO_FCP` (P-12) y cómo se resolvió |
| 8 | 12:30–13:30 | B | `06-Registro-de-Problemas.md` | 12 problemas, 0 críticos; cada uno con evidencia y mejora propuesta |
| 9 | 13:30–15:00 | Ambos | `07-Informe-Final.md`, sección 4 | 7/10 criterios cumplidos, 0 Altas en ZAP y 0 críticas en axe → **IMPLANTAR CON CONDICIONES**: cabeceras de seguridad y OAuth antes de producción; pool de BD y caché antes de picos |

## Consejos de grabación

- Grabar a 1080p con zoom del navegador al 110–125 % para que se lean las tablas.
- No mostrar el contenido de `deploy\local\.env` (contiene contraseñas).
- Si falta tiempo, recortar los bloques 3 y 8 (se pueden resumir en una frase).
