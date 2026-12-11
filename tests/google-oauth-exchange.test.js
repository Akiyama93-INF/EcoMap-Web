import test from 'node:test'
import assert from 'node:assert/strict'
import {
  createHandler,
  createRateLimiter,
  isValidAuthCode,
  isValidCodeVerifier,
  isValidRedirectUri,
} from '../netlify/functions/google-oauth-exchange.js'

const VALID_VERIFIER = 'a'.repeat(43)
const VALID_CODE = '4/0AeanS0_example_authorization_code'
const VALID_REDIRECT_URI = 'http://127.0.0.1:54321/callback'

const DEFAULT_ENV = {
  GOOGLE_DESKTOP_CLIENT_ID: 'desktop-client-id.apps.googleusercontent.com',
  GOOGLE_DESKTOP_CLIENT_SECRET: 'super-secret-only-on-netlify',
}

function makeRequest({
  method = 'POST',
  body = JSON.stringify({
    code: VALID_CODE,
    codeVerifier: VALID_VERIFIER,
    redirectUri: VALID_REDIRECT_URI,
  }),
  headers = {},
} = {}) {
  const mergedHeaders = new Headers({
    'content-type': 'application/json',
    'x-ecomap-client': 'desktop',
    ...headers,
  })

  if (headers['content-type'] === null) mergedHeaders.delete('content-type')
  if (headers['x-ecomap-client'] === null) mergedHeaders.delete('x-ecomap-client')

  return new Request('https://ecomapwebproyect.netlify.app/.netlify/functions/google-oauth-exchange', {
    method,
    headers: mergedHeaders,
    body: method === 'GET' || method === 'HEAD' ? undefined : body,
  })
}

test('validadores rechazan redirectUri, codeVerifier y code inválidos', () => {
  assert.equal(isValidRedirectUri('http://127.0.0.1:1024/callback'), true)
  assert.equal(isValidRedirectUri('http://127.0.0.1:65535/callback'), true)
  assert.equal(isValidRedirectUri('http://127.0.0.1:80/callback'), false)
  assert.equal(isValidRedirectUri('http://127.0.0.1:01024/callback'), false)
  assert.equal(isValidRedirectUri('http://127.0.0.1:65536/callback'), false)
  assert.equal(isValidRedirectUri('http://localhost:54321/callback'), false)
  assert.equal(isValidRedirectUri('https://evil.example/callback'), false)
  assert.equal(isValidRedirectUri('http://127.0.0.1:54321/other'), false)
  assert.equal(isValidRedirectUri('http://127.0.0.1:54321/callback?x=1'), false)

  assert.equal(isValidCodeVerifier('A'.repeat(43)), true)
  assert.equal(isValidCodeVerifier('A'.repeat(128)), true)
  assert.equal(isValidCodeVerifier('A-z_0.9~'.repeat(6)), true)
  assert.equal(isValidCodeVerifier('A'.repeat(42)), false)
  assert.equal(isValidCodeVerifier('A'.repeat(129)), false)
  assert.equal(isValidCodeVerifier('invalid=padding+' + 'a'.repeat(30)), false)

  assert.equal(isValidAuthCode(VALID_CODE), true)
  assert.equal(isValidAuthCode('short'), false)
  assert.equal(isValidAuthCode('has space in code 123'), false)
  assert.equal(isValidAuthCode('x'.repeat(2049)), false)
})

test('rechaza métodos distintos de POST con 405 y Allow: POST', async () => {
  const handler = createHandler({ env: DEFAULT_ENV })
  const res = await handler(makeRequest({ method: 'GET' }), { ip: '1.2.3.4' })
  assert.equal(res.status, 405)
  assert.equal(res.headers.get('allow'), 'POST')
  assert.equal(res.headers.get('access-control-allow-origin'), null)
})

test('rechaza solicitudes desde navegador con cabecera Origin o sin X-EcoMap-Client', async () => {
  const handler = createHandler({ env: DEFAULT_ENV })

  const withOrigin = await handler(
    makeRequest({ headers: { origin: 'https://evil.example' } }),
    { ip: '1.2.3.4' }
  )
  assert.equal(withOrigin.status, 403)

  const withoutClient = await handler(
    makeRequest({ headers: { 'x-ecomap-client': null } }),
    { ip: '1.2.3.4' }
  )
  assert.equal(withoutClient.status, 403)

  const wrongClient = await handler(
    makeRequest({ headers: { 'x-ecomap-client': 'web' } }),
    { ip: '1.2.3.4' }
  )
  assert.equal(wrongClient.status, 403)
})

test('rechaza Content-Type no JSON (415) y cuerpos mayores a 8 KB (413)', async () => {
  const handler = createHandler({ env: DEFAULT_ENV })

  const badType = await handler(
    makeRequest({ headers: { 'content-type': 'text/plain' } }),
    { ip: '1.2.3.4' }
  )
  assert.equal(badType.status, 415)

  const hugeBody = JSON.stringify({
    code: VALID_CODE,
    codeVerifier: 'a'.repeat(8500),
    redirectUri: VALID_REDIRECT_URI,
  })
  const tooLarge = await handler(makeRequest({ body: hugeBody }), { ip: '1.2.3.4' })
  assert.equal(tooLarge.status, 413)
})

