# Status

Current package version: `0.1.0` (`package.json`).

## Test Suite

- Command: `bun test`
- Result: **44 pass, 0 fail** (240 `expect()` calls across 9 test files in happy-dom).

## Implemented

- **UI & layout** — Redesigned cobalt `#004AC6` / `#B4C5FF` light/dark panel matching `design/stitch_ai_side_panel_history/`: `280px` split history sidebar (`>= 720px`) / drawer (`< 720px`), search, Select mode, sticky Export/Delete/Cancel bar, Export & Share dialog (**Export all (.md)**), delete confirmation dialog, icon-only **Beside page** and **Close** header buttons, customizable `mobile-margin` (default `12px`), and compact inline `16px` copy button on messages.
- **Provider settings** — pluggable: the `provider` option takes any provider (`mount`, optional `finishSignIn`, `returningFromSignIn`). Default: a form for an OpenAI-compatible server. `page-side-agent/connect-llm-provider` wraps connect-llm-provider (OAuth PKCE with Otari and OpenRouter, a wallet, Anthropic and OpenAI keys) without depending on it. `renderProvider` is a shorthand, or `false` for none.
- **`@agent` routing** — Direct-to-LLM by default; typing `@` opens autocomplete for local and partner agents (`@demo-page`, `@deepwiki`, `@context7`, etc.).
- **Frameworks & themes** — `<page-side-agent>` custom element, React & Vue wrappers, Angular example, TypeScript declarations (`index.d.ts`, `react.d.ts`, `vue.d.ts`), and 5 theme adapters (`tailwind`, `bootstrap`, `bulma`, `foundation`, `pico`).
- **Examples** — Updated `minimal`, `css/*`, `react`, `vue`, and `angular` demos with 6 free no-auth MCP partners plus optional env-configured **Hermes** (`VITE_HERMES_MCP_URL` / `window.HERMES_MCP_URL`).
- **Docs & screenshots** — [docs/api.md](docs/api.md) (including RFCs/MVS), [ARCHITECTURE.md](ARCHITECTURE.md), [HOWTO.md](HOWTO.md), inline spec/RFC comments in `src/`, and 3 clickable screenshots in `docs/screenshots/`.

## Known Issues & Open Items

- **Dark-mode button contrast** — Primary cobalt buttons (`+ New chat`, `Connect`, `Done`) render dark label text on bright blue in dark mode (see `docs/screenshots/`).
- **Demo `links.json` 404** — In `examples/minimal/`, `examples/site/links.json` is missing (HTTP 404), so only `@demo-page` appears in the live `@` menu unless `partners` are loaded/configured on the page.
- **DeepWiki `repoName` casing** — DeepWiki MCP tool calls may preserve uppercase org names (e.g. `Alexandre-k/page-side-agent`); intentionally left unpatched in examples.
- **Untested live OAuth / paid providers** — Automated tests run against `browser://mock` in happy-dom; live Otari/OpenRouter/API-key flows require manual verification in a browser.
- **CDN links** — jsDelivr URLs in `README.md` activate once `0.1.0` is published to npm.
