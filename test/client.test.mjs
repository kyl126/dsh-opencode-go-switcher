import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const CLIENT_SOURCE = readFileSync(new URL('../client.js', import.meta.url), 'utf8');
const REFS = [
  'OPENCODE_GO_API_KEY',
  'OPENCODE_GO_API_KEY_2',
  'OPENCODE_GO_API_KEY_3',
  'OPENCODE_GO_API_KEY_4',
  'OPENCODE_GO_API_KEY_5',
  'OPENCODE_GO_API_KEY_6',
];
const BASE_REFS = REFS.slice(0, 3);
const FIXED_NOW = 1_800_000_000_000;
const LABEL_STORAGE_KEY = 'opencode-go-switcher:labels';

function createReactStub() {
  return {
    createElement(type, props, ...children) {
      return { type, props: props || {}, children };
    },
  };
}

function loadClient() {
  let definition = null;
  const window = {
    __ModuleLoader__: {
      load(value) {
        definition = value;
      },
    },
  };
  new Function('window', CLIENT_SOURCE)(window);
  assert.ok(definition);
  assert.equal(definition.id, 'dsh-opencode-go-switcher');
  assert.equal(typeof definition.factory, 'function');
  return definition.factory((id) => {
    assert.equal(id, 'react');
    return createReactStub();
  });
}

const api = loadClient();
const {
  createController,
  renderControl,
  computePanelPlacement,
  createHostKeyApi,
  remainingPercent,
  formatPercentNumber,
  normalizeEntry,
  normalizeRefs,
  parseDescribe,
  parseCredentialDescribe,
  allSlotsConfigured,
  rowVisible,
  normalizeLabel,
  createLabelStore,
  readAndClearInput,
  mapAddError,
  mapDeleteError,
  parseKeyValues,
  translate,
} = api.__testing;

function usage(rolling, weekly, monthly) {
  return {
    rolling: { status: 'ok', percent: rolling, resetsAt: '2026-12-19T13:00:00Z' },
    weekly: { status: 'ok', percent: weekly, resetsAt: '2026-12-21T00:00:00Z' },
    monthly: { status: 'ok', percent: monthly, resetsAt: '2026-12-25T05:26:32Z' },
  };
}

function okEntry(rolling, weekly, monthly) {
  return {
    configured: true,
    ok: true,
    status: 200,
    usage: usage(rolling, weekly, monthly),
    fetchedAt: '2026-12-19T08:00:00.000Z',
  };
}

function fullRefs() {
  const refs = {
    [REFS[0]]: okEntry(1, 5, 40),
    [REFS[1]]: okEntry(50, 7, 31),
    [REFS[2]]: okEntry(0, 0, 7),
  };
  for (const ref of REFS.slice(3)) refs[ref] = { configured: false };
  return refs;
}

function okResponse(refs = fullRefs()) {
  return { ok: true, status: 200, json: async () => ({ ok: true, refs }) };
}

function namespaceView(activeRef, options = {}) {
  const provider = activeRef ? { apiKeyEnv: activeRef } : undefined;
  return {
    ns: 'llm-pi-ai',
    revision: options.revision ?? 5,
    value: { providers: provider ? { 'opencode-go': provider } : {} },
  };
}

function describeResponse(activeRef, options = {}) {
  return {
    ok: true,
    value: {
      writable: options.writable ?? true,
      hasDocument: true,
      namespaces: [namespaceView(activeRef, options)],
    },
  };
}

function createSettings({ activeRef = REFS[0], writable = true, revision = 5 } = {}) {
  const config = { activeRef, writable, revision };
  const calls = { describe: 0, mutate: [] };
  return {
    calls,
    config,
    describe: async () => {
      calls.describe += 1;
      return describeResponse(config.activeRef, config);
    },
    mutate: async (ns, ops, rev) => {
      calls.mutate.push({ ns, ops, rev });
      config.activeRef = ops[0].value;
      config.revision = rev + 1;
      return { ok: true, value: namespaceView(config.activeRef, config) };
    },
  };
}

function createCredentials({ initial = {}, onSet = null } = {}) {
  const slots = {};
  for (const ref of REFS) {
    slots[ref] = { configured: false, writable: true, ...(initial[ref] || {}) };
  }
  const calls = { describe: [], set: [] };
  return {
    calls,
    slots,
    describe: async (refs) => {
      calls.describe.push([...refs]);
      const value = {};
      for (const ref of refs) {
        value[ref] = slots[ref] ? { ...slots[ref] } : null;
      }
      return { ok: true, value };
    },
    set: async (ref, value) => {
      calls.set.push({ ref, value });
      if (typeof onSet === 'function') return onSet(ref, value, slots);
      if (!slots[ref] || !slots[ref].writable) {
        return { ok: false, error: { code: 'credential/rejected', message: 'rejected' } };
      }
      slots[ref] = { ...slots[ref], configured: true };
      return { ok: true, value: null };
    },
  };
}

function createKeyApi({ onSet = null, onResolve = null, onRemove = null } = {}) {
  const calls = { set: [], resolve: [], remove: [] };
  return {
    calls,
    async set(ref, value) {
      calls.set.push({ ref, value });
      if (typeof onSet === 'function') return onSet(ref, value);
      return { ok: true };
    },
    async remove(ref) {
      calls.remove.push(ref);
      if (typeof onRemove === 'function') return onRemove(ref);
      return { ok: true };
    },
    async resolve(ref) {
      calls.resolve.push(ref);
      if (typeof onResolve === 'function') return onResolve(ref);
      return { ok: false, error: { code: 'reveal_failed' } };
    },
  };
}

function configuredBase(extra = {}) {
  const initial = {};
  for (const ref of BASE_REFS) initial[ref] = { configured: true, writable: true };
  return { ...initial, ...extra };
}

function createFakeStorage() {
  const data = new Map();
  return {
    data,
    getItem(key) {
      return data.has(key) ? data.get(key) : null;
    },
    setItem(key, value) {
      data.set(key, String(value));
    },
  };
}

function createLabelSpy(initial = {}) {
  let stored = { ...initial };
  const saves = [];
  return {
    saves,
    load() {
      return { ...stored };
    },
    save(labels) {
      saves.push({ ...labels });
      stored = { ...labels };
    },
  };
}

function createTimers() {
  const active = new Map();
  let nextId = 0;
  return {
    active,
    setInterval(fn, ms) {
      nextId += 1;
      active.set(nextId, { fn, ms });
      return nextId;
    },
    clearInterval(id) {
      active.delete(id);
    },
  };
}

function createVisibility(initial = true) {
  let visible = initial;
  const listeners = new Set();
  return {
    isVisible: () => visible,
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    set(next) {
      visible = next;
      for (const fn of [...listeners]) fn();
    },
    listenerCount: () => listeners.size,
  };
}

async function settle() {
  for (let i = 0; i < 16; i += 1) await Promise.resolve();
}

async function openLoaded({
  settings = createSettings(),
  responder = async () => okResponse(),
  timers = createTimers(),
  visibility = createVisibility(true),
  credentials,
  labels,
  keyApi = createKeyApi(),
  copyText = async () => {},
  startCollapsed = false,
} = {}) {
  const calls = [];
  const controller = createController({
    fetchImpl: async (url, init) => {
      calls.push({ url, init });
      return responder(url, init, calls.length);
    },
    settings,
    timers,
    visibility,
    credentials,
    labels,
    keyApi,
    copyText,
    startCollapsed,
    clock: () => FIXED_NOW,
  });
  controller.open();
  await settle();
  return { controller, settings, timers, visibility, calls, keyApi };
}

function findAll(node, predicate, found = []) {
  if (node === null || node === undefined || typeof node !== 'object') return found;
  if (Array.isArray(node)) {
    for (const child of node) findAll(child, predicate, found);
    return found;
  }
  if (predicate(node)) found.push(node);
  if (Array.isArray(node.children)) {
    for (const child of node.children) findAll(child, predicate, found);
  }
  return found;
}

function textOf(node) {
  if (node === null || node === undefined || typeof node === 'boolean') return '';
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(textOf).join(' ');
  if (node.type === 'style') return '';
  return textOf(node.children);
}

function createActions(calls = []) {
  const record = (name) => (...args) => calls.push([name, ...args]);
  return {
    toggle: record('toggle'),
    toggleCollapsed: record('toggleCollapsed'),
    close: record('close'),
    refresh: record('refresh'),
    choose: record('choose'),
    submitAdd: record('submitAdd'),
    openAdd: record('openAdd'),
    cancelAdd: record('cancelAdd'),
    beginDelete: record('beginDelete'),
    cancelDelete: record('cancelDelete'),
    confirmDelete: record('confirmDelete'),
    showKey: record('showKey'),
    copyKey: record('copyKey'),
    beginRename: record('beginRename'),
    cancelRename: record('cancelRename'),
    saveLabel: record('saveLabel'),
    resetLabel: record('resetLabel'),
  };
}