test('rechaza JSON inválido, claves extra y parámetros OAuth inválidos con 400', async () => {
  const handler = createHandler({ env: DEFAULT_ENV })

  const badJson = await handler(makeRequest({ body: '{no-json' }), { ip: '1.2.3.4' })
  assert.equal(badJson.status, 400)

  const extraKey = await handler(
    makeRequest({
      body: JSON.stringify({
        code: VALID_CODE,
        codeVerifier: VALID_VERIFIER,
        redirectUri: VALID_REDIRECT_URI,
        clientSecret: 'injected',
      }),
    }),
    { ip: '1.2.3.4' }
  )
  assert.equal(extraKey.status, 400)

  const badRedirect = await handler(
    makeRequest({
      body: JSON.stringify({
        code: VALID_CODE,
        codeVerifier: VALID_VERIFIER,
        redirectUri: 'https://attacker.example/callback',
      }),
    }),
    { ip: '1.2.3.4' }
  )
  assert.equal(badRedirect.status, 400)
})

test('retorna 500 genérico sin filtrar detalles si faltan variables en Netlify', async () => {
  const handler = createHandler({
    env: { GOOGLE_DESKTOP_CLIENT_ID: 'only-id' },
  })
  const res = await handler(makeRequest(), { ip: '1.2.3.4' })
  assert.equal(res.status, 500)
  const data = await res.json()
  assert.equal(data.error, 'Servicio OAuth no configurado en el servidor.')
  assert.equal(JSON.stringify(data).includes('only-id'), false)
})

test('intercambia código con Google y retorna solo idToken con cabeceras seguras', async () => {
  let capturedUrl = null
  let capturedOptions = null

  const mockFetch = async (url, options) => {
    capturedUrl = url
    capturedOptions = options
    return new Response(
      JSON.stringify({
        access_token: 'ya29.sensitive-access-token',
        refresh_token: '1//sensitive-refresh-token',
        id_token: 'eyJhbGciOiJSUzI1NiJ9.mock-id-token',
        expires_in: 3599,
      }),
      { status: 200, headers: { 'content-type': 'application/json' } }
    )
  }

  const handler = createHandler({ fetchImpl: mockFetch, env: DEFAULT_ENV })
  const res = await handler(makeRequest(), { ip: '1.2.3.4' })

  assert.equal(res.status, 200)
  assert.equal(res.headers.get('cache-control'), 'no-store')
  assert.equal(res.headers.get('x-content-type-options'), 'nosniff')
  assert.equal(res.headers.get('access-control-allow-origin'), null)

  assert.equal(capturedUrl, 'https://oauth2.googleapis.com/token')
  assert.equal(capturedOptions.method, 'POST')
  const sentParams = new URLSearchParams(capturedOptions.body)
  assert.equal(sentParams.get('client_id'), DEFAULT_ENV.GOOGLE_DESKTOP_CLIENT_ID)
  assert.equal(sentParams.get('client_secret'), DEFAULT_ENV.GOOGLE_DESKTOP_CLIENT_SECRET)
  assert.equal(sentParams.get('code'), VALID_CODE)
  assert.equal(sentParams.get('code_verifier'), VALID_VERIFIER)
  assert.equal(sentParams.get('redirect_uri'), VALID_REDIRECT_URI)
  assert.equal(sentParams.get('grant_type'), 'authorization_code')

  const body = await res.json()
  assert.deepEqual(body, { idToken: 'eyJhbGciOiJSUzI1NiJ9.mock-id-token' })
})

test('maneja errores de Google y fallos de red sin exponer secretos', async () => {
  const invalidGrantHandler = createHandler({
    env: DEFAULT_ENV,
    fetchImpl: async () =>
      new Response(JSON.stringify({ error: 'invalid_grant' }), {
        status: 400,
        headers: { 'content-type': 'application/json' },
      }),
  })
  const badGrantRes = await invalidGrantHandler(makeRequest(), { ip: '1.2.3.4' })
  assert.equal(badGrantRes.status, 400)
  const badGrantJson = await badGrantRes.json()
  assert.equal(JSON.stringify(badGrantJson).includes(DEFAULT_ENV.GOOGLE_DESKTOP_CLIENT_SECRET), false)

  const networkErrorHandler = createHandler({
    env: DEFAULT_ENV,
    fetchImpl: async () => {
      throw new Error('network down')
    },
  })
  const netErrRes = await networkErrorHandler(makeRequest(), { ip: '1.2.3.4' })
  assert.equal(netErrRes.status, 502)
})

test('aplica rate limiting por IP y permite nuevamente al avanzar la ventana', async () => {
  let currentNow = 1_000_000
  const rateLimiter = createRateLimiter({
    windowMs: 60_000,
    maxRequests: 2,
    now: () => currentNow,
  })

  const handler = createHandler({
    env: DEFAULT_ENV,
    rateLimiter,
    fetchImpl: async () =>
      new Response(JSON.stringify({ id_token: 'mock-id-token' }), { status: 200 }),
  })

  assert.equal((await handler(makeRequest(), { ip: '203.0.113.10' })).status, 200)
  assert.equal((await handler(makeRequest(), { ip: '203.0.113.10' })).status, 200)

  const limited = await handler(makeRequest(), { ip: '203.0.113.10' })
  assert.equal(limited.status, 429)
  assert.equal(limited.headers.get('retry-after'), '60')

  // Otra IP independiente no queda bloqueada
  assert.equal((await handler(makeRequest(), { ip: '203.0.113.11' })).status, 200)

  // Avanzar más allá de la ventana limpia el límite
  currentNow += 61_000
  assert.equal((await handler(makeRequest(), { ip: '203.0.113.10' })).status, 200)
})
