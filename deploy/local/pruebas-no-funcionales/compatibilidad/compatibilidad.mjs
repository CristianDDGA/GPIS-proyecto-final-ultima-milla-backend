// Prueba de compatibilidad de la web local de Millast (deploy/local).
// Uso: npm install; npx playwright install firefox webkit; node compatibilidad.mjs
// Navegadores: Google Chrome, Microsoft Edge (instalados) y Mozilla Firefox; WebKit (motor de Safari) como extra.
// Tamaños: escritorio 1366x768 y móvil 390x844. Por cada combinación y pantalla guarda una captura y comprueba:
//   - la página carga y muestra su contenido principal (sin pantalla en blanco),
//   - no hay errores de JavaScript en la consola,
//   - no hay desbordamiento horizontal (scrollWidth <= ancho de la ventana + 1 px),
//   - tiempo de carga hasta "networkidle".
// La contraseña del admin se lee del .env del despliegue local; no se escribe en ningún resultado.
import { chromium, firefox, webkit } from 'playwright';
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';

// Puertos y credenciales salen de deploy/local/.env (lo genera Iniciar-Millast.ps1); MILLAST_ENV permite usar otro.
const env = readFileSync(process.env.MILLAST_ENV ?? new URL('../../.env', import.meta.url), 'utf8');
const envVar = (k, d) => (env.match(new RegExp(`^${k}=(.*)$`, 'm'))?.[1] ?? d).trim();
const WEB = `http://localhost:${envVar('WEB_PORT', '5173')}`;
const API = `http://localhost:${envVar('API_PORT', '3000')}`;
const KEY = 'gpis_ultima_milla_jwt';
const adminEmail = envVar('ADMIN_EMAIL', 'admin@millast.local');
const adminPassword = envVar('ADMIN_PASSWORD');

async function post(path, body) {
  const r = await fetch(API + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  return { status: r.status, body: await r.json() };
}

const admin = await post('/auth/login', { email: adminEmail, password: adminPassword });
if (admin.status !== 200) throw new Error('login admin ' + admin.status);
const clientEmail = `compat.${Date.now()}@millast.local`;
const client = await post('/auth/register', { email: clientEmail, password: `Compat-${Date.now()}-Xy`, displayName: 'Cliente Compatibilidad' });
if (!client.body.token) throw new Error('registro cliente ' + client.status + JSON.stringify(client.body));

const screens = [
  { id: '01-login', name: 'Inicio de sesion', token: null, url: '/' },
  { id: '02-admin-zonas', name: 'Admin - Zonas', token: admin.body.token, url: '/?tab=zones' },
  { id: '03-admin-pedidos', name: 'Admin - Pedidos', token: admin.body.token, url: '/?tab=orders' },
  { id: '04-admin-tienda', name: 'Admin - Tienda', token: admin.body.token, url: '/?tab=store' },
  { id: '05-cliente-tienda', name: 'Cliente - Tienda', token: client.body.token, url: '/?tab=store' },
  { id: '06-cliente-mis-pedidos', name: 'Cliente - Mis pedidos', token: client.body.token, url: '/?tab=my-orders' },
];

const browsers = [
  { id: 'chrome', name: 'Google Chrome', type: chromium, launch: { channel: 'chrome' } },
  { id: 'edge', name: 'Microsoft Edge', type: chromium, launch: { channel: 'msedge' } },
  { id: 'firefox', name: 'Mozilla Firefox', type: firefox, launch: {} },
  { id: 'webkit', name: 'WebKit (motor de Safari)', type: webkit, launch: {} },
];

const sizes = [
  { id: 'escritorio', name: 'Escritorio 1366x768', viewport: { width: 1366, height: 768 } },
  { id: 'movil', name: 'Movil 390x844', viewport: { width: 390, height: 844 } },
];

const results = [];
mkdirSync('evidencias', { recursive: true });

for (const b of browsers) {
  const browser = await b.type.launch(b.launch);
  const version = browser.version();
  for (const s of sizes) {
    for (const sc of screens) {
      const context = await browser.newContext({ viewport: s.viewport, locale: 'es-EC' });
      if (sc.token) await context.addInitScript(([k, t]) => localStorage.setItem(k, t), [KEY, sc.token]);
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e.message).slice(0, 160)));
      page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 160)); });
      const t0 = Date.now();
      let loaded = true;
      try {
        await page.goto(WEB + sc.url, { waitUntil: 'networkidle', timeout: 30000 });
      } catch (e) {
        loaded = false;
        errors.push('carga: ' + e.message.slice(0, 120));
      }
      const loadMs = Date.now() - t0;
      await page.waitForTimeout(500);
      const m = await page.evaluate(() => ({
        textLength: document.body.innerText.trim().length,
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
        title: document.title,
      }));
      const file = `evidencias/${b.id}_${s.id}_${sc.id}.png`;
      await page.screenshot({ path: file, fullPage: false });
      const overflow = m.scrollWidth > m.innerWidth + 1;
      const blank = m.textLength < 20;
      results.push({
        navegador: b.name, version, tamano: s.name, pantalla: sc.name, cargaMs: loadMs,
        desbordamiento: overflow ? `${m.scrollWidth}px > ${m.innerWidth}px` : 'no',
        erroresConsola: errors.length, detalleErrores: errors.slice(0, 3),
        resultado: loaded && !blank && !overflow && errors.length === 0 ? 'OK' : 'FALLA',
        captura: file,
      });
      console.log(`${b.id} ${s.id} ${sc.id}: ${results.at(-1).resultado} (${loadMs} ms)`);
      await context.close();
    }
  }
  await browser.close();
}

writeFileSync('resultados-compatibilidad.json', JSON.stringify(results, null, 2));
const rows = results.map((r) => `| ${r.navegador} ${r.version} | ${r.tamano} | ${r.pantalla} | ${r.cargaMs} | ${r.desbordamiento} | ${r.erroresConsola} | **${r.resultado}** | [captura](${r.captura}) |`);
writeFileSync('resultados-compatibilidad.md', [
  '# Resultados de compatibilidad',
  '',
  `Ejecutado: ${new Date().toISOString()} contra ${WEB} (entorno local).`,
  '',
  '| Navegador | Tamaño | Pantalla | Carga (ms) | Desbordamiento horizontal | Errores de consola | Resultado | Evidencia |',
  '|---|---|---|---|---|---|---|---|',
  ...rows,
  '',
  `Total: ${results.filter((r) => r.resultado === 'OK').length} OK de ${results.length}.`,
  '',
  '## Errores encontrados',
  '',
  ...results.filter((r) => r.resultado !== 'OK').map((r) => `- ${r.navegador} / ${r.tamano} / ${r.pantalla}: desbordamiento ${r.desbordamiento}; ${r.detalleErrores.join(' | ') || 'sin errores de consola'}`),
].join('\n'));
