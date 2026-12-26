import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import * as plugin from '../index.js'

const ROUTE_PATH = '/opencode-go-usage'
const KEY_SET_ROUTE = '/opencode-go-key'
const KEY_DELETE_ROUTE = '/opencode-go-key-delete'
const KEY_VALUE_ROUTE = '/opencode-go-key-value'
const USAGE_URL = 'https://opencode.ai/zen/go/v1/usage'
const REFS = [
  'OPENCODE_GO_API_KEY',
  'OPENCODE_GO_API_KEY_2',
  'OPENCODE_GO_API_KEY_3',
  'OPENCODE_GO_API_KEY_4',
  'OPENCODE_GO_API_KEY_5',
  'OPENCODE_GO_API_KEY_6',
]
const KEYS = {
  [REFS[0]]: 'sk-test-primary-3f9c2a7e',
  [REFS[1]]: 'sk-test-secondary-8b1d4e6f',
  [REFS[2]]: 'sk-test-tertiary-5a0c9d2b',
}
const CONFIGURED_REFS = Object.keys(KEYS)
const RESET_AT = {
  rolling: '2026-12-19T17:00:00.000Z',
  weekly: '2026-12-26T00:00:00.000Z',
  monthly: '2027-01-01T00:00:00.000Z',
}
const FIXED_NOW = 1_800_000_000_000

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

function makeUsage({ rolling = 0, weekly = 0, monthly = 0 } = {}, extra = {}) {
  return {
    rolling: { status: 'ok', percent: rolling, resetsAt: RESET_AT.rolling, limit: 123, window: '5h' },
    weekly: { status: 'ok', percent: weekly, resetsAt: RESET_AT.weekly, limit: 456 },
    monthly: { status: 'rate-limited', percent: monthly, resetsAt: RESET_AT.monthly, unlimited: false },
    ...extra,
  }
}

function expectedUsage({ rolling = 0, weekly = 0, monthly = 0 } = {}) {
  return {
    rolling: { status: 'ok', percent: rolling, resetsAt: RESET_AT.rolling },
    weekly: { status: 'ok', percent: weekly, resetsAt: RESET_AT.weekly },
    monthly: { status: 'rate-limited', percent: monthly, resetsAt: RESET_AT.monthly },
  }
}

function upstreamJson(status, payload) {
  return { status, json: async () => payload }
}

function upstreamFailure(status) {
  const raw = 'RAW-UPSTREAM-ERROR-BODY'
  return {
    status,
    json: async () => {
      throw new Error('an error body must never be parsed')
    },
    text: async () => raw,
  }
}

function stubFetch(calls, responders) {
  return async (url, init = {}) => {
    const headers = init.headers ?? {}
    const authorization = headers.Authorization ?? headers.authorization ?? ''
    const key = authorization.startsWith('Bearer ') ? authorization.slice('Bearer '.length) : undefined
    calls.push({ url, init, key })
    const responder = responders[key]
    if (responder === undefined) throw new Error('fetch called for an unexpected key')
    return typeof responder === 'function' ? responder() : responder
  }
}

function resolveFrom(values) {
  return async (ref) => {
    const value = values[ref]
    return value === undefined ? undefined : { value, source: 'env' }
  }
}

function createHost(resolve = async () => undefined, { responders = {}, now = () => FIXED_NOW, rejection = undefined, describe = undefined, set = undefined, unset = undefined, activeRef = undefined } = {}) {
  const routes = new Map()
  const effects = []
  const calls = []
  const setCalls = []
  const unsetCalls = []
  const describeCalls = []

  const ctx = {
    get(name) {
      if (name === 'settings' && activeRef !== undefined) {
        return {
          describe: () => [{
            ns: 'llm-pi-ai',
            value: { providers: { 'opencode-go': { apiKeyEnv: activeRef } } },
          }],
        }
      }
      return undefined
    },
    webServer: {
      register(route) {
        assert.equal(routes.has(route.path), false, 'route registered twice')
        routes.set(route.path, route)
        return () => {
          routes.delete(route.path)
        }
      },
    },
    credentials: {
      resolve(ref) {
        return resolve(ref)
      },
      describe(ref) {
        describeCalls.push(ref)
        return describe ? describe(ref) : Promise.resolve({ configured: false, writable: true })
      },
      set(ref, value) {
        setCalls.push({ ref, value })
        return set ? set(ref, value) : Promise.resolve()
      },
      unset(ref) {
        unsetCalls.push(ref)
        return unset ? unset(ref) : Promise.resolve()
      },
    },
    connection: rejection === undefined
      ? {}
      : {
        requestRejection() {
          return typeof rejection === 'function' ? rejection() : rejection
        },
      },
    effect(effect) {
      const dispose = effect()
      effects.push({ dispose })
      return dispose
    },
  }

  plugin.apply(ctx, { fetch: stubFetch(calls, responders), now })

  return {
    ctx,
    routes,
    effects,
    calls,
    setCalls,
    unsetCalls,
    describeCalls,
    disposeAll() {
      while (effects.length > 0) effects.pop().dispose()
    },
  }
}

function createRes() {
  return {
    statusCode: undefined,
    headers: {},
    body: '',
    ended: false,
    writeHead(status, headers = {}) {
      assert.equal(this.ended, false, 'writeHead must not run after end')
      this.statusCode = status
      for (const [name, value] of Object.entries(headers)) this.headers[name.toLowerCase()] = value
      return this
    },
    end(chunk = '') {
      assert.equal(this.ended, false, 'response ended twice')
      this.body += chunk
      this.ended = true
      return this
    },
  }
}

