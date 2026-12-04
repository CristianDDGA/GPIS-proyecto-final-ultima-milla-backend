# Plan de Pruebas No Funcionales — Sistema de pedidos "Millast" (última milla)

Documento elaborado según la estructura de **Plan de Pruebas** de la norma **ISO/IEC/IEEE 29119-3:2021** (documentación de pruebas).

| Campo | Valor |
|---|---|
| Identificador | PPNF-MILLAST-001 |
| Versión | 1.0 |
| Fecha | 04-12-2026 |
| Proyecto | Sistema de pedidos y logística de última milla (Millast) |
| Asignatura | Gestión de Pruebas e Implantación de Software — Trabajo supletorio |
| Elaborado por | Estudiante A (Matías / @MatiusJBG) y Estudiante B (Jonathan Fabricio Ojeda Castillo) |
| Estado | Aprobado para ejecución |

---

## 1. Contexto de las pruebas

### 1.1 Proyecto y elemento de prueba

El sistema permite a los **clientes** comprar en una tienda en línea y seguir sus pedidos, al **administrador** gestionar zonas, pedidos, rutas, tienda y usuarios, y al **repartidor** entregar y cobrar. Está formado por:

| Elemento de prueba | Tecnología | Versión / rama |
|---|---|---|
| API REST (backend) | Node.js 24.22.2, Express, TypeScript 6.0.3 | `develop` (`d7434e1`) + rama `branch/trabajo-recuperación` |
| Aplicación web (frontend) | React + Vite, servida por nginx | `develop` (`cf67e19`, PR #33) |
| Base de datos | PostgreSQL (migraciones 001–020) | Contenedor local |

### 1.2 Alcance

**Dentro del alcance (pruebas no funcionales, ISO/IEC 25010):**

| Característica (ISO/IEC 25010) | Tipo de prueba | Herramienta | Responsable |
|---|---|---|---|
| Eficiencia de desempeño | Carga, estrés y volumen | Apache JMeter 5.6.3 | Estudiante A |
| Compatibilidad / portabilidad | Navegadores y tamaños de pantalla | Playwright (Chrome, Edge, Firefox, WebKit) | Estudiante A |
| Seguridad | Escaneo DAST relacionado con OWASP Top 10 | OWASP ZAP | Estudiante B |
| Usabilidad (accesibilidad) | WCAG 2.1 AA | Lighthouse / axe | Estudiante B |

**Fuera del alcance:** pruebas funcionales (ya cubiertas por las pruebas unitarias, de integración y Cypress del proyecto), la aplicación móvil Flutter, el entorno de producción en Render/Supabase y servicios de terceros (Google OAuth, correo Brevo).

### 1.3 Supuestos y restricciones

- **Restricción obligatoria:** las pruebas de rendimiento y seguridad se ejecutan **solo en el entorno propio local** (`localhost`), nunca contra sitios de terceros ni contra producción.
- El entorno local corre en una sola PC con Docker; los resultados absolutos dependen de ese hardware y no representan un servidor de producción. Se usan para comparar contra umbrales y detectar degradación.
- Modo demostración activo (`EMAIL_VERIFICATION_REQUIRED=false`) para poder crear clientes sin correo real.
- Fecha límite de entrega y defensa: 04-12-2026.

### 1.4 Partes interesadas

| Parte interesada | Interés |
|---|---|
| Docente (evaluador) | Calidad del proceso y evidencias |
| Equipo de desarrollo (2 estudiantes) | Diseñar, ejecutar y reportar |
| Usuarios finales (cliente, administrador, repartidor) | Rapidez, disponibilidad, seguridad y acceso desde cualquier dispositivo |

---

## 2. Comunicación de las pruebas

- Avance y bloqueos se comunican entre los dos estudiantes en el chat del equipo.
- Los resultados se versionan como archivos en la carpeta `deploy/local/pruebas-no-funcionales/` del repositorio del backend (rama `branch/trabajo-recuperación`).
- Los problemas se registran en el **Registro de problemas** (entregable 6) con severidad, evidencia y mejora.
- El **Informe final** (entregable 7) consolida y compara cada resultado con su umbral.

---

## 3. Registro de riesgos

Escala: Probabilidad (P) e Impacto (I) de 1 (bajo) a 3 (alto). Exposición = P × I.

| ID | Riesgo | Tipo | P | I | Exp. | Mitigación / prueba que lo cubre |
|---|---|---|---|---|---|---|
| R1 | La API se vuelve lenta o devuelve errores con muchos clientes simultáneos (p. ej. campañas como San Valentín) | Producto | 2 | 3 | **6** | Pruebas de carga y estrés con JMeter (ESC-01, ESC-02); umbrales de p95 y tasa de error |
| R2 | El listado de pedidos se degrada cuando la base crece a miles de registros | Producto | 2 | 3 | **6** | Prueba de volumen con 2.000 pedidos nuevos (ESC-03) |
| R3 | La web se ve o funciona mal en algún navegador o en celulares (desbordamiento, pantalla en blanco, errores JS) | Producto | 2 | 2 | **4** | Pruebas de compatibilidad en 3+ navegadores y 2 tamaños |
| R4 | Vulnerabilidades del OWASP Top 10 (cabeceras de seguridad, inyección, control de acceso, fuga de información) | Producto | 2 | 3 | **6** | Escaneo OWASP ZAP y análisis de hallazgos |
| R5 | Usuarios con discapacidad no pueden usar la aplicación (contraste, etiquetas, navegación por teclado) | Producto | 2 | 2 | **4** | Auditoría de accesibilidad WCAG en 5 pantallas |
| R6 | El entorno local (una sola PC) no representa producción y sesga las mediciones | Proyecto | 3 | 2 | **6** | Documentar hardware, ejecutar cada prueba aislada (sin otras pruebas en paralelo), comparar en relativo |
| R7 | Falta de tiempo antes de la entrega (mismo día) | Proyecto | 2 | 3 | **6** | Automatizar con scripts (`generar-jmx.mjs`, `compatibilidad.mjs`), priorizar escenarios mínimos exigidos |
| R8 | El límite de intentos de login (20/min por IP) bloquea a la herramienta de carga | Proyecto | 3 | 1 | **3** | Iniciar sesión una sola vez en un `setUp Thread Group` y compartir el token |

---

## 4. Estrategia de pruebas

### 4.1 Entregables

1. Este plan de pruebas no funcionales.
2. Archivos `.jmx` (carga, estrés, volumen) y resultados (`.jtl` + reporte HTML de JMeter).
3. Evidencias de compatibilidad (capturas y tabla de resultados).
4. Reporte de OWASP ZAP con análisis propio.
5. Reportes de accesibilidad.
6. Registro de problemas.
7. Informe final con recomendación de implantación.

### 4.2 Técnicas de diseño de pruebas

- **Rendimiento:** modelado de carga por perfil de uso (mezcla 80 % lectura / 20 % escritura), escalones crecientes para estrés y población masiva de datos para volumen.
- **Compatibilidad:** matriz combinatoria navegador × tamaño × pantalla (técnica de pares / cobertura total de la matriz).
- **Seguridad:** escaneo dinámico (DAST) baseline y análisis manual de cada alerta contra OWASP Top 10 2021.
- **Accesibilidad:** auditoría automática contra reglas WCAG 2.1 nivel AA, revisión manual de los fallos.

### 4.3 Escenarios de rendimiento y cargas aplicadas

Endpoints de la mezcla: `GET /store/products`, `GET /store/categories`, `GET /zones`, `GET /orders`, `POST /orders` (con `Idempotency-Key`). Todos autenticados con JWT.

| ID | Escenario | Carga aplicada | Duración | Objetivo |
|---|---|---|---|---|
| ESC-01 | **Carga** (uso normal alto) | 25 usuarios concurrentes, subida en 30 s, pausa de 0,5–1,5 s entre peticiones | 3 min sostenidos | Verificar el comportamiento con la carga esperada |
| ESC-02 | **Estrés** | Escalones de +50 usuarios cada 60 s hasta **200 concurrentes**, sin pausa | 4 min | Encontrar el punto de degradación y comprobar que no se cae |
| ESC-03 | **Volumen** | Fase 1: 10 usuarios crean **2.000 pedidos** (200 c/u) en una fecha. Fase 2: 20 usuarios consultan el listado (página de 100) sobre ese volumen | ~1 min + 2 min | Medir el efecto de grandes volúmenes de datos |

### 4.4 Matriz de compatibilidad

| Dimensión | Valores |
|---|---|
| Navegadores (mín. 3) | Google Chrome, Microsoft Edge, Mozilla Firefox (+ WebKit, motor de Safari, como extra) |
| Tamaños (mín. 2) | Escritorio 1366×768, Móvil 390×844 |
| Pantallas | Inicio de sesión, Admin-Zonas, Admin-Pedidos, Admin-Tienda, Cliente-Tienda, Cliente-Mis pedidos |

### 4.5 Métricas, umbrales y criterios de aceptación medibles

| ID | Métrica | Umbral de aceptación | Escenario |
|---|---|---|---|
| CA-01 | Tiempo de respuesta p95 en carga | **≤ 500 ms** | ESC-01 |
| CA-02 | Tasa de error en carga | **< 1 %** | ESC-01 |
| CA-03 | Rendimiento (throughput) en carga | **≥ 20 peticiones/s** | ESC-01 |
| CA-04 | Tasa de error en estrés (200 usuarios) | **< 5 %** y la API sigue respondiendo `/health` 200 al terminar | ESC-02 |
| CA-05 | Tiempo de respuesta p95 en estrés | **≤ 2.000 ms** | ESC-02 |
| CA-06 | Tasa de error en volumen | **< 1 %** | ESC-03 |
| CA-07 | p95 del listado de pedidos con volumen (página de 100) | **≤ 1.000 ms** | ESC-03 |
| CA-08 | Compatibilidad | **100 %** de combinaciones sin pantalla en blanco, sin errores JS y sin desbordamiento horizontal | Matriz 4.4 |
| CA-09 | Seguridad | **0 alertas de riesgo Alto**; las de riesgo Medio analizadas y mitigadas o justificadas | ZAP |
| CA-10 | Accesibilidad | Puntaje Lighthouse de accesibilidad **≥ 90** en cada una de las 5 pantallas y **0 violaciones críticas** de axe | 5 pantallas |

**Criterio de suspensión:** si la API deja de responder (`/health` ≠ 200) se detiene la prueba y se registra el problema.
**Criterio de reanudación:** reiniciar el entorno con `Iniciar-Millast.ps1` y repetir el escenario completo.
**Criterio de salida:** todos los escenarios ejecutados y cada resultado comparado con su umbral en el informe final.

### 4.6 Entorno de pruebas

| Componente | Detalle |
|---|---|
| Despliegue | Docker local (`deploy/local/compose.yaml` del backend): `db` PostgreSQL, `api` (puerto 3000), `web` nginx (puerto 5173) |
| Sistema operativo | Windows 11 Home |
| Herramientas | Apache JMeter 5.6.3 (Java 27), Playwright, OWASP ZAP, Lighthouse/axe |
| Datos | Base local con zonas con cobertura, productos, repartidores y pedidos de prueba; los de volumen se crean durante la prueba |

---

## 5. Actividades y cronograma (04-12-2026)

| Actividad | Responsable | Entregable |
|---|---|---|
| Plan de pruebas y riesgos | Ambos | Este documento |
| Preparar entorno local y herramientas | Estudiante A | Entorno en ejecución |
| Diseñar y ejecutar carga, estrés y volumen | Estudiante A | `.jmx`, `.jtl`, reportes HTML |
| Ejecutar matriz de compatibilidad | Estudiante A | Capturas y tabla |
| Escaneo OWASP ZAP y análisis | Estudiante B | Reporte ZAP + análisis |
| Auditoría de accesibilidad | Estudiante B | Reportes Lighthouse/axe |
| Registro de problemas | Ambos | Registro |
| Informe final y recomendación | Ambos | Informe + video (≤ 15 min) |

## 6. Roles y responsabilidades

| Rol | Persona | Responsabilidades |
|---|---|---|
| Líder de pruebas / Estudiante A | Matías (@MatiusJBG) | Plan, rendimiento (JMeter), compatibilidad, registro de problemas, informe |
| Analista de seguridad y accesibilidad / Estudiante B | Jonathan Fabricio Ojeda Castillo | Plan, seguridad (OWASP ZAP), accesibilidad (Lighthouse/axe), registro de problemas, informe |