test('client bundle exports apply/inject and wires locale, credentials, labels, and composer dock slot', async () => {
  assert.deepEqual(
    [...api.inject].sort(),
    ['locale', 'remote', 'remote.credentials', 'remote.settings', 'slots'],
  );

  const disposers = [];
  const labels = [];
  const locales = [];
  const registrations = [];
  let injectedSlot = null;
  const credentialsCalls = { describe: [], set: [] };
  const slots = {};
  for (const ref of REFS) slots[ref] = { configured: BASE_REFS.includes(ref), writable: true };
  const settingsCalls = { mutate: 0 };

  const ctx = {
    effect(fn, label) {
      labels.push(label);
      const dispose = fn();
      if (typeof dispose === 'function') disposers.push(dispose);
    },
    locale: {
      register(ns, messages) {
        locales.push({ ns, messages });
        return () => {};
      },
    },
    slots: {
      inject(name, callback) {
        injectedSlot = name;
        return callback();
      },
      register(options, component) {
        registrations.push({ options, component });
        return () => {};
      },
    },
    remote: {
      settings: {
        describe: async () => ({ ok: false }),
        mutate: async () => {
          settingsCalls.mutate += 1;
          return { ok: false };
        },
      },
      credentials: {
        describe: async (refs) => {
          credentialsCalls.describe.push([...refs]);
          const value = {};
          for (const ref of refs) value[ref] = { ...slots[ref] };
          return { ok: true, value };
        },
        set: async (ref, value) => {
          credentialsCalls.set.push({ ref, value });
          slots[ref] = { ...slots[ref], configured: true };
          return { ok: true, value: null };
        },
      },
    },
  };

  const storage = createFakeStorage();
  const localStorageDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const originalFetch = globalThis.fetch;
  const fetchCalls = [];
  Object.defineProperty(globalThis, 'localStorage', {
    value: storage,
    configurable: true,
    writable: true,
  });
  globalThis.fetch = async (url, init = {}) => {
    fetchCalls.push({ url, init });
    const path = String(url).split('?')[0];
    if (path === '/opencode-go-usage') return okResponse(fullRefs());
    if (path === '/opencode-go-key') {
      return { ok: true, status: 200, json: async () => ({ ok: true }) };
    }
    if (path === '/opencode-go-key-delete') {
      return { ok: true, status: 200, json: async () => ({ ok: true }) };
    }
    if (path === '/opencode-go-key-value') {
      return { ok: true, status: 200, json: async () => ({ ok: true, value: 'sk-test-value-apply' }) };
    }
    throw new Error(`unexpected fetch ${url}`);
  };

  try {
    api.apply(ctx);

    assert.equal(locales.length, 1);
    assert.equal(locales[0].ns, 'opencode-go-switcher');
    assert.equal(locales[0].messages.en.button, 'OpenCode Go');
    assert.equal(locales[0].messages.zh.button, 'OpenCode Go');
    assert.equal(injectedSlot, 'conversation.composer.dock');
    assert.equal(registrations.length, 1);
    assert.equal(registrations[0].options.name, 'conversation.composer.dock');
    assert.equal(registrations[0].options.id, 'opencode-go-switcher');
    assert.equal(registrations[0].options.order, 21);
    assert.equal(registrations[0].options.locale, 'opencode-go-switcher');
    assert.equal(typeof registrations[0].component, 'function');
    assert.equal(labels.length, 2);

    const injected = registrations[0].options.inject();
    assert.equal(typeof injected.controller.open, 'function');
    assert.equal(typeof injected.controller.choose, 'function');
    assert.equal(typeof injected.controller.addKey, 'function');
    assert.equal(typeof injected.controller.beginDelete, 'function');
    assert.equal(typeof injected.controller.cancelDelete, 'function');
    assert.equal(typeof injected.controller.confirmDelete, 'function');
    assert.equal(typeof injected.controller.showKey, 'function');
    assert.equal(typeof injected.controller.copyKey, 'function');
    assert.equal(typeof injected.controller.saveLabel, 'function');
    assert.equal(typeof injected.controller.dispose, 'function');

    await injected.controller.addKey('sk-test-apply-wiring');
    assert.deepEqual(credentialsCalls.describe, [REFS]);
    assert.equal(credentialsCalls.set.length, 0, 'add must not use the browser-side credentials.set');
    const postCall = fetchCalls.find((call) => call.init.method === 'POST');
    assert.ok(postCall, 'add must write through the host POST route');
    assert.equal(postCall.url, '/opencode-go-key');
    assert.equal(postCall.init.headers['Content-Type'], 'application/json');
    assert.equal(postCall.init.credentials, 'same-origin');
    assert.equal(postCall.init.cache, 'no-store');
    assert.deepEqual(JSON.parse(postCall.init.body), {
      ref: REFS[3],
      value: 'sk-test-apply-wiring',
    });
    assert.equal(settingsCalls.mutate, 0, 'adding a key must not mutate settings');

    // Explicit reveal goes through the host value route and clears on close.
    injected.controller.open();
    await settle();
    await injected.controller.showKey(REFS[3]);
    await settle();
    assert.deepEqual(injected.controller.getSnapshot().revealed, {
      ref: REFS[3],
      value: 'sk-test-value-apply',
      copied: false,
    });
    const valueCall = fetchCalls.find((call) => String(call.url).startsWith('/opencode-go-key-value'));
    assert.ok(valueCall);
    assert.equal(valueCall.url, `/opencode-go-key-value?ref=${encodeURIComponent(REFS[3])}`);
    assert.equal(valueCall.init.method, 'GET');
    assert.equal(valueCall.init.credentials, 'same-origin');

    // Deleting goes through the host delete route without mutating settings.
    injected.controller.beginDelete(REFS[0]);
    assert.equal(injected.controller.getSnapshot().confirmDeleteRef, REFS[0]);
    await injected.controller.confirmDelete(REFS[0]);
    await settle();
    const deleteCall = fetchCalls.find((call) => call.url === '/opencode-go-key-delete');
    assert.ok(deleteCall);
    assert.equal(deleteCall.init.method, 'POST');
    assert.equal(deleteCall.init.credentials, 'same-origin');
    assert.equal(deleteCall.init.cache, 'no-store');
    assert.deepEqual(JSON.parse(deleteCall.init.body), { ref: REFS[0] });
    assert.equal(injected.controller.getSnapshot().deletedRef, REFS[0]);
    assert.equal(settingsCalls.mutate, 0, 'deleting a key must not mutate settings');
    injected.controller.close();
    assert.equal(injected.controller.getSnapshot().revealed, null);

    injected.controller.saveLabel(REFS[0], 'Mine');
    const persisted = storage.getItem(LABEL_STORAGE_KEY);
    assert.equal(typeof persisted, 'string');
    assert.equal(persisted.includes('Mine'), true);
    assert.equal(persisted.includes('sk-test-apply-wiring'), false);
  } finally {
    for (const dispose of disposers) dispose();
    globalThis.fetch = originalFetch;
    if (localStorageDescriptor) Object.defineProperty(globalThis, 'localStorage', localStorageDescriptor);
    else delete globalThis.localStorage;
  }
});

test('quota conversion bounds values and formats percentages', () => {
  assert.equal(remainingPercent(0), 100);
  assert.equal(remainingPercent(25), 75);
  assert.equal(remainingPercent(33.3), 66.7);
  assert.equal(remainingPercent(100), 0);
  assert.equal(remainingPercent(137), 0);
  assert.equal(remainingPercent(-5), 100);
  assert.equal(remainingPercent(Number.NaN), null);
  assert.equal(remainingPercent(null), null);
  assert.equal(remainingPercent(undefined), null);

  assert.equal(formatPercentNumber(100), '100');
  assert.equal(formatPercentNumber(66.7), '66.7');
  assert.equal(formatPercentNumber(0), '0');
  assert.equal(formatPercentNumber(null), null);
  assert.equal(formatPercentNumber(Number.POSITIVE_INFINITY), null);
});

test('computePanelPlacement opens from the top-left edge and clamps inside the viewport', () => {
  // The panel right edge lines up with the trigger right edge, so it expands
  // upward and to the left instead of to the right.
  assert.deepEqual(
    computePanelPlacement({ left: 600, top: 800, width: 120, height: 32 }, { width: 1280, height: 864 }),
    { left: 360, bottom: 72, width: 360 },
  );
  assert.deepEqual(
    computePanelPlacement({ left: 1200, top: 700, width: 120, height: 32 }, { width: 1280, height: 864 }),
    { left: 908, bottom: 172, width: 360 },
  );
  assert.deepEqual(
    computePanelPlacement({ left: -20, top: 800, width: 120, height: 32 }, { width: 1280, height: 864 }),
    { left: 12, bottom: 72, width: 360 },
  );
  assert.deepEqual(
    computePanelPlacement({ left: 20, top: 800, width: 40, height: 32 }, { width: 300, height: 600 }),
    { left: 12, bottom: 12, width: 276 },
  );
  // Before the panel height is measured, the bottom clamp alone applies; the
  // CSS max-height keeps the first frame on screen.
  assert.deepEqual(
    computePanelPlacement({ left: 600, top: 0, width: 120, height: 32 }, { width: 1280, height: 864 }),
    { left: 360, bottom: 852, width: 360 },
  );
  // With a measured panel height the top edge is clamped inside the viewport.
  assert.deepEqual(
    computePanelPlacement({ left: 600, top: 0, width: 120, height: 32 }, { width: 1280, height: 864 }, 360, 600),
    { left: 360, bottom: 252, width: 360 },
  );
  assert.deepEqual(
    computePanelPlacement({ left: 600, top: 800, width: 120, height: 32 }, { width: 1280, height: 864 }, 360, 600),
    { left: 360, bottom: 72, width: 360 },
  );
  // A viewport shorter than the panel clamps to the CSS max-height instead.
  assert.deepEqual(
    computePanelPlacement({ left: 100, top: 10, width: 120, height: 32 }, { width: 1280, height: 80 }, 360, 600),
    { left: 12, bottom: 12, width: 360 },
  );
  // A zero-size rect means layout is not ready yet; keep the safe CSS fallback.
  assert.deepEqual(
    computePanelPlacement({ left: 0, top: 0, width: 0, height: 0 }, { width: 1280, height: 864 }),
    { left: 12, bottom: 104, width: 360 },
  );
  assert.equal(computePanelPlacement(null, { width: 1280, height: 864 }), null);
});

test('labels, transient input, and credential helpers stay non-secret and safe', () => {
  assert.equal(normalizeLabel('  alpha\n beta  '), 'alpha beta');
  assert.equal(normalizeLabel('x'.repeat(60)).length, 32);
  assert.equal(normalizeLabel('   '), null);
  assert.equal(normalizeLabel(42), null);
  // C1 controls, bidi/isolate marks, zero-width characters and the BOM are
  // stripped instead of riding along into storage and the rendered UI.
  assert.equal(normalizeLabel('a\u0085b\u200bc\u202ed\u2066e\u2069f\ufeffg'), 'a b c d e f g');
  assert.equal(normalizeLabel('\u202e\u200b'), null);
  assert.equal(normalizeLabel('plain\u00adlabel'), 'plain label');
  assert.equal(normalizeLabel('a\u202eb'), 'a b');

  const input = { value: 'sk-test-transient-input' };
  assert.equal(readAndClearInput(input), 'sk-test-transient-input');
  assert.equal(input.value, '');
  assert.equal(readAndClearInput(null), '');
  assert.equal(readAndClearInput({}), '');

  const slots = parseCredentialDescribe({
    ok: true,
    value: {
      [REFS[0]]: { configured: false, writable: true, source: 'env' },
      [REFS[1]]: { configured: true, writable: false },
      [REFS[2]]: 'not-an-object',
    },
  });
  assert.deepEqual(slots[REFS[0]], { configured: false, writable: true, source: 'env' });
  assert.deepEqual(slots[REFS[1]], { configured: true, writable: false, source: undefined });
  assert.equal(slots[REFS[2]], null);
  assert.equal(slots[REFS[3]], null);
  assert.equal(parseCredentialDescribe({ ok: false }), null);
  assert.equal(parseCredentialDescribe({ ok: true, value: null }), null);

  assert.equal(mapAddError({ ok: false, error: { code: 'gateway/unavailable', message: 'SECRET' } }), 'addUnavailable');
  assert.equal(mapAddError({ ok: false, error: { code: 'credential/rejected', message: 'SECRET' } }), 'addRejected');
  assert.equal(mapAddError({ ok: false, error: { code: 'slot_taken', message: 'SECRET' } }), 'addSlotTaken');
  assert.equal(mapAddError({ ok: false, error: { code: 'slot_unavailable', message: 'SECRET' } }), 'addSlotTaken');
  assert.equal(mapAddError({}), 'addFailed');
  assert.equal(mapAddError(null), 'addFailed');

  assert.equal(mapDeleteError({ ok: false, error: { code: 'active_key', message: 'SECRET' } }), 'deleteActive');
  assert.equal(mapDeleteError({ ok: false, error: { code: 'not_configured', message: 'SECRET' } }), 'deleteNotConfigured');
  assert.equal(mapDeleteError({ ok: false, error: { code: 'slot_unavailable', message: 'SECRET' } }), 'deleteUnavailable');
  assert.equal(mapDeleteError({ ok: false, error: { code: 'credential_rejected', message: 'SECRET' } }), 'deleteRejected');
  assert.equal(mapDeleteError({ ok: false, error: { code: 'credential_error', message: 'SECRET' } }), 'deleteFailed');
  assert.equal(mapDeleteError({}), 'deleteFailed');
  assert.equal(mapDeleteError(null), 'deleteFailed');
});