async function callRoutePath(host, path, { method = 'GET', url, body } = {}) {
  const route = host.routes.get(path)
  assert.ok(route, `${path} route must be registered`)
  const req = { method, url: url ?? path }
  if (body !== undefined) {
    const chunk = Buffer.from(body)
    req[Symbol.asyncIterator] = async function* () {
      yield chunk
    }
  }
  const res = createRes()
  await route.handler(req, res)
  assert.equal(res.ended, true, 'handler must end the response')
  let json
  try {
    json = JSON.parse(res.body)
  } catch {
    // Some assertions intentionally inspect non-JSON or empty bodies directly.
  }
  return { status: res.statusCode, headers: res.headers, body: res.body, json }
}

async function callRoute(host, { method = 'GET', url = ROUTE_PATH } = {}) {
  return callRoutePath(host, ROUTE_PATH, { method, url })
}

// ---------------------------------------------------------------------------
// Assertion helpers
// ---------------------------------------------------------------------------

function assertJsonHeaders(result, status) {
  assert.equal(result.status, status)
  assert.equal(result.headers['content-type'], 'application/json; charset=utf-8')
  assert.equal(result.headers['cache-control'], 'no-store')
}

function assertNoCors(result) {
  const cors = Object.keys(result.headers).filter((name) => name.startsWith('access-control-'))
  assert.deepEqual(cors, [], 'response must not add CORS headers')
}

function assertNoLeak(result, secrets) {
  const serialized = JSON.stringify({ headers: result.headers, body: result.body })
  for (const secret of secrets) {
    assert.equal(serialized.includes(secret), false, 'response leaked sensitive value')
  }
}

function assertIso(value) {
  assert.equal(typeof value, 'string')
  assert.equal(new Date(value).toISOString(), value)
}

function assertFailure(entry, status, errorCode, error) {
  assert.deepEqual(Object.keys(entry).sort(), ['configured', 'error', 'errorCode', 'fetchedAt', 'ok', 'status'])
  assert.equal(entry.configured, true)
  assert.equal(entry.ok, false)
  assert.equal(entry.status, status)
  assert.equal(entry.errorCode, errorCode)
  assert.equal(entry.error, error)
  assertIso(entry.fetchedAt)
}

// ---------------------------------------------------------------------------
// Plugin shape and lifecycle
// ---------------------------------------------------------------------------

test('exports the host plugin entry and registers the four exact routes with disposers', () => {
  assert.deepEqual(Object.keys(plugin).sort(), ['apply', 'inject'])
  assert.deepEqual(plugin.inject, ['webServer', 'credentials', 'connection'])
  assert.equal(typeof plugin.apply, 'function')

  const host = createHost()
  assert.deepEqual(
    [...host.routes.keys()].sort(),
    [KEY_SET_ROUTE, KEY_DELETE_ROUTE, KEY_VALUE_ROUTE, ROUTE_PATH].sort(),
  )
  for (const path of [ROUTE_PATH, KEY_SET_ROUTE, KEY_DELETE_ROUTE, KEY_VALUE_ROUTE]) {
    const route = host.routes.get(path)
    assert.equal(route.kind, 'exact')
    assert.equal(route.path, path)
    assert.equal(route.auth, 'required', 'DSH 0.3+ webServer admission requires an authenticated peer')
    assert.equal(typeof route.handler, 'function')
  }
  assert.equal(host.effects.length, 1)

  host.disposeAll()
  assert.equal(host.routes.size, 0, 'unloading must unregister every route')
  assert.equal(host.effects.length, 0)
})

test('keeps legacy DSH 0.2.x admission through connection.requestRejection', async () => {
  for (const [rejection, expected] of [
    [401, { ok: false, errorCode: 'unauthenticated', error: 'Unauthorized' }],
    [403, { ok: false, errorCode: 'forbidden', error: 'Forbidden' }],
  ]) {
    const resolveCalls = []
    const host = createHost(async (ref) => {
      resolveCalls.push(ref)
      return { value: KEYS[ref], source: 'env' }
    }, { rejection })

    for (const path of [ROUTE_PATH, KEY_SET_ROUTE, KEY_DELETE_ROUTE, KEY_VALUE_ROUTE]) {
      assert.equal(
        host.routes.get(path).auth,
        undefined,
        'legacy DSH WebServer has no auth option; admission stays on the connection',
      )
    }

    const result = await callRoute(host)
    assertJsonHeaders(result, rejection)
    assertNoCors(result)
    assert.deepEqual(result.json, expected)
    assert.deepEqual(resolveCalls, [])
    assert.equal(host.calls.length, 0)
  }
})

test('legacy admission rejects add-key, delete-key, and key-value requests before credentials', async () => {
  const host = createHost(resolveFrom(KEYS), { rejection: 403 })

  const add = await callRoutePath(host, KEY_SET_ROUTE, {
    method: 'POST',
    body: JSON.stringify({ ref: REFS[3], value: 'sk-test-guard-44444' }),
  })
  assertJsonHeaders(add, 403)
  assert.deepEqual(add.json, { ok: false, errorCode: 'forbidden', error: 'Forbidden' })

  const value = await callRoutePath(host, KEY_VALUE_ROUTE, { url: `${KEY_VALUE_ROUTE}?ref=${REFS[0]}` })
  assertJsonHeaders(value, 403)
  assert.deepEqual(value.json, { ok: false, errorCode: 'forbidden', error: 'Forbidden' })

  const del = await callRoutePath(host, KEY_DELETE_ROUTE, {
    method: 'POST',
    body: JSON.stringify({ ref: REFS[1] }),
  })
  assertJsonHeaders(del, 403)
  assert.deepEqual(del.json, { ok: false, errorCode: 'forbidden', error: 'Forbidden' })

  assert.deepEqual(host.describeCalls, [])
  assert.deepEqual(host.setCalls, [])
  assert.deepEqual(host.unsetCalls, [])
})

