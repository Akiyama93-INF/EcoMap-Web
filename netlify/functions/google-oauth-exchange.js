const GOOGLE_TOKEN_URL = 'https://oauth2.googleapis.com/token'
const MAX_BODY_BYTES = 8192
const GOOGLE_TIMEOUT_MS = 10_000
const RATE_LIMIT_WINDOW_MS = 60_000
const RATE_LIMIT_MAX_REQUESTS = 15
const RATE_LIMIT_MAX_KEYS = 1000

const ALLOWED_KEYS = new Set(['code', 'codeVerifier', 'redirectUri'])
const GOOGLE_CLIENT_ERROR_CODES = new Set([
  'invalid_grant',
  'invalid_request',
  'unsupported_grant_type',
])

const BASE_SECURITY_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store',
  'Pragma': 'no-cache',
  'X-Content-Type-Options': 'nosniff',
}

function jsonResponse(status, body, extraHeaders = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...BASE_SECURITY_HEADERS,
      ...extraHeaders,
    },
  })
}

export function isValidRedirectUri(value) {
  if (typeof value !== 'string') return false
  const match = /^http:\/\/127\.0\.0\.1:(\d{4,5})\/callback$/.exec(value)
  if (!match) return false

  const portStr = match[1]
  const port = Number(portStr)
  return Number.isInteger(port) && String(port) === portStr && port >= 1024 && port <= 65535
}

export function isValidCodeVerifier(value) {
  return typeof value === 'string' && /^[A-Za-z0-9\-._~]{43,128}$/.test(value)
}

export function isValidAuthCode(value) {
  if (typeof value !== 'string') return false
  if (value.length < 10 || value.length > 2048) return false

  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i)
    if (code <= 32 || code === 127) {
      return false
    }
  }
  return true
}

// Rate limiter en memoria por instancia serverless cálida (best-effort):
// no comparte estado entre distintas instancias ni persiste tras cold starts,
// por lo que no sustituye un límite global distribuido ni protección WAF/edge.
export function createRateLimiter({
  windowMs = RATE_LIMIT_WINDOW_MS,
  maxRequests = RATE_LIMIT_MAX_REQUESTS,
  maxKeys = RATE_LIMIT_MAX_KEYS,
  now = Date.now,
} = {}) {
  const hits = new Map()

  const prune = (currentTime) => {
    const cutoff = currentTime - windowMs
    for (const [key, timestamps] of hits.entries()) {
      const recent = timestamps.filter((ts) => ts > cutoff)
      if (recent.length === 0) {
        hits.delete(key)
      } else if (recent.length !== timestamps.length) {
        hits.set(key, recent)
      }
    }
  }

  return (key) => {
    const currentTime = now()
    const cutoff = currentTime - windowMs
    const normalizedKey = typeof key === 'string' && key.trim() ? key.trim() : 'unknown'

    const existing = hits.get(normalizedKey)
    const recent = existing ? existing.filter((ts) => ts > cutoff) : []

    if (recent.length >= maxRequests) {
      hits.set(normalizedKey, recent)
      const oldest = recent[0]
      const retryAfterSeconds = Math.max(1, Math.ceil((oldest + windowMs - currentTime) / 1000))
      return { allowed: false, retryAfterSeconds }
    }

    if (!hits.has(normalizedKey) && hits.size >= maxKeys) {
      prune(currentTime)
      while (hits.size >= maxKeys) {
        const oldestKey = hits.keys().next().value
        if (oldestKey === undefined) break
        hits.delete(oldestKey)
      }
    }

    recent.push(currentTime)
    hits.set(normalizedKey, recent)
    return { allowed: true, retryAfterSeconds: 0 }
  }
}

function resolveClientIp(request, context) {
  if (typeof context?.ip === 'string' && context.ip.trim()) {
    return context.ip.trim()
  }
  const netlifyIp = request.headers.get('x-nf-client-connection-ip')
  if (netlifyIp && netlifyIp.trim()) {
    return netlifyIp.trim()
  }
  const forwardedFor = request.headers.get('x-forwarded-for')
  if (forwardedFor) {
    const firstIp = forwardedFor.split(',')[0]?.trim()
    if (firstIp) return firstIp
  }
  return 'unknown'
}