test('adds a key into the first free writable slot without touching settings or active state', async () => {
  const secret = 'sk-test-transient-add-success';
  const credentials = createCredentials({
    initial: configuredBase({
      [REFS[3]]: { configured: false, writable: false },
      [REFS[4]]: { configured: false, writable: true },
      [REFS[5]]: { configured: false, writable: true },
    }),
  });
  const settings = createSettings({ writable: false });
  const responderCalls = [];
  const keyApi = createKeyApi();
  const { controller, calls } = await openLoaded({
    settings,
    credentials,
    keyApi,
    responder: async (url) => {
      responderCalls.push(url);
      const refs = fullRefs();
      if (String(url).includes('refresh=1')) refs[REFS[4]] = okEntry(1, 1, 1);
      return okResponse(refs);
    },
  });
  assert.equal(controller.getSnapshot().settings.writable, false);
  controller.openAdd();
  assert.equal(controller.getSnapshot().addOpen, true);

  const consoleCalls = [];
  const originals = { log: console.log, warn: console.warn, error: console.error };
  for (const name of Object.keys(originals)) {
    console[name] = (...args) => consoleCalls.push(args.map(String).join(' '));
  }
  try {
    await controller.addKey(`  ${secret}  `);
  } finally {
    console.log = originals.log;
    console.warn = originals.warn;
    console.error = originals.error;
  }

  const state = controller.getSnapshot();
  assert.deepEqual(credentials.calls.describe, [REFS]);
  assert.equal(keyApi.calls.set.length, 1);
  assert.equal(keyApi.calls.set[0].ref, REFS[4], 'configured and non-writable slots must be skipped');
  assert.equal(keyApi.calls.set[0].value, secret);
  assert.equal(state.addedRef, REFS[4]);
  assert.equal(state.addError, null);
  assert.equal(state.addOpen, false);
  assert.equal(state.adding, false);
  assert.equal(state.settings.activeRef, REFS[0]);
  assert.equal(settings.config.activeRef, REFS[0]);
  assert.equal(state.settings.writable, false);
  assert.equal(settings.calls.mutate.length, 0, 'adding a key must never mutate settings');
  assert.equal(settings.calls.describe, 1, 'adding a key must not re-read switch settings');
  assert.deepEqual(responderCalls, ['/opencode-go-usage', '/opencode-go-usage?refresh=1']);
  assert.equal(state.refs[REFS[4]].configured, true, 'a forced quota refresh follows the add');

  assert.equal(JSON.stringify(state).includes(secret), false, 'the raw key must not enter controller state');
  const rendered = renderControl({
    state,
    actions: createActions(),
    t: (key, params) => translate(key, params, 'en'),
    wide: false,
  });
  const renderedText = textOf(rendered);
  assert.match(renderedText, /Key added to OPENCODE_GO_API_KEY_5\./);
  assert.equal(renderedText.includes(secret), false);
  assert.equal(consoleCalls.join('\n').includes(secret), false);

  controller.dispose();
  assert.ok(calls.length >= 2);
});

test('add key refuses to overwrite any slot when all six are configured', async () => {
  const allConfigured = {};
  for (const ref of REFS) allConfigured[ref] = { configured: true, writable: true };
  const credentials = createCredentials({ initial: allConfigured });
  const { controller, settings, calls, keyApi } = await openLoaded({ credentials });
  const before = calls.length;

  await controller.addKey('sk-test-all-slots-full');
  const state = controller.getSnapshot();
  assert.equal(state.addError, 'addNoSlot');
  assert.equal(state.addedRef, null);
  assert.equal(state.addOpen, false);
  assert.equal(state.adding, false);
  assert.equal(keyApi.calls.set.length, 0);
  assert.equal(calls.length, before, 'all-occupied must not force a quota refresh');
  assert.equal(settings.calls.mutate.length, 0);
  assert.equal(state.settings.activeRef, REFS[0]);

  const tree = renderControl({
    state,
    actions: createActions(),
    t: (key, params) => translate(key, params, 'en'),
    wide: false,
  });
  assert.match(textOf(tree), /All six key slots are configured\./);
  assert.equal(JSON.stringify(state).includes('sk-test-all-slots-full'), false);
  controller.dispose();
});

test('add key maps unavailable and rejected writes to fixed safe messages', async () => {
  const unavailableCredentials = {
    calls: { describe: 0, set: 0 },
    async describe(refs) {
      this.calls.describe += 1;
      assert.deepEqual(refs, REFS);
      return { ok: false, error: { code: 'gateway/unavailable', message: 'SECRET-DESCRIBE-MESSAGE' } };
    },
    async set() {
      this.calls.set += 1;
      return { ok: true };
    },
  };
  const unavailable = await openLoaded({ credentials: unavailableCredentials });
  const beforeUnavailable = unavailable.calls.length;
  await unavailable.controller.addKey('sk-test-unavailable');
  let state = unavailable.controller.getSnapshot();
  assert.equal(state.addError, 'addUnavailable');
  assert.equal(state.addedRef, null);
  assert.equal(unavailableCredentials.calls.set, 0);
  assert.equal(unavailable.calls.length, beforeUnavailable);
  assert.equal(unavailable.settings.calls.mutate.length, 0);
  assert.equal(JSON.stringify(state).includes('SECRET-DESCRIBE-MESSAGE'), false);
  unavailable.controller.dispose();

  const cases = [
    {
      key: 'addRejected',
      onSet: () => ({ ok: false, error: { code: 'credential/rejected', message: 'SECRET-REJECTED-MESSAGE' } }),
    },
    {
      key: 'addUnavailable',
      onSet: () => ({ ok: false, error: { code: 'gateway/unavailable', message: 'SECRET-UNAVAILABLE-MESSAGE' } }),
    },
    {
      key: 'addSlotTaken',
      onSet: () => ({ ok: false, error: { code: 'slot_taken', message: 'SECRET-SLOT-MESSAGE' } }),
    },
    {
      key: 'addFailed',
      onSet: () => {
        throw new Error('SECRET-THROWN-MESSAGE');
      },
    },
  ];
  for (const fixture of cases) {
    const credentials = createCredentials({ initial: configuredBase() });
    const keyApi = createKeyApi({ onSet: fixture.onSet });
    const opened = await openLoaded({ credentials, keyApi });
    const before = opened.calls.length;
    await opened.controller.addKey('sk-test-rejected-input');
    state = opened.controller.getSnapshot();
    assert.equal(state.addError, fixture.key);
    assert.equal(state.addedRef, null);
    assert.equal(state.addOpen, false);
    assert.equal(state.adding, false);
    assert.equal(keyApi.calls.set.length, 1);
    assert.equal(opened.calls.length, before, 'a failed write must not force a quota refresh');
    assert.equal(opened.settings.calls.mutate.length, 0);
    const rendered = renderControl({
      state,
      actions: createActions(),
      t: (key, params) => translate(key, params, 'en'),
      wide: false,
    });
    const serialized = JSON.stringify(state) + textOf(rendered);
    assert.equal(serialized.includes('SECRET'), false);
    assert.equal(serialized.includes('sk-test-rejected-input'), false);
    opened.controller.dispose();
  }
});

test('adds multiple keys in one submit into successive free slots and refreshes quotas once', async () => {
  const credentials = createCredentials({
    initial: configuredBase({
      [REFS[3]]: { configured: false, writable: true },
      [REFS[4]]: { configured: false, writable: true },
      [REFS[5]]: { configured: false, writable: false },
    }),
  });
  const keyApi = createKeyApi();
  const responderCalls = [];
  const { controller, settings } = await openLoaded({
    credentials,
    keyApi,
    responder: async (url) => {
      responderCalls.push(url);
      const refs = fullRefs();
      refs[REFS[3]] = okEntry(1, 2, 3);
      refs[REFS[4]] = okEntry(4, 5, 6);
      return okResponse(refs);
    },
  });
  assert.equal(parseKeyValues(' a \n b , c ').join('|'), 'a|b|c');
  assert.deepEqual(parseKeyValues('  '), []);

  controller.openAdd();
  await controller.addKey('  sk-test-multi-a \n sk-test-multi-b ');
  const state = controller.getSnapshot();
  assert.deepEqual(credentials.calls.describe, [REFS]);
  assert.deepEqual(keyApi.calls.set, [
    { ref: REFS[3], value: 'sk-test-multi-a' },
    { ref: REFS[4], value: 'sk-test-multi-b' },
  ]);
  assert.deepEqual(state.addedRefs, [REFS[3], REFS[4]]);
  assert.equal(state.addedRef, REFS[3]);
  assert.equal(state.addError, null);
  assert.equal(state.addOpen, false);
  assert.equal(state.adding, false);
  assert.equal(state.settings.activeRef, REFS[0]);
  assert.equal(settings.calls.mutate.length, 0);
  assert.deepEqual(responderCalls, ['/opencode-go-usage', '/opencode-go-usage?refresh=1']);
  const rendered = renderControl({
    state,
    actions: createActions(),
    t: (key, params) => translate(key, params, 'en'),
    wide: false,
  });
  assert.match(textOf(rendered), /Keys added: OPENCODE_GO_API_KEY_4, OPENCODE_GO_API_KEY_5\./);
  assert.equal(JSON.stringify(state).includes('sk-test-multi-a'), false);
  controller.dispose();
});

test('multi-key add refuses when there are not enough free slots or too many values', async () => {
  const credentials = createCredentials({
    initial: configuredBase({
      [REFS[3]]: { configured: false, writable: true },
      [REFS[4]]: { configured: true, writable: true },
      [REFS[5]]: { configured: false, writable: false },
    }),
  });
  const keyApi = createKeyApi();
  const { controller, calls } = await openLoaded({ credentials, keyApi });
  const before = calls.length;
  await controller.addKey('sk-test-too-1\nsk-test-too-2');
  let state = controller.getSnapshot();
  assert.equal(state.addError, 'addNotEnoughSlots');
  assert.deepEqual(state.addedRefs, []);
  assert.equal(state.addedRef, null);
  assert.equal(keyApi.calls.set.length, 0);
  assert.equal(calls.length, before);

  const beforeTooMany = calls.length;
  await controller.addKey(Array.from({ length: 7 }, (_, index) => `sk-test-many-${index}`).join('\n'));
  state = controller.getSnapshot();
  assert.equal(state.addError, 'addTooMany');
  assert.equal(keyApi.calls.set.length, 0);
  assert.equal(calls.length, beforeTooMany);
  assert.equal(JSON.stringify(state).includes('sk-test-too-1'), false);
  controller.dispose();
});

