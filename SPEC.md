# opencode-go-switcher — Specification

## Background

The user maintains several OpenCode Go API keys to work around OpenCode Go's rolling usage limits. They need a local DSH (DeepSeek Harness) Web plugin that makes it fast to see how much of each key's OpenCode Go allowance is left and to switch the active key without editing config files by hand. They also need to add a fourth key without editing config, and to give keys local display names so they can tell which key is theirs.

Credential references in DSH (values live only in the user's credentials store; the plugin never reads that store file):

1. `OPENCODE_GO_API_KEY`
2. `OPENCODE_GO_API_KEY_2`
3. `OPENCODE_GO_API_KEY_3`
4. `OPENCODE_GO_API_KEY_4`
5. `OPENCODE_GO_API_KEY_5`
6. `OPENCODE_GO_API_KEY_6`

The base three references are always shown. `_4`–`_6` are shown only when configured or currently active. The active key for the `opencode-go` provider is stored in the `llm-pi-ai` settings namespace at `providers.opencode-go.apiKeyEnv`.

## User requirements

1. Installable local DSH Web plugin, usable from the desktop app's UI.
2. Clicking the plugin control opens a dropdown that lists the key slots and shows which one is currently active. The popup anchors by its right edge to the trigger's right edge and expands up/left (from the top-left), clamped inside the viewport; a zero-size trigger rect falls back safely.
3. Selecting another key makes it the active `opencode-go` API key for subsequent LLM requests, without restarting DSH and without hand-editing files. Only the explicit switch button may call `settings.mutate`; the plugin never auto-switches keys.
4. The dropdown shows each key's live remaining OpenCode Go usage allowance, refreshed from OpenCode Go, for the rolling (5-hour), weekly, and monthly windows. Each window's reset time is shown directly after that window's remaining percentage, not grouped separately at the bottom. Each window has a small ring with green for remaining available quota and red for used quota.
5. Six credential references are recognized by the UI and host quota lookup. Keys are referenced by credential reference name only; key values are never displayed, logged, persisted, or returned to the browser by the host.
6. The control must fit the existing DSH Web conversation composer-dock/status-row UI (not the crowded sidebar footer), support Chinese and English, and work in both light and dark themes.
7. Quota display must handle missing keys, invalid/expired keys, no subscription, rate limiting, network failures, and partially stale data without breaking the UI. A single key's upstream failure must stay in that key's row; it must never become a panel-wide error or disable switching when settings themselves are usable.
8. The plugin is local and self-contained: no new external dependencies, no arbitrary proxy endpoint, no permissive CORS, and no secrets in the repository or its logs.
9. Add-key: an inline form accepts a new key in an uncontrolled password input, reads and synchronously clears the input before async work, freshly calls `remote.credentials.describe` for all six refs, and writes with `remote.credentials.set` only to the first `configured === false && writable === true` slot. All six occupied is a safe error. Add never overwrites configured/non-writable slots, never calls `settings.mutate`, and never changes the active ref or `apiKeyEnv`. After success only the chosen ref is recorded and quotas are refreshed. Read-only settings must not disable Add. Raw key values never enter controller state, React state, storage, labels, DOM text, ARIA, logs, or error messages.
10. Rename: each key row (including the active key) offers an inline non-secret display label. Labels are trimmed, control-character-stripped, capped at 32 characters, persisted in a namespaced `localStorage` entry with a safe in-memory fallback, and rendered as plain React text. Rename never changes the active ref, `apiKeyEnv`, credentials, or settings; a reset-to-default action removes the label. Escape cancels rename without closing the panel.
11. Security docs must state that display labels are non-secret, transient browser key input for Add is permitted, and key values are never persisted or logged.

## Acceptance criteria

- All six credential references are recognized in key order; the base three rows render always and `_4`–`_6` only when `configured !== false` or active. The host returns only sanitized usage data and safe error text.
- Remaining percentages are derived from OpenCode Go's reported percent-used for each window (`remaining = 100 - used`), with reset metadata preserved.
- Switching writes only the provider's `apiKeyEnv` field through DSH's settings interface; the new key is used on the next LLM request. Adding or renaming never mutates settings.
- The control opens a clickable dropdown anchored from the top-left, marks the active key, shows per-key remaining quotas, offers manual refresh, and polls while open/visible without overlapping requests.
- Add-key tests cover free-slot selection, skipping configured/non-writable slots, all-six-occupied, rejected/unavailable writes, no settings mutation/auto-switch, no key value in state/render/logs, and synchronous input clearing.
- Rename tests cover save/persist across reloads/reset/Escape, label sanitization and safe React rendering, and no credential or settings changes.
- Resilience tests cover a per-key upstream failure remaining in its row while other keys and switching stay usable.
- Unit tests cover host lookup, six-ref allowlist, sanitization, errors, missing refs, caching/refresh, client rendering, polling lifecycle, switching and conflict handling, top-left placement, Add, and Rename. Tests use mocks and never call the live API with real keys.
- The plugin is installed into the local DSH desktop profile and verified in the running Web GUI.

## Out of scope

- Deleting key values, overwriting an already configured slot, or editing an existing credential value. Add only fills the first free writable slot.
- Automatic rotation/fallback between keys.
- Account balance/credits display: OpenCode Go documents no API-key-authenticated account balance endpoint; only the Go usage allowance is available.
- Changing the model or provider selection.