// ---------------------------------------------------------------------------
// Successful responses and sanitization
// ---------------------------------------------------------------------------

test('fetches all three configured refs, sanitizes usage, and sends safe request headers', async () => {
  const percents = {
    [REFS[0]]: { rolling: 0, weekly: 42.5, monthly: 100 },
    [REFS[1]]: { rolling: 1, weekly: 2, monthly: 3 },
    [REFS[2]]: { rolling: 99, weekly: 50, monthly: 5 },
  }
  const host = createHost(resolveFrom(KEYS), {
    responders: {
      [KEYS[REFS[0]]]: upstreamJson(200, {
        usage: makeUsage(percents[REFS[0]], { echoKey: KEYS[REFS[0]], unknownTopLevel: 'drop-me' }),
        ignoredTopLevel: { nested: true },
      }),
      // Usage at the top level, without a `usage` wrapper.
      [KEYS[REFS[1]]]: upstreamJson(200, makeUsage(percents[REFS[1]], { echoKey: KEYS[REFS[1]] })),
      [KEYS[REFS[2]]]: upstreamJson(200, { usage: makeUsage(percents[REFS[2]]) }),
    },
  })

  const result = await callRoute(host)
  assertJsonHeaders(result, 200)
  assertNoCors(result)
  assert.equal(result.headers['authorization'], undefined)
  assert.equal(result.json.ok, true)
  assert.deepEqual(Object.keys(result.json.refs), REFS)

  for (const ref of CONFIGURED_REFS) {
    const entry = result.json.refs[ref]
    assert.deepEqual(Object.keys(entry).sort(), ['configured', 'fetchedAt', 'ok', 'status', 'usage'])
    assert.equal(entry.configured, true)
    assert.equal(entry.ok, true)
    assert.equal(entry.status, 200)
    assert.deepEqual(entry.usage, expectedUsage(percents[ref]))
    assertIso(entry.fetchedAt)
  }

  assert.equal(host.calls.length, 3)
  assert.deepEqual(host.calls.map((call) => call.key).sort(), Object.values(KEYS).sort())
  for (const call of host.calls) {
    assert.equal(call.url, USAGE_URL)
    assert.equal(call.init.method, 'GET')
    assert.equal(call.init.headers.Authorization, `Bearer ${call.key}`)
    assert.equal(call.init.headers.Accept, 'application/json')
    assert.equal(typeof call.init.headers['User-Agent'], 'string')
    assert.ok(call.init.headers['User-Agent'].length > 0)
    assert.ok(call.init.signal instanceof AbortSignal)
    assert.equal(call.init.signal.aborted, false)
  }

  // Unknown upstream fields, including echoed keys, must not survive.
  assertNoLeak(result, [...Object.values(KEYS), 'echoKey', 'unknownTopLevel', 'drop-me', 'ignoredTopLevel'])
})

test('supports all six allowlisted credential refs', async () => {
  const values = {}
  const responders = {}
  const keys = []
  REFS.forEach((ref, index) => {
    const key = `sk-test-slot-${index}-abcdef`
    values[ref] = key
    keys.push(key)
    responders[key] = upstreamJson(200, {
      usage: makeUsage({ rolling: index, weekly: index, monthly: index }),
    })
  })
  const host = createHost(resolveFrom(values), { responders })

  const result = await callRoute(host)
  assertJsonHeaders(result, 200)
  assert.equal(result.json.ok, true)
  assert.deepEqual(Object.keys(result.json.refs), REFS)
  assert.equal(host.calls.length, 6)
  for (const ref of REFS) {
    assert.equal(result.json.refs[ref].configured, true)
    assert.equal(result.json.refs[ref].ok, true)
  }
  assertNoLeak(result, keys)
})

test('drops disallowed statuses and malformed reset times from usage buckets', async () => {
  const echoed = 'SECRET-UPSTREAM-ECHO'
  const host = createHost(resolveFrom(KEYS), {
    responders: {
      [KEYS[REFS[0]]]: upstreamJson(200, {
        usage: {
          rolling: { status: echoed, percent: 11, resetsAt: RESET_AT.rolling, extra: echoed },
          weekly: { status: 'ok', percent: 22, resetsAt: echoed },
          monthly: { status: 'limit_reached', percent: 33, resetsAt: '2026-13-40T99:99:99Z' },
        },
      }),
      [KEYS[REFS[1]]]: upstreamJson(200, { usage: makeUsage() }),
      [KEYS[REFS[2]]]: upstreamJson(200, { usage: makeUsage() }),
    },
  })

  const result = await callRoute(host)
  assertJsonHeaders(result, 200)
  assert.deepEqual(result.json.refs[REFS[0]].usage, {
    rolling: { percent: 11, resetsAt: RESET_AT.rolling },
    weekly: { status: 'ok', percent: 22 },
    monthly: { percent: 33 },
  })
  assertNoLeak(result, [echoed])
})

test('rejects calendar-impossible reset times instead of rolling them forward', async () => {
  const impossible = [
    '2026-02-30T00:00:00Z',
    '2026-04-31T12:00:00.000Z',
    '2025-02-29T08:15:00Z',
    '2026-00-10T00:00:00Z',
    '2026-12-32T00:00:00Z',
    '2026-01-01T24:00:00Z',
    '2026-01-01T00:60:00Z',
  ]
  for (const resetsAt of impossible) {
    const host = createHost(resolveFrom(KEYS), {
      responders: {
        [KEYS[REFS[0]]]: upstreamJson(200, { usage: { rolling: { status: 'ok', percent: 11, resetsAt } } }),
        [KEYS[REFS[1]]]: upstreamJson(200, { usage: makeUsage() }),
        [KEYS[REFS[2]]]: upstreamJson(200, { usage: makeUsage() }),
      },
    })
    const result = await callRoute(host)
    assert.equal(result.json.refs[REFS[0]].usage.rolling.resetsAt, undefined)
  }
})