test('multi-key add stops at a failed write and reports the refs that were added', async () => {
  const credentials = createCredentials({
    initial: configuredBase({
      [REFS[3]]: { configured: false, writable: true },
      [REFS[4]]: { configured: false, writable: true },
      [REFS[5]]: { configured: false, writable: true },
    }),
  });
  const keyApi = createKeyApi({
    onSet: (ref) => ref === REFS[4]
      ? { ok: false, error: { code: 'credential/rejected', message: 'SECRET-REJECTED' } }
      : { ok: true },
  });
  const { controller, settings } = await openLoaded({ credentials, keyApi });
  await controller.addKey('sk-test-partial-a\nsk-test-partial-b\nsk-test-partial-c');
  const state = controller.getSnapshot();
  assert.deepEqual(keyApi.calls.set.map((call) => call.ref), [REFS[3], REFS[4]]);
  assert.deepEqual(state.addedRefs, [REFS[3]]);
  assert.equal(state.addedRef, REFS[3]);
  assert.equal(state.addError, 'addRejected');
  assert.equal(state.addOpen, false);
  assert.equal(settings.calls.mutate.length, 0);
  const rendered = textOf(renderControl({
    state,
    actions: createActions(),
    t: (key, params) => translate(key, params, 'en'),
    wide: false,
  }));
  assert.match(rendered, /Key added to OPENCODE_GO_API_KEY_4\./);
  assert.match(rendered, /The credentials service rejected the key\./);
  assert.equal(JSON.stringify(state).includes('SECRET-REJECTED'), false);
  assert.equal(JSON.stringify(state).includes('sk-test-partial-a'), false);
  controller.dispose();
});

test('deletes a non-active key, clears its label, and refreshes quotas without touching settings', async () => {
  const keyApi = createKeyApi();
  const labels = createLabelSpy({ [REFS[0]]: 'Main', [REFS[1]]: 'Backup' });
  const { controller, settings } = await openLoaded({
    keyApi,
    labels,
    responder: async (url) => {
      const refs = fullRefs();
      if (String(url).includes('refresh=1')) refs[REFS[1]] = { configured: false };
      return okResponse(refs);
    },
  });
  controller.beginDelete(REFS[1]);
  let state = controller.getSnapshot();
  assert.equal(state.confirmDeleteRef, REFS[1]);
  assert.equal(state.deleteError, null);
  controller.cancelDelete();
  assert.equal(controller.getSnapshot().confirmDeleteRef, null);

  controller.beginDelete(REFS[1]);
  await controller.confirmDelete(REFS[1]);
  await settle();
  state = controller.getSnapshot();
  assert.deepEqual(keyApi.calls.remove, [REFS[1]]);
  assert.equal(state.deletedRef, REFS[1]);
  assert.equal(state.deleteError, null);
  assert.equal(state.confirmDeleteRef, null);
  assert.equal(state.deletingRef, null);
  assert.equal(state.refs[REFS[1]].configured, false);
  assert.equal(state.labels[REFS[1]], undefined);
  assert.equal(state.labels[REFS[0]], 'Main');
  assert.deepEqual(labels.saves, [{ [REFS[0]]: 'Main' }]);
  assert.equal(settings.calls.mutate.length, 0);
  assert.equal(state.settings.activeRef, REFS[0]);
  const rendered = textOf(renderControl({
    state,
    actions: createActions(),
    t: (key, params) => translate(key, params, 'en'),
    wide: false,
  }));
  assert.match(rendered, /Key deleted from OPENCODE_GO_API_KEY_2\./);
  assert.match(rendered, /Not configured/);
  controller.dispose();
});

test('delete refuses the active key locally and maps failed deletions to safe messages', async () => {
  const keyApi = createKeyApi();
  const active = await openLoaded({ settings: createSettings({ activeRef: REFS[0] }), keyApi });
  active.controller.beginDelete(REFS[0]);
  let state = active.controller.getSnapshot();
  assert.equal(state.confirmDeleteRef, null);
  assert.deepEqual(state.deleteError, { ref: REFS[0], key: 'deleteActive' });
  assert.equal(keyApi.calls.remove.length, 0);
  let rendered = renderControl({
    state,
    actions: createActions(),
    t: (key, params) => translate(key, params, 'en'),
    wide: false,
  });
  assert.match(textOf(rendered), /The active key cannot be deleted\. Switch to another key first\./);
  active.controller.dispose();

  const fixtures = [
    { key: 'deleteActive', onRemove: () => ({ ok: false, error: { code: 'active_key', message: 'SECRET' } }) },
    { key: 'deleteNotConfigured', onRemove: () => ({ ok: false, error: { code: 'not_configured', message: 'SECRET' } }) },
    { key: 'deleteUnavailable', onRemove: () => ({ ok: false, error: { code: 'slot_unavailable', message: 'SECRET' } }) },
    { key: 'deleteRejected', onRemove: () => ({ ok: false, error: { code: 'credential_rejected', message: 'SECRET' } }) },
    { key: 'deleteFailed', onRemove: () => ({ ok: false, error: { code: 'credential_error', message: 'SECRET' } }) },
    { key: 'deleteFailed', onRemove: () => { throw new Error('SECRET-THROWN'); } },
  ];
  for (const fixture of fixtures) {
    const keyApiForTest = createKeyApi({ onRemove: fixture.onRemove });
    const opened = await openLoaded({ settings: createSettings({ activeRef: REFS[0] }), keyApi: keyApiForTest });
    const before = opened.calls.length;
    opened.controller.beginDelete(REFS[1]);
    await opened.controller.confirmDelete(REFS[1]);
    state = opened.controller.getSnapshot();
    assert.deepEqual(state.deleteError, { ref: REFS[1], key: fixture.key });
    assert.equal(state.deletedRef, null);
    assert.equal(state.deletingRef, null);
    assert.equal(state.confirmDeleteRef, null);
    assert.deepEqual(keyApiForTest.calls.remove, [REFS[1]]);
    assert.equal(opened.calls.length, before, 'a failed delete must not refresh quotas');
    assert.equal(opened.settings.calls.mutate.length, 0);
    const serialized = JSON.stringify(state) + textOf(renderControl({
      state,
      actions: createActions(),
      t: (key, params) => translate(key, params, 'en'),
      wide: false,
    }));
    assert.equal(serialized.includes('SECRET'), false);
    opened.controller.dispose();
  }

  const unconfigured = await openLoaded({ settings: createSettings({ activeRef: REFS[0] }) });
  unconfigured.controller.beginDelete(REFS[3]);
  await unconfigured.controller.confirmDelete(REFS[3]);
  state = unconfigured.controller.getSnapshot();
  assert.deepEqual(state.deleteError, { ref: REFS[3], key: 'deleteNotConfigured' });
  assert.equal(unconfigured.keyApi.calls.remove.length, 0);
  unconfigured.controller.dispose();
});

test('renderControl shows delete controls only for configured keys and asks for confirmation', async () => {
  const { controller } = await openLoaded({ settings: createSettings({ activeRef: REFS[0] }) });
  const state = controller.getSnapshot();
  const calls = [];
  const actions = createActions(calls);
  const t = (key, params) => translate(key, params, 'en');
  const tree = renderControl({ state, actions, t, wide: false });
  const deleteButtons = findAll(tree, (node) => node.type === 'button' && textOf(node) === 'Delete');
  assert.equal(deleteButtons.length, 3);
  const activeDelete = deleteButtons.find((node) => node.props?.['aria-label'] === 'The active key cannot be deleted. Switch to another key first.');
  assert.ok(activeDelete);
  assert.equal(activeDelete.props.disabled, true);
  const backupDelete = deleteButtons.find((node) => node.props?.['aria-label'] === 'Delete OPENCODE_GO_API_KEY_2');
  assert.ok(backupDelete);
  assert.equal(backupDelete.props.disabled, false);
  backupDelete.props.onClick();
  assert.deepEqual(calls.pop(), ['beginDelete', REFS[1]]);

  const confirmingState = { ...state, confirmDeleteRef: REFS[1] };
  const confirmTree = renderControl({ state: confirmingState, actions, t, wide: false });
  const confirmGroup = findAll(confirmTree, (node) => node.props?.className === 'ogs-confirm')[0];
  assert.ok(confirmGroup);
  const confirmButtons = findAll(confirmGroup, (node) => node.type === 'button');
  assert.deepEqual(confirmButtons.map((button) => textOf(button)), ['Confirm delete', 'Cancel']);
  confirmButtons[0].props.onClick();
  assert.deepEqual(calls.pop(), ['confirmDelete', REFS[1]]);
  confirmButtons[1].props.onClick();
  assert.deepEqual(calls.pop(), ['cancelDelete']);

  const deletingState = { ...state, confirmDeleteRef: REFS[1], deletingRef: REFS[1] };
  const deletingTree = renderControl({ state: deletingState, actions, t, wide: false });
  const deletingConfirm = findAll(deletingTree, (node) => node.props?.className === 'ogs-confirm')[0];
  const deletingButtons = findAll(deletingConfirm, (node) => node.type === 'button');
  assert.equal(deletingButtons.every((button) => button.props.disabled === true), true);
  assert.equal(deletingButtons.some((button) => textOf(button) === 'Deleting…'), true);
  assert.ok(findAll(deletingTree, (node) => node.type === 'button' && textOf(node) === 'Deleting…').length >= 1);

  const unconfiguredState = {
    ...state,
    refs: { ...state.refs, [REFS[1]]: { configured: false, ok: false, errorKey: null, usage: null, fetchedAt: null } },
  };
  const unconfiguredTree = renderControl({ state: unconfiguredState, actions, t, wide: false });
  assert.equal(
    findAll(unconfiguredTree, (node) => node.type === 'button' && node.props?.['aria-label'] === 'Delete OPENCODE_GO_API_KEY_2').length,
    0,
  );
  assert.match(textOf(unconfiguredTree), /Not configured/);
  controller.dispose();
});

