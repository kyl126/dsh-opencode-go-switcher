# dsh-opencode-go-switcher — Specification

## Background

The user maintains several OpenCode Go API keys to work around OpenCode Go's rolling usage limits. They need a local DSH (DeepSeek Harness) Web plugin that makes it fast to see how much of each key's OpenCode Go allowance is left and to switch the active key without editing config files by hand. They also need to add several keys at once, delete keys they no longer use, and give keys local display names so they can tell which key is theirs.

Credential references in DSH (values live only in the user's credentials store; the plugin never reads that store file):

1. `OPENCODE_GO_API_KEY`
2. `OPENCODE_GO_API_KEY_2`
3. `OPENCODE_GO_API_KEY_3`
4. `OPENCODE_GO_API_KEY_4`
5. `OPENCODE_GO_API_KEY_5`
6. `OPENCODE_GO_API_KEY_6`

The base three references are always shown. `_4`–`_6` are shown only when configured or currently active. The active key for the `opencode-go` provider is stored in the `llm-pi-ai` settings namespace at `providers.opencode-go.apiKeyEnv`.

## User requirements

1. Installable local DSH Web plugin, usable in DSH Desktop and DSH Web (`dsh web`); it must run on DSH 0.2.1-rc.3 (legacy connection admission) and DSH 0.3.0-rc.5+ (WebServer auth admission), and must not assume the `desktop` profile or the Desktop-only plugin UI.
2. Clicking the plugin control opens a dropdown that lists the key slots and shows which one is currently active. The popup anchors by its right edge to the trigger's right edge and expands up/left (from the top-left), clamped inside the viewport; a zero-size trigger rect falls back safely.
3. Selecting another key makes it the active `opencode-go` API key for subsequent LLM requests, without restarting DSH and without hand-editing files. Only the explicit switch button may change an already configured `opencode-go` provider's `apiKeyEnv`; the plugin never auto-switches keys or overwrites provider settings.
4. The dropdown shows each key's live remaining OpenCode Go usage allowance, refreshed from OpenCode Go, for the rolling (5-hour), weekly, and monthly windows. Each window's reset time is shown directly after that window's remaining percentage, not grouped separately at the bottom. Each window has a small ring with green for remaining available quota and red for used quota.
    - While open and visible the client polls quotas every 60 seconds; full settings reads happen only on open, manual refresh, visibility resume, and after user actions (or as a retry while settings are unavailable). The host caches each ref's usage for 90 seconds and coalesces concurrent in-flight fetches; closing the panel aborts the in-flight quota request.
5. All configured keys are fetched in parallel and displayed together, so the user can compare several keys' quotas at the same time.
6. Six credential references are recognized by the UI and host quota lookup. Keys are referenced by credential reference name only; key values are never displayed, logged, persisted, or returned to the browser by the host (except the explicit Show-value action described below).
7. The control must fit the existing DSH Web conversation composer-dock/status-row UI (not the crowded sidebar footer), support Chinese and English, and work in both light and dark themes.
8. Quota display must handle missing keys, invalid/expired keys, no subscription, rate limiting, network failures, and partially stale data without breaking the UI. A single key's upstream failure must stay in that key's row; it must never become a panel-wide error or disable switching when settings themselves are usable.
9. The plugin is self-contained: no new external dependencies, no arbitrary proxy endpoint, no permissive CORS, and no secrets in the repository or its logs.
10. Add-key: an inline form accepts one or more keys in a masked, uncontrolled input, reads and synchronously clears the input before async work, freshly calls `remote.credentials.describe` for all six refs, and writes in order to free `configured === false && writable === true` slots via the host `POST /opencode-go-key` route (one request per slot). If there are fewer free slots than values, the whole batch is refused with a safe error. A failure mid-batch stops and reports the already-added refs plus a safe error. All six occupied is a safe error. Add never overwrites configured/non-writable slots, never calls `settings.mutate`, and never changes the active ref or `apiKeyEnv`. After success only the chosen refs are recorded and quotas are refreshed. Read-only settings must not disable Add. Raw key values never enter controller state, React state, storage, labels, DOM text, ARIA, logs, or error messages.
11. Delete-key: each configured, non-active key row offers a delete action with an inline confirmation step. The client refuses to delete the active key and disables its delete control; the host route re-checks the allowlist, that the slot is configured and writable, and that the ref is not the active `opencode-go` provider key, then calls `credentials.unset(ref)`. Deletion never returns or echoes a key value, never calls `settings.mutate`, and never auto-switches keys. On success the label for that ref is removed and quotas are refreshed; failures use fixed safe messages. The active key cannot be deleted until another key is switched to.
12. Rename: each key row (including the active key) offers an inline non-secret display label. Labels are trimmed, control-character-stripped, capped at 32 characters, persisted in a namespaced `localStorage` entry with a safe in-memory fallback, and rendered as plain React text. Rename never changes the active ref, `apiKeyEnv`, credentials, or settings; a reset-to-default action removes the label. Escape cancels rename without closing the panel.
13. Explicit reveal: clicking Show on one row may fetch that single allowlisted ref's value through the authenticated same-origin host route; the value stays only in transient UI state and clears on hide, close, switch, or dispose.
14. Security docs must state that display labels are non-secret, transient browser key input for Add is permitted, and key values are never persisted or logged.
15. Information hierarchy and feedback: the panel opens collapsed by default showing only the active key's summary card; a header toggle expands/collapses the full key list, and reopening the panel returns to the collapsed default. The expanded list shows at most two key rows at a time, groups rows into two-row pages, and after scrolling settles with a smooth animation onto the nearest page (including a height transition, detent-like); the compact summary is hidden while expanded. Per-key secondary actions (rename, reset label, show/hide value, delete) live in an overflow menu while switching stays the primary row action; loading uses skeletons, success feedback uses a transient toast, empty and provider-missing states provide guidance; colors are semantic theme tokens that follow DSH light/dark mode; on narrow screens (≤600px) the panel becomes a bottom sheet with touch-sized controls; delete retains the high-contrast inverse style in light mode and follows the theme in dark mode.
16. Provider auto-setup: when the plugin loads, and on open/refresh when settings are not yet ready, the client detects a missing `opencode-go` provider or missing `opencode-go.apiKeyEnv` in the active profile and writes only that missing config through `settings.mutate`; it prefers the first allowlisted credential reference already configured and otherwise uses `OPENCODE_GO_API_KEY`. Existing provider configuration is never overwritten, the default model is never changed, and read-only or rejected settings fall back to the manual provider guidance. Settings are still not modified by Add, Delete, or Rename.

## Acceptance criteria

- All six credential references are recognized in key order; the base three rows render always and `_4`–`_6` only when `configured !== false` or active. All configured keys' quotas are displayed simultaneously, with the host fetching them in parallel. The host returns only sanitized usage data and safe error text.
- Remaining percentages are derived from OpenCode Go's reported percent-used for each window (`remaining = 100 - used`), with reset metadata preserved.
- Switching writes only the provider's `apiKeyEnv` field through DSH's settings interface; the new key is used on the next LLM request. Automatic provider setup fills only a missing provider/`apiKeyEnv` (preferring a configured key ref) and never overwrites existing provider configuration or changes the default model. Adding, deleting, or renaming never mutate settings.
- The control opens a clickable dropdown anchored from the top-left, marks the active key, shows per-key remaining quotas, offers manual refresh, and polls while open/visible without overlapping requests.
- Add-key tests cover single and multiple keys, free-slot selection and ordering, skipping configured/non-writable slots, insufficient slots, all-six-occupied, partial failures, rejected/unavailable writes, no settings mutation/auto-switch, no key value in state/render/logs, and synchronous input clearing.
- Delete-key tests cover confirmation, host-side allowlist/configured/writable checks, active-key refusal, failures with safe messages, label removal, quota refresh, no settings mutation, and no value leaks.
- Rename tests cover save/persist across reloads/reset/Escape, label sanitization and safe React rendering, and no credential or settings changes.
- Resilience tests cover a per-key upstream failure remaining in its row while other keys and switching stay usable.
- Unit tests cover host lookup, six-ref allowlist, sanitization, errors, missing refs, caching/refresh/coalescing, client rendering, polling lifecycle (60s quota polling, no full settings read per tick, abort on close), switching and conflict handling, top-left placement, summary/overflow menus/toast/empty/provider guidance, Add (single/multiple), Delete, and Rename. Tests use mocks and never call the live API with real keys.
- Provider auto-setup tests cover missing-provider creation from an existing configured key, fallback to the base key reference when no key exists, leaving an existing provider untouched, read-only settings, and automatic invocation when the client plugin loads.
- The plugin is installed into the local DSH desktop profile and verified in the running Web GUI.

## Out of scope

- Overwriting an already configured slot or editing an existing credential value. Add only fills free writable slots; Delete only removes configured non-active slots.
- Automatic rotation/fallback between keys.
- Account balance/credits display: OpenCode Go documents no API-key-authenticated account balance endpoint; only the Go usage allowance is available.
- Changing the selected default model or provider choice.
