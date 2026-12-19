# Development standards

These standards apply to the `opencode-go-switcher` DSH client plugin.

## Architecture

- `index.js` is the host half. It is a root ESM module exporting `inject` and `apply(ctx)`; it registers one same-origin route and owns all credential resolution and upstream requests.
- `client.js` is the browser half. It is wrapped with `window.__ModuleLoader__.load({ id: 'opencode-go-switcher', factory(require) { ... } })`, uses only supplied host modules (React, `slots`, `locale`, `remote`, `remote.settings`, `remote.credentials`) and exposes no top-level side effects. It registers its control in the `conversation.composer.dock` slot with a fixed-position popup panel whose right edge aligns to the trigger and which expands upward/left from the top-left, clamped to the viewport.
- Keep modules deep with narrow interfaces: hide HTTP, sanitization, polling, and DOM details behind a small set of named functions. Do not leak internal fields or depend on module cycles.
- No new package dependencies. Standard JS and Node built-ins only.

## Security and privacy

- Never read the credentials file directly. Resolve keys only through the host `credentials` service, for the six allowlisted references `OPENCODE_GO_API_KEY`, `OPENCODE_GO_API_KEY_2`, `OPENCODE_GO_API_KEY_3`, `OPENCODE_GO_API_KEY_4`, `OPENCODE_GO_API_KEY_5`, `OPENCODE_GO_API_KEY_6`.
- Never return, log, persist, or put API key values (or raw upstream response bodies) in HTTP responses, errors, tests, fixtures, logs, storage, DOM text, ARIA, or labels. Return only sanitized usage fields and safe error messages.
- The usage route is GET-only, same-origin, and accepts no upstream URL or credential ref from the client.
- Do not add permissive CORS headers. The browser only calls the local same-origin route.
- The client never edits settings files. Switching keys goes only through `ctx.remote.settings.mutate(...)` on the `llm-pi-ai` namespace, and only from the explicit user-triggered switch button. Adding a key and renaming a display label must never call `settings.mutate` or change `apiKeyEnv`. Never auto-switch keys.
- Adding a key is allowed to keep a transient key value in an uncontrolled password input. Read and synchronously clear the input before any async work; submit only the cleared value to `remote.credentials.set(ref, value)` after a fresh `remote.credentials.describe` over all six refs. Choose only a slot with `configured === false && writable === true`; never overwrite a configured or non-writable slot, and treat an all-occupied result as a safe error. The raw value must never enter controller state, React state, storage, labels, DOM text, ARIA, or logs.
- UI code must never persist credentials or API keys in browser storage or the DOM. Display labels are non-secret, may be stored only under the namespaced `opencode-go-switcher:labels` localStorage key with try/catch and an in-memory fallback, and must be trimmed, control-character-stripped, length-capped, and rendered as plain text by React.

## Behaviour

- Polling only runs while the dropdown is open and the document is visible, never overlaps an in-flight request, and cleans up timers/listeners when closed or disposed.
- The popup's fixed-position placement anchors its right edge to the trigger's right edge and expands upward/left, clamped inside the viewport; a zero-size trigger rect uses the safe CSS fallback.
- Base key rows `_1`–`_3` always render; `_4`–`_6` render only when configured (`state.refs[ref].configured !== false`) or active.
- Use bilingual labels (`zh` and `en`) and accessible controls (keyboard open/close, Escape, focus, `aria-*` attributes). Escape in a rename input cancels rename without closing the panel. Closing the panel, cancelling, success, or failure clears the transient Add input and resets the form state.
- Handle loading, missing key, invalid/expired key, no-subscription, rate-limited, network error, and stale/partial data states without throwing. A per-key quota failure stays in its row and must not set the panel-wide settings error or block switching; only settings-level failures show a banner and disable switching.
- Add and Rename preserve the current active ref, `apiKeyEnv`, and all other settings. A successful Add closes/resets the form, records only the chosen ref for the success text, and forces a quota refresh.

## Tests

- Use Node's built-in `node:test` and `node:assert/strict`; tests must be deterministic and never perform real network calls or read real credentials. Use pure helpers for transient input read/clear tests instead of jsdom.
- Cover host response shape, six-ref allowlist, sanitization, upstream errors, missing refs, caching and forced refresh; cover client rendering, optional extra rows, quota conversion, polling lifecycle, switching, settings conflict, top-left placement, Add-key slot selection/all-occupied/rejected/unavailable/no-settings-mutation/no-secret-leak/input-clearing, Rename save/persist/reset/Escape/safe rendering, per-key failure resilience, and error states.

## Deslop rules

- Run `deslop-please` on this repository and fix its findings from first principles by deepening modules and narrowing interfaces, rather than suppressing or mechanically moving code.
- Prefer straightforward code and self-evident tests over speculative abstractions. Avoid code smells such as duplicated logic, feature envy, data clumps, primitive obsession, speculative generality, and repeated switches.