test('normalizes valid reset times to canonical UTC ISO strings', async () => {
  const cases = [
    ['2024-02-29T23:59:59Z', '2024-02-29T23:59:59.000Z'],
    ['2026-01-31T07:00:00+08:00', '2026-01-30T23:00:00.000Z'],
    ['2026-12-31T23:59:59.999Z', '2026-12-31T23:59:59.999Z'],
  ]
  for (const [input, expected] of cases) {
    const host = createHost(resolveFrom(KEYS), {
      responders: {
        [KEYS[REFS[0]]]: upstreamJson(200, { usage: { rolling: { status: 'ok', percent: 11, resetsAt: input } } }),
        [KEYS[REFS[1]]]: upstreamJson(200, { usage: makeUsage() }),
        [KEYS[REFS[2]]]: upstreamJson(200, { usage: makeUsage() }),
      },
    })
    const result = await callRoute(host)
    assert.equal(result.json.refs[REFS[0]].usage.rolling.resetsAt, expected)
  }
})

test('host and client allowlists stay in sync', () => {
  const hostSource = readFileSync(new URL('../index.js', import.meta.url), 'utf8')
  const clientSource = readFileSync(new URL('../client.js', import.meta.url), 'utf8')
  const extract = (source, name) => {
    const match = new RegExp(`const\\s+${name}\\s*=\\s*\\[([^\\]]+)\\]`).exec(source)
    assert.ok(match, `expected const ${name} in plugin source`)
    return [...match[1].matchAll(/'([^']+)'/g)].map((found) => found[1])
  }
  assert.deepEqual(extract(hostSource, 'CREDENTIAL_REFS'), REFS)
  assert.deepEqual(extract(clientSource, 'KEY_REFS'), REFS)
})

// ---------------------------------------------------------------------------
// Missing credentials
// ---------------------------------------------------------------------------

test('reports missing and empty credentials as unconfigured and does not cache that state', async () => {
  const values = { [REFS[0]]: KEYS[REFS[0]], [REFS[2]]: '' }
  const host = createHost(resolveFrom(values), {
    responders: {
      [KEYS[REFS[0]]]: upstreamJson(200, { usage: makeUsage({ rolling: 1, weekly: 2, monthly: 3 }) }),
      [KEYS[REFS[1]]]: upstreamJson(200, { usage: makeUsage({ rolling: 4, weekly: 5, monthly: 6 }) }),
      [KEYS[REFS[2]]]: upstreamJson(200, { usage: makeUsage({ rolling: 7, weekly: 8, monthly: 9 }) }),
    },
  })

  const first = await callRoute(host)
  assertJsonHeaders(first, 200)
  assert.equal(first.json.refs[REFS[0]].ok, true)
  assert.deepEqual(first.json.refs[REFS[1]], { configured: false })
  assert.deepEqual(first.json.refs[REFS[2]], { configured: false }, 'an empty value counts as absent')
  for (const ref of REFS.slice(3)) {
    assert.deepEqual(first.json.refs[ref], { configured: false }, 'optional refs are reported absent')
  }
  assert.equal(host.calls.length, 1)

  values[REFS[1]] = KEYS[REFS[1]]
  values[REFS[2]] = KEYS[REFS[2]]

  const second = await callRoute(host)
  assert.equal(second.json.refs[REFS[0]].usage.rolling.percent, 1, 'configured refs stay cached')
  assert.equal(second.json.refs[REFS[1]].ok, true)
  assert.equal(second.json.refs[REFS[1]].usage.rolling.percent, 4)
  assert.equal(second.json.refs[REFS[2]].ok, true)
  assert.equal(host.calls.length, 3, 'only newly available refs are fetched')
  assertNoLeak(second, Object.values(KEYS))
})

// ---------------------------------------------------------------------------
// Per-ref failures
// ---------------------------------------------------------------------------

test('isolates 401 and 403 failures and never echoes upstream bodies or keys', async () => {
  const host = createHost(resolveFrom(KEYS), {
    responders: {
      [KEYS[REFS[0]]]: upstreamFailure(401),
      [KEYS[REFS[1]]]: upstreamFailure(403),
      [KEYS[REFS[2]]]: upstreamJson(200, { usage: makeUsage({ rolling: 10, weekly: 20, monthly: 30 }) }),
    },
  })

  const result = await callRoute(host)
  assertJsonHeaders(result, 200)
  assert.equal(result.json.ok, true)
  assertFailure(result.json.refs[REFS[0]], 401, 'invalid_key', 'Invalid API key')
  assertFailure(result.json.refs[REFS[1]], 403, 'access_denied', 'No Go subscription or access denied')
  assert.equal(result.json.refs[REFS[2]].ok, true)
  assert.equal(result.json.refs[REFS[2]].usage.rolling.percent, 10)
  assert.equal(host.calls.length, 3)
  assertNoLeak(result, [...Object.values(KEYS), 'RAW-UPSTREAM-ERROR-BODY', 'error body', 'Bearer', 'Authorization'])
})

