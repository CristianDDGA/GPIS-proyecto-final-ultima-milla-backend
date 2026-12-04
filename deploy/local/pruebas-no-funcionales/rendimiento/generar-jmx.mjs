// Genera los tres planes de JMeter (carga, estrés y volumen) para la API local de Millast.
// Uso: node generar-jmx.mjs   → escribe carga.jmx, estres.jmx y volumen.jmx en esta carpeta.
// Las credenciales NO van en los .jmx: se pasan al ejecutar con -JADMIN_EMAIL y -JADMIN_PASSWORD.
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const prop = (name, value) => `<stringProp name="${name}">${esc(value)}</stringProp>`;
const bool = (name, value) => `<boolProp name="${name}">${value}</boolProp>`;

function httpSampler(label, method, path, body) {
  const bodyXml = body
    ? `${bool('HTTPSampler.postBodyRaw', true)}
        <elementProp name="HTTPsampler.Arguments" elementType="Arguments">
          <collectionProp name="Arguments.arguments">
            <elementProp name="" elementType="HTTPArgument">
              ${bool('HTTPArgument.always_encode', false)}
              ${prop('Argument.value', body)}
              ${prop('Argument.metadata', '=')}
            </elementProp>
          </collectionProp>
        </elementProp>`
    : `<elementProp name="HTTPsampler.Arguments" elementType="Arguments"><collectionProp name="Arguments.arguments"/></elementProp>`;
  return `<HTTPSamplerProxy guiclass="HttpTestSampleGui" testclass="HTTPSamplerProxy" testname="${esc(label)}">
        ${prop('HTTPSampler.domain', '${HOST}')}
        ${prop('HTTPSampler.port', '${PORT}')}
        ${prop('HTTPSampler.protocol', 'http')}
        ${prop('HTTPSampler.path', path)}
        ${prop('HTTPSampler.method', method)}
        ${bool('HTTPSampler.follow_redirects', true)}
        ${bool('HTTPSampler.use_keepalive', true)}
        ${prop('HTTPSampler.connect_timeout', '5000')}
        ${prop('HTTPSampler.response_timeout', '15000')}
        ${bodyXml}
      </HTTPSamplerProxy>`;
}

function headers(withAuth, extra = []) {
  const all = [['Content-Type', 'application/json'], ['Accept', 'application/json'], ...extra];
  if (withAuth) all.push(['Authorization', 'Bearer ${__P(TOKEN)}']);
  return `<HeaderManager guiclass="HeaderPanel" testclass="HeaderManager" testname="Cabeceras">
        <collectionProp name="HeaderManager.headers">
          ${all.map(([n, v]) => `<elementProp name="" elementType="Header">${prop('Header.name', n)}${prop('Header.value', v)}</elementProp>`).join('\n          ')}
        </collectionProp>
      </HeaderManager>`;
}

function codeAssertion(codes) {
  return `<ResponseAssertion guiclass="AssertionGui" testclass="ResponseAssertion" testname="Codigo esperado ${codes}">
        <collectionProp name="Asserion.test_strings">${prop('0', codes)}</collectionProp>
        ${prop('Assertion.test_field', 'Assertion.response_code')}
        ${bool('Assertion.assume_success', false)}
        <intProp name="Assertion.test_type">1</intProp>
      </ResponseAssertion>`;
}

// Cada sampler lleva su aserción de código (hashTree hijo).
const withChildren = (el, ...children) => `${el}\n      <hashTree>${children.map((c) => `${c}<hashTree/>`).join('')}</hashTree>`;

const ORDER_BODY = JSON.stringify({
  zoneId: '${ZONE_ID}',
  deliveryAddress: 'Av Amazonas N${__Random(1,999)} pedido JMeter',
  deliveryDate: '${DELIVERY_DATE}',
  deliveryTime: '${__RandomFromMultipleVars(H1|H2|H3)}',
});

