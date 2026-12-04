# Trabajo supletorio — Pruebas no funcionales (Gestión de Pruebas e Implantación)

Todo se ejecuta **en local**, contra el despliegue de Docker de `deploy/local`. Nunca contra Render, Supabase ni sitios de terceros.

## Contenido

| Archivo / carpeta | Entregable | Responsable | Estado |
|---|---|---|---|
| `01-Plan-de-Pruebas-No-Funcionales.md` | 1. Plan (ISO/IEC/IEEE 29119-3), riesgos y umbrales | Ambos | Hecho |
| `02-Rendimiento-JMeter.md` y `rendimiento/` | 2. `.jmx` y resultados de carga, estrés y volumen | Estudiante A | Hecho |
| `03-Compatibilidad.md` y `compatibilidad/` | 3. Evidencias de compatibilidad | Estudiante A | Hecho |
| `04-Seguridad-ZAP.md` y `seguridad/` | 4. Reporte de OWASP ZAP con análisis | Estudiante B | **Pendiente** |
| `05-Accesibilidad.md` y `accesibilidad/` | 5. Reportes de Lighthouse o axe (5 pantallas) | Estudiante B | **Pendiente** |
| `06-Registro-de-Problemas.md` | 6. Registro de problemas | Ambos (B sigue desde P-06) | En curso |
| `07-Informe-Final.md` | 7. Informe final y recomendación | Ambos (B completa CA-09 y CA-10) | En curso |

## Cómo preparar tu PC (compañero)

1. Instala y abre **Docker Desktop**.
2. Clona los dos repositorios **en la misma carpeta**:

   ```powershell
   git clone https://github.com/CristianDDGA/GPIS-proyecto-final-ultima-milla-backend.git
   git clone https://github.com/CristianDDGA/GPIS-proyecto-final-ultima-milla-frontend.git
   ```

3. Cambia el backend a esta rama (el frontend se queda en `develop`):

   ```powershell
   cd GPIS-proyecto-final-ultima-milla-backend
   git checkout feat/despliegue-local-docker
   ```

4. Enciende el sistema (la primera vez tarda unos minutos):

   ```powershell
   cd deploy\local
   powershell -ExecutionPolicy Bypass -File .\Iniciar-Millast.ps1
   ```

   Web: `http://localhost:5173` · API: `http://localhost:3000/health` · Admin: `admin@millast.local` (la clave está en `deploy\local\.env`, `ADMIN_PASSWORD`).

Tu base es nueva y está vacía. Para tener datos (zonas, productos), créalos desde la web como administrador. También sirve correr primero las pruebas de rendimiento, que crean pedidos.

## Repetir las pruebas del Estudiante A (opcional)

- **Rendimiento:** descarga JMeter 5.6.3 de <https://jmeter.apache.org/download_jmeter.cgi> (necesita Java 17 o superior) y ejecuta:

  ```powershell
  cd deploy\local\pruebas-no-funcionales\rendimiento
  .\Ejecutar-Rendimiento.ps1 -JMeter C:\ruta\apache-jmeter-5.6.3
  ```

- **Compatibilidad** (necesita Node 24 y Chrome y Edge instalados):

  ```powershell
  cd deploy\local\pruebas-no-funcionales\compatibilidad
  npm install
  npx playwright install firefox webkit
  node compatibilidad.mjs
  ```

## Parte del Estudiante B

- **ZAP:** escanea solo `http://localhost:3000` y/o `http://localhost:5173`. Guarda el reporte HTML/JSON en `seguridad/` y el análisis de cada hallazgo (con su categoría del OWASP Top 10 2021) en `04-Seguridad-ZAP.md`. El backend ya trae un orquestador: `scripts/security/run-zap-baseline.mjs`.
- **Accesibilidad:** Lighthouse (pestaña Lighthouse de Chrome → Accesibilidad) o axe DevTools sobre 5 pantallas (por ejemplo: inicio de sesión, Admin-Zonas, Admin-Pedidos, Cliente-Tienda, Cliente-Mis pedidos). Guarda los reportes en `accesibilidad/` y el resumen en `05-Accesibilidad.md`.
- Agrega tus problemas en `06-Registro-de-Problemas.md` desde **P-06** y completa **CA-09** y **CA-10** en `07-Informe-Final.md`.

No subas nunca el archivo `.env` (ya está en `.gitignore`).