test('isolates other non-2xx responses and reports their status', async () => {
  const host = createHost(resolveFrom(KEYS), {
    responders: {
      [KEYS[REFS[0]]]: upstreamFailure(429),
      [KEYS[REFS[1]]]: upstreamFailure(500),
      [KEYS[REFS[2]]]: upstreamJson(200, { usage: makeUsage({ rolling: 28, weekly: 29, monthly: 30 }) }),
    },
  })

  const result = await callRoute(host)
  assertJsonHeaders(result, 200)
  assert.equal(result.json.ok, true)
  assertFailure(result.json.refs[REFS[0]], 429, 'upstream_http', 'Upstream HTTP 429')
  assertFailure(result.json.refs[REFS[1]], 500, 'upstream_http', 'Upstream HTTP 500')
  assert.equal(result.json.refs[REFS[2]].ok, true)
  assert.equal(result.json.refs[REFS[2]].usage.rolling.percent, 28)
  assert.equal(host.calls.length, 3)
  assertNoLeak(result, [...Object.values(KEYS), 'RAW-UPSTREAM-ERROR-BODY'])
})

test('turns network and timeout failures into safe per-ref errors', async () => {
  const timeout = new Error(`request timed out for ${KEYS[REFS[1]]}`)
  timeout.name = 'TimeoutError'
  const host = createHost(resolveFrom(KEYS), {
    responders: {
      [KEYS[REFS[0]]]: () => {
        throw new TypeError(`fetch failed for ${KEYS[REFS[0]]}`)
      },
      [KEYS[REFS[1]]]: () => {
        throw timeout
      },
      [KEYS[REFS[2]]]: upstreamJson(200, { usage: makeUsage({ rolling: 5, weekly: 6, monthly: 7 }) }),
    },
  })

  const result = await callRoute(host)
  assertJsonHeaders(result, 200)
  assert.equal(result.json.ok, true)
  assertFailure(result.json.refs[REFS[0]], null, 'upstream_error', 'Upstream request failed')
  assertFailure(result.json.refs[REFS[1]], null, 'upstream_error', 'Upstream request failed')
  assert.equal(result.json.refs[REFS[2]].ok, true)
  assert.equal(result.json.refs[REFS[2]].usage.rolling.percent, 5)
  assert.equal(host.calls.length, 3)
  assertNoLeak(result, [...Object.values(KEYS), 'fetch failed', 'request timed out', 'TypeError', 'TimeoutError'])
})

test('turns a 2xx response with invalid JSON into a safe per-ref error', async () => {
  const host = createHost(resolveFrom(KEYS), {
    responders: {
      [KEYS[REFS[0]]]: {
        status: 200,
        json: async () => {
          throw new SyntaxError(`Unexpected token for ${KEYS[REFS[0]]}`)
        },
      },
      [KEYS[REFS[1]]]: upstreamJson(200, { usage: makeUsage({ rolling: 5, weekly: 6, monthly: 7 }) }),
      [KEYS[REFS[2]]]: upstreamJson(200, makeUsage({ rolling: 8, weekly: 9, monthly: 10 })),
    },
  })

  const result = await callRoute(host)
  assertJsonHeaders(result, 200)
  assert.equal(result.json.ok, true)
  assertFailure(result.json.refs[REFS[0]], 200, 'upstream_error', 'Upstream request failed')
  assert.equal(result.json.refs[REFS[1]].ok, true)
  assert.equal(result.json.refs[REFS[2]].ok, true)
  assert.equal(host.calls.length, 3)
  assertNoLeak(result, [...Object.values(KEYS), 'Unexpected token', 'SyntaxError'])
})

test('isolates credential resolution throws and rejections', async () => {
  const resolveCalls = []
  const host = createHost((ref) => {
    resolveCalls.push(ref)
    if (ref === REFS[0]) throw new Error(`sync failure ${KEYS[REFS[0]]}`)
    if (ref === REFS[1]) return Promise.reject(new Error(`async failure ${KEYS[REFS[1]]}`))
    if (ref === REFS[2]) return Promise.resolve({ value: KEYS[REFS[2]], source: 'env' })
    return Promise.resolve(undefined)
  }, {
    responders: {
      [KEYS[REFS[2]]]: upstreamJson(200, { usage: makeUsage({ rolling: 1, weekly: 1, monthly: 1 }) }),
    },
  })

  const result = await callRoute(host)
  assertJsonHeaders(result, 200)
  assert.equal(result.json.ok, true)
  assertFailure(result.json.refs[REFS[0]], null, 'credential_error', 'Credential resolution failed')
  assertFailure(result.json.refs[REFS[1]], null, 'credential_error', 'Credential resolution failed')
  assert.equal(result.json.refs[REFS[2]].ok, true)
  assert.deepEqual(resolveCalls, REFS)
  assert.equal(host.calls.length, 1)
  assertNoLeak(result, [...Object.values(KEYS), 'sync failure', 'async failure'])
})

// ---------------------------------------------------------------------------
// Method handling and top-level failure
// ---------------------------------------------------------------------------

test('rejects non-GET methods with 405, Allow: GET, and no CORS headers', async () => {
  const host = createHost(resolveFrom(KEYS))

  for (const method of ['POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS', 'HEAD']) {
    const result = await callRoute(host, { method, url: `${ROUTE_PATH}?refresh=1` })
    assert.equal(result.status, 405, `${method} must be rejected`)
    assert.equal(result.headers.allow, 'GET')
    assertJsonHeaders(result, 405)
    assertNoCors(result)
    assert.equal(result.json.ok, false)
    assert.equal(result.json.error, 'Method not allowed')
  }
  assert.equal(host.calls.length, 0, 'rejected methods must not trigger upstream fetches')
})

test('returns 404 for paths outside the exact route without resolving credentials', async () => {
  const resolveCalls = []
  const host = createHost(async (ref) => {
    resolveCalls.push(ref)
    return { value: KEYS[ref], source: 'env' }
  })

  const result = await callRoute(host, { url: '/opencode-go-usage/other' })
  assertJsonHeaders(result, 404)
  assertNoCors(result)
  assert.deepEqual(result.json, { ok: false, errorCode: 'not_found', error: 'Not found' })
  assert.deepEqual(resolveCalls, [])
  assert.equal(host.calls.length, 0)
})