const samplers = {
  productos: () => withChildren(httpSampler('GET /store/products', 'GET', '/store/products?pageSize=20'), codeAssertion('200')),
  categorias: () => withChildren(httpSampler('GET /store/categories', 'GET', '/store/categories'), codeAssertion('200')),
  zonas: () => withChildren(httpSampler('GET /zones', 'GET', '/zones'), codeAssertion('200')),
  pedidos: () => withChildren(httpSampler('GET /orders', 'GET', '/orders?pageSize=20'), codeAssertion('200')),
  pedidosGrande: () => withChildren(httpSampler('GET /orders (pagina 100, fecha de volumen)', 'GET', '/orders?pageSize=100&deliveryDate=${DELIVERY_DATE}'), codeAssertion('200')),
  crearPedido: () =>
    withChildren(
      httpSampler('POST /orders', 'POST', '/orders', ORDER_BODY),
      `<HeaderManager guiclass="HeaderPanel" testclass="HeaderManager" testname="Idempotency-Key">
        <collectionProp name="HeaderManager.headers">
          <elementProp name="" elementType="Header">${prop('Header.name', 'Idempotency-Key')}${prop('Header.value', '${__UUID()}')}</elementProp>
        </collectionProp>
      </HeaderManager>`,
      codeAssertion('201'),
    ),
};

function threadGroup({ name, threads, rampUp, durationS, loops = -1, delayS = 0, body, thinkMs = 0 }) {
  const scheduler = durationS > 0;
  const timer = thinkMs
    ? `<UniformRandomTimer guiclass="UniformRandomTimerGui" testclass="UniformRandomTimer" testname="Tiempo de pensar">
        ${prop('ConstantTimer.delay', String(thinkMs))}
        ${prop('RandomTimer.range', String(Math.round(thinkMs / 2)))}
      </UniformRandomTimer><hashTree/>`
    : '';
  return `<ThreadGroup guiclass="ThreadGroupGui" testclass="ThreadGroup" testname="${esc(name)}">
      ${prop('ThreadGroup.on_sample_error', 'continue')}
      <elementProp name="ThreadGroup.main_controller" elementType="LoopController" guiclass="LoopControlPanel" testclass="LoopController">
        ${bool('LoopController.continue_forever', false)}
        ${prop('LoopController.loops', String(loops))}
      </elementProp>
      ${prop('ThreadGroup.num_threads', String(threads))}
      ${prop('ThreadGroup.ramp_time', String(rampUp))}
      ${bool('ThreadGroup.scheduler', scheduler)}
      ${prop('ThreadGroup.duration', scheduler ? String(durationS) : '')}
      ${prop('ThreadGroup.delay', String(delayS))}
      ${bool('ThreadGroup.same_user_on_next_iteration', true)}
    </ThreadGroup>
    <hashTree>
      ${headers(true)}<hashTree/>
      ${timer}
      ${body}
    </hashTree>`;
}

// Selección ponderada: Throughput Controller en porcentaje.
function weighted(percent, inner) {
  return `<ThroughputController guiclass="ThroughputControllerGui" testclass="ThroughputController" testname="${percent}%">
        <intProp name="ThroughputController.style">1</intProp>
        ${bool('ThroughputController.perThread', false)}
        <FloatProperty><name>ThroughputController.percentThroughput</name><value>${percent}</value></FloatProperty>
      </ThroughputController>
      <hashTree>${inner}</hashTree>`;
}

const setUp = `<SetupThreadGroup guiclass="SetupThreadGroupGui" testclass="SetupThreadGroup" testname="setUp: login del administrador">
      ${prop('ThreadGroup.on_sample_error', 'stoptest')}
      <elementProp name="ThreadGroup.main_controller" elementType="LoopController" guiclass="LoopControlPanel" testclass="LoopController">
        ${bool('LoopController.continue_forever', false)}
        ${prop('LoopController.loops', '1')}
      </elementProp>
      ${prop('ThreadGroup.num_threads', '1')}
      ${prop('ThreadGroup.ramp_time', '1')}
    </SetupThreadGroup>
    <hashTree>
      ${headers(false)}<hashTree/>
      ${httpSampler('POST /auth/login (setUp)', 'POST', '/auth/login', '{"email":"${__P(ADMIN_EMAIL)}","password":"${__P(ADMIN_PASSWORD)}"}')}
      <hashTree>
        ${codeAssertion('200')}<hashTree/>
        <JSONPostProcessor guiclass="JSONPostProcessorGui" testclass="JSONPostProcessor" testname="Extraer token">
          ${prop('JSONPostProcessor.referenceNames', 'tok')}
          ${prop('JSONPostProcessor.jsonPathExprs', '$.token')}
          ${prop('JSONPostProcessor.match_numbers', '1')}
        </JSONPostProcessor><hashTree/>
        <JSR223PostProcessor guiclass="TestBeanGUI" testclass="JSR223PostProcessor" testname="Compartir token">
          ${prop('scriptLanguage', 'groovy')}
          ${prop('script', 'props.put("TOKEN", vars.get("tok"))')}
          ${prop('cacheKey', 'true')}
        </JSR223PostProcessor><hashTree/>
      </hashTree>
    </hashTree>`;

