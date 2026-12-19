/**
 * Host half of the opencode-go-switcher bundle.
 *
 * Registers one same-origin, exact GET route that reports each OpenCode Go
 * credential's usage. Credential values are resolved through `ctx.credentials`
 * per request and only ever sent to the upstream usage endpoint; they are
 * never returned, cached, or logged.
 */

export const inject = ['webServer', 'credentials', 'connection']

const ROUTE_PATH = '/opencode-go-usage'
const USAGE_URL = 'https://opencode.ai/zen/go/v1/usage'
const USER_AGENT = 'opencode-go-switcher/0.1'
const UPSTREAM_TIMEOUT_MS = 10_000
const CACHE_TTL_MS = 25_000

const CREDENTIAL_REFS = [
  'OPENCODE_GO_API_KEY',
  'OPENCODE_GO_API_KEY_2',
  'OPENCODE_GO_API_KEY_3',
  'OPENCODE_GO_API_KEY_4',
  'OPENCODE_GO_API_KEY_5',
  'OPENCODE_GO_API_KEY_6',
]
const USAGE_BUCKETS = ['rolling', 'weekly', 'monthly']
const USAGE_STATUSES = new Set(['ok', 'rate-limited'])

const SAFE_ERROR = {
  invalidKey: { errorCode: 'invalid_key', error: 'Invalid API key' },
  accessDenied: { errorCode: 'access_denied', error: 'No Go subscription or access denied' },
  upstream: { errorCode: 'upstream_error', error: 'Upstream request failed' },
  credential: { errorCode: 'credential_error', error: 'Credential resolution failed' },
}

const isRecord = (value) => typeof value === 'object' && value !== null && !Array.isArray(value)

function defaultFetch(...args) {
  return globalThis.fetch(...args)
}

/**
 * Cordis host entry: claim the exact usage route and release it on unload.
 * @param {import('@deepseek-ai/cordis').Context} ctx
 * @param {{ now?: () => number, fetch?: typeof fetch }} [config]
 */
export function apply(ctx, config = {}) {
  const cache = new Map()
  const deps = {
    now: config?.now ?? Date.now,
    fetch: config?.fetch ?? defaultFetch,
  }

  ctx.effect(
    () => ctx.webServer.register({
      kind: 'exact',
      path: ROUTE_PATH,
      handler: (req, res) => handleRequest(ctx, cache, deps, req, res),
    }),
    'opencode-go-switcher: /opencode-go-usage route',
  )
}

async function handleRequest(ctx, cache, deps, req, res) {
  try {
    const rejection = ctx.connection.requestRejection(req)
    if (rejection !== undefined) {
      sendJson(res, rejection, {
        ok: false,
        errorCode: rejection === 401 ? 'unauthenticated' : 'forbidden',
        error: rejection === 401 ? 'Unauthorized' : 'Forbidden',
      })
      return
    }

    if (req.method !== 'GET') {
      sendJson(res, 405, { ok: false, errorCode: 'method_not_allowed', error: 'Method not allowed' }, { Allow: 'GET' })
      return
    }

    const url = new URL(req.url ?? '/', 'http://localhost')
    if (url.pathname !== ROUTE_PATH) {
      sendJson(res, 404, { ok: false, errorCode: 'not_found', error: 'Not found' })
      return
    }

    const refresh = url.searchParams.get('refresh') === '1'
    const results = await Promise.all(
      CREDENTIAL_REFS.map((ref) => resolveRef(ctx, cache, deps, ref, refresh)),
    )

    const refs = {}
    CREDENTIAL_REFS.forEach((ref, index) => {
      refs[ref] = results[index]
    })

    sendJson(res, 200, { ok: true, refs })
  } catch {
    sendJson(res, 500, { ok: false, errorCode: 'internal_error', error: 'Internal error' })
  }
}

async function resolveRef(ctx, cache, deps, ref, refresh) {
  let resolved
  try {
    resolved = await ctx.credentials.resolve(ref)
  } catch {
    cache.delete(ref)
    return failure(deps, SAFE_ERROR.credential, null)
  }

  const value = resolved?.value
  if (typeof value !== 'string' || value.length === 0) {
    cache.delete(ref)
    return { configured: false }
  }

  if (!refresh) {
    const hit = cache.get(ref)
    if (hit !== undefined && deps.now() < hit.expiresAt) return hit.result
  }

  const result = await fetchUsage(deps, value)
  cache.set(ref, { expiresAt: deps.now() + CACHE_TTL_MS, result })
  return result
}

async function fetchUsage(deps, key) {
  let response
  try {
    response = await deps.fetch(USAGE_URL, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${key}`,
        Accept: 'application/json',
        'User-Agent': USER_AGENT,
      },
      redirect: 'manual',
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
    })
  } catch {
    return failure(deps, SAFE_ERROR.upstream, null)
  }

  const { status } = response

  if (status === 401) return failure(deps, SAFE_ERROR.invalidKey, 401)
  if (status === 403) return failure(deps, SAFE_ERROR.accessDenied, 403)
  if (status < 200 || status >= 300) {
    return failure(deps, { errorCode: 'upstream_http', error: `Upstream HTTP ${status}` }, status)
  }

  let body
  try {
    body = await response.json()
  } catch {
    return failure(deps, SAFE_ERROR.upstream, status)
  }

  const usage = sanitizeUsage(body)
  if (usage === undefined) return failure(deps, SAFE_ERROR.upstream, status)

  return {
    configured: true,
    ok: true,
    status,
    usage,
    fetchedAt: new Date(deps.now()).toISOString(),
  }
}

/**
 * Keep only the three usage buckets and, inside each, a finite percent, an
 * allowlisted status and a valid ISO reset time. Unknown or malformed fields
 * are dropped so arbitrary upstream values can never reach the browser.
 */
function sanitizeUsage(body) {
  if (!isRecord(body)) return undefined

  const source = body.usage !== undefined && body.usage !== null ? body.usage : body
  if (!isRecord(source)) return undefined

  const usage = {}
  for (const name of USAGE_BUCKETS) {
    const bucket = sanitizeBucket(source[name])
    if (bucket !== undefined) usage[name] = bucket
  }
  return Object.keys(usage).length > 0 ? usage : undefined
}

function sanitizeBucket(bucket) {
  if (!isRecord(bucket)) return undefined

  const percent = typeof bucket.percent === 'number' && Number.isFinite(bucket.percent)
    ? bucket.percent
    : undefined
  if (percent === undefined) return undefined

  const entry = {}
  if (typeof bucket.status === 'string' && USAGE_STATUSES.has(bucket.status)) {
    entry.status = bucket.status
  }
  entry.percent = percent
  if (typeof bucket.resetsAt === 'string'
    && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/.test(bucket.resetsAt)
    && Number.isFinite(Date.parse(bucket.resetsAt))) {
    entry.resetsAt = bucket.resetsAt
  }
  return entry
}

function failure(deps, safeError, status) {
  return {
    configured: true,
    ok: false,
    status,
    errorCode: safeError.errorCode,
    error: safeError.error,
    fetchedAt: new Date(deps.now()).toISOString(),
  }
}

function sendJson(res, status, payload, extraHeaders) {
  const body = JSON.stringify(payload)
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Content-Length': Buffer.byteLength(body),
    ...extraHeaders,
  })
  res.end(body)
}

