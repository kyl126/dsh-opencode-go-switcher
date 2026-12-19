/**
 * Host half of the opencode-go-switcher bundle.
 *
 * Registers one same-origin, exact GET route that reports each OpenCode Go
 * credential's usage. Credential values are resolved through `ctx.credentials`
 * per request and only ever sent to the upstream usage endpoint; they are
 * never returned, cached, or logged.
 */

export const inject = ['webServer', 'credentials']

const ROUTE_PATH = '/opencode-go-usage'
const USAGE_URL = 'https://opencode.ai/inference/go/v1/usage'
const USER_AGENT = 'opencode-go-switcher/0.1'
const UPSTREAM_TIMEOUT_MS = 10_000
const CACHE_TTL_MS = 25_000

const CREDENTIAL_REFS = ['OPENCODE_GO_API_KEY', 'OPENCODE_GO_API_KEY_2', 'OPENCODE_GO_API_KEY_3']
const USAGE_BUCKETS = ['rolling', 'weekly', 'monthly']

const SAFE_ERROR = {
  invalidKey: 'Invalid API key',
  accessDenied: 'No Go subscription or access denied',
  upstream: 'Upstream request failed',
  credential: 'Credential resolution failed',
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
    if (req.method !== 'GET') {
      sendJson(res, 405, { ok: false, error: 'Method not allowed' }, { Allow: 'GET' })
      return
    }

    const refresh = new URL(req.url ?? '/', 'http://localhost').searchParams.get('refresh') === '1'
    const results = await Promise.all(
      CREDENTIAL_REFS.map((ref) => resolveRef(ctx, cache, deps, ref, refresh)),
    )

    const refs = {}
    CREDENTIAL_REFS.forEach((ref, index) => {
      refs[ref] = results[index]
    })

    sendJson(res, 200, { ok: true, refs })
  } catch {
    sendJson(res, 500, { ok: false, error: 'Internal error' })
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
  if (status < 200 || status >= 300) return failure(deps, `Upstream HTTP ${status}`, status)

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
 * Keep only the three usage buckets and, inside each, only status, percent
 * and resetsAt. Unknown upstream fields and non-finite numbers are dropped.
 */
function sanitizeUsage(body) {
  if (!isRecord(body)) return undefined

  let source = body
  if (body.usage !== undefined && body.usage !== null) {
    if (!isRecord(body.usage)) return undefined
    source = body.usage
  }

  if (!USAGE_BUCKETS.some((name) => isRecord(source[name]))) return undefined

  const usage = {}
  for (const name of USAGE_BUCKETS) {
    const bucket = isRecord(source[name]) ? source[name] : {}
    usage[name] = {
      status: typeof bucket.status === 'string' ? bucket.status : null,
      percent: typeof bucket.percent === 'number' && Number.isFinite(bucket.percent) ? bucket.percent : null,
      resetsAt: typeof bucket.resetsAt === 'string' ? bucket.resetsAt : null,
    }
  }
  return usage
}

function failure(deps, error, status) {
  return {
    configured: true,
    ok: false,
    status,
    error,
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
