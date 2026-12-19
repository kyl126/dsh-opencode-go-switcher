# Development standards

These standards apply to the `opencode-go-switcher` DSH client plugin.

## Architecture

- `index.js` is the host half. It is a root ESM module exporting `inject` and `apply(ctx)`; it registers one same-origin route and owns all credential resolution and upstream requests.
- `client.js` is the browser half. It is wrapped with `window.__ModuleLoader__.load({ id: 'opencode-go-switcher', factory(require) { ... } })`, uses only supplied host modules (React, `slots`, `remote`, `remote.settings`) and exposes no top-level side effects. It registers its control in the `conversation.composer.dock` slot with a fixed-position popup panel.
- Keep modules deep with narrow interfaces: hide HTTP, sanitization, polling, and DOM details behind a small set of named functions. Do not leak internal fields or depend on module cycles.
- No new package dependencies. Standard JS and Node built-ins only.

## Security and privacy

- Never read the credentials file directly. Resolve keys only through the host `credentials` service, for the three allowlisted references `OPENCODE_GO_API_KEY`, `OPENCODE_GO_API_KEY_2`, `OPENCODE_GO_API_KEY_3`.
- Never return, log, or put API key values (or raw upstream response bodies) in HTTP responses, errors, tests, fixtures, or the browser. Return only sanitized usage fields and safe error messages.
- The usage route is GET-only, same-origin, and accepts no upstream URL or credential ref from the client.
- Do not add permissive CORS headers. The browser only calls the local same-origin route.
- The client never edits settings files. Switching keys goes only through `ctx.remote.settings.mutate(...)` on the `llm-pi-ai` namespace.
- UI code must never persist credentials or API keys in browser storage or the DOM.

## Behaviour

- Polling only runs while the dropdown is open and the document is visible, never overlaps an in-flight request, and cleans up timers/listeners when closed or disposed.
- Use bilingual labels (`zh` and `en`) and accessible controls (keyboard open/close, Escape, focus, `aria-*` attributes).
- Handle loading, missing key, invalid/expired key, no-subscription, rate-limited, network error, and stale/partial data states without throwing.

## Tests

- Use Node's built-in `node:test` and `node:assert/strict`; tests must be deterministic and never perform real network calls or read real credentials.
- Cover host response shape, sanitization, upstream errors, missing refs, caching and forced refresh; cover client rendering, quota conversion, polling lifecycle, switching, settings conflict, and error states.

## Deslop rules

- Run `deslop-please` on this repository and fix its findings from first principles by deepening modules and narrowing interfaces, rather than suppressing or mechanically moving code.
- Prefer straightforward code and self-evident tests over speculative abstractions. Avoid code smells such as duplicated logic, feature envy, data clumps, primitive obsession, speculative generality, and repeated switches.
