/**
 * Host half of the opencode-go-switcher bundle.
 *
 * Registers four same-origin, exact routes:
 * - GET  /opencode-go-usage      — sanitized usage per allowlisted credential.
 * - POST /opencode-go-key        — writes one key into a free allowlisted slot.
 * - POST /opencode-go-key-delete — deletes one configured, non-active key.
 * - GET  /opencode-go-key-value  — the single explicit, user-authorized
 *   exception that returns a raw credential value (only after an explicit
 *   Show click on the matching row).
 *
 * Usage credentials are resolved through `ctx.credentials` per request and
 * only ever sent to the upstream usage endpoint. Add writes pass the value
 * only to `ctx.credentials.set` and never echo it back; the value route
 * echoes nothing but the value the user explicitly asked to reveal. Values
 * are never logged or cached by the host.
 */

export const inject = ['webServer', 'credentials', 'connection']

const ROUTE_PATH = '/opencode-go-usage'
const KEY_SET_ROUTE = '/opencode-go-key'
const KEY_DELETE_ROUTE = '/opencode-go-key-delete'
const KEY_VALUE_ROUTE = '/opencode-go-key-value'
const KEY_BODY_LIMIT_BYTES = 16 * 1024
const KEY_VALUE_LIMIT_CHARS = 4096
const USAGE_URL = 'https://opencode.ai/zen/go/v1/usage'
const USER_AGENT = 'opencode-go-switcher/0.1'
const UPSTREAM_TIMEOUT_MS = 10_000
const CACHE_TTL_MS = 90_000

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
  const inFlight = new Map()
  const deps = {
    now: config?.now ?? Date.now,
    fetch: config?.fetch ?? defaultFetch,
  }
  // DSH 0.2.x exposes connection.requestRejection and its WebServer has no
  // route admission option. DSH 0.3 removed that method and requires explicit
  // WebServer auth. Detecting the running host keeps one package working on both.
  const admission = usesLegacyAdmission(ctx) ? {} : { auth: 'required' }

  ctx.effect(
    () => {
      const disposeUsage = ctx.webServer.register({
        kind: 'exact',
        path: ROUTE_PATH,
        ...admission,
        handler: (req, res) => handleRequest(ctx, cache, inFlight, deps, req, res),
      })
      const disposeAdd = ctx.webServer.register({
        kind: 'exact',
        path: KEY_SET_ROUTE,
        ...admission,
        handler: (req, res) => handleAddKey(ctx, req, res),
      })
      const disposeDelete = ctx.webServer.register({
        kind: 'exact',
        path: KEY_DELETE_ROUTE,
        ...admission,
        handler: (req, res) => handleDeleteKey(ctx, req, res),
      })
      const disposeValue = ctx.webServer.register({
        kind: 'exact',
        path: KEY_VALUE_ROUTE,
        ...admission,
        handler: (req, res) => handleKeyValue(ctx, req, res),
      })
      return () => {
        if (typeof disposeUsage === 'function') disposeUsage()
        if (typeof disposeAdd === 'function') disposeAdd()
        if (typeof disposeDelete === 'function') disposeDelete()
        if (typeof disposeValue === 'function') disposeValue()
      }
    },
    'opencode-go-switcher: routes',
  )
}

function usesLegacyAdmission(ctx) {
  return typeof ctx.connection?.requestRejection === 'function'
}

/**
 * Legacy DSH 0.2.x admission. DSH 0.3 enforces auth at the WebServer layer
 * instead, so this is a no-op there.
 */
function rejectUntrusted(ctx, req, res) {
  if (!usesLegacyAdmission(ctx)) return false
  const rejection = ctx.connection.requestRejection(req)
  if (rejection === undefined) return false
  sendJson(res, rejection, {
    ok: false,
    errorCode: rejection === 401 ? 'unauthenticated' : 'forbidden',
    error: rejection === 401 ? 'Unauthorized' : 'Forbidden',
  })
  return true
}