test('answers unexpected top-level failures with a generic 500', async () => {
  const host = createHost(resolveFrom(KEYS))

  // An unparseable request URL fails before any per-ref work begins.
  const result = await callRoute(host, { url: 'http://[' })
  assertJsonHeaders(result, 500)
  assertNoCors(result)
  assert.equal(result.body, '{"ok":false,"errorCode":"internal_error","error":"Internal error"}')
  assert.equal(host.calls.length, 0)
  assertNoLeak(result, [...Object.values(KEYS), 'TypeError', '    at'])
})

// ---------------------------------------------------------------------------
// Add-key route
// ---------------------------------------------------------------------------

test('add-key writes into a free slot through credentials.set and never echoes the value', async () => {
  const value = 'sk-test-new-key-6f0a1b2c'
  const host = createHost(resolveFrom(KEYS))
  const result = await callRoutePath(host, KEY_SET_ROUTE, {
    method: 'POST',
    body: JSON.stringify({ ref: REFS[3], value }),
  })
  assertJsonHeaders(result, 200)
  assertNoCors(result)
  assert.deepEqual(result.json, { ok: true })
  assert.deepEqual(host.describeCalls, [REFS[3]], 'the host re-checks the slot before writing')
  assert.deepEqual(host.setCalls, [{ ref: REFS[3], value }])
  assertNoLeak(result, [value])
})

test('add-key refuses non-allowlisted refs, malformed bodies, and oversized payloads', async () => {
  const host = createHost(resolveFrom(KEYS))

  const disallowed = await callRoutePath(host, KEY_SET_ROUTE, {
    method: 'POST',
    body: JSON.stringify({ ref: 'OTHER_REF', value: 'sk-x' }),
  })
  assertJsonHeaders(disallowed, 400)
  assert.deepEqual(disallowed.json, { ok: false, errorCode: 'bad_request', error: 'Bad request' })

  const invalidJson = await callRoutePath(host, KEY_SET_ROUTE, { method: 'POST', body: '{nope' })
  assertJsonHeaders(invalidJson, 400)
  assert.deepEqual(invalidJson.json, { ok: false, errorCode: 'bad_request', error: 'Bad request' })

  const tooLarge = await callRoutePath(host, KEY_SET_ROUTE, {
    method: 'POST',
    body: JSON.stringify({ ref: REFS[3], value: 'x'.repeat(16 * 1024) }),
  })
  assertJsonHeaders(tooLarge, 413)
  assert.deepEqual(tooLarge.json, { ok: false, errorCode: 'payload_too_large', error: 'Request body too large' })

  assert.deepEqual(host.setCalls, [], 'no write may happen for rejected requests')
})

test('add-key refuses to overwrite configured or non-writable slots', async () => {
  const host = createHost(resolveFrom(KEYS), {
    describe: (ref) => {
      if (ref === REFS[0]) return Promise.resolve({ configured: true, writable: true })
      if (ref === REFS[1]) return Promise.resolve({ configured: false, writable: false })
      return Promise.resolve({ configured: false, writable: true })
    },
  })

  const taken = await callRoutePath(host, KEY_SET_ROUTE, {
    method: 'POST',
    body: JSON.stringify({ ref: REFS[0], value: 'sk-test-taken-111111' }),
  })
  assertJsonHeaders(taken, 409)
  assert.deepEqual(taken.json, { ok: false, errorCode: 'slot_taken', error: 'Slot is already configured' })

  const unwritable = await callRoutePath(host, KEY_SET_ROUTE, {
    method: 'POST',
    body: JSON.stringify({ ref: REFS[1], value: 'sk-test-unwritable-2222' }),
  })
  assertJsonHeaders(unwritable, 409)
  assert.deepEqual(unwritable.json, { ok: false, errorCode: 'slot_unavailable', error: 'Slot is not writable' })

  assert.deepEqual(host.setCalls, [])
})

test('add-key maps credentials service failures to safe errors and is POST-only', async () => {
  const host = createHost(resolveFrom(KEYS), {
    set: () => Promise.reject(new Error('backend failure')),
  })

  const rejected = await callRoutePath(host, KEY_SET_ROUTE, {
    method: 'POST',
    body: JSON.stringify({ ref: REFS[3], value: 'sk-test-rejected-3333' }),
  })
  assertJsonHeaders(rejected, 500)
  assert.deepEqual(rejected.json, { ok: false, errorCode: 'credential_rejected', error: 'The credentials service rejected the key' })

  const notPost = await callRoutePath(host, KEY_SET_ROUTE, { method: 'GET' })
  assert.equal(notPost.status, 405)
  assert.equal(notPost.headers.allow, 'POST')
  assertNoCors(notPost)
})

// ---------------------------------------------------------------------------
// Delete-key route
// ---------------------------------------------------------------------------

test('delete-key clears a configured, writable, non-active slot and never echoes a value', async () => {
  const host = createHost(resolveFrom(KEYS), {
    describe: (ref) => Promise.resolve({ configured: ref === REFS[1], writable: true }),
    activeRef: REFS[0],
  })

  const result = await callRoutePath(host, KEY_DELETE_ROUTE, {
    method: 'POST',
    body: JSON.stringify({ ref: REFS[1] }),
  })
  assertJsonHeaders(result, 200)
  assertNoCors(result)
  assert.deepEqual(result.json, { ok: true })
  assert.deepEqual(host.describeCalls, [REFS[1]], 'the host re-checks the slot before deleting')
  assert.deepEqual(host.unsetCalls, [REFS[1]])
  assertNoLeak(result, Object.values(KEYS))
})