function testPlan(name, comment, groups, serialize) {
  const vars = [
    ['HOST', '${__P(HOST,localhost)}'],
    ['PORT', '${__P(PORT,3000)}'],
    ['ZONE_ID', '${__P(ZONE_ID)}'],
    ['DELIVERY_DATE', '${__P(DELIVERY_DATE,2026-12-20)}'],
    ['H1', '09:00'],
    ['H2', '10:00'],
    ['H3', '11:00'],
  ];
  return `<?xml version="1.0" encoding="UTF-8"?>
<jmeterTestPlan version="1.2" properties="5.0" jmeter="5.6.3">
  <hashTree>
    <TestPlan guiclass="TestPlanGui" testclass="TestPlan" testname="${esc(name)}">
      ${prop('TestPlan.comments', comment)}
      ${bool('TestPlan.serialize_threadgroups', serialize)}
      ${bool('TestPlan.tearDown_on_shutdown', true)}
      <elementProp name="TestPlan.user_defined_variables" elementType="Arguments" guiclass="ArgumentsPanel" testclass="Arguments">
        <collectionProp name="Arguments.arguments">
          ${vars.map(([n, v]) => `<elementProp name="${n}" elementType="Argument">${prop('Argument.name', n)}${prop('Argument.value', v)}${prop('Argument.metadata', '=')}</elementProp>`).join('\n          ')}
        </collectionProp>
      </elementProp>
    </TestPlan>
    <hashTree>
      ${setUp}
      ${groups.join('\n      ')}
    </hashTree>
  </hashTree>
</jmeterTestPlan>
`;
}

// Mezcla realista de navegación: 80 % lecturas, 20 % altas de pedido.
const mezcla = () =>
  [
    weighted(30, samplers.productos()),
    weighted(15, samplers.categorias()),
    weighted(15, samplers.zonas()),
    weighted(20, samplers.pedidos()),
    weighted(20, samplers.crearPedido()),
  ].join('\n      ');

const planes = {
  'carga.jmx': testPlan(
    'Millast - Prueba de CARGA',
    'Carga esperada: 25 usuarios concurrentes, subida en 30 s, 3 min sostenidos, pausa de 0,5-1,5 s entre peticiones. Mezcla 80 % lectura / 20 % alta de pedido.',
    [threadGroup({ name: 'Carga: 25 usuarios x 3 min', threads: 25, rampUp: 30, durationS: 180, thinkMs: 1000, body: mezcla() })],
    false,
  ),
  'estres.jmx': testPlan(
    'Millast - Prueba de ESTRES',
    'Escalones de 50 usuarios cada 60 s hasta 200 concurrentes, sin pausa entre peticiones, 4 min en total. Busca el punto de degradacion.',
    [0, 1, 2, 3].map((i) =>
      threadGroup({ name: `Estres: escalon ${i + 1} (+50 usuarios desde t=${i * 60}s)`, threads: 50, rampUp: 10, durationS: 240 - i * 60, delayS: i * 60, body: mezcla() }),
    ),
    false,
  ),
  'volumen.jmx': testPlan(
    'Millast - Prueba de VOLUMEN',
    'Fase 1: 10 usuarios crean 200 pedidos cada uno (2.000 pedidos en una misma fecha). Fase 2: 20 usuarios consultan durante 2 min el listado de pedidos con pagina de 100 sobre ese volumen.',
    [
      threadGroup({ name: 'Volumen fase 1: alta de 2.000 pedidos', threads: 10, rampUp: 5, durationS: 0, loops: 200, body: samplers.crearPedido() }),
      threadGroup({ name: 'Volumen fase 2: consultas sobre el volumen', threads: 20, rampUp: 10, durationS: 120, thinkMs: 500, body: [samplers.pedidosGrande(), samplers.pedidos(), samplers.productos()].join('\n      ') }),
    ],
    true,
  ),
};

for (const [file, xml] of Object.entries(planes)) {
  writeFileSync(join(here, file), xml, 'utf8');
  console.log('escrito', file);
}
