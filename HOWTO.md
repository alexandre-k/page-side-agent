# How-To Guide

Common tasks for embedding, customizing, and extending `page-side-agent`. For the full option list and RFC/specification details, see [docs/api.md](docs/api.md).

## 1. Add the panel to your site

### Plain HTML

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/page-side-agent@0.1/src/panel.css">
<script type="module" src="https://cdn.jsdelivr.net/npm/page-side-agent@0.1/src/define.js"></script>

<button id="ask" type="button">Ask</button>
<page-side-agent
  name="Docs assistant"
  subtitle="Chat directly, or type @ for a helper."
  opener="#ask"
  agent-base="/agent/"
  accent="#004ac6"
  theme="auto"
  mobile-margin="12px">
</page-side-agent>
```

### React / Vue / Angular

- **React 18/19:** `import { PageSideAgent } from "page-side-agent/react"` (see [examples/react/](examples/react/)).
- **Vue 3:** `import { PageSideAgent } from "page-side-agent/vue"` (see [examples/vue/](examples/vue/)).
- **Angular:** add `CUSTOM_ELEMENTS_SCHEMA`, call `definePageSideAgent()`, and bind properties/events (see [examples/angular/](examples/angular/)).

## 2. Customize look, layout & copy

- **Accent & theme:** set `accent="#0066cc"` and `theme="light" | "dark" | "auto"`.
- **Framework theme adapters:** load one of `themes/{tailwind,bootstrap,bulma,foundation,pico}.css` after `panel.css`.
- **Mobile margin:** set `mobile-margin="16px"` (default `12px` at viewports `<= 720px`).
- **Hide optional UI:** add `no-history` to hide the conversation sidebar or `no-copy` to hide message copy buttons.
- **Translate or rename labels:** pass `el.labels = { close: "Fermer", beside: "À côté", ... }`.

## 3. Choose the AI provider

page-side-agent depends on no provider package. Set `provider` on the element/component (or
`createSidePanel`):

- **Default:** nothing to set. The settings show a form for an OpenAI-compatible server.
- **connect-llm-provider:** `provider: connectLlmProvider(clp, { wallet })`, with
  `import * as clp from "connect-llm-provider"` and
  `import { connectLlmProvider } from "page-side-agent/connect-llm-provider"`.
- **Your own:** `provider: { mount(container, ctx) { /* draw it, then ctx.saveSetup({router, key, model}) */ } }`,
  or the shorthand `renderProvider: (container, ctx) => {}`.
- **None:** `renderProvider: false` (for a site that pays for the model itself).

## 4. Plug in other agents (`@mention` routing)

Messages go straight to the connected LLM by default. Add partners so visitors can invoke them with `@handle` autocomplete:

```js
const el = document.querySelector("page-side-agent");
el.partners = [
  // Remote MCP server (no auth)
  { name: "DeepWiki", mcp: "https://mcp.deepwiki.com/mcp", use: "Public GitHub repo docs" },
  { name: "Context7", mcp: "https://mcp.context7.com/mcp", use: "Up-to-date library docs" },
  // Local MCP agent (http:// allowed on localhost / 127.0.0.1)
  { name: "My Agent", mcp: "http://localhost:8080/mcp", use: "Local tool tasks" },
  // Federated page-side-agent / nsdeploy site
  { name: "Other Site", network: "https://other.example/agent/", use: "Domain answers" },
];
```

Who answers a mention:
- `@partner-site` alone (one or more partner sites, nothing else): each named site answers the message itself, after the visitor's consent card. It receives only the message as typed, without the `@` names, and nothing else from the page or the chat. The reply shows each answer under the partner's name; a declined card or a site that can't be loaded is said plainly.
- `@this-site @partner` or `@mcp-server`: this site's front agent answers, with only the named partners' tools.

Requirements:
- Use `https://` URLs (or `http://` on `localhost` / `127.0.0.1`).
- Never embed API keys in partner URLs.
- Partner endpoints must allow CORS from your page's origin, including `MCP-Protocol-Version` and `Mcp-Session-Id` headers for MCP.

### Using Hermes (`hermes mcp serve`)

Configure the URL via environment variable or global so it stays optional:

- **Vite (React/Vue):** `VITE_HERMES_MCP_URL=http://localhost:8080/mcp npm run dev`
- **Plain HTML / Angular:** `<script>window.HERMES_MCP_URL = "http://localhost:8080/mcp";</script>`

### What the visitor sees while a turn runs

- The question shows in the chat and the box empties as soon as Send is pressed, and a status line with a clock says what is happening now: sending, loading this site's or a partner's agents, waiting for the visitor's OK on a consent card, waiting for the model, a partner answering.
- Under it, "Show what the agents are doing" opens the list of steps (closed by default): each agent, partner site, MCP server and model call, how long it took, and why a step failed or was skipped. The list stays folded above the answer, and comes back with the chat after a reload. It holds only names, hosts, model names, times and a cleaned error line: no request text, arguments, headers or keys.
- Sending the same words again while they are being answered starts no more work; the status line says they were already sent. Different words still go to the running turn as guidance.
- The words come from `TURN_WORDS` in `src/runtime/turn-steps.js`. To translate them, pass the same keys in the panel's `labels` (for example `stepConsent: "En attente de votre accord pour contacter {name}"`); `{name}`-style marks are filled in, and a key left out stays English. Labels changed later on the live `panel.labels` object show from the next status line.

## 5. Gate irreversible actions

```js
el.dialogs = {
  leave_note: {
    title: "Leave this note?",
    sentence: "The note is saved for the site owner.",
    confirm: "Leave the note",
    decline: "Don't leave it",
  },
};
el.reviewDetails = (action, args) =>
  action === "leave_note" && !args.text?.trim()
    ? { refusal: "The note cannot be empty." }
    : { Note: args.text };
```

## 6. Export conversations

- Visitors can click the header **Export** icon and choose **Copy Markdown**, **Download `.md`**, or **Export all (.md)** (`all-chats.md`).
- To send exports elsewhere (e.g. Notion, Confluence, your backend), set `onExport={(payload) => ...}` or listen for the `psa-export` DOM event.

## 7. Run examples & tests locally

```sh
# Plain HTML & CSS theme demos
python3 -m http.server 8000
# Open http://localhost:8000/examples/minimal/

# Tests
npm install
bun test
```