async function handleRequest(ctx, cache, inFlight, deps, req, res) {
  try {
    if (rejectUntrusted(ctx, req, res)) return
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
      CREDENTIAL_REFS.map((ref) => resolveRef(ctx, cache, inFlight, deps, ref, refresh)),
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

/**
 * POST /opencode-go-key — write one key into a free allowlisted slot.
 * The value crosses only into `ctx.credentials.set`; the response never
 * echoes it, and every error payload is a fixed, non-sensitive string.
 */
async function handleAddKey(ctx, req, res) {
  try {
    if (rejectUntrusted(ctx, req, res)) return
    if (req.method !== 'POST') {
      sendJson(res, 405, { ok: false, errorCode: 'method_not_allowed', error: 'Method not allowed' }, { Allow: 'POST' })
      return
    }

    const url = new URL(req.url ?? '/', 'http://localhost')
    if (url.pathname !== KEY_SET_ROUTE) {
      sendJson(res, 404, { ok: false, errorCode: 'not_found', error: 'Not found' })
      return
    }

    const body = await readJsonBody(req, KEY_BODY_LIMIT_BYTES)
    if (body.tooLarge) {
      sendJson(res, 413, { ok: false, errorCode: 'payload_too_large', error: 'Request body too large' })
      return
    }
    if (!body.valid || !isRecord(body.payload)) {
      sendJson(res, 400, { ok: false, errorCode: 'bad_request', error: 'Bad request' })
      return
    }

    const ref = body.payload.ref
    const value = body.payload.value
    if (typeof ref !== 'string' || !CREDENTIAL_REFS.includes(ref)) {
      sendJson(res, 400, { ok: false, errorCode: 'bad_request', error: 'Bad request' })
      return
    }
    if (typeof value !== 'string' || value.length === 0 || value.length > KEY_VALUE_LIMIT_CHARS) {
      sendJson(res, 400, { ok: false, errorCode: 'bad_request', error: 'Bad request' })
      return
    }

    // Re-check the slot host-side so a client that raced another writer can
    // never overwrite a configured or non-writable slot.
    let info = null
    try {
      info = await ctx.credentials.describe(ref)
    } catch {
      info = null
    }
    if (!isRecord(info)) {
      sendJson(res, 500, { ok: false, errorCode: 'credential_error', error: 'Credential resolution failed' })
      return
    }
    if (info.configured === true) {
      sendJson(res, 409, { ok: false, errorCode: 'slot_taken', error: 'Slot is already configured' })
      return
    }
    if (info.writable !== true) {
      sendJson(res, 409, { ok: false, errorCode: 'slot_unavailable', error: 'Slot is not writable' })
      return
    }

    try {
      await ctx.credentials.set(ref, value)
    } catch {
      sendJson(res, 500, { ok: false, errorCode: 'credential_rejected', error: 'The credentials service rejected the key' })
      return
    }

    // Success carries no payload beyond ok; the value is never echoed.
    sendJson(res, 200, { ok: true })
  } catch {
    sendJson(res, 500, { ok: false, errorCode: 'internal_error', error: 'Internal error' })
  }
}

/**
 * POST /opencode-go-key-delete — remove one allowlisted credential value.
 * Re-checks the slot host-side, refuses the active key, and never echoes a
 * value.
 */
async function handleDeleteKey(ctx, req, res) {
  try {
    if (rejectUntrusted(ctx, req, res)) return
    if (req.method !== 'POST') {
      sendJson(res, 405, { ok: false, errorCode: 'method_not_allowed', error: 'Method not allowed' }, { Allow: 'POST' })
      return
    }

    const url = new URL(req.url ?? '/', 'http://localhost')
    if (url.pathname !== KEY_DELETE_ROUTE) {
      sendJson(res, 404, { ok: false, errorCode: 'not_found', error: 'Not found' })
      return
    }

    const body = await readJsonBody(req, KEY_BODY_LIMIT_BYTES)
    if (body.tooLarge) {
      sendJson(res, 413, { ok: false, errorCode: 'payload_too_large', error: 'Request body too large' })
      return
    }
    if (!body.valid || !isRecord(body.payload)) {
      sendJson(res, 400, { ok: false, errorCode: 'bad_request', error: 'Bad request' })
      return
    }

    const ref = body.payload.ref
    if (typeof ref !== 'string' || !CREDENTIAL_REFS.includes(ref)) {
      sendJson(res, 400, { ok: false, errorCode: 'bad_request', error: 'Bad request' })
      return
    }

    // Re-check the slot host-side so a stale client can never delete an
    // unconfigured or non-writable slot.
    let info = null
    try {
      info = await ctx.credentials.describe(ref)
    } catch {
      info = null
    }
    if (!isRecord(info)) {
      sendJson(res, 500, { ok: false, errorCode: 'credential_error', error: 'Credential resolution failed' })
      return
    }
    if (info.configured !== true) {
      sendJson(res, 409, { ok: false, errorCode: 'not_configured', error: 'Key is not configured' })
      return
    }
    if (info.writable !== true) {
      sendJson(res, 409, { ok: false, errorCode: 'slot_unavailable', error: 'Slot is not writable' })
      return
    }
    if (isActiveRef(ctx, ref)) {
      sendJson(res, 409, { ok: false, errorCode: 'active_key', error: 'The active key cannot be deleted' })
      return
    }

    try {
      await ctx.credentials.unset(ref)
    } catch {
      sendJson(res, 500, { ok: false, errorCode: 'credential_rejected', error: 'The credentials service rejected the deletion' })
      return
    }

    sendJson(res, 200, { ok: true })
  } catch {
    sendJson(res, 500, { ok: false, errorCode: 'internal_error', error: 'Internal error' })
  }
}

/** True only when the configured llm-pi-ai provider still names this ref. */
function isActiveRef(ctx, ref) {
  try {
    const settings = typeof ctx.get === 'function' ? ctx.get('settings') : undefined
    if (!settings || typeof settings.describe !== 'function') return false
    const rows = settings.describe()
    if (!Array.isArray(rows)) return false
    const namespace = rows.find((entry) => isRecord(entry) && entry.ns === 'llm-pi-ai')
    const providers = namespace && isRecord(namespace.value) && isRecord(namespace.value.providers)
      ? namespace.value.providers
      : null
    const provider = providers && isRecord(providers['opencode-go']) ? providers['opencode-go'] : null
    return provider !== null && provider.apiKeyEnv === ref
  } catch {
    return false
  }
}

/**
 * GET /opencode-go-key-value — the explicit, user-authorized exception:
 * the only response that may carry a credential value, and only for the one
 * allowlisted ref the user clicked "Show" on.
 */
async function handleKeyValue(ctx, req, res) {
  try {
    if (rejectUntrusted(ctx, req, res)) return
    if (req.method !== 'GET') {
      sendJson(res, 405, { ok: false, errorCode: 'method_not_allowed', error: 'Method not allowed' }, { Allow: 'GET' })
      return
    }

    const url = new URL(req.url ?? '/', 'http://localhost')
    if (url.pathname !== KEY_VALUE_ROUTE) {
      sendJson(res, 404, { ok: false, errorCode: 'not_found', error: 'Not found' })
      return
    }

    const ref = url.searchParams.get('ref')
    if (typeof ref !== 'string' || !CREDENTIAL_REFS.includes(ref)) {
      sendJson(res, 400, { ok: false, errorCode: 'bad_request', error: 'Bad request' })
      return
    }

    let resolved
    try {
      resolved = await ctx.credentials.resolve(ref)
    } catch {
      sendJson(res, 500, { ok: false, errorCode: 'credential_error', error: 'Credential resolution failed' })
      return
    }

    const value = resolved?.value
    if (typeof value !== 'string' || value.length === 0) {
      sendJson(res, 404, { ok: false, errorCode: 'not_configured', error: 'Key not configured' })
      return
    }
    sendJson(res, 200, { ok: true, value })
  } catch {
    sendJson(res, 500, { ok: false, errorCode: 'internal_error', error: 'Internal error' })
  }
}

/**
 * Accumulate the request body up to `limitBytes` and parse it as JSON.
 * Returns { valid: true, payload } | { invalid: true } | { tooLarge: true }.
 */
async function readJsonBody(req, limitBytes) {
  const iterator = typeof req?.[Symbol.asyncIterator] === 'function' ? req : null
  if (iterator === null) return { invalid: true }
  const chunks = []
  let total = 0
  for await (const chunk of iterator) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk))
    total += buffer.length
    if (total > limitBytes) return { tooLarge: true }
    chunks.push(buffer)
  }
  try {
    return { valid: true, payload: JSON.parse(Buffer.concat(chunks).toString('utf8')) }
  } catch {
    return { invalid: true }
  }
}

