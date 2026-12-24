# Architecture

`page-side-agent` is a zero-backend, browser-executed AI side panel built as a standard Web Component (`<page-side-agent>`) with thin framework wrappers and an embedded `nsdeploy`-derived agent runtime.

## Layers

```
Host page (HTML / React / Vue / Angular)
  └─ src/element.js, src/react.js, src/vue.js   # Custom element & framework adapters
       └─ src/index.js / src/panel.js           # Panel shell, history sidebar, dialogs, export
            ├─ src/history.js                   # localStorage chat store & Markdown export
            ├─ src/provenance.js                # Human-readable turn trace formatter
            ├─ src/panel.css + src/themes/*.css # Design tokens & 5 framework adapters
            └─ src/mount.js                     # Boots runtime & wires confirmation/guard hooks
                 └─ src/runtime/                # Browser agent runtime (nsdeploy + edits)
                      ├─ engine.js              # Manifest discovery, HOCON compile, federation
                      ├─ runner.js              # Tool loop, mention gating, step limits
                      ├─ mentions.js            # @handle parsing & autocomplete candidates
                      ├─ partners.js            # Partner normalization & link_roles persistence
                      ├─ llm.js                 # OpenAI-compatible streaming client
                      ├─ mcp.js                 # MCP 2025-06-18 client (JSON-RPC 2.0 / SSE)
                      ├─ actions.js             # JSON Schema-validated website_* tools
                      ├─ cruse.js               # CRUSE generative-UI & AAOSA envelopes
                      ├─ sandbox.js             # Worker sandbox + optional SRI verification
                      ├─ trusted-types.js       # Single Trusted Types policy ("agentify-website")
                      └─ ui.js                  # Chat composer, @menu, settings & provider slot
```

## Key Flows

1. **Boot & discovery** — On first open, `mount.js` calls `runtime/index.js` (`boot()`), which fetches `${agentBase}/agent-manifest.json` (`.well-known/nsdeploy.json` convention), compiles the HOCON network, registers local `actions.agentTools`, and applies configured `partners`.
2. **Direct LLM vs `@agent` routing** — By default, messages go straight to the connected LLM (`agents: []` in `engine.js`, direct `model_call` streaming in `execution-stream.js`). Typing `@handle` activates `mentions.js`, which passes `mentionedHosts` to `runner.js` to unlock that agent's MCP, remote, or site-action tools for the turn.
3. **Provider & auth** — `ui.js` mounts the site's provider (`provider` option) in the settings: by default `providers/own-server.js`, a form for an OpenAI-compatible server. `providers/connect-llm-provider.js` adapts connect-llm-provider, which the site passes in (page-side-agent has no dependency on it). `renderProvider` is a shorthand, or `false` for none. Keys stay in browser storage and are never sent to the site server or peer networks.
4. **Irreversible actions & private context** — Site actions marked `irreversible` pause for the host page's confirmation dialog (`dialogs` / `reviewDetails`). `sly_data` values (such as booking codes) are filtered by `slyData: { reads, writes }` and `allow.*` rules and never enter LLM prompts.
5. **Cross-site federation** — Peer `network` or `mcp` partners require visitor consent, run in the visitor's browser under the caller's model and step limit, and must expose CORS headers.
6. **History & export** — `ChatHistoryStore` persists conversations in `localStorage` under `${storageKey}:chats` and exports single or all chats to Markdown (`.md`) or via `onExport` / `psa-export`.

## Standards & Specifications

- **Minimum Viable Specification for a Worldwide Agentic Web (MVS)** (`nsdeploy` protocol, Spec §4 publisher-funded routers, `website_*` tools, `sly_data`, cross-site consent).
- **MCP `2025-06-18`** (JSON-RPC 2.0 over HTTP/SSE), **OAuth 2.0 (RFC 6749)** + **PKCE (RFC 7636, S256)**, **OpenAI-compatible Chat Completions API**, bounded **JSON Schema**, **W3C Trusted Types**, **W3C Subresource Integrity (SRI)**, **W3C Custom Elements**, **Fetch/CORS**, and **WAI-ARIA**.

See [docs/api.md](docs/api.md) for the full API reference and standards breakdown.
