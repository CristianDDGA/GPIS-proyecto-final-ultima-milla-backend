// Auditoría automatizada de accesibilidad WCAG 2.1 AA (axe-core + Google Lighthouse)
// sobre 5 pantallas de la web local de Millast (deploy/local).
// Uso: npm install; node accesibilidad.mjs
// Criterio CA-10 del plan PPNF-MILLAST-001:
//   - Puntaje Lighthouse de accesibilidad >= 90 en cada una de las 5 pantallas
//   - 0 violaciones críticas de axe-core
// Lee credenciales de deploy/local/.env y nunca escribe contraseñas en los reportes.
import AxeBuilder from '@axe-core/playwright';
import * as chromeLauncher from 'chrome-launcher';
import lighthouse from 'lighthouse';
import { chromium } from 'playwright';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const env = readFileSync(process.env.MILLAST_ENV ?? new URL('../../.env', import.meta.url), 'utf8');
const envVar = (k, d = '') => (env.match(new RegExp(`^${k}=(.*)$`, 'm'))?.[1] ?? d).trim();
const WEB = `http://localhost:${envVar('WEB_PORT', '5173')}`;
const API = `http://localhost:${envVar('API_PORT', '3000')}`;
const KEY = 'gpis_ultima_milla_jwt';
const adminEmail = envVar('ADMIN_EMAIL', 'admin@millast.local');
const adminPassword = envVar('ADMIN_PASSWORD');

async function post(path, body) {
  const r = await fetch(API + path, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  return { status: r.status, body: await r.json() };
}

const admin = await post('/auth/login', { email: adminEmail, password: adminPassword });
if (admin.status !== 200 || !admin.body.token) {
  throw new Error('No se pudo autenticar el administrador local: HTTP ' + admin.status);
}

const clientEmail = `a11y.${Date.now()}@millast.local`;
const client = await post('/auth/register', {
  email: clientEmail,
  password: `A11y-${Date.now()}-Xy1`,
  displayName: 'Cliente Accesibilidad',
});
if (!client.body.token) {
  throw new Error('No se pudo registrar el cliente local: HTTP ' + client.status);
}

const screens = [
  { id: '01-login', name: 'Inicio de sesion', token: null, url: '/' },
  { id: '02-admin-zonas', name: 'Admin - Zonas', token: admin.body.token, url: '/?tab=zones' },
  { id: '03-admin-pedidos', name: 'Admin - Pedidos', token: admin.body.token, url: '/?tab=orders' },
  { id: '04-cliente-tienda', name: 'Cliente - Tienda', token: client.body.token, url: '/?tab=store' },
  { id: '05-cliente-mis-pedidos', name: 'Cliente - Mis pedidos', token: client.body.token, url: '/?tab=my-orders' },
];

mkdirSync('resultados', { recursive: true });

// Fase 1: axe-core (WCAG 2.0 / 2.1 A y AA) en las 5 pantallas con Playwright aislado
const axeByScreen = new Map();
const pwBrowser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  for (const sc of screens) {
    const context = await pwBrowser.newContext({ viewport: { width: 1366, height: 768 }, locale: 'es-EC' });
    if (sc.token) {
      await context.addInitScript(([k, t]) => localStorage.setItem(k, t), [KEY, sc.token]);
    }
    const page = await context.newPage();
    await page.goto(WEB + sc.url, { waitUntil: 'networkidle', timeout: 30000 });
    await page.waitForTimeout(800);

    const axeResults = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();
    writeFileSync(`resultados/axe-${sc.id}.json`, JSON.stringify(axeResults, null, 2));
    axeByScreen.set(sc.id, axeResults);
    await context.close();
  }
} finally {
  await pwBrowser.close();
}

// Fase 2: Google Lighthouse (Accesibilidad en escritorio) en Chrome limpio
// --force-prefers-reduced-motion: el login revela su contenido con animaciones CSS que arrancan en
// opacity:0 (mlg-reveal) y en algunos equipos Chrome headless nunca registra el First Contentful
// Paint (Lighthouse aborta con NO_FCP y puntúa 0). Con movimiento reducido el CSS desactiva esas
// animaciones y la auditoría es reproducible. No altera las reglas de accesibilidad evaluadas.
const chrome = await chromeLauncher.launch({
  chromeFlags: ['--headless=new', '--no-first-run', '--no-default-browser-check', '--force-prefers-reduced-motion'],
});

const summary = [];

try {
  for (const sc of screens) {
    if (sc.token) {
      const cdpBrowser = await chromium.connectOverCDP(`http://127.0.0.1:${chrome.port}`);
      const ctx = cdpBrowser.contexts()[0];
      const page = ctx.pages()[0] ?? (await ctx.newPage());
      await page.goto(WEB + '/', { waitUntil: 'domcontentloaded', timeout: 30000 });
      await page.evaluate(([k, token]) => localStorage.setItem(k, token), [KEY, sc.token]);
      await page.goto('about:blank');
      await cdpBrowser.close();
    }

    const lhResult = await lighthouse(WEB + sc.url, {
      port: chrome.port,
      output: ['html', 'json'],
      onlyCategories: ['accessibility'],
      disableStorageReset: Boolean(sc.token),
      logLevel: 'error',
      formFactor: 'desktop',
      screenEmulation: { mobile: false, width: 1366, height: 768, deviceScaleFactor: 1, disabled: false },
    });

    const [htmlReport, jsonReport] = Array.isArray(lhResult.report) ? lhResult.report : [lhResult.report, '{}'];
    writeFileSync(`resultados/lighthouse-${sc.id}.html`, htmlReport);
    writeFileSync(`resultados/lighthouse-${sc.id}.json`, jsonReport);

    const score = Math.round((lhResult.lhr.categories.accessibility?.score ?? 0) * 100);
    const failedLhAudits = Object.values(lhResult.lhr.audits)
      .filter((a) => a.score === 0)
      .map((a) => ({ id: a.id, title: a.title }));

    const axeResults = axeByScreen.get(sc.id);
    const byImpact = { critical: 0, serious: 0, moderate: 0, minor: 0 };
    for (const v of axeResults.violations) {
      if (v.impact && v.impact in byImpact) byImpact[v.impact] += 1;
    }

    const passesCa10 = score >= 90 && byImpact.critical === 0;
    summary.push({
      id: sc.id,
      pantalla: sc.name,
      url: WEB + sc.url,
      lighthouseScore: score,
      lighthouseFailedAudits: failedLhAudits,
      axeViolationsTotal: axeResults.violations.length,
      axeByImpact: byImpact,
      axeRules: axeResults.violations.map((v) => ({
        id: v.id,
        impact: v.impact,
        help: v.help,
        nodes: v.nodes.length,
      })),
      cumpleCA10: passesCa10,
      reporteLighthouseHtml: `resultados/lighthouse-${sc.id}.html`,
      reporteAxeJson: `resultados/axe-${sc.id}.json`,
    });

    console.log(
      `${sc.id}: Lighthouse=${score}/100 | axe=${axeResults.violations.length} (criticas=${byImpact.critical}, serias=${byImpact.serious}) -> ${passesCa10 ? 'OK' : 'REVISAR'}`,
    );
  }
} finally {
  try {
    chrome.kill();
  } catch {
    // ya cerrado
  }
}

writeFileSync('resultados/resumen-accesibilidad.json', JSON.stringify(summary, null, 2));
console.log('\nResumen guardado en resultados/resumen-accesibilidad.json');