test('delete-key refuses unconfigured, non-writable, active, non-allowlisted, and malformed requests', async () => {
  const host = createHost(resolveFrom(KEYS), {
    describe: (ref) => {
      if (ref === REFS[0]) return Promise.resolve({ configured: true, writable: true })
      if (ref === REFS[1]) return Promise.resolve({ configured: false, writable: true })
      if (ref === REFS[2]) return Promise.resolve({ configured: true, writable: false })
      return Promise.resolve({ configured: false, writable: true })
    },
    activeRef: REFS[0],
  })

  const active = await callRoutePath(host, KEY_DELETE_ROUTE, {
    method: 'POST',
    body: JSON.stringify({ ref: REFS[0] }),
  })
  assertJsonHeaders(active, 409)
  assert.deepEqual(active.json, { ok: false, errorCode: 'active_key', error: 'The active key cannot be deleted' })

  const unconfigured = await callRoutePath(host, KEY_DELETE_ROUTE, {
    method: 'POST',
    body: JSON.stringify({ ref: REFS[1] }),
  })
  assertJsonHeaders(unconfigured, 409)
  assert.deepEqual(unconfigured.json, { ok: false, errorCode: 'not_configured', error: 'Key is not configured' })

  const unwritable = await callRoutePath(host, KEY_DELETE_ROUTE, {
    method: 'POST',
    body: JSON.stringify({ ref: REFS[2] }),
  })
  assertJsonHeaders(unwritable, 409)
  assert.deepEqual(unwritable.json, { ok: false, errorCode: 'slot_unavailable', error: 'Slot is not writable' })

  for (const body of [
    JSON.stringify({ ref: 'OTHER_REF' }),
    JSON.stringify({}),
    '{nope',
    JSON.stringify({ ref: REFS[3], padding: 'x'.repeat(16 * 1024) }),
  ]) {
    const result = await callRoutePath(host, KEY_DELETE_ROUTE, { method: 'POST', body })
    const expectedStatus = body.length > 16 * 1024 ? 413 : 400
    assertJsonHeaders(result, expectedStatus)
    assert.equal(result.json.ok, false)
  }

  assert.deepEqual(host.unsetCalls, [], 'no deletion may happen for rejected requests')
})

test('delete-key maps credentials failures and is POST-only', async () => {
  const failingUnset = createHost(resolveFrom(KEYS), {
    describe: () => Promise.resolve({ configured: true, writable: true }),
    unset: () => Promise.reject(new Error('SECRET-UNSET-FAILURE')),
  })
  const rejected = await callRoutePath(failingUnset, KEY_DELETE_ROUTE, {
    method: 'POST',
    body: JSON.stringify({ ref: REFS[1] }),
  })
  assertJsonHeaders(rejected, 500)
  assert.deepEqual(rejected.json, { ok: false, errorCode: 'credential_rejected', error: 'The credentials service rejected the deletion' })
  assertNoLeak(rejected, ['SECRET-UNSET-FAILURE'])

  const failingDescribe = createHost(resolveFrom(KEYS), {
    describe: () => Promise.reject(new Error('SECRET-DESCRIBE-FAILURE')),
  })
  const describeFailed = await callRoutePath(failingDescribe, KEY_DELETE_ROUTE, {
    method: 'POST',
    body: JSON.stringify({ ref: REFS[1] }),
  })
  assertJsonHeaders(describeFailed, 500)
  assert.deepEqual(describeFailed.json, { ok: false, errorCode: 'credential_error', error: 'Credential resolution failed' })

  const notPost = await callRoutePath(failingUnset, KEY_DELETE_ROUTE, { method: 'GET' })
  assert.equal(notPost.status, 405)
  assert.equal(notPost.headers.allow, 'POST')
  assertNoCors(notPost)
})

// ---------------------------------------------------------------------------
// Key-value reveal route (the explicit user-authorized exception)
// ---------------------------------------------------------------------------

test('key-value reveals only the explicitly requested allowlisted ref', async () => {
  const host = createHost(resolveFrom(KEYS))
  const result = await callRoutePath(host, KEY_VALUE_ROUTE, { url: `${KEY_VALUE_ROUTE}?ref=${REFS[0]}` })
  assertJsonHeaders(result, 200)
  assertNoCors(result)
  assert.deepEqual(result.json, { ok: true, value: KEYS[REFS[0]] })
  assertNoLeak(result, [KEYS[REFS[1]], KEYS[REFS[2]]], 'other keys must never be revealed')
})

test('key-value refuses non-allowlisted or absent refs and unconfigured keys', async () => {
  const host = createHost(resolveFrom(KEYS))

  const bad = await callRoutePath(host, KEY_VALUE_ROUTE, { url: `${KEY_VALUE_ROUTE}?ref=NOT_A_REF` })
  assertJsonHeaders(bad, 400)
  assert.deepEqual(bad.json, { ok: false, errorCode: 'bad_request', error: 'Bad request' })

  const absent = await callRoutePath(host, KEY_VALUE_ROUTE)
  assertJsonHeaders(absent, 400)
  assert.deepEqual(absent.json, { ok: false, errorCode: 'bad_request', error: 'Bad request' })

  const unconfigured = await callRoutePath(host, KEY_VALUE_ROUTE, { url: `${KEY_VALUE_ROUTE}?ref=${REFS[3]}` })
  assertJsonHeaders(unconfigured, 404)
  assert.deepEqual(unconfigured.json, { ok: false, errorCode: 'not_configured', error: 'Key not configured' })
})

