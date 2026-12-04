"""Hook de OWASP ZAP Baseline para la API local de Millast (deploy/local).

Siembra los endpoints REST (anónimos y autenticados con JWT temporal) incluyendo
rutas de logística y tienda COD para que ZAP evalúe respuestas reales (200/201/400/401/404)
y no solo la raíz. Solo realiza peticiones de lectura o rechazables por validación;
nunca se ejecuta contra entornos externos ni de terceros.
"""
import json
import time
import urllib.parse
import urllib.request

UUID_OK = '3f2b8c1e-9d4a-4e7b-8a61-5c0d2f7e9b11'
ENDPOINTS = [
    '/health',
    '/zones',
    '/orders',
    '/couriers',
    '/routes',
    '/store/products',
    '/store/categories',
    '/store/delivery-slots',
    '/store/orders',
    '/delivery-orders/' + UUID_OK,
    '/zones/' + UUID_OK,
    '/orders/' + UUID_OK,
    '/routes/' + UUID_OK,
    '/couriers/' + UUID_OK + '/route',
    '/orders/not-a-uuid',
    '/orders/' + urllib.parse.quote("1' OR '1'='1"),
    '/zones/' + urllib.parse.quote("' UNION SELECT NULL--"),
    '/routes/' + urllib.parse.quote("1; DROP TABLE orders;--"),
    '/orders?limit=' + urllib.parse.quote("1 OR 1=1"),
    '/zones?name=' + urllib.parse.quote("' OR 1=1--"),
    '/store/products?q=' + urllib.parse.quote("<script>alert(1)</script>"),
]
POST_ENDPOINTS = [
    ('/auth/login', {'email': "' OR 1=1--", 'password': 'invalid'}),
    ('/auth/register', {'email': 'zap-probe@millast.local', 'password': '123', 'displayName': '<script>alert(1)</script>'}),
    ('/orders', {'zoneId': "' OR 1=1--", 'lat': "1;DROP TABLE x", 'lng': 'NaN'}),
    ('/zones', {'name': "'; SELECT pg_sleep(5);--"}),
    ('/couriers', {'name': "' OR 1=1--"}),
    ('/delivery-status-changes', {'orderId': 'not-a-uuid', 'status': 'ENTREGADO'}),
    ('/route-plans', {}),
]


def _json_request(url, body=None, method='GET', token=None):
    data = None if body is None else json.dumps(body).encode('utf-8')
    request = urllib.request.Request(url, data=data, method=method)
    request.add_header('Content-Type', 'application/json')
    if token:
        request.add_header('Authorization', 'Bearer ' + token)
    with urllib.request.urlopen(request, timeout=15) as response:
        raw = response.read().decode('utf-8') or '{}'
        return json.loads(raw)


def _obtain_token(base):
    suffix = str(int(time.time() * 1000))
    credentials = {
        'email': 'zap-local-' + suffix + '@millast.local',
        'password': 'ZapLocal-2026!Aa',
        'displayName': 'ZAP Local Probe',
    }
    try:
        session = _json_request(base + '/auth/register', credentials, method='POST')
        token = session.get('token')
        if isinstance(token, str) and token:
            return token
    except Exception as error:
        print('hook: registro fallido: ' + str(error))
    try:
        session = _json_request(
            base + '/auth/login',
            {'email': credentials['email'], 'password': credentials['password']},
            method='POST',
        )
        token = session.get('token')
        return token if isinstance(token, str) and token else None
    except Exception as error:
        print('hook: login fallido: ' + str(error))
        return None


def _send(zap, base, method, path, body=None, token=None):
    payload = '' if body is None else json.dumps(body)
    raw = (
        method + ' ' + base + path + ' HTTP/1.1\r\n'
        'Host: ' + urllib.parse.urlparse(base).netloc + '\r\n'
        'Content-Type: application/json\r\n'
        + ('Authorization: Bearer ' + token + '\r\n' if token else '')
        + 'Content-Length: ' + str(len(payload.encode('utf-8'))) + '\r\n\r\n' + payload
    )
    zap.core.send_request(raw)


def zap_started(zap, target):
    base = target.rstrip('/')
    for path in ENDPOINTS:
        try:
            zap.core.access_url(base + path, followredirects='true')
        except Exception as error:
            print('hook: fallo GET ' + path + ': ' + str(error))
    for path, body in POST_ENDPOINTS:
        try:
            _send(zap, base, 'POST', path, body)
        except Exception as error:
            print('hook: fallo POST ' + path + ': ' + str(error))

    token = _obtain_token(base)
    if token is None:
        print('hook: sin token JWT; se omite el barrido autenticado')
        return
    print('hook: token JWT obtenido; barrido autenticado en curso')
    for path in ENDPOINTS:
        try:
            _send(zap, base, 'GET', path, token=token)
        except Exception as error:
            print('hook: fallo GET auth ' + path + ': ' + str(error))
    for path, body in POST_ENDPOINTS:
        try:
            _send(zap, base, 'POST', path, body, token=token)
        except Exception as error:
            print('hook: fallo POST auth ' + path + ': ' + str(error))