export function createHandler({
  fetchImpl = fetch,
  env = process.env,
  rateLimiter,
  now = Date.now,
} = {}) {
  const checkRateLimit = rateLimiter ?? createRateLimiter({ now })

  return async (request, context) => {
    if (request.method !== 'POST') {
      return jsonResponse(405, { error: 'Método no permitido.' }, { Allow: 'POST' })
    }

    const origin = request.headers.get('origin')
    if (origin && origin.trim() !== '') {
      return jsonResponse(403, { error: 'Origen no permitido.' })
    }

    const clientHeader = request.headers.get('x-ecomap-client')
    if (!clientHeader || clientHeader.trim().toLowerCase() !== 'desktop') {
      return jsonResponse(403, { error: 'Cliente no autorizado.' })
    }

    const ip = resolveClientIp(request, context)
    const rateResult = checkRateLimit(ip)
    if (!rateResult.allowed) {
      return jsonResponse(
        429,
        { error: 'Demasiadas solicitudes. Intenta de nuevo en unos momentos.' },
        { 'Retry-After': String(rateResult.retryAfterSeconds) }
      )
    }

    const contentType = request.headers.get('content-type') || ''
    if (!contentType.toLowerCase().includes('application/json')) {
      return jsonResponse(415, { error: 'Content-Type debe ser application/json.' })
    }

    const declaredLength = request.headers.get('content-length')
    if (declaredLength !== null) {
      const parsedLength = Number(declaredLength)
      if (Number.isFinite(parsedLength) && parsedLength > MAX_BODY_BYTES) {
        return jsonResponse(413, { error: 'El cuerpo de la solicitud excede el límite permitido.' })
      }
    }

    let rawBody
    try {
      rawBody = await request.text()
    } catch {
      return jsonResponse(400, { error: 'No se pudo leer el cuerpo de la solicitud.' })
    }

    if (Buffer.byteLength(rawBody, 'utf8') > MAX_BODY_BYTES) {
      return jsonResponse(413, { error: 'El cuerpo de la solicitud excede el límite permitido.' })
    }

    let payload
    try {
      payload = JSON.parse(rawBody)
    } catch {
      return jsonResponse(400, { error: 'JSON inválido.' })
    }

    if (payload === null || typeof payload !== 'object' || Array.isArray(payload)) {
      return jsonResponse(400, { error: 'El cuerpo debe ser un objeto JSON.' })
    }

    const keys = Object.keys(payload)
    if (keys.length !== ALLOWED_KEYS.size || keys.some((key) => !ALLOWED_KEYS.has(key))) {
      return jsonResponse(400, { error: 'Campos inválidos en la solicitud.' })
    }

    const { code, codeVerifier, redirectUri } = payload

    if (!isValidAuthCode(code)) {
      return jsonResponse(400, { error: 'Código de autorización inválido.' })
    }
    if (!isValidCodeVerifier(codeVerifier)) {
      return jsonResponse(400, { error: 'codeVerifier PKCE inválido.' })
    }
    if (!isValidRedirectUri(redirectUri)) {
      return jsonResponse(400, { error: 'redirectUri inválido para cliente de escritorio.' })
    }

    const clientId = env.GOOGLE_DESKTOP_CLIENT_ID?.trim()
    const clientSecret = env.GOOGLE_DESKTOP_CLIENT_SECRET?.trim()
    if (!clientId || !clientSecret) {
      return jsonResponse(500, { error: 'Servicio OAuth no configurado en el servidor.' })
    }

    const formBody = new URLSearchParams({
      code,
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: redirectUri,
      grant_type: 'authorization_code',
      code_verifier: codeVerifier,
    })

    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), GOOGLE_TIMEOUT_MS)

    let googleRes
    try {
      googleRes = await fetchImpl(GOOGLE_TOKEN_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: formBody.toString(),
        signal: controller.signal,
      })
    } catch {
      return jsonResponse(502, { error: 'No se pudo conectar con Google OAuth.' })
    } finally {
      clearTimeout(timeoutId)
    }

    let googleData = null
    try {
      googleData = await googleRes.json()
    } catch {
      googleData = null
    }

    if (!googleRes.ok) {
      const errorCode = typeof googleData?.error === 'string' ? googleData.error : ''
      if (GOOGLE_CLIENT_ERROR_CODES.has(errorCode)) {
        return jsonResponse(400, { error: 'Código de autorización inválido o expirado.' })
      }
      return jsonResponse(502, { error: 'Google rechazó el intercambio de autenticación.' })
    }

    const idToken = typeof googleData?.id_token === 'string' ? googleData.id_token.trim() : ''
    if (!idToken) {
      return jsonResponse(502, { error: 'Google no devolvió un id_token válido.' })
    }

    return jsonResponse(200, { idToken })
  }
}

export default createHandler()