test('key-value is GET-only and the usage route never carries raw values', async () => {
  const host = createHost(resolveFrom(KEYS), {
    responders: {
      [KEYS[REFS[0]]]: upstreamJson(200, { usage: makeUsage() }),
      [KEYS[REFS[1]]]: upstreamJson(200, { usage: makeUsage() }),
      [KEYS[REFS[2]]]: upstreamJson(200, { usage: makeUsage() }),
    },
  })

  const notGet = await callRoutePath(host, KEY_VALUE_ROUTE, { method: 'POST', url: `${KEY_VALUE_ROUTE}?ref=${REFS[0]}` })
  assert.equal(notGet.status, 405)
  assert.equal(notGet.headers.allow, 'GET')
  assertNoCors(notGet)

  const usage = await callRoute(host)
  assertNoLeak(usage, Object.values(KEYS))
})

// ---------------------------------------------------------------------------
// Caching
// ---------------------------------------------------------------------------

test('caches successful per-ref results and refetches only on refresh=1', async () => {
  const requestCounts = { [REFS[0]]: 0, [REFS[1]]: 0, [REFS[2]]: 0 }
  const responders = {}
  for (const ref of CONFIGURED_REFS) {
    responders[KEYS[ref]] = () => {
      requestCounts[ref] += 1
      return upstreamJson(200, { usage: makeUsage({ rolling: requestCounts[ref], weekly: 10, monthly: 20 }) })
    }
  }
  const host = createHost(resolveFrom(KEYS), { responders })

  const first = await callRoute(host)
  assert.equal(host.calls.length, 3)
  for (const ref of CONFIGURED_REFS) assert.equal(first.json.refs[ref].usage.rolling.percent, 1)

  const second = await callRoute(host)
  assert.equal(host.calls.length, 3, 'a cache hit must not call fetch')
  assert.deepEqual(second.json.refs, first.json.refs)

  const refreshed = await callRoute(host, { url: `${ROUTE_PATH}?refresh=1` })
  assert.equal(host.calls.length, 6, 'refresh=1 must bypass the cache')
  for (const ref of CONFIGURED_REFS) assert.equal(refreshed.json.refs[ref].usage.rolling.percent, 2)

  const cachedAgain = await callRoute(host)
  assert.equal(host.calls.length, 6)
  assert.deepEqual(cachedAgain.json.refs, refreshed.json.refs)
})

test('caches failed per-ref results until refresh=1', async () => {
  let failFirstRef = true
  const host = createHost(resolveFrom(KEYS), {
    responders: {
      [KEYS[REFS[0]]]: () => (failFirstRef
        ? upstreamFailure(401)
        : upstreamJson(200, { usage: makeUsage({ rolling: 4, weekly: 5, monthly: 6 }) })),
      [KEYS[REFS[1]]]: upstreamJson(200, { usage: makeUsage({ rolling: 1, weekly: 2, monthly: 3 }) }),
      [KEYS[REFS[2]]]: upstreamJson(200, { usage: makeUsage({ rolling: 7, weekly: 8, monthly: 9 }) }),
    },
  })

  const first = await callRoute(host)
  assertFailure(first.json.refs[REFS[0]], 401, 'invalid_key', 'Invalid API key')
  assert.equal(host.calls.length, 3)

  failFirstRef = false
  const second = await callRoute(host)
  assert.equal(host.calls.length, 3, 'a cached failure must not call fetch')
  assertFailure(second.json.refs[REFS[0]], 401, 'invalid_key', 'Invalid API key')
  assert.equal(second.json.refs[REFS[0]].fetchedAt, first.json.refs[REFS[0]].fetchedAt)

  const refreshed = await callRoute(host, { url: `${ROUTE_PATH}?refresh=1` })
  assert.equal(host.calls.length, 6)
  assert.equal(refreshed.json.refs[REFS[0]].ok, true)
  assert.equal(refreshed.json.refs[REFS[0]].usage.rolling.percent, 4)
})

test('expires cached entries after the 90 second TTL', async () => {
  let count = 0
  let clock = FIXED_NOW
  const host = createHost(resolveFrom(KEYS), {
    now: () => clock,
    responders: {
      [KEYS[REFS[0]]]: () => {
        count += 1
        return upstreamJson(200, { usage: makeUsage({ rolling: count, weekly: 0, monthly: 0 }) })
      },
      [KEYS[REFS[1]]]: upstreamJson(200, { usage: makeUsage() }),
      [KEYS[REFS[2]]]: upstreamJson(200, { usage: makeUsage() }),
    },
  })

  const first = await callRoute(host)
  assert.equal(host.calls.length, 3)
  assert.equal(first.json.refs[REFS[0]].usage.rolling.percent, 1)

  clock += 89_999
  const cached = await callRoute(host)
  assert.equal(host.calls.length, 3)
  assert.equal(cached.json.refs[REFS[0]].usage.rolling.percent, 1)

  clock += 1
  const expired = await callRoute(host)
  assert.equal(host.calls.length, 6)
  assert.equal(expired.json.refs[REFS[0]].usage.rolling.percent, 2)
})

test('coalesces concurrent requests for one ref into a single upstream fetch', async () => {
  let release = null
  let started = 0
  const gate = new Promise((resolve) => { release = resolve })
  const host = createHost(resolveFrom({ [REFS[0]]: KEYS[REFS[0]] }), {
    responders: {
      [KEYS[REFS[0]]]: async () => {
        started += 1
        await gate
        return upstreamJson(200, { usage: makeUsage({ rolling: 7, weekly: 8, monthly: 9 }) })
      },
    },
  })

  const first = callRoute(host)
  const second = callRoute(host)
  await new Promise((resolve) => setImmediate(resolve))
  release()
  const [a, b] = await Promise.all([first, second])
  assert.equal(started, 1)
  assert.equal(host.calls.length, 1)
  assert.equal(a.json.refs[REFS[0]].usage.rolling.percent, 7)
  assert.equal(b.json.refs[REFS[0]].usage.rolling.percent, 7)
})
