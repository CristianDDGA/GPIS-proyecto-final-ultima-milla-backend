# Trabajo supletorio — Pruebas no funcionales (Gestión de Pruebas e Implantación)

Todo se ejecuta **en local**, contra el despliegue de Docker de `deploy/local`. Nunca contra Render, Supabase ni sitios de terceros.

- **Estudiante A:** Matías (`@MatiusJBG`)
- **Estudiante B:** Jonathan Fabricio Ojeda Castillo
- **Rama de trabajo:** `branch/trabajo-recuperación` (backend) + `develop` (frontend)

## Contenido

| Archivo / carpeta | Entregable | Responsable | Estado |
|---|---|---|---|
| `01-Plan-de-Pruebas-No-Funcionales.md` | 1. Plan (ISO/IEC/IEEE 29119-3), riesgos y umbrales | Ambos | ✅ Hecho |
| `02-Rendimiento-JMeter.md` y `rendimiento/` | 2. `.jmx` y resultados de carga, estrés y volumen | Estudiante A | ✅ Hecho |
| `03-Compatibilidad.md` y `compatibilidad/` | 3. Evidencias de compatibilidad (4 navegadores × 2 tamaños) | Estudiante A | ✅ Hecho |
| `04-Seguridad-ZAP.md` y `seguridad/` | 4. Reporte de OWASP ZAP (API + Web) con análisis OWASP Top 10 | Estudiante B | ✅ Hecho |
| `05-Accesibilidad.md` y `accesibilidad/` | 5. Reportes de Lighthouse + axe-core (5 pantallas WCAG 2.1 AA) | Estudiante B | ✅ Hecho |
| `06-Registro-de-Problemas.md` | 6. Registro de problemas consolidado (`P-01`–`P-11`) | Ambos | ✅ Hecho |
| `07-Informe-Final.md` | 7. Informe final y recomendación de implantación | Ambos | ⏳ Pendiente de cierre final |
| `GUIA_COMPANERO_ESTUDIANTE_B.md` | Guía completa desde cero para levantar Docker, `.env`, dependencias y ejecutar el PDF | Referencia | ✅ Hecho |

## Guía rápida para levantar y verificar todo en local

Consulta la guía detallada paso a paso en **[GUIA_COMPANERO_ESTUDIANTE_B.md](GUIA_COMPANERO_ESTUDIANTE_B.md)**. En resumen:

1. Abre **Docker Desktop** y clona ambos repositorios en la **misma carpeta padre**:

   ```powershell
   git clone https://github.com/CristianDDGA/GPIS-proyecto-final-ultima-milla-backend.git
   git clone https://github.com/CristianDDGA/GPIS-proyecto-final-ultima-milla-frontend.git
   ```

2. Activa rutas largas en Windows y cambia el backend a `branch/trabajo-recuperación` (el frontend queda en `develop`):

   ```powershell
   cd GPIS-proyecto-final-ultima-milla-backend
   git config core.longpaths true
   git checkout branch/trabajo-recuperación
   ```

3. Enciende los contenedores Docker (`db`, `api` y `web`):

   ```powershell
   cd deploy\local
   powershell -ExecutionPolicy Bypass -File .\Iniciar-Millast.ps1
   ```

   Web: `http://localhost:5173` · API: `http://localhost:3000/health` · Admin: `admin@millast.local` (clave en `deploy\local\.env`, variable `ADMIN_PASSWORD`).

4. Ejecutar cada suite de pruebas en local:
   - **Rendimiento (JMeter):** `cd rendimiento; .\Ejecutar-Rendimiento.ps1 -JMeter C:\ruta\apache-jmeter-5.6.3`
   - **Compatibilidad (Playwright):** `cd compatibilidad; npm install; npx playwright install firefox webkit; node compatibilidad.mjs`
   - **Seguridad (OWASP ZAP en Docker):** `cd seguridad; powershell -ExecutionPolicy Bypass -File .\Ejecutar-Seguridad-ZAP.ps1`
   - **Accesibilidad (Lighthouse + axe en 5 pantallas):** `cd accesibilidad; powershell -ExecutionPolicy Bypass -File .\Ejecutar-Accesibilidad.ps1`

> **Nunca subas el archivo `deploy/local/.env`** (ya está protegido en `.gitignore`).