test('renderControl keeps the add form uncontrolled, clears it synchronously, and disables Add when full', async () => {
  const { controller } = await openLoaded({
    settings: createSettings({ writable: false }),
  });
  controller.openAdd();
  const state = controller.getSnapshot();
  const calls = [];
  const actions = createActions(calls);
  const addInputRef = { current: { value: 'sk-test-render-input' } };
  const tree = renderControl({
    state,
    actions,
    t: (key, params) => translate(key, params, 'en'),
    wide: false,
    addInputRef,
  });
  const form = findAll(tree, (node) => node.type === 'form' && node.props?.className === 'ogs-add-form')[0];
  assert.ok(form);
  const secretInput = findAll(form, (node) => node.type === 'textarea')[0];
  assert.ok(secretInput);
  assert.equal(secretInput.props.autoComplete, 'off');
  assert.equal(secretInput.props.autoFocus, true);
  assert.equal(secretInput.props.name, 'ogsKey');
  assert.equal(secretInput.props.ref, addInputRef);
  assert.match(secretInput.props.className, /ogs-secret/);
  const formLabel = findAll(form, (node) => node.type === 'label')[0];
  assert.equal(formLabel.props.htmlFor, 'ogs-add-key');

  form.props.onSubmit({ preventDefault() {} });
  assert.equal(addInputRef.current.value, '');
  assert.deepEqual(calls.pop(), ['submitAdd', 'sk-test-render-input']);
  assert.equal(findAll(tree, (node) => node.type === 'textarea' && node.props?.id === 'ogs-add-key').length, 1);

  const submitCalls = [];
  const cancelCalls = [];
  const formActions = {
    ...createActions(),
    submitAdd: (value) => submitCalls.push(value),
    cancelAdd: () => cancelCalls.push(true),
  };
  addInputRef.current = { value: 'sk-test-clear-on-cancel' };
  const formTree = renderControl({
    state,
    actions: formActions,
    t: (key, params) => translate(key, params, 'en'),
    wide: false,
    addInputRef,
  });
  const liveForm = findAll(formTree, (node) => node.type === 'form' && node.props?.className === 'ogs-add-form')[0];
  liveForm.props.onSubmit({ preventDefault() {} });
  assert.deepEqual(submitCalls, ['sk-test-clear-on-cancel']);
  assert.equal(addInputRef.current.value, '');
  const cancelButton = findAll(liveForm, (node) => node.type === 'button')
    .find((node) => textOf(node) === 'Cancel');
  assert.ok(cancelButton);
  addInputRef.current.value = 'sk-test-clear-on-cancel';
  cancelButton.props.onClick();
  assert.equal(addInputRef.current.value, '');
  assert.deepEqual(cancelCalls, [true]);

  const allRefs = {};
  for (const ref of REFS) allRefs[ref] = okEntry(1, 1, 1);
  const fullState = { ...state, addOpen: false, refs: normalizeRefs(allRefs) };
  assert.equal(allSlotsConfigured(fullState), true);
  const fullTree = renderControl({
    state: fullState,
    actions: createActions(),
    t: (key, params) => translate(key, params, 'en'),
    wide: false,
  });
  const fullAdd = findAll(fullTree, (node) => node.type === 'button' && textOf(node) === 'Add key')[0];
  assert.ok(fullAdd);
  assert.equal(fullAdd.props.disabled, true);

  const readOnlyTree = renderControl({
    state: { ...state, addOpen: false },
    actions: createActions(),
    t: (key, params) => translate(key, params, 'en'),
    wide: false,
  });
  const readOnlyAdd = findAll(readOnlyTree, (node) => node.type === 'button' && textOf(node) === 'Add key')[0];
  assert.ok(readOnlyAdd);
  assert.equal(readOnlyAdd.props.disabled, false, 'read-only settings must not disable Add');
  controller.dispose();
});

test('extra key rows render only when configured, plus the active extra ref', async () => {
  const { controller } = await openLoaded({
    settings: createSettings({ activeRef: REFS[5] }),
    responder: async () => {
      const refs = fullRefs();
      refs[REFS[3]] = okEntry(10, 20, 30);
      refs[REFS[5]] = { configured: false };
      return okResponse(refs);
    },
  });
  const state = controller.getSnapshot();
  const tree = renderControl({
    state,
    actions: createActions(),
    t: (key, params) => translate(key, params, 'en'),
    wide: false,
  });
  const rows = findAll(tree, (node) => node.props?.role === 'listitem');
  const rowRefs = rows.map((row) => textOf(findAll(row, (node) => String(node.props?.className).startsWith('ogs-ref'))[0]));
  assert.deepEqual(rowRefs, [REFS[0], REFS[1], REFS[2], REFS[3], REFS[5]]);
  assert.equal(rowVisible(REFS[4], state), false);
  assert.equal(rowVisible(REFS[3], state), true);
  assert.equal(rowVisible(REFS[5], state), true);
  const activeExtra = rows.find((row) => textOf(row).includes(REFS[5]));
  assert.match(activeExtra.props.className, /ogs-row-active/);
  controller.dispose();
});

test('rename labels are non-secret, persist across reloads, and reset to the ref', async () => {
  const storage = createFakeStorage();
  const settings = createSettings();
  const credentials = createCredentials({ initial: configuredBase() });
  const controller = createController({
    settings,
    credentials,
    labels: createLabelStore(storage),
    timers: createTimers(),
    visibility: createVisibility(true),
    startCollapsed: false,
    clock: () => FIXED_NOW,
  });
  controller.open();
  await settle();
  const describeBefore = settings.calls.describe;

  controller.saveLabel(REFS[1], '  <b>Work</b>  ');
  let state = controller.getSnapshot();
  assert.equal(state.labels[REFS[1]], '<b>Work</b>');
  assert.equal(state.labels[REFS[0]], undefined);
  assert.equal(state.settings.activeRef, REFS[0]);
  assert.equal(settings.config.activeRef, REFS[0]);
  assert.equal(settings.calls.describe, describeBefore);
  assert.equal(settings.calls.mutate.length, 0);
  assert.equal(credentials.calls.describe.length, 0);
  assert.equal(credentials.calls.set.length, 0);

  const persisted = storage.getItem(LABEL_STORAGE_KEY);
  assert.equal(typeof persisted, 'string');
  assert.equal(persisted.includes('<b>Work</b>'), true);
  assert.equal(persisted.includes('sk-test'), false);
  assert.deepEqual(JSON.parse(persisted), { [REFS[1]]: '<b>Work</b>' });

  const tree = renderControl({
    state,
    actions: createActions(),
    t: (key, params) => translate(key, params, 'en'),
    wide: false,
  });
  const rows = findAll(tree, (node) => node.props?.role === 'listitem');
  const workRow = rows.find((row) => textOf(row).includes(REFS[1]));
  assert.match(textOf(workRow), /<b>Work<\/b>/);
  assert.equal(textOf(workRow).includes(REFS[1]), true);
  assert.equal(findAll(tree, (node) => node.type === 'b').length, 0, 'labels render as text, not HTML');
  assert.equal(findAll(tree, (node) => node.props?.dangerouslySetInnerHTML !== undefined).length, 0);

  controller.dispose();
  const reloaded = createController({
    settings,
    credentials,
    labels: createLabelStore(storage),
    timers: createTimers(),
    visibility: createVisibility(true),
    startCollapsed: false,
    clock: () => FIXED_NOW,
  });
  reloaded.open();
  await settle();
  assert.equal(reloaded.getSnapshot().labels[REFS[1]], '<b>Work</b>');
  reloaded.resetLabel(REFS[1]);
  assert.equal(reloaded.getSnapshot().labels[REFS[1]], undefined);
  assert.deepEqual(JSON.parse(storage.getItem(LABEL_STORAGE_KEY)), {});
  reloaded.dispose();

  const brokenStorage = {
    getItem() {
      throw new Error('storage unavailable');
    },
    setItem() {
      throw new Error('storage unavailable');
    },
  };
  const fallback = createLabelStore(brokenStorage);
  fallback.save({ [REFS[2]]: 'Fallback label' });
  assert.deepEqual(fallback.load(), { [REFS[2]]: 'Fallback label' });
});

test('renderControl exposes rename actions and cancels inline editing on Escape', async () => {
  const { controller } = await openLoaded({ labels: createLabelSpy({ [REFS[0]]: 'Mine' }) });
  const state = controller.getSnapshot();
  const calls = [];
  const actions = createActions(calls);
  const t = (key, params) => translate(key, params, 'en');

  const tree = renderControl({ state, actions, t, wide: false });
  const renameButton = findAll(tree, (node) => node.type === 'button' && node.props?.['aria-label'] === `Rename ${REFS[0]}`)[0];
  assert.ok(renameButton);
  renameButton.props.onClick();
  assert.deepEqual(calls.pop(), ['beginRename', REFS[0]]);
  const rowReset = findAll(tree, (node) => node.type === 'button' && node.props?.['aria-label'] === `Reset display name for ${REFS[0]}`)[0];
  assert.ok(rowReset);
  rowReset.props.onClick();
  assert.deepEqual(calls.pop(), ['resetLabel', REFS[0]]);

  const editingState = { ...state, labels: { [REFS[0]]: 'Mine' }, renamingRef: REFS[0] };
  const editTree = renderControl({ state: editingState, actions, t, wide: false });
  const input = findAll(editTree, (node) => node.type === 'input' && node.props?.name === 'ogsLabel')[0];
  assert.ok(input);
  assert.equal(input.props.defaultValue, 'Mine');
  assert.equal(input.props.autoFocus, true);
  assert.equal(input.props.maxLength, 32);
  let prevented = false;
  let stopped = false;
  input.props.onKeyDown({
    key: 'Escape',
    preventDefault() {
      prevented = true;
    },
    stopPropagation() {
      stopped = true;
    },
  });
  assert.equal(prevented, true);
  assert.equal(stopped, true);
  assert.deepEqual(calls.pop(), ['cancelRename']);

  const form = findAll(editTree, (node) => node.type === 'form' && node.props?.className === 'ogs-rename-form')[0];
  form.props.onSubmit({
    preventDefault() {},
    currentTarget: { elements: { ogsLabel: { value: '  New name  ' } } },
  });
  assert.deepEqual(calls.pop(), ['saveLabel', REFS[0], '  New name  ']);
  controller.dispose();
});

test('a failing key stays in its own row and never blocks switching or corrupts settings', async () => {
  const settings = createSettings();
  const { controller } = await openLoaded({
    settings,
    responder: async () => {
      const refs = fullRefs();
      refs[REFS[0]] = okEntry(1, 2, 3);
      refs[REFS[1]] = {
        configured: true,
        ok: false,
        status: 401,
        errorCode: 'invalid_key',
        error: 'Invalid API key',
        fetchedAt: '2026-12-19T08:00:00.000Z',
      };
      refs[REFS[2]] = okEntry(4, 5, 6);
      return okResponse(refs);
    },
  });
  let state = controller.getSnapshot();
  assert.equal(state.errorKey, null, 'a per-key quota error must not become a panel-wide error');
  assert.equal(state.settings.status, 'ready');
  assert.equal(state.settings.errorKey, null);
  assert.equal(state.refs[REFS[1]].errorKey, 'invalidKey');

  const calls = [];
  const actions = createActions(calls);
  const t = (key, params) => translate(key, params, 'en');
  const tree = renderControl({ state, actions, t, wide: false });
  const switches = findAll(
    tree,
    (node) => node.type === 'button' && String(node.props?.className).includes('ogs-switch'),
  );
  const failedKeySwitch = switches.find((node) => node.props['aria-label'] === `Use ${REFS[1]}`);
  assert.ok(failedKeySwitch);
  assert.equal(failedKeySwitch.props.disabled, false, 'a quota failure must not disable switching that key');
  const text = textOf(tree);
  assert.match(text, /Invalid key/);
  assert.doesNotMatch(text, /Could not load quotas/);

  await controller.choose(REFS[1]);
  await settle();
  state = controller.getSnapshot();
  assert.equal(state.settings.activeRef, REFS[1]);
  assert.equal(state.settings.errorKey, null);
  assert.equal(state.notice, 'switched');
  assert.equal(settings.calls.mutate.length, 1);
  controller.dispose();
});

