import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const CLIENT_SOURCE = readFileSync(new URL('../client.js', import.meta.url), 'utf8');
const REFS = ['OPENCODE_GO_API_KEY', 'OPENCODE_GO_API_KEY_2', 'OPENCODE_GO_API_KEY_3'];
const FIXED_NOW = 1_800_000_000_000;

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
  assert.equal(definition.id, 'opencode-go-switcher');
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
  remainingPercent,
  formatPercentNumber,
  normalizeEntry,
  normalizeRefs,
  parseDescribe,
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
  return {
    [REFS[0]]: okEntry(1, 5, 40),
    [REFS[1]]: okEntry(50, 7, 31),
    [REFS[2]]: okEntry(0, 0, 7),
  };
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
    clock: () => FIXED_NOW,
  });
  controller.open();
  await settle();
  return { controller, settings, timers, visibility, calls };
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

test('client bundle exports apply/inject and wires locale and composer dock slot', () => {
  assert.deepEqual([...api.inject].sort(), ['locale', 'remote', 'remote.settings', 'slots']);

  const disposers = [];
  const labels = [];
  const locales = [];
  const registrations = [];
  let injectedSlot = null;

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
        mutate: async () => ({ ok: false }),
      },
    },
  };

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
  assert.equal(typeof injected.controller.dispose, 'function');

  for (const dispose of disposers) dispose();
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

test('computePanelPlacement anchors the fixed menu inside the viewport', () => {
  assert.deepEqual(
    computePanelPlacement({ left: 200, top: 800 }, { width: 1280, height: 864 }),
    { left: 200, bottom: 72, width: 360 },
  );
  assert.deepEqual(
    computePanelPlacement({ left: 1200, top: 700 }, { width: 1280, height: 864 }),
    { left: 908, bottom: 172, width: 360 },
  );
  assert.deepEqual(
    computePanelPlacement({ left: -20, top: 800 }, { width: 1280, height: 864 }),
    { left: 12, bottom: 72, width: 360 },
  );
  assert.deepEqual(
    computePanelPlacement({ left: 20, top: 800 }, { width: 300, height: 600 }),
    { left: 12, bottom: 12, width: 276 },
  );
  assert.equal(computePanelPlacement(null, { width: 1280, height: 864 }), null);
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
  assert.equal([...timers.active.values()][0].ms, 30000);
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

  visibility.set(false);
  await settle();
  assert.equal(timers.active.size, 0);
  assert.equal(calls.length, 2);

  visibility.set(true);
  await settle();
  assert.equal(timers.active.size, 1);
  assert.equal(calls.length, 3);
  assert.equal(controller.getSnapshot().refs[REFS[0]].usage.weekly.percent, 9);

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

  const intervalBeforeDispose = [...timers.active.values()][0];
  controller.dispose();
  assert.equal(timers.active.size, 0);
  assert.equal(visibility.listenerCount(), 0);
  intervalBeforeDispose.fn();
  await settle();
  assert.equal(calls.length, 4);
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

  assert.equal(normalizeEntry({ configured: true, ok: false, error: 'No Go subscription or access denied' }).errorKey, 'noSubscription');
  assert.equal(normalizeEntry({ configured: true, ok: false, error: 'Credential resolution failed' }).errorKey, 'credentialError');
  assert.equal(normalizeEntry({ configured: true, ok: false, error: 'other' }).errorKey, 'keyError');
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
  assert.match(text, /Active: OPENCODE_GO_API_KEY/);
  assert.match(text, /99% left/);
  assert.match(text, /50% left/);
  assert.match(text, /100% left/);
  assert.match(text, /5-hour rolling/);
  assert.match(text, /Weekly/);
  assert.match(text, /Monthly/);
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
  assert.equal(switches.length, 3);
  assert.equal(switches[0].props.disabled, true);
  assert.equal(switches[1].props.disabled, false);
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
  assert.match(zhText, /当前生效：OPENCODE_GO_API_KEY/);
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
      [REFS[0]]: { configured: true, ok: false, error: 'Invalid API key' },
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
  assert.equal(switchSettings.calls.describe, describeBeforeActive);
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
