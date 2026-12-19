window.__ModuleLoader__.load({
  id: 'opencode-go-switcher',
  factory(require) {
    const React = require('react');
    const h = React.createElement;

    const NS = 'opencode-go-switcher';
    const SETTINGS_NS = 'llm-pi-ai';
    const PROVIDER_ID = 'opencode-go';
    const ACTIVE_REF_PATH = ['providers', PROVIDER_ID, 'apiKeyEnv'];
    const KEY_REFS = ['OPENCODE_GO_API_KEY', 'OPENCODE_GO_API_KEY_2', 'OPENCODE_GO_API_KEY_3'];
    const WINDOWS = ['rolling', 'weekly', 'monthly'];
    const USAGE_ROUTE = '/opencode-go-usage';
    const POLL_INTERVAL_MS = 30_000;

    const MESSAGES = {
      en: {
        button: 'OpenCode Go',
        triggerAria: 'OpenCode Go key menu',
        triggerTooltip: 'OpenCode Go key switching and remaining usage',
        title: 'OpenCode Go keys',
        subtitle: 'Switch the active key and check remaining usage',
        activeRef: 'Active: {ref}',
        refresh: 'Refresh',
        refreshing: 'Refreshing…',
        loading: 'Loading quotas…',
        updated: 'Updated {time}',
        notUpdated: 'Not updated yet',
        remaining: '{value}% left',
        unavailable: 'Unavailable',
        resets: 'Resets {time}',
        resetUnknown: 'Reset time unavailable',
        notConfigured: 'Not configured',
        active: 'Active',
        switch: 'Use this key',
        switchAria: 'Use {ref}',
        switching: 'Switching…',
        close: 'Close',
        rolling: '5-hour rolling',
        weekly: 'Weekly',
        monthly: 'Monthly',
        invalidKey: 'Invalid key',
        noSubscription: 'No Go subscription or access denied',
        upstreamError: 'Upstream request failed',
        credentialError: 'Credential resolution failed',
        keyError: 'Usage check failed',
        loadFailed: 'Could not load quotas. Check the DSH connection and try again.',
        settingsLoading: 'Checking settings…',
        settingsReadFailed: 'Could not read DSH settings.',
        namespaceMissing: 'The llm-pi-ai settings namespace is not available.',
        providerMissing: 'The opencode-go provider or its apiKeyEnv setting is missing.',
        settingsReadOnly: 'DSH settings are read-only; key switching is disabled.',
        unknownActive: 'The active key is not in this list.',
        switchFailed: 'Could not switch the key.',
        switchRejected: 'The settings service rejected the change ({code}).',
        settingsConflict: 'Settings changed elsewhere. Refreshed; try again.',
        switched: 'Active key updated.',
      },
      zh: {
        button: 'OpenCode Go',
        triggerAria: 'OpenCode Go Key 菜单',
        triggerTooltip: '切换 OpenCode Go Key 并查看剩余额度',
        title: 'OpenCode Go Keys',
        subtitle: '切换当前生效的 Key，并查看各 Key 的剩余额度',
        activeRef: '当前生效：{ref}',
        refresh: '刷新',
        refreshing: '刷新中…',
        loading: '加载额度中…',
        updated: '更新于 {time}',
        notUpdated: '尚未更新',
        remaining: '剩余 {value}%',
        unavailable: '不可用',
        resets: '重置时间：{time}',
        resetUnknown: '重置时间不可用',
        notConfigured: '未配置',
        active: '当前',
        switch: '切换到此 Key',
        switchAria: '使用 {ref}',
        switching: '切换中…',
        close: '关闭',
        rolling: '5 小时滚动',
        weekly: '每周',
        monthly: '每月',
        invalidKey: 'Key 无效',
        noSubscription: '无 Go 订阅或无权限',
        upstreamError: '上游请求失败',
        credentialError: '凭据解析失败',
        keyError: '额度检查失败',
        loadFailed: '加载额度失败，请检查 DSH 连接后重试。',
        settingsLoading: '正在检查设置…',
        settingsReadFailed: '无法读取 DSH 设置。',
        namespaceMissing: '设置分区 llm-pi-ai 不可用。',
        providerMissing: '缺少 opencode-go 提供方或其 apiKeyEnv 设置。',
        settingsReadOnly: 'DSH 设置只读，无法切换 Key。',
        unknownActive: '当前生效的 Key 不在本列表中。',
        switchFailed: '切换 Key 失败。',
        switchRejected: '设置服务拒绝了修改（{code}）。',
        settingsConflict: '设置在别处发生了变化，已重新读取，请重试。',
        switched: 'Key 已切换。',
      },
    };

    const STYLE = `
.ogs-root{position:relative;display:inline-flex;align-items:center;font:inherit;color:var(--dsw-alias-label-primary,inherit)}
.ogs-trigger{display:inline-flex;align-items:center;gap:6px;min-height:28px;padding:0 9px;border:1px solid var(--dsw-alias-border-l2,rgba(127,127,127,.3));border-radius:999px;background:transparent;color:var(--dsw-alias-label-secondary,inherit);font:inherit;font-size:12px;line-height:1.2;cursor:pointer}
.ogs-trigger:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,.12));color:var(--dsw-alias-label-primary,inherit)}
.ogs-trigger:focus-visible,.ogs-icon-btn:focus-visible,.ogs-switch:focus-visible,.ogs-link-btn:focus-visible{outline:2px solid var(--dsw-focus-ring-color,#4c8dff);outline-offset:2px}
.ogs-trigger-mark{display:inline-flex;align-items:center;justify-content:center;width:18px;height:18px;border-radius:50%;background:var(--dsw-alias-brand-primary,#4d6bfe);color:#fff;font-size:10px;font-weight:700;line-height:1}
.ogs-panel{position:fixed;left:12px;bottom:104px;z-index:1000;box-sizing:border-box;width:min(360px,calc(100vw - 24px));max-height:min(70vh,calc(100vh - 140px),560px);overflow:auto;padding:12px;border:1px solid var(--dsw-alias-border-l2,rgba(127,127,127,.3));border-radius:var(--dsw-radius-lg,12px);background:var(--dsw-alias-bg-layer-2,#25262a);color:var(--dsw-alias-label-primary,#ececec);box-shadow:0 12px 32px rgba(0,0,0,.35);font-size:12px;line-height:1.4}
.ogs-head{display:flex;align-items:flex-start;justify-content:space-between;gap:8px;margin-bottom:8px}
.ogs-head-text{min-width:0}
.ogs-title{font-size:13px;font-weight:600;color:var(--dsw-alias-label-primary,inherit)}
.ogs-sub{margin-top:2px;color:var(--dsw-alias-label-tertiary,inherit);font-size:11px;word-break:break-all}
.ogs-icon-btn,.ogs-link-btn{font:inherit;color:var(--dsw-alias-label-secondary,inherit);background:transparent;border:1px solid transparent;border-radius:var(--dsw-radius-sm,6px);cursor:pointer}
.ogs-icon-btn{flex:none;width:26px;height:26px;font-size:14px}
.ogs-icon-btn:hover:not(:disabled),.ogs-link-btn:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,.12));color:var(--dsw-alias-label-primary,inherit)}
.ogs-icon-btn:disabled{opacity:.5;cursor:default}
.ogs-messages{display:flex;flex-direction:column;gap:6px;margin-bottom:8px}
.ogs-list{display:flex;flex-direction:column;gap:6px}
.ogs-row{padding:8px;border:1px solid var(--dsw-alias-border-l1,rgba(127,127,127,.2));border-radius:var(--dsw-radius-md,8px);background:var(--dsw-alias-bg-layer-1,rgba(127,127,127,.05))}
.ogs-row.ogs-row-active{border-color:var(--dsw-alias-brand-primary,#4d6bfe)}
.ogs-row-head{display:flex;align-items:center;justify-content:space-between;gap:8px}
.ogs-ref{min-width:0;overflow-wrap:anywhere;color:var(--dsw-alias-label-primary,inherit);font-family:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Consolas,monospace);font-size:11px}
.ogs-switch{flex:none;min-height:24px;padding:0 8px;border:1px solid var(--dsw-alias-border-l2,rgba(127,127,127,.3));border-radius:var(--dsw-radius-sm,6px);background:transparent;color:var(--dsw-alias-label-secondary,inherit);font:inherit;font-size:11px;cursor:pointer}
.ogs-switch:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,.12));color:var(--dsw-alias-label-primary,inherit)}
.ogs-switch:disabled{opacity:.55;cursor:default}
.ogs-switch.ogs-switch-active{border-color:var(--dsw-alias-brand-primary,#4d6bfe);color:var(--dsw-alias-brand-primary,#4d6bfe);opacity:1}
.ogs-quotas{display:flex;flex-direction:column;gap:3px;margin-top:6px}
.ogs-quota{display:flex;align-items:baseline;justify-content:space-between;gap:8px}
.ogs-quota-name{color:var(--dsw-alias-label-tertiary,inherit);font-size:11px}
.ogs-quota-value{color:var(--dsw-alias-label-primary,inherit);font-variant-numeric:tabular-nums;font-weight:600}
.ogs-quota-reset{color:var(--dsw-alias-label-tertiary,inherit);font-size:10px}
.ogs-muted,.ogs-updated{color:var(--dsw-alias-label-tertiary,inherit);font-size:11px}
.ogs-error{color:var(--dsw-alias-state-error-primary,#e05252);font-size:11px}
.ogs-success{color:var(--dsw-alias-state-success-primary,#2e9e6a);font-size:11px}
.ogs-muted{margin-top:6px}
.ogs-foot{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:10px;padding-top:8px;border-top:1px solid var(--dsw-alias-border-l1,rgba(127,127,127,.2))}
.ogs-link-btn{padding:2px 4px;font-size:11px}
`;

    function isRecord(value) {
      return typeof value === 'object' && value !== null && !Array.isArray(value);
    }

    function interpolate(template, params) {
      if (!params) return template;
      return template.replace(/\{([a-zA-Z0-9_]+)\}/g, (match, key) => {
        const value = params[key];
        return value === undefined || value === null ? match : String(value);
      });
    }

    function translate(key, params, language) {
      const messages = MESSAGES[language] || MESSAGES.en;
      const template = messages[key] ?? MESSAGES.en[key] ?? key;
      return interpolate(template, params);
    }

    function detectLanguage() {
      const htmlLang = typeof document !== 'undefined' && document.documentElement
        ? String(document.documentElement.lang || '')
        : '';
      if (htmlLang) return htmlLang.toLowerCase().startsWith('zh') ? 'zh' : 'en';
      const navLang = typeof navigator !== 'undefined' && navigator.language ? String(navigator.language) : '';
      return navLang.toLowerCase().startsWith('zh') ? 'zh' : 'en';
    }

    function resolveT(t) {
      if (typeof t === 'function') return t;
      const language = detectLanguage();
      return (key, params) => translate(key, params, language);
    }

    function remainingPercent(usedPercent) {
      if (typeof usedPercent !== 'number' || !Number.isFinite(usedPercent)) return null;
      const used = Math.min(100, Math.max(0, usedPercent));
      return Math.round((100 - used) * 100) / 100;
    }

    function formatPercentNumber(value) {
      if (typeof value !== 'number' || !Number.isFinite(value)) return null;
      const rounded = Math.round(value * 10) / 10;
      return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
    }

    function formatResetTime(resetsAt) {
      if (typeof resetsAt !== 'string' || resetsAt.length === 0) return null;
      const date = new Date(resetsAt);
      if (Number.isNaN(date.getTime())) return null;
      try {
        return new Intl.DateTimeFormat(undefined, {
          month: 'short',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        }).format(date);
      } catch {
        return date.toLocaleString();
      }
    }

    function formatUpdatedTime(timestamp) {
      if (typeof timestamp !== 'number' || !Number.isFinite(timestamp)) return null;
      try {
        return new Date(timestamp).toLocaleTimeString(undefined, {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        });
      } catch {
        return new Date(timestamp).toLocaleString();
      }
    }

    function computePanelPlacement(triggerRect, viewport, preferredWidth = 360) {
      if (!isRecord(triggerRect) || !isRecord(viewport)) return null;
      const viewportWidth = typeof viewport.width === 'number' && Number.isFinite(viewport.width) ? viewport.width : 0;
      const viewportHeight = typeof viewport.height === 'number' && Number.isFinite(viewport.height) ? viewport.height : 0;
      const width = Math.min(preferredWidth, Math.max(160, viewportWidth - 24));
      const maxLeft = Math.max(12, viewportWidth - width - 12);
      const triggerLeft = typeof triggerRect.left === 'number' && Number.isFinite(triggerRect.left) ? triggerRect.left : 12;
      const triggerTop = typeof triggerRect.top === 'number' && Number.isFinite(triggerRect.top) ? triggerRect.top : viewportHeight;
      const left = Math.min(Math.max(triggerLeft, 12), maxLeft);
      const bottom = Math.max(12, viewportHeight - triggerTop + 8);
      return {
        left: Math.round(left),
        bottom: Math.round(bottom),
        width: Math.round(width),
      };
    }

    function mapHostError(error) {
      switch (error) {
        case 'Invalid API key':
          return 'invalidKey';
        case 'No Go subscription or access denied':
          return 'noSubscription';
        case 'Upstream request failed':
          return 'upstreamError';
        case 'Credential resolution failed':
          return 'credentialError';
        default:
          return 'keyError';
      }
    }

    function normalizeBucket(raw) {
      if (!isRecord(raw)) return { status: null, percent: null, resetsAt: null };
      return {
        status: typeof raw.status === 'string' ? raw.status : null,
        percent: typeof raw.percent === 'number' && Number.isFinite(raw.percent) ? raw.percent : null,
        resetsAt: typeof raw.resetsAt === 'string' ? raw.resetsAt : null,
      };
    }

    function normalizeUsage(raw) {
      if (!isRecord(raw) || !WINDOWS.some((name) => isRecord(raw[name]))) return null;
      const usage = {};
      for (const name of WINDOWS) usage[name] = normalizeBucket(raw[name]);
      return usage;
    }

    function normalizeEntry(raw) {
      if (!isRecord(raw)) {
        return { configured: true, ok: false, errorKey: 'upstreamError', usage: null, fetchedAt: null };
      }
      const fetchedAt = typeof raw.fetchedAt === 'string' ? raw.fetchedAt : null;
      if (raw.configured === false) {
        return { configured: false, ok: false, errorKey: null, usage: null, fetchedAt: null };
      }
      if (raw.configured !== true) {
        return { configured: true, ok: false, errorKey: 'upstreamError', usage: null, fetchedAt };
      }
      if (raw.ok === true) {
        const usage = normalizeUsage(raw.usage);
        if (!usage) {
          return { configured: true, ok: false, errorKey: 'upstreamError', usage: null, fetchedAt };
        }
        return { configured: true, ok: true, errorKey: null, usage, fetchedAt };
      }
      return {
        configured: true,
        ok: false,
        errorKey: mapHostError(raw.error),
        usage: null,
        fetchedAt,
      };
    }

    function normalizeRefs(raw) {
      const refs = {};
      for (const ref of KEY_REFS) refs[ref] = normalizeEntry(raw[ref]);
      return refs;
    }

    function readNamespace(describeView, namespaceId) {
      if (!isRecord(describeView) || !Array.isArray(describeView.namespaces)) return null;
      const found = describeView.namespaces.find(
        (entry) => isRecord(entry) && entry.ns === namespaceId,
      );
      return found || null;
    }

    function providerOf(namespace) {
      if (!isRecord(namespace) || !isRecord(namespace.value)) return null;
      const providers = namespace.value.providers;
      if (!isRecord(providers)) return null;
      const provider = providers[PROVIDER_ID];
      return isRecord(provider) ? provider : null;
    }

    function activeRefOf(namespace) {
      const provider = providerOf(namespace);
      return provider && typeof provider.apiKeyEnv === 'string' && provider.apiKeyEnv.length > 0
        ? provider.apiKeyEnv
        : null;
    }

    function parseDescribe(response) {
      if (!isRecord(response) || response.ok !== true || !isRecord(response.value)) {
        return { ok: false, errorKey: 'settingsReadFailed' };
      }
      const namespace = readNamespace(response.value, SETTINGS_NS);
      if (!namespace) return { ok: false, errorKey: 'namespaceMissing' };
      const activeRef = activeRefOf(namespace);
      if (!providerOf(namespace) || activeRef === null) {
        return { ok: false, errorKey: 'providerMissing' };
      }
      return {
        ok: true,
        writable: response.value.writable === true,
        activeRef,
        revision: namespace.revision,
      };
    }

    function defaultVisibility() {
      const doc = typeof document !== 'undefined' ? document : null;
      return {
        isVisible: () => (doc ? doc.visibilityState !== 'hidden' : true),
        subscribe: (listener) => {
          if (!doc || typeof doc.addEventListener !== 'function') return () => {};
          doc.addEventListener('visibilitychange', listener);
          return () => doc.removeEventListener('visibilitychange', listener);
        },
      };
    }

    function createInitialState() {
      return {
        open: false,
        loading: false,
        refreshing: false,
        errorKey: null,
        refs: null,
        lastUpdatedAt: null,
        settings: {
          status: 'idle',
          writable: false,
          activeRef: null,
          errorKey: null,
        },
        switchingRef: null,
        switchError: null,
        notice: null,
      };
    }

    function createController(options = {}) {
      const fetchImpl = options.fetchImpl
        || ((url, init) => globalThis.fetch(url, init));
      const settings = options.settings;
      if (!settings || typeof settings.describe !== 'function' || typeof settings.mutate !== 'function') {
        throw new TypeError('createController requires settings.describe and settings.mutate');
      }
      const timers = options.timers || {
        setInterval: globalThis.setInterval.bind(globalThis),
        clearInterval: globalThis.clearInterval.bind(globalThis),
      };
      const visibility = options.visibility || defaultVisibility();
      const now = typeof options.clock === 'function' ? options.clock : () => Date.now();

      let state = createInitialState();
      let disposed = false;
      const listeners = new Set();
      let inFlight = null;
      let queuedForce = false;
      let intervalId = null;
      let visibilityUnsubscribe = null;
      let activeAbort = null;

      function emit() {
        for (const listener of [...listeners]) listener();
      }

      function patch(changes) {
        state = { ...state, ...changes };
        emit();
      }

      function patchSettings(changes) {
        state = { ...state, settings: { ...state.settings, ...changes } };
        emit();
      }

      function getSnapshot() {
        return state;
      }

      function subscribe(listener) {
        if (typeof listener !== 'function') return () => {};
        listeners.add(listener);
        return () => listeners.delete(listener);
      }

      function startPolling() {
        if (intervalId !== null || disposed || !state.open || !visibility.isVisible()) return;
        intervalId = timers.setInterval(() => {
          if (disposed || !state.open || !visibility.isVisible()) return;
          void loadQuotas({ quiet: true });
        }, POLL_INTERVAL_MS);
      }

      function stopPolling() {
        if (intervalId === null) return;
        timers.clearInterval(intervalId);
        intervalId = null;
      }

      function handleVisibility() {
        if (disposed || !state.open) return;
        if (visibility.isVisible()) {
          startPolling();
          void loadQuotas({ quiet: true });
        } else {
          stopPolling();
        }
      }

      function attachVisibility() {
        if (visibilityUnsubscribe !== null) return;
        const unsubscribe = typeof visibility.subscribe === 'function'
          ? visibility.subscribe(handleVisibility)
          : null;
        visibilityUnsubscribe = typeof unsubscribe === 'function' ? unsubscribe : () => {};
      }

      function detachVisibility() {
        if (visibilityUnsubscribe !== null) {
          const unsubscribe = visibilityUnsubscribe;
          visibilityUnsubscribe = null;
          unsubscribe();
        }
      }

      async function syncSettings(quiet = false) {
        if (disposed) return;
        if (state.settings.status !== 'ready' || !quiet) {
          patchSettings({ status: 'loading', errorKey: null });
        }
        let response = null;
        try {
          response = await settings.describe();
        } catch {
          response = null;
        }
        if (disposed) return;
        const parsed = parseDescribe(response);
        if (!parsed.ok) {
          patchSettings({
            status: 'error',
            writable: false,
            activeRef: null,
            errorKey: parsed.errorKey,
          });
          return;
        }
        patchSettings({
          status: 'ready',
          writable: parsed.writable,
          activeRef: parsed.activeRef,
          errorKey: null,
        });
      }

      function loadQuotas({ force = false, quiet = false } = {}) {
        if (disposed) return Promise.resolve();
        if (inFlight) {
          if (force) queuedForce = true;
          return inFlight;
        }
        const hasRefs = state.refs !== null;
        state = {
          ...state,
          loading: !hasRefs,
          refreshing: hasRefs && !quiet,
          errorKey: quiet && hasRefs ? state.errorKey : null,
        };
        emit();

        const request = (async () => {
          await Promise.resolve();
          let requestController = null;
          try {
            if (typeof AbortController === 'function') {
              requestController = new AbortController();
              activeAbort = requestController;
            }
            const url = force ? `${USAGE_ROUTE}?refresh=1` : USAGE_ROUTE;
            const init = {
              method: 'GET',
              headers: { Accept: 'application/json' },
              credentials: 'same-origin',
              cache: 'no-store',
            };
            if (requestController) init.signal = requestController.signal;
            const response = await fetchImpl(url, init);
            if (!response || response.ok !== true) throw new Error('quota request failed');
            const payload = await response.json();
            if (!isRecord(payload) || payload.ok !== true || !isRecord(payload.refs)) {
              throw new Error('invalid quota payload');
            }
            const refs = normalizeRefs(payload.refs);
            if (disposed) return;
            state = { ...state, refs, lastUpdatedAt: now(), errorKey: null };
          } catch {
            if (disposed) return;
            state = { ...state, errorKey: 'loadFailed' };
          } finally {
            if (activeAbort === requestController) activeAbort = null;
            inFlight = null;
            if (!disposed) {
              state = { ...state, loading: false, refreshing: false };
              emit();
              if (queuedForce) {
                queuedForce = false;
                void loadQuotas({ force: true, quiet: false });
              }
            } else {
              queuedForce = false;
            }
          }
        })();
        inFlight = request;
        return request;
      }

      function open() {
        if (disposed || state.open) return;
        patch({ open: true, switchError: null, notice: null });
        attachVisibility();
        if (visibility.isVisible()) startPolling();
        void syncSettings(true);
        void loadQuotas();
      }

      function close() {
        if (disposed || !state.open) return;
        stopPolling();
        detachVisibility();
        patch({ open: false, switchError: null });
      }

      function toggle() {
        if (state.open) close();
        else open();
      }

      function refresh() {
        if (disposed) return Promise.resolve();
        if (state.settings.status === 'error' || state.settings.status === 'idle') {
          void syncSettings(false);
        }
        return loadQuotas({ force: true, quiet: false });
      }

      async function choose(ref) {
        if (disposed || !KEY_REFS.includes(ref) || state.switchingRef !== null) return;
        if (state.settings.status !== 'ready') {
          patch({ switchError: { key: 'switchFailed' } });
          return;
        }
        if (!state.settings.writable) {
          patch({ switchError: { key: 'settingsReadOnly' } });
          return;
        }
        if (state.settings.activeRef === ref) {
          patch({ switchError: null, notice: null });
          return;
        }

        patch({ switchingRef: ref, switchError: null, notice: null });
        try {
          let described;
          try {
            described = await settings.describe();
          } catch {
            described = null;
          }
          if (disposed) return;
          const parsed = parseDescribe(described);
          if (!parsed.ok) {
            patchSettings({
              status: 'error',
              writable: false,
              activeRef: null,
              errorKey: parsed.errorKey,
            });
            patch({ switchError: { key: 'switchFailed' } });
            return;
          }
          patchSettings({
            status: 'ready',
            writable: parsed.writable,
            activeRef: parsed.activeRef,
            errorKey: null,
          });
          if (!parsed.writable) {
            patch({ switchError: { key: 'settingsReadOnly' } });
            return;
          }
          if (parsed.activeRef === ref) {
            patch({ switchError: null });
            return;
          }

          let response = null;
          try {
            response = await settings.mutate(
              SETTINGS_NS,
              [{ op: 'set', path: ACTIVE_REF_PATH, value: ref }],
              parsed.revision,
            );
          } catch {
            response = null;
          }
          if (disposed) return;
          if (!isRecord(response) || response.ok !== true) {
            const code = isRecord(response) && isRecord(response.error) && typeof response.error.code === 'string'
              ? response.error.code
              : null;
            if (code === 'settings/conflict') {
              patch({ switchError: { key: 'settingsConflict' } });
              await syncSettings(false);
            } else {
              patch({ switchError: { key: 'switchRejected', code: code || 'unknown' } });
            }
            return;
          }

          const active = activeRefOf(response.value);
          if (active !== null) {
            patchSettings({
              status: 'ready',
              writable: true,
              activeRef: active,
              errorKey: null,
            });
            if (active === ref) patch({ notice: 'switched', switchError: null });
            else patch({ switchError: { key: 'switchFailed' } });
            return;
          }

          await syncSettings(false);
          if (disposed) return;
          if (state.settings.activeRef === ref) patch({ notice: 'switched', switchError: null });
          else patch({ switchError: { key: 'switchFailed' } });
        } catch {
          if (!disposed) patch({ switchError: { key: 'switchFailed' } });
        } finally {
          if (!disposed) patch({ switchingRef: null });
        }
      }

      function dispose() {
        if (disposed) return;
        disposed = true;
        stopPolling();
        detachVisibility();
        if (activeAbort && typeof activeAbort.abort === 'function') {
          try {
            activeAbort.abort();
          } catch {
            // Best-effort cancellation only.
          }
        }
        activeAbort = null;
        queuedForce = false;
        listeners.clear();
        state = createInitialState();
      }

      return {
        open,
        close,
        toggle,
        refresh,
        choose,
        dispose,
        getSnapshot,
        subscribe,
      };
    }

    function quotaText(bucket, t) {
      const remaining = remainingPercent(bucket && bucket.percent);
      if (remaining === null) return t('unavailable');
      return t('remaining', { value: formatPercentNumber(remaining) });
    }

    function resetText(bucket, t) {
      const resetsAt = formatResetTime(bucket && bucket.resetsAt);
      return resetsAt === null ? t('resetUnknown') : t('resets', { time: resetsAt });
    }

    function switchErrorText(error, t) {
      if (!isRecord(error)) return t('switchFailed');
      switch (error.key) {
        case 'settingsConflict':
          return t('settingsConflict');
        case 'settingsReadOnly':
          return t('settingsReadOnly');
        case 'switchRejected':
          return t('switchRejected', { code: error.code || 'unknown' });
        default:
          return t('switchFailed');
      }
    }

    function renderQuotaRow(ref, state, actions, t) {
      const entry = state.refs ? state.refs[ref] : null;
      const active = state.settings.status === 'ready' && state.settings.activeRef === ref;
      const switching = state.switchingRef === ref;
      const canSwitch = state.settings.status === 'ready'
        && state.settings.writable
        && state.switchingRef === null;
      const rowClass = active ? 'ogs-row ogs-row-active' : 'ogs-row';

      let body;
      if (entry === null) {
        body = h('div', { className: 'ogs-muted' }, state.loading || state.refreshing ? t('loading') : t('unavailable'));
      } else if (entry.configured === false) {
        body = h('div', { className: 'ogs-muted' }, t('notConfigured'));
      } else if (!entry.ok) {
        body = h('div', { className: 'ogs-error' }, t(entry.errorKey || 'keyError'));
      } else {
        body = h('div', { className: 'ogs-quotas' }, WINDOWS.map((name) => {
          const bucket = entry.usage ? entry.usage[name] : null;
          return h('div', { className: 'ogs-quota', key: name },
            h('span', { className: 'ogs-quota-name' }, t(name)),
            h('span', { className: 'ogs-quota-value' }, quotaText(bucket, t)),
          );
        }));
      }

      const resetLines = entry && entry.ok && entry.usage
        ? h('div', { className: 'ogs-quota-reset' }, WINDOWS.map((name) => {
          const bucket = entry.usage[name];
          return h('span', { key: name, style: { marginRight: '8px' } },
            `${t(name)} · ${resetText(bucket, t)}`,
          );
        }))
        : null;

      return h('div', { className: rowClass, role: 'listitem', key: ref },
        h('div', { className: 'ogs-row-head' },
          h('span', { className: 'ogs-ref' }, ref),
          h('button', {
            type: 'button',
            className: active ? 'ogs-switch ogs-switch-active' : 'ogs-switch',
            disabled: !canSwitch || active,
            'aria-label': t('switchAria', { ref }),
            onClick: () => actions.choose(ref),
          }, switching ? t('switching') : active ? t('active') : t('switch')),
        ),
        body,
        resetLines,
      );
    }

    function renderControl({ state, actions, t, wide, panelPlacement }) {
      const tr = resolveT(t);
      const messages = [];
      const settings = state.settings;

      if (settings.status === 'loading') {
        messages.push(h('div', { key: 'settings-loading', className: 'ogs-note' }, tr('settingsLoading')));
      }
      if (settings.status === 'error') {
        messages.push(h('div', { key: 'settings-error', className: 'ogs-error' }, tr(settings.errorKey || 'settingsReadFailed')));
      }
      if (settings.status === 'ready' && !settings.writable) {
        messages.push(h('div', { key: 'settings-readonly', className: 'ogs-note' }, tr('settingsReadOnly')));
      }
      if (settings.status === 'ready' && settings.activeRef && !KEY_REFS.includes(settings.activeRef)) {
        messages.push(h('div', { key: 'unknown-active', className: 'ogs-note' }, tr('unknownActive')));
      }
      if (state.notice === 'switched') {
        messages.push(h('div', { key: 'switched', className: 'ogs-success', role: 'status' }, tr('switched')));
      }
      if (state.switchError) {
        messages.push(h('div', { key: 'switch-error', className: 'ogs-error', role: 'alert' }, switchErrorText(state.switchError, tr)));
      }
      if (state.errorKey) {
        messages.push(h('div', { key: 'quota-error', className: 'ogs-error', role: 'alert' }, tr(state.errorKey)));
      }

      const showLabel = wide !== false;
      const activeLine = settings.status === 'ready' && settings.activeRef
        ? tr('activeRef', { ref: settings.activeRef })
        : tr('subtitle');
      const updatedTime = formatUpdatedTime(state.lastUpdatedAt);
      const updatedLine = updatedTime === null ? tr('notUpdated') : tr('updated', { time: updatedTime });

      const panelStyle = isRecord(panelPlacement)
        ? {
          left: `${panelPlacement.left}px`,
          bottom: `${panelPlacement.bottom}px`,
          width: `${panelPlacement.width}px`,
        }
        : undefined;
      const panel = h('div', {
        id: 'ogs-panel',
        className: 'ogs-panel',
        role: 'dialog',
        style: panelStyle,
        'aria-label': tr('title'),
      },
        h('div', { className: 'ogs-head' },
          h('div', { className: 'ogs-head-text' },
            h('div', { className: 'ogs-title' }, tr('title')),
            h('div', { className: 'ogs-sub' }, activeLine),
          ),
          h('button', {
            type: 'button',
            className: 'ogs-icon-btn',
            onClick: actions.refresh,
            disabled: state.loading || state.refreshing,
            'aria-label': tr('refresh'),
            title: tr('refresh'),
          }, state.loading || state.refreshing ? '…' : '↻'),
        ),
        messages.length > 0
          ? h('div', { className: 'ogs-messages', 'aria-live': 'polite' }, messages)
          : null,
        h('div', { className: 'ogs-list', role: 'list' },
          KEY_REFS.map((ref) => renderQuotaRow(ref, state, actions, tr)),
        ),
        h('div', { className: 'ogs-foot' },
          h('span', { className: 'ogs-updated' }, updatedLine),
          h('button', { type: 'button', className: 'ogs-link-btn', onClick: actions.close }, tr('close')),
        ),
      );

      return h('div', { className: 'ogs-root' },
        h('style', null, STYLE),
        h('button', {
          type: 'button',
          className: 'ogs-trigger',
          onClick: actions.toggle,
          'aria-label': tr('triggerAria'),
          'aria-haspopup': 'dialog',
          'aria-expanded': state.open,
          'aria-controls': state.open ? 'ogs-panel' : undefined,
          title: tr('triggerTooltip'),
        },
          h('span', { className: 'ogs-trigger-mark', 'aria-hidden': 'true' }, 'Go'),
          showLabel ? h('span', { className: 'ogs-trigger-label' }, tr('button')) : null,
        ),
        state.open ? panel : null,
      );
    }

    function KeyControl(props) {
      const { controller } = props;
      const t = resolveT(props.t);
      const state = React.useSyncExternalStore(
        controller.subscribe,
        controller.getSnapshot,
        controller.getSnapshot,
      );
      const rootRef = React.useRef(null);
      const [panelPlacement, setPanelPlacement] = React.useState(null);

      React.useLayoutEffect(() => {
        if (!state.open) {
          setPanelPlacement(null);
          return undefined;
        }
        const update = () => {
          if (!rootRef.current || typeof window === 'undefined') return;
          const triggerEl = rootRef.current.querySelector('.ogs-trigger');
          if (!triggerEl) return;
          setPanelPlacement(computePanelPlacement(
            triggerEl.getBoundingClientRect(),
            { width: window.innerWidth, height: window.innerHeight },
          ));
        };
        update();
        window.addEventListener('resize', update);
        return () => window.removeEventListener('resize', update);
      }, [state.open]);

      React.useEffect(() => {
        if (!state.open) return undefined;
        const doc = document;
        const onPointerDown = (event) => {
          if (rootRef.current && !rootRef.current.contains(event.target)) controller.close();
        };
        const onKeyDown = (event) => {
          if (event.key === 'Escape') controller.close();
        };
        doc.addEventListener('pointerdown', onPointerDown, true);
        doc.addEventListener('keydown', onKeyDown);
        return () => {
          doc.removeEventListener('pointerdown', onPointerDown, true);
          doc.removeEventListener('keydown', onKeyDown);
        };
      }, [state.open, controller]);

      React.useEffect(() => () => controller.close(), [controller]);

      const actions = React.useMemo(() => ({
        toggle: controller.toggle,
        close: controller.close,
        refresh: controller.refresh,
        choose: controller.choose,
      }), [controller]);

      const element = renderControl({ state, actions, t, wide: props.wide, panelPlacement });
      return h('div', { ref: rootRef, style: { display: 'contents' } }, element);
    }

    const inject = ['slots', 'locale', 'remote', 'remote.settings'];

    function apply(ctx) {
      ctx.effect(() => ctx.locale.register(NS, MESSAGES), 'opencode-go-switcher: locale');
      const controller = createController({
        fetchImpl: (url, init) => globalThis.fetch(url, init),
        settings: {
          describe: () => ctx.remote.settings.describe(),
          mutate: (namespace, operations, revision) => ctx.remote.settings.mutate(namespace, operations, revision),
        },
      });
      ctx.effect(() => () => controller.dispose(), 'opencode-go-switcher: controller');
      ctx.slots.inject('conversation.composer.dock', () => ctx.slots.register({
        name: 'conversation.composer.dock',
        id: 'opencode-go-switcher',
        order: 21,
        locale: NS,
        inject: () => ({ controller }),
      }, KeyControl));
    }

    const testing = {
      createController,
      renderControl,
      computePanelPlacement,
      remainingPercent,
      formatPercentNumber,
      normalizeEntry,
      normalizeRefs,
      parseDescribe,
      translate,
      MESSAGES,
      KEY_REFS,
      POLL_INTERVAL_MS,
    };

    return { inject, apply, __testing: testing };
  },
});