test('opening loads settings and quotas and polls only while open and visible', async () => {
  const payloads = [
    fullRefs(),
    { ...fullRefs(), [REFS[0]]: okEntry(1, 5, 55) },
    { ...fullRefs(), [REFS[0]]: okEntry(1, 9, 60) },
    fullRefs(),
  ];
  let nextPayload = 0;
  const settings = createSettings();
  const { controller, timers, visibility, calls } = await openLoaded({
    settings,
    responder: async () => {
      const refs = payloads[Math.min(nextPayload, payloads.length - 1)];
      nextPayload += 1;
      return okResponse(refs);
    },
  });

  assert.equal(settings.calls.describe, 1);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, '/opencode-go-usage');
  assert.equal(calls[0].init.method, 'GET');
  assert.equal(calls[0].init.credentials, 'same-origin');
  assert.equal(calls[0].init.cache, 'no-store');
  assert.equal(calls[0].init.headers.Accept, 'application/json');
  assert.equal('Authorization' in calls[0].init.headers, false);
  assert.equal(timers.active.size, 1);
  assert.equal([...timers.active.values()][0].ms, 60000);
  assert.equal(visibility.listenerCount(), 1);

  let state = controller.getSnapshot();
  assert.equal(state.open, true);
  assert.equal(state.loading, false);
  assert.equal(state.refreshing, false);
  assert.equal(state.errorKey, null);
  assert.equal(state.lastUpdatedAt, FIXED_NOW);
  assert.equal(state.settings.status, 'ready');
  assert.equal(state.settings.activeRef, REFS[0]);
  assert.equal(state.refs[REFS[0]].usage.monthly.percent, 40);
  assert.equal(state.refs[REFS[1]].usage.monthly.percent, 31);

  const firstInterval = [...timers.active.values()][0];
  firstInterval.fn();
  await settle();
  assert.equal(calls.length, 2);
  assert.equal(calls[1].url, '/opencode-go-usage');
  assert.equal(controller.getSnapshot().refs[REFS[0]].usage.monthly.percent, 55);
  assert.equal(settings.calls.describe, 1, 'polling does not re-read the entire settings document');

  visibility.set(false);
  await settle();
  assert.equal(timers.active.size, 0);
  assert.equal(calls.length, 2);
  assert.equal(settings.calls.describe, 1);

  visibility.set(true);
  await settle();
  assert.equal(timers.active.size, 1);
  assert.equal(calls.length, 3);
  assert.equal(controller.getSnapshot().refs[REFS[0]].usage.weekly.percent, 9);
  assert.equal(settings.calls.describe, 2, 'becoming visible refreshes the active setting');

  const secondInterval = [...timers.active.values()][0];
  controller.close();
  await settle();
  assert.equal(controller.getSnapshot().open, false);
  assert.equal(timers.active.size, 0);
  assert.equal(visibility.listenerCount(), 0);
  secondInterval.fn();
  await settle();
  assert.equal(calls.length, 3);

  controller.open();
  await settle();
  assert.equal(controller.getSnapshot().open, true);
  assert.equal(timers.active.size, 1);
  assert.equal(visibility.listenerCount(), 1);
  assert.equal(calls.length, 4);
  assert.equal(settings.calls.describe, 3, 'reopening refreshes the active setting');

  const intervalBeforeDispose = [...timers.active.values()][0];
  controller.dispose();
  assert.equal(timers.active.size, 0);
  assert.equal(visibility.listenerCount(), 0);
  intervalBeforeDispose.fn();
  await settle();
  assert.equal(calls.length, 4);
});

test('closing the panel aborts the in-flight quota request and reopening starts a fresh one', async () => {
  const pending = [];
  const timers = createTimers();
  const visibility = createVisibility(true);
  const settings = createSettings();
  const controller = createController({
    fetchImpl: (url, init) => new Promise((resolve, reject) => {
      pending.push({ url, init, resolve, reject });
      if (init && init.signal) {
        init.signal.addEventListener('abort', () => reject(new Error('aborted')), { once: true });
      }
    }),
    settings,
    timers,
    visibility,
    clock: () => FIXED_NOW,
  });

  controller.open();
  await settle();
  assert.equal(pending.length, 1);
  controller.close();
  await settle();
  assert.equal(controller.getSnapshot().open, false);
  assert.equal(pending[0].init.signal.aborted, true);

  controller.open();
  await settle();
  assert.equal(pending.length, 2);
  pending[1].resolve(okResponse());
  await settle();
  const state = controller.getSnapshot();
  assert.equal(state.loading, false);
  assert.equal(state.errorKey, null);
  assert.equal(state.refs[REFS[0]].usage.monthly.percent, 40);
  controller.dispose();
});

test('renderControl exposes the active summary, overflow menus, toast, and empty guidance', async () => {
  const en = (key, params) => translate(key, params, 'en');
  const { controller } = await openLoaded();
  const state = controller.getSnapshot();
  const tree = renderControl({ state, actions: createActions(), t: en, wide: false });
  assert.equal(
    findAll(tree, (node) => node.props?.className === 'ogs-summary').length,
    0,
    'the expanded view shows the full list without the compact summary card',
  );
  assert.equal(
    findAll(tree, (node) => node.type === 'details' && node.props?.className === 'ogs-menu').length,
    3,
  );
  const pages = findAll(tree, (node) => node.props?.className === 'ogs-page');
  assert.equal(pages.length, 2, 'visible rows are grouped into pages of at most two');
  assert.equal(findAll(pages[0], (node) => node.props?.role === 'listitem').length, 2);
  assert.equal(findAll(pages[1], (node) => node.props?.role === 'listitem').length, 1);

  const collapsedState = { ...state, collapsed: true };
  const collapsedTree = renderControl({ state: collapsedState, actions: createActions(), t: en, wide: false });
  const summary = findAll(collapsedTree, (node) => node.props?.className === 'ogs-summary');
  assert.equal(summary.length, 1);
  assert.match(textOf(summary[0]), /Active: OPENCODE_GO_API_KEY/);
  assert.equal(
    findAll(collapsedTree, (node) => node.props?.className === 'ogs-summary-stat').length,
    3,
  );
  controller.dispose();

  const toastState = { ...state, notice: 'switched' };
  const toastTree = renderControl({ state: toastState, actions: createActions(), t: en, wide: false });
  assert.match(textOf(toastTree), /Active key updated\./);
  assert.equal(findAll(toastTree, (node) => node.props?.className === 'ogs-toast').length, 1);

  const emptyRefs = {};
  for (const ref of REFS) emptyRefs[ref] = { configured: false };
  const empty = await openLoaded({ responder: async () => okResponse(emptyRefs) });
  const emptyTree = renderControl({
    state: empty.controller.getSnapshot(),
    actions: createActions(),
    t: en,
    wide: false,
  });
  assert.match(textOf(emptyTree), /No keys configured yet/);
  empty.controller.dispose();

  const providerState = {
    ...state,
    settings: { status: 'error', writable: false, activeRef: null, errorKey: 'providerMissing' },
  };
  const providerTree = renderControl({ state: providerState, actions: createActions(), t: en, wide: false });
  assert.match(textOf(providerTree), /Add an opencode-go provider/);
  assert.equal(findAll(providerTree, (node) => node.props?.className === 'ogs-config').length, 1);
});

test('the panel opens collapsed with only the active summary and expands on demand', async () => {
  const en = (key, params) => translate(key, params, 'en');
  const { controller } = await openLoaded({ startCollapsed: true });
  let state = controller.getSnapshot();
  assert.equal(state.collapsed, true);
  const actions = { ...createActions(), toggleCollapsed: () => controller.toggleCollapsed() };
  let tree = renderControl({ state, actions, t: en, wide: false });
  assert.equal(findAll(tree, (node) => node.props?.className === 'ogs-list').length, 0);
  assert.equal(findAll(tree, (node) => node.props?.className === 'ogs-add').length, 0);
  assert.equal(findAll(tree, (node) => node.props?.className === 'ogs-summary').length, 1);
  assert.match(textOf(tree), /Active: OPENCODE_GO_API_KEY/);
  const toggle = findAll(
    tree,
    (node) => node.type === 'button' && String(node.props?.className).includes('ogs-collapse-btn'),
  )[0];
  assert.ok(toggle);
  assert.equal(toggle.props['aria-expanded'], false);
  assert.equal(toggle.props['aria-label'], 'Expand key list');
  toggle.props.onClick();
  state = controller.getSnapshot();
  assert.equal(state.collapsed, false);
  tree = renderControl({ state, actions, t: en, wide: false });
  assert.ok(findAll(tree, (node) => node.props?.className === 'ogs-list').length === 1);
  assert.equal(findAll(tree, (node) => node.props?.className === 'ogs-summary').length, 0);
  assert.ok(findAll(tree, (node) => node.props?.className === 'ogs-add').length === 1);
  const collapse = findAll(
    tree,
    (node) => node.type === 'button' && String(node.props?.className).includes('ogs-collapse-btn'),
  )[0];
  assert.equal(collapse.props['aria-expanded'], true);
  assert.equal(collapse.props['aria-label'], 'Collapse key list');
  collapse.props.onClick();
  assert.equal(controller.getSnapshot().collapsed, true);

  controller.toggleCollapsed();
  assert.equal(controller.getSnapshot().collapsed, false);
  controller.close();
  controller.open();
  await settle();
  assert.equal(controller.getSnapshot().collapsed, true, 'reopening returns to the collapsed default');
  controller.dispose();
});

test('clearStatus clears transient success feedback', async () => {
  const { controller } = await openLoaded();
  await controller.choose(REFS[1]);
  await settle();
  assert.equal(controller.getSnapshot().notice, 'switched');
  controller.clearStatus();
  assert.equal(controller.getSnapshot().notice, null);
  assert.deepEqual(controller.getSnapshot().addedRefs, []);
  assert.equal(controller.getSnapshot().addedRef, null);
  assert.equal(controller.getSnapshot().deletedRef, null);
  controller.dispose();
});

test('manual refresh coalesces into one queued forced request without overlap', async () => {
  const pending = [];
  const timers = createTimers();
  const visibility = createVisibility(true);
  const settings = createSettings();
  const controller = createController({
    fetchImpl: (url) => new Promise((resolve) => {
      pending.push({ url, resolve });
    }),
    settings,
    timers,
    visibility,
    clock: () => FIXED_NOW,
  });

  controller.open();
  await settle();
  assert.equal(pending.length, 1);
  assert.equal(pending[0].url, '/opencode-go-usage');

  const interval = [...timers.active.values()][0];
  interval.fn();
  await settle();
  assert.equal(pending.length, 1);

  controller.refresh();
  await settle();
  assert.equal(pending.length, 1);

  pending[0].resolve(okResponse());
  await settle();
  assert.equal(pending.length, 2);
  assert.equal(pending[1].url, '/opencode-go-usage?refresh=1');

  const refs = {
    ...fullRefs(),
    [REFS[0]]: okEntry(1, 5, 65),
  };
  pending[1].resolve(okResponse(refs));
  await settle();

  const state = controller.getSnapshot();
  assert.equal(state.loading, false);
  assert.equal(state.refreshing, false);
  assert.equal(state.errorKey, null);
  assert.equal(state.refs[REFS[0]].usage.monthly.percent, 65);
  assert.equal(pending.length, 2);
});