async function resolveRef(ctx, cache, inFlight, deps, ref, refresh) {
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
    const pending = inFlight.get(ref)
    if (pending !== undefined) return pending
  }

  const request = (async () => {
    const result = await fetchUsage(deps, value)
    cache.set(ref, { expiresAt: deps.now() + CACHE_TTL_MS, result })
    return result
  })()
  inFlight.set(ref, request)
  try {
    return await request
  } finally {
    if (inFlight.get(ref) === request) inFlight.delete(ref)
  }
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
  if (typeof bucket.resetsAt === 'string') {
    const resetsAt = sanitizeResetsAt(bucket.resetsAt)
    if (resetsAt !== undefined) entry.resetsAt = resetsAt
  }
  return entry
}

/**
 * Accepts only timestamps that exist on the calendar and returns a canonical
 * ISO string. `Date.parse` silently rolls impossible dates forward (for
 * example 2026-02-30 becomes 2026-03-02), so validity is checked against the
 * literal fields before the value is normalized to UTC.
 */
function sanitizeResetsAt(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.\d{1,3})?(Z|[+-]\d{2}:\d{2})$/.exec(value)
  if (match === null) return undefined

  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const hour = Number(match[4])
  const minute = Number(match[5])
  const second = Number(match[6])
  if (month < 1 || month > 12 || day < 1 || hour > 23 || minute > 59 || second > 59) return undefined

  // Day 0 of the following month is the last day of the literal month; the
  // UTC constructor handles leap years, e.g. Date.UTC(2024, 2, 0) = Feb 29.
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate()
  if (day > daysInMonth) return undefined

  const parsed = Date.parse(value)
  if (!Number.isFinite(parsed)) return undefined
  return new Date(parsed).toISOString()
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

