# opencode-go-switcher — Specification

## Background

The user maintains two (now three) OpenCode Go API keys to work around OpenCode Go's rolling usage limits. They need a local DSH (DeepSeek Harness) Web plugin that makes it fast to see how much of each key's OpenCode Go allowance is left and to switch the active key without editing config files by hand.

Credential references in DSH (values live only in the user's credentials store):

1. `OPENCODE_GO_API_KEY`
2. `OPENCODE_GO_API_KEY_2`
3. `OPENCODE_GO_API_KEY_3`

The active key for the `opencode-go` provider is stored in the `llm-pi-ai` settings namespace at `providers.opencode-go.apiKeyEnv`.

## User requirements

1. Installable local DSH Web plugin, usable from the desktop app's UI.
2. Clicking the plugin control opens a dropdown that lists the three key slots and shows which one is currently active.
3. Selecting another key makes it the active `opencode-go` API key for subsequent LLM requests, without restarting DSH and without hand-editing files.
4. The dropdown shows each key's live remaining OpenCode Go usage allowance, refreshed from OpenCode Go, for the rolling (5-hour), weekly, and monthly windows.
5. Provision for a third key: it must be recognized by the UI and host quota lookup. Keys are referenced by credential reference name only; key values are never displayed or returned to the browser.
6. The control must fit the existing DSH Web conversation composer-dock/status-row UI (not the crowded sidebar footer), support Chinese and English, and work in both light and dark themes.
7. Quota display must handle missing keys, invalid/expired keys, no subscription, rate limiting, network failures, and partially stale data without breaking the UI.
8. The plugin is local and self-contained: no new external dependencies, no arbitrary proxy endpoint, no permissive CORS, and no secrets in the repository or its logs.

## Acceptance criteria

- The three credential references are recognized in key order, and the host returns only sanitized usage data and safe error text.
- Remaining percentages are derived from OpenCode Go's reported percent-used for each window (`remaining = 100 - used`), with reset metadata preserved.
- Switching writes only the provider's `apiKeyEnv` field through DSH's settings interface; the new key is used on the next LLM request.
- The control opens a clickable dropdown in the DSH Web UI, marks the active key, shows per-key remaining quotas, offers manual refresh, and polls while open/visible without overlapping requests.
- Unit tests cover host lookup, sanitization, errors, missing refs, caching/refresh, client rendering, polling lifecycle, switching and conflict handling. Tests use mocks and never call the live API with real keys.
- The plugin is installed into the local DSH desktop profile and verified in the running Web GUI.
- Delivery includes a three-route independent blind review (two code-review-skill routes and one OCR delegate route) plus compliance with the deslop-please and Asyncband deslopify rules.

## Out of scope

- Editing, deleting, or creating key values in the UI.
- Automatic rotation/fallback between keys.
- Account balance/credits display: OpenCode Go documents no API-key-authenticated account balance endpoint; only the Go usage allowance is available.
- Changing the model or provider selection.