test('failed loads recover on refresh and a failed poll keeps existing quotas', async () => {
  let fail = true;
  let calls = 0;
  const timers = createTimers();
  const visibility = createVisibility(true);
  const settings = createSettings();
  const controller = createController({
    fetchImpl: async () => {
      calls += 1;
      if (fail) throw new Error('offline');
      return okResponse();
    },
    settings,
    timers,
    visibility,
    clock: () => FIXED_NOW,
  });

  controller.open();
  await settle();
  let state = controller.getSnapshot();
  assert.equal(state.refs, null);
  assert.equal(state.loading, false);
  assert.equal(state.errorKey, 'loadFailed');

  fail = false;
  await controller.refresh();
  await settle();
  state = controller.getSnapshot();
  assert.equal(state.errorKey, null);
  assert.equal(state.refs[REFS[0]].ok, true);

  fail = true;
  const interval = [...timers.active.values()][0];
  interval.fn();
  await settle();
  state = controller.getSnapshot();
  assert.equal(state.refs[REFS[0]].ok, true);
  assert.equal(state.errorKey, 'loadFailed');
  assert.equal(calls, 3);
});

test('normalization keeps only safe usage fields and maps errors and settings failures', () => {
  const raw = {
    [REFS[0]]: {
      configured: true,
      ok: true,
      status: 200,
      usage: {
        ...usage(10, 20, 30),
        rolling: { ...usage(10, 20, 30).rolling, debug: 'SECRET' },
        extra: 'SECRET',
      },
      fetchedAt: '2026-12-19T08:00:00.000Z',
      key: 'SECRET',
    },
    [REFS[1]]: {
      configured: true,
      ok: false,
      status: 401,
      errorCode: 'invalid_key',
      error: 'Invalid API key',
      fetchedAt: '2026-12-19T08:00:00.000Z',
      body: 'SECRET',
    },
    [REFS[2]]: { configured: false },
    UNKNOWN_REF: { configured: true, ok: true, usage: usage(0, 0, 0), apiKey: 'SECRET' },
  };
  const refs = normalizeRefs(raw);
  assert.deepEqual(Object.keys(refs), REFS);
  assert.deepEqual(Object.keys(refs[REFS[0]].usage), ['rolling', 'weekly', 'monthly']);
  assert.deepEqual(Object.keys(refs[REFS[0]].usage.rolling), ['status', 'percent', 'resetsAt']);
  assert.equal(refs[REFS[1]].errorKey, 'invalidKey');
  assert.equal(refs[REFS[2]].configured, false);
  assert.equal(JSON.stringify(refs).includes('SECRET'), false);

  assert.equal(normalizeEntry({ configured: true, ok: false, errorCode: 'access_denied' }).errorKey, 'noSubscription');
  assert.equal(normalizeEntry({ configured: true, ok: false, errorCode: 'credential_error' }).errorKey, 'credentialError');
  assert.equal(normalizeEntry({ configured: true, ok: false, errorCode: 'upstream_http' }).errorKey, 'upstreamError');
  assert.equal(normalizeEntry({ configured: true, ok: false, errorCode: 'unknown' }).errorKey, 'keyError');
  assert.equal(normalizeEntry({ configured: true, ok: false, errorCode: 'no_subscription' }).errorKey, 'keyError');
  assert.equal(normalizeEntry({ configured: true, ok: false, error: 'No Go subscription or access denied' }).errorKey, 'keyError');
  assert.equal(normalizeEntry({ configured: true, ok: true, usage: {} }).errorKey, 'upstreamError');
  const missing = normalizeRefs({});
  assert.equal(missing[REFS[0]].ok, false);
  assert.equal(missing[REFS[0]].errorKey, 'upstreamError');

  assert.equal(parseDescribe({ ok: false }).errorKey, 'settingsReadFailed');
  assert.deepEqual(
    parseDescribe(describeResponse(REFS[0], { writable: false, revision: 9 })),
    { ok: true, writable: false, activeRef: REFS[0], revision: 9 },
  );
  assert.equal(
    parseDescribe({ ok: true, value: { writable: true, namespaces: [] } }).errorKey,
    'namespaceMissing',
  );
  assert.equal(
    parseDescribe({
      ok: true,
      value: {
        writable: true,
        namespaces: [{ ns: 'llm-pi-ai', revision: 1, value: { providers: {} } }],
      },
    }).errorKey,
    'providerMissing',
  );
});

test('renderControl shows quotas, active selection, switch actions, and localized states', async () => {
  const { controller } = await openLoaded();
  const state = controller.getSnapshot();
  const actionCalls = [];
  const actions = {
    toggle: () => actionCalls.push(['toggle']),
    close: () => actionCalls.push(['close']),
    refresh: () => actionCalls.push(['refresh']),
    choose: (ref) => actionCalls.push(['choose', ref]),
  };
  const t = (key, params) => translate(key, params, 'en');
  const tree = renderControl({ state, actions, t, wide: false });
  const text = textOf(tree);

  assert.match(text, /OpenCode Go keys/);
  assert.match(text, /Active/);
  assert.match(text, /99% left/);
  assert.match(text, /50% left/);
  assert.match(text, /100% left/);
  assert.match(text, /5-hour rolling/);
  assert.match(text, /Weekly/);
  assert.match(text, /Monthly/);

  const quotaNodes = findAll(tree, (node) => node.props?.className === 'ogs-quota');
  const resetNodes = findAll(tree, (node) => node.props?.className === 'ogs-quota-reset');
  assert.equal(quotaNodes.length, 9);
  assert.equal(resetNodes.length, 9);
  for (const quota of quotaNodes) {
    assert.equal(findAll(quota, (node) => node.props?.className === 'ogs-quota-reset').length, 1);
    assert.match(textOf(quota), /Resets /);
  }
  assert.match(textOf(quotaNodes[0]), /^5-hour rolling.*99% left.*Resets /);

  const rings = findAll(tree, (node) => node.props?.className === 'ogs-ring');
  assert.equal(rings.length, 9);
  const firstRing = findAll(quotaNodes[0], (node) => node.props?.className === 'ogs-ring')[0];
  assert.equal(firstRing.props.role, 'img');
  assert.equal(firstRing.props['aria-label'], 'Remaining 99%, used 1%');
  const usedArc = findAll(firstRing, (node) => node.props?.className === 'ogs-ring-used')[0];
  const freeArc = findAll(firstRing, (node) => node.props?.className === 'ogs-ring-free')[0];
  assert.equal(usedArc.props.strokeDasharray, '1 99');
  assert.equal(freeArc.props.strokeDasharray, '99 1');
  assert.equal(freeArc.props.strokeDashoffset, -1);

  assert.equal(findAll(tree, (node) => node.props?.className === 'ogs-trigger-label').length, 0);

  const trigger = findAll(tree, (node) => node.props?.className === 'ogs-trigger')[0];
  assert.equal(trigger.props['aria-haspopup'], 'dialog');
  assert.equal(trigger.props['aria-expanded'], true);
  assert.equal(trigger.props['aria-controls'], 'ogs-panel');
  assert.equal(trigger.props['aria-label'], 'OpenCode Go key menu');
  trigger.props.onClick();
  assert.deepEqual(actionCalls.pop(), ['toggle']);

  const panel = findAll(tree, (node) => node.props?.className === 'ogs-panel')[0];
  assert.equal(panel.props.id, 'ogs-panel');
  assert.equal(panel.props.role, 'dialog');
  assert.equal(panel.props['aria-label'], 'OpenCode Go keys');
  assert.equal(panel.props.style, undefined);

  const placedTree = renderControl({
    state,
    actions,
    t,
    wide: false,
    panelPlacement: { left: 40, bottom: 80, width: 340 },
  });
  const placedPanel = findAll(placedTree, (node) => node.props?.className === 'ogs-panel')[0];
  assert.deepEqual(placedPanel.props.style, { left: '40px', bottom: '80px', width: '340px' });

  const rows = findAll(tree, (node) => node.props?.role === 'listitem');
  assert.equal(rows.length, 3);
  assert.match(rows[0].props.className, /ogs-row-active/);
  assert.match(textOf(rows[0]), /Active/);
  const switches = findAll(tree, (node) => node.type === 'button' && String(node.props?.className).includes('ogs-switch'));
  assert.equal(switches.length, 2, 'the active key renders a badge instead of a switch button');
  assert.equal(switches.every((node) => node.props.disabled === false), true);
  const secondSwitch = switches.find((node) => node.props['aria-label'] === `Use ${REFS[1]}`);
  assert.ok(secondSwitch);
  secondSwitch.props.onClick();
  assert.deepEqual(actionCalls.pop(), ['choose', REFS[1]]);

  const closeButton = findAll(tree, (node) => node.type === 'button' && node.props?.className === 'ogs-link-btn')[0];
  closeButton.props.onClick();
  assert.deepEqual(actionCalls.pop(), ['close']);
  const refreshButton = findAll(tree, (node) => node.type === 'button' && node.props?.className === 'ogs-icon-btn')[0];
  refreshButton.props.onClick();
  assert.deepEqual(actionCalls.pop(), ['refresh']);

  const wideTree = renderControl({ state, actions, t, wide: true });
  const label = findAll(wideTree, (node) => node.props?.className === 'ogs-trigger-label')[0];
  assert.equal(textOf(label), 'OpenCode Go');

  const zhTree = renderControl({
    state,
    actions,
    t: (key, params) => translate(key, params, 'zh'),
    wide: true,
  });
  const zhText = textOf(zhTree);
  assert.match(zhText, /剩余 99%/);
  assert.match(zhText, /当前/);
  assert.match(zhText, /5 小时滚动.*剩余 99%.*重置时间：/);
  assert.match(zhText, /切换到此 Key/);

  const errorState = {
    ...state,
    settings: { status: 'error', writable: false, activeRef: null, errorKey: 'settingsReadFailed' },
    errorKey: 'loadFailed',
    switchError: { key: 'settingsConflict' },
  };
  const errorText = textOf(renderControl({ state: errorState, actions, t, wide: false }));
  assert.match(errorText, /Could not read DSH settings/);
  assert.match(errorText, /Could not load quotas/);
  assert.match(errorText, /Settings changed elsewhere/);
  assert.equal(
    findAll(renderControl({ state: errorState, actions, t, wide: false }),
      (node) => node.type === 'button' && String(node.props?.className).includes('ogs-switch'))
      .every((node) => node.props.disabled === true),
    true,
  );

  const readOnlyState = {
    ...state,
    settings: { ...state.settings, writable: false },
    switchError: null,
  };
  const readOnlyTree = renderControl({ state: readOnlyState, actions, t, wide: false });
  assert.match(textOf(readOnlyTree), /DSH settings are read-only/);
  assert.equal(
    findAll(readOnlyTree, (node) => node.type === 'button' && String(node.props?.className).includes('ogs-switch'))
      .every((node) => node.props.disabled === true),
    true,
  );

  const rejectedState = {
    ...state,
    switchError: { key: 'switchRejected', code: 'settings-rejected' },
  };
  assert.match(
    textOf(renderControl({ state: rejectedState, actions, t, wide: false })),
    /The settings service rejected the change \(settings-rejected\)/,
  );

  const unknownActiveState = {
    ...state,
    settings: { ...state.settings, activeRef: 'UNKNOWN_KEY' },
    switchError: null,
  };
  assert.match(
    textOf(renderControl({ state: unknownActiveState, actions, t, wide: false })),
    /The active key is not in this list/,
  );

  const mixedState = {
    ...state,
    refs: normalizeRefs({
      [REFS[0]]: { configured: true, ok: false, errorCode: 'invalid_key', error: 'Invalid API key' },
      [REFS[1]]: { configured: false },
      [REFS[2]]: { configured: true, ok: true, usage: usage(90, 95, 100) },
    }),
  };
  const mixedText = textOf(renderControl({ state: mixedState, actions, t, wide: false }));
  assert.match(mixedText, /Invalid key/);
  assert.match(mixedText, /Not configured/);
  assert.match(mixedText, /10% left/);
});

