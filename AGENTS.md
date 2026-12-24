# Development standards

These standards apply to the `dsh-opencode-go-switcher` DSH client plugin.

## Architecture

- `index.js` is the host half. It is a root ESM module exporting `inject` and `apply(ctx)`; it registers four same-origin exact routes (`/opencode-go-usage`, `/opencode-go-key`, `/opencode-go-key-delete`, `/opencode-go-key-value`) and owns all credential resolution, upstream requests, and credential writes/deletions.
- `client.js` is the browser half. It is wrapped with `window.__ModuleLoader__.load({ id: 'dsh-opencode-go-switcher', factory(require) { ... } })`, uses only supplied host modules (React, `slots`, `locale`, `remote`, `remote.settings`, `remote.credentials`) and exposes no top-level side effects. It registers its control in the `conversation.composer.dock` slot with a fixed-position popup panel whose right edge aligns to the trigger and which expands upward/left from the top-left, clamped to the viewport.
- Keep modules deep with narrow interfaces: hide HTTP, sanitization, polling, and DOM details behind a small set of named functions. Do not leak internal fields or depend on module cycles.
- No new package dependencies. Standard JS and Node built-ins only.

## Security and privacy

- Never read the credentials file directly. Resolve keys only through the host `credentials` service, for the six allowlisted references `OPENCODE_GO_API_KEY`, `OPENCODE_GO_API_KEY_2`, `OPENCODE_GO_API_KEY_3`, `OPENCODE_GO_API_KEY_4`, `OPENCODE_GO_API_KEY_5`, `OPENCODE_GO_API_KEY_6`.
- Never return, log, persist, or put API key values (or raw upstream response bodies) in HTTP responses, errors, tests, fixtures, logs, storage, DOM text, ARIA, or labels. Return only sanitized usage fields and safe error messages. The single exception is `GET /opencode-go-key-value`, which may return one explicitly requested allowlisted ref after a trusted same-origin request; the client keeps that value only in transient state for an explicit Show click.
- The usage route is GET-only, same-origin, and accepts no upstream URL or credential ref from the client.
- Do not add permissive CORS headers. The browser only calls local same-origin routes.
- The client never edits settings files. Switching keys goes only through `ctx.remote.settings.mutate(...)` on the `llm-pi-ai` namespace, and only from the explicit user-triggered switch button. Adding, deleting, or renaming must never call `settings.mutate` or change `apiKeyEnv`. Never auto-switch keys.
- Adding keys is allowed to keep transient key values in a masked, uncontrolled input/textarea. Read and synchronously clear the input before any async work; split the input into one or more values, freshly call `remote.credentials.describe` over all six refs, and write each value through the host `POST /opencode-go-key` route only to slots with `configured === false && writable === true`, in order. Never overwrite a configured or non-writable slot; refuse the batch when free slots are fewer than values; treat all-occupied and partial-write failures as safe errors. Raw values must never enter controller state, React state, storage, labels, DOM text, ARIA, or logs.
- Deleting keys goes only through the host `POST /opencode-go-key-delete` route with one allowlisted ref. The host re-checks that the slot is configured and writable and refuses the currently active `opencode-go` ref (using the optional settings service when available); the client disables delete for the active ref and requires inline confirmation. The route calls `credentials.unset(ref)` and returns no value. A successful delete removes any local display label and refreshes quotas; failures use fixed safe messages. Delete never mutates settings or switches keys.
- UI code must never persist credentials or API keys in browser storage or the DOM. Display labels are non-secret, may be stored only under the namespaced `opencode-go-switcher:labels` localStorage key with try/catch and an in-memory fallback, and must be trimmed, control-character-stripped, length-capped, and rendered as plain text by React.

## Behaviour

- Polling only runs while the dropdown is open and the document is visible, never overlaps an in-flight request, and cleans up timers/listeners when closed or disposed. Quota polling runs every 60s; full `settings.describe()` reads happen only on open, manual refresh, visibility resume, user actions, or as a retry while settings are unavailable. Closing the panel aborts an in-flight quota request.
- The host caches usage per ref for 90s and coalesces concurrent in-flight fetches for the same ref; concurrent requests share one upstream call.
- The popup's fixed-position placement anchors its right edge to the trigger's right edge and expands upward/left, clamped inside the viewport; a zero-size trigger rect uses the safe CSS fallback.
- Base key rows `_1`–`_3` always render; `_4`–`_6` render only when configured (`state.refs[ref].configured !== false`) or active.
- All configured keys' quotas are displayed together; the host fetches configured refs in parallel.
- UI structure: an active-key summary card at the top; the panel opens collapsed by default (only the active summary is shown, and the summary is not rendered while the list is expanded), with a header toggle that expands/collapses the full list and resets to collapsed when reopened; the expanded list is paginated into pages of at most two rows, scroll-snapped with smooth page/height animation to the nearest page; the row's primary action is switch (a badge for the active key); secondary actions (rename, reset label, show/hide value, delete) stay inside a per-row overflow menu; loading rows use skeletons; success feedback uses a transient toast cleared after 4 seconds; empty and provider-missing states show guidance. Colors come from semantic `--ogs-*` tokens mapped to DSH theme variables; buttons keep the requested black/white high-contrast treatment in light mode and follow DSH dark mode. At ≤600px the panel is a bottom sheet with touch-sized controls.
- Use bilingual labels (`zh` and `en`) and accessible controls (keyboard open/close, Escape, focus, `aria-*` attributes). Escape in a rename input cancels rename without closing the panel. Closing the panel, cancelling, success, or failure clears the transient Add input and resets the form state.
- Handle loading, missing key, invalid/expired key, no-subscription, rate-limited, network error, and stale/partial data states without throwing. A per-key quota failure stays in its row and must not set the panel-wide settings error or block switching; only settings-level failures show a banner and disable switching.
- Add, Delete, and Rename preserve the current active ref, `apiKeyEnv`, and all other settings. A successful Add closes/resets the form, records only the chosen refs for the success text, and forces a quota refresh. A successful Delete clears confirmation state, removes the ref's label, records the deleted ref for the success text, and refreshes quotas. Deleting the active key is refused until another key is explicitly switched to.

## Tests

- Use Node's built-in `node:test` and `node:assert/strict`; tests must be deterministic and never perform real network calls or read real credentials. Use pure helpers for transient input read/clear tests instead of jsdom.
- Cover host response shape, six-ref allowlist, sanitization, upstream errors, missing refs, caching/forced refresh/coalescing; cover client rendering, optional extra rows, quota conversion, polling lifecycle (60s quota polling, settings sync triggers, abort on close), switching, settings conflict, top-left placement, collapsed summary vs expanded list, two-row page grouping, overflow-menu/toast/empty/provider guidance, Add-key single/multiple slot selection/ordering/insufficient-slots/all-occupied/partial failure/rejected/unavailable/no-settings-mutation/no-secret-leak/input-clearing, Delete-key confirmation/active-refusal/host errors/label-removal/no-settings-mutation/no-secret-leak, Rename save/persist/reset/Escape/safe rendering, per-key failure resilience, and error states.

## Deslop rules

- Run `deslop-please` on this repository and fix its findings from first principles by deepening modules and narrowing interfaces, rather than suppressing or mechanically moving code.
- Prefer straightforward code and self-evident tests over speculative abstractions. Avoid code smells such as duplicated logic, feature envy, data clumps, primitive obsession, speculative generality, and repeated switches.