test('switching a key handles conflicts, read-only settings, rejected writes, and errors', async () => {
  const config = { activeRef: REFS[0], writable: true, revision: 5 };
  let conflict = true;
  const mutationCalls = [];
  const switchSettings = {
    calls: { describe: 0 },
    describe: async () => {
      switchSettings.calls.describe += 1;
      return describeResponse(config.activeRef, config);
    },
    mutate: async (ns, ops, revision) => {
      mutationCalls.push({ ns, ops, revision });
      if (conflict) {
        conflict = false;
        config.revision += 1;
        return { ok: false, error: { code: 'settings/conflict', message: 'stale' } };
      }
      config.activeRef = ops[0].value;
      config.revision = revision + 1;
      return { ok: true, value: namespaceView(config.activeRef, config) };
    },
  };

  const { controller } = await openLoaded({ settings: switchSettings });
  let state = controller.getSnapshot();
  assert.equal(state.settings.activeRef, REFS[0]);
  assert.equal(switchSettings.calls.describe, 1);

  await controller.choose(REFS[1]);
  await settle();
  state = controller.getSnapshot();
  assert.equal(state.switchError.key, 'settingsConflict');
  assert.equal(state.notice, null);
  assert.equal(state.settings.activeRef, REFS[0]);
  assert.equal(state.switchingRef, null);
  assert.equal(mutationCalls.length, 1);
  assert.deepEqual(mutationCalls[0], {
    ns: 'llm-pi-ai',
    ops: [{ op: 'set', path: ['providers', 'opencode-go', 'apiKeyEnv'], value: REFS[1] }],
    revision: 5,
  });
  assert.equal(switchSettings.calls.describe, 3);

  await controller.choose(REFS[1]);
  await settle();
  state = controller.getSnapshot();
  assert.equal(state.settings.activeRef, REFS[1]);
  assert.equal(state.notice, 'switched');
  assert.equal(state.switchError, null);
  assert.equal(state.switchingRef, null);
  assert.equal(mutationCalls.length, 2);
  assert.equal(mutationCalls[1].revision, 6);

  const describeBeforeActive = switchSettings.calls.describe;
  await controller.choose(REFS[1]);
  await settle();
  state = controller.getSnapshot();
  assert.equal(state.notice, null);
  assert.equal(switchSettings.calls.describe, describeBeforeActive + 1);
  assert.equal(mutationCalls.length, 2);

  await controller.choose('NOT_A_KEY_REF');
  await settle();
  assert.equal(mutationCalls.length, 2);
  assert.equal(controller.getSnapshot().notice, null);

  const readOnlyFixture = await openLoaded({ settings: createSettings({ writable: false }) });
  await readOnlyFixture.controller.choose(REFS[1]);
  await settle();
  state = readOnlyFixture.controller.getSnapshot();
  assert.equal(state.switchError.key, 'settingsReadOnly');
  assert.equal(state.settings.activeRef, REFS[0]);
  assert.equal(readOnlyFixture.settings.calls.mutate.length, 0);

  let rejection = true;
  const rejectingSettings = {
    describe: async () => describeResponse(REFS[0]),
    mutate: async () => {
      if (rejection) {
        rejection = false;
        return { ok: false, error: { code: 'settings-rejected', message: 'no' } };
      }
      return { ok: true, value: namespaceView(REFS[1]) };
    },
  };
  const rejectingFixture = await openLoaded({ settings: rejectingSettings });
  await rejectingFixture.controller.choose(REFS[1]);
  await settle();
  state = rejectingFixture.controller.getSnapshot();
  assert.deepEqual(state.switchError, { key: 'switchRejected', code: 'settings-rejected' });
  assert.equal(state.switchingRef, null);

  const brokenSettings = {
    describe: async () => ({ ok: false, error: { code: 'unavailable', message: 'down' } }),
    mutate: async () => ({ ok: true }),
  };
  const brokenFixture = await openLoaded({ settings: brokenSettings });
  state = brokenFixture.controller.getSnapshot();
  assert.equal(state.settings.status, 'error');
  assert.equal(state.settings.errorKey, 'settingsReadFailed');
  await brokenFixture.controller.choose(REFS[1]);
  await settle();
  assert.equal(brokenFixture.controller.getSnapshot().switchError.key, 'switchFailed');
});

test('refresh syncs external settings changes and ignores stale describe responses', async () => {
  let active = REFS[0];
  const pending = [];
  const settings = {
    describe: () => new Promise((resolve) => {
      pending.push(() => resolve(describeResponse(active)));
    }),
    mutate: async () => ({ ok: true }),
  };

  const { controller } = await openLoaded({ settings });
  assert.equal(pending.length, 1);
  pending.shift()();
  await settle();
  assert.equal(controller.getSnapshot().settings.activeRef, REFS[0]);

  active = REFS[2];
  void controller.refresh();
  await settle();
  assert.equal(pending.length, 1);
  void controller.refresh();
  await settle();
  assert.equal(pending.length, 2);

  // The newer describe resolves first; the older response must not overwrite it.
  pending.pop()();
  await settle();
  assert.equal(controller.getSnapshot().settings.activeRef, REFS[2]);
  pending.pop()();
  await settle();
  assert.equal(controller.getSnapshot().settings.activeRef, REFS[2]);
  controller.dispose();
});

test('automatically adds a missing opencode-go provider using an existing configured key', async () => {
  const settings = createSettings({ activeRef: null });
  const credentials = createCredentials({
    initial: { [REFS[3]]: { configured: true, writable: true } },
  });
  const { controller } = await openLoaded({ settings, credentials });
  const state = controller.getSnapshot();

  assert.equal(settings.calls.mutate.length, 1);
  assert.equal(settings.calls.mutate[0].ns, 'llm-pi-ai');
  assert.equal(settings.calls.mutate[0].rev, 5);
  assert.deepEqual(settings.calls.mutate[0].ops, [
    { op: 'set', path: ['providers', 'opencode-go', 'apiKeyEnv'], value: REFS[3] },
  ]);
  assert.equal(state.settings.status, 'ready');
  assert.equal(state.settings.activeRef, REFS[3]);
  assert.equal(state.settings.errorKey, null);
  assert.deepEqual(credentials.calls.describe, [REFS]);
  assert.equal(credentials.calls.set.length, 0, 'provider setup must not write credentials');
  controller.dispose();
});

test('provider setup falls back to the base key reference when no key is configured', async () => {
  const settings = createSettings({ activeRef: null });
  const credentials = createCredentials();
  const { controller } = await openLoaded({ settings, credentials });
  const state = controller.getSnapshot();

  assert.equal(settings.calls.mutate.length, 1);
  assert.deepEqual(settings.calls.mutate[0].ops, [
    { op: 'set', path: ['providers', 'opencode-go', 'apiKeyEnv'], value: REFS[0] },
  ]);
  assert.equal(state.settings.status, 'ready');
  assert.equal(state.settings.activeRef, REFS[0]);
  controller.dispose();
});

test('provider setup never overwrites an existing opencode-go provider', async () => {
  const settings = createSettings({ activeRef: REFS[1], revision: 7 });
  const credentials = createCredentials({
    initial: { [REFS[3]]: { configured: true, writable: true } },
  });
  const { controller } = await openLoaded({ settings, credentials });
  const state = controller.getSnapshot();

  assert.equal(settings.calls.mutate.length, 0);
  assert.equal(state.settings.status, 'ready');
  assert.equal(state.settings.activeRef, REFS[1]);
  assert.equal(credentials.calls.describe.length, 0, 'existing providers need no credential lookup');
  controller.dispose();
});

test('provider setup stays inert when settings are read-only and reports providerMissing', async () => {
  const settings = createSettings({ activeRef: null, writable: false });
  const credentials = createCredentials({
    initial: { [REFS[0]]: { configured: true, writable: true } },
  });
  const { controller } = await openLoaded({ settings, credentials });
  const state = controller.getSnapshot();

  assert.equal(settings.calls.mutate.length, 0);
  assert.equal(credentials.calls.describe.length, 0);
  assert.equal(state.settings.status, 'error');
  assert.equal(state.settings.errorKey, 'providerMissing');
  controller.dispose();
});

test('plugin client auto-adds a missing provider immediately when it loads', async () => {
  const settings = createSettings({ activeRef: null });
  const credentials = createCredentials({
    initial: { [REFS[1]]: { configured: true, writable: true } },
  });
  const disposers = [];
  let registrations = 0;
  const ctx = {
    effect(fn) {
      const dispose = fn();
      if (typeof dispose === 'function') disposers.push(dispose);
      return dispose;
    },
    locale: { register: () => () => {} },
    slots: {
      inject(_name, callback) {
        return callback();
      },
      register() {
        registrations += 1;
        return () => {};
      },
    },
    remote: {
      settings: {
        describe: () => settings.describe(),
        mutate: (ns, ops, rev) => settings.mutate(ns, ops, rev),
      },
      credentials: { describe: (refs) => credentials.describe(refs) },
    },
  };

  try {
    api.apply(ctx);
    await settle();
    assert.equal(registrations, 1);
    assert.equal(settings.calls.mutate.length, 1);
    assert.deepEqual(settings.calls.mutate[0].ops, [
      { op: 'set', path: ['providers', 'opencode-go', 'apiKeyEnv'], value: REFS[1] },
    ]);
    assert.equal(settings.calls.mutate[0].rev, 5);
    assert.deepEqual(credentials.calls.describe, [REFS]);
  } finally {
    for (const dispose of disposers) dispose();
  }
});
