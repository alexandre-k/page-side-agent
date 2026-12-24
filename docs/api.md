# page-side-agent API Reference

`page-side-agent` is a framework-agnostic, customizable side-panel AI assistant shipped as a standard Web Component (`<page-side-agent>`), plus wrappers for **React** and **Vue**, and direct support for **Angular** and plain HTML.

Every visual token, label, slot, partner agent, export destination, and even the AI provider in the settings can be customized or replaced. page-side-agent depends on no provider package.

---

## Table of Contents

- [Installation & Entry Points](#installation--entry-points)
- [Quick Start by Framework](#quick-start-by-framework)
  - [Plain HTML](#plain-html)
  - [React (18 & 19)](#react-18--19)
  - [Vue 3](#vue-3)
  - [Angular](#angular)
- [HTML Attributes & Properties](#html-attributes--properties)
- [Methods & Read-only Getters](#methods--read-only-getters)
- [Events](#events)
- [Slots](#slots)
- [AI providers](#ai-providers)
- [Customizing Copy (`LABELS`)](#customizing-copy-labels)
- [Customizing Appearance (CSS Tokens & Themes)](#customizing-appearance-css-tokens--themes)
- [Partner Agents & `@mention` Routing](#partner-agents--mention-routing)
- [Conversation History & Export](#conversation-history--export)
- [Confirming Irreversible Actions](#confirming-irreversible-actions)
- [Programmatic API (`createSidePanel` / `SidePanel`)](#programmatic-api-createsidepanel--sidepanel)
- [Standards, RFCs & Specifications](#standards-rfcs--specifications)

---

## Installation & Entry Points

```sh
npm install page-side-agent
```

| Import path | Purpose |
|---|---|
| `page-side-agent` | Programmatic API: `createSidePanel`, `SidePanel`, `LABELS`, `mountAgent`, `drawStarters`, `dialogContent`, `openDialog`, `returningFromSignIn` |
| `page-side-agent/define` | Side-effect import that registers `<page-side-agent>` |
| `page-side-agent/element` | `PageSideAgentElement` and `definePageSideAgent(tag)` for custom tag names |
| `page-side-agent/react` | `<PageSideAgent>` component for React 18 & 19 |
| `page-side-agent/vue` | `<PageSideAgent>` component for Vue 3 |
| `page-side-agent/panel.css` | Base panel stylesheet |
| `page-side-agent/themes/*.css` | Optional theme adapters: `tailwind`, `bootstrap`, `bulma`, `foundation`, `pico` |
| `page-side-agent/provenance` | `TurnProvenance` helper |
| `page-side-agent/runtime` | Browser agent runtime |

---

## Quick Start by Framework

### Plain HTML

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/page-side-agent@0.1/src/panel.css">
<script type="module" src="https://cdn.jsdelivr.net/npm/page-side-agent@0.1/src/define.js"></script>

<button id="ask" type="button">Ask</button>
<page-side-agent
  id="agent"
  name="Docs assistant"
  subtitle="Chat directly, or type @ for a helper."
  opener="#ask"
  agent-base="/agent/"
  accent="#004ac6"
  theme="auto"
  mobile-margin="12px"
  welcome="Ask anything directly, or type @ to bring in a helper.">
  <p slot="settings">Your custom note or controls appear here.</p>
</page-side-agent>
```

### React (18 & 19)

```jsx
import { useRef } from "react";
import { PageSideAgent } from "page-side-agent/react";
import "page-side-agent/panel.css";

export function App() {
  const agent = useRef(null);
  return (
    <>
      <button onClick={() => agent.current?.open()}>Open assistant</button>
      <PageSideAgent
        ref={agent}
        name="Docs assistant"
        subtitle="Chat directly, or type @ for a helper."
        agentBase="/agent/"
        accent="#004ac6"
        theme="light"
        mobileMargin="12px"
        partners={[
          { name: "DeepWiki", mcp: "https://mcp.deepwiki.com/mcp", use: "Questions about this repo" },
        ]}
        starters={[{ label: "@deepwiki How does this work?" }]}
        onExport={(payload) => console.log("Exported", payload.app, payload.chats.length)}
        settings={<p>Custom settings content</p>}
      />
    </>
  );
}
```

### Vue 3

```vue
<script setup>
import { ref } from "vue";
import { PageSideAgent } from "page-side-agent/vue";
import "page-side-agent/panel.css";

const agent = ref(null);
const partners = [
  { name: "DeepWiki", mcp: "https://mcp.deepwiki.com/mcp", use: "Questions about this repo" },
];
</script>

<template>
  <button @click="agent.open()">Open assistant</button>
  <PageSideAgent
    ref="agent"
    name="Docs assistant"
    agent-base="/agent/"
    accent="#004ac6"
    theme="auto"
    mobile-margin="12px"
    :partners="partners"
    @export="(payload) => console.log(payload)"
  >
    <p>Custom settings content</p>
  </PageSideAgent>
</template>
```

### Angular

```ts
import { Component, CUSTOM_ELEMENTS_SCHEMA } from "@angular/core";
import { definePageSideAgent } from "page-side-agent/element";

definePageSideAgent();

@Component({
  selector: "app-root",
  standalone: true,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <button (click)="agent.open()">Open assistant</button>
    <page-side-agent
      #agent
      name="Docs assistant"
      agent-base="/"
      sandbox-worker-url="/sandbox-worker.js"
      [attr.accent]="accent"
      [attr.theme]="theme"
      [attr.mobile-margin]="'12px'"
      [partners]="partners"
      (psa-export)="onExport($event)">
      <p slot="settings">Custom settings content</p>
    </page-side-agent>
  `,
})
export class AppComponent {
  accent = "#004ac6";
  theme = "auto";
  partners = [{ name: "DeepWiki", mcp: "https://mcp.deepwiki.com/mcp", use: "Repo docs" }];
  onExport(e: Event) { console.log((e as CustomEvent).detail); }
}
```

### Registering your own tag name

```js
import { definePageSideAgent } from "page-side-agent/element";

definePageSideAgent("my-site-assistant");
// Now use <my-site-assistant>…</my-site-assistant>
```

In React or Vue, pass `tag="my-site-assistant"` to `<PageSideAgent>`.

---

## HTML Attributes & Properties

### Attributes (all optional)

| Attribute | React / Vue prop | Type | Default | Description |
|---|---|---|---|---|
| `name` | `name` | `string` | `"Ask this page"` | Panel heading title. |
| `subtitle` | `subtitle` | `string` | `"Ask a question about this page in plain words."` | Secondary line under the title. |
| `agent-base` | `agentBase` | `string` | `"./"` | Directory containing `agent-manifest.json` and network files. |
| `opener` | `opener` | `string` | — | CSS selector for a button that toggles the panel. |
| `welcome` | `welcome` | `string` | `""` | Welcome card text shown above starter chips. |
| `greeting` | `greeting` | `string` | — | Replaces the runtime's initial assistant greeting. |
| `storage-key` | `storageKey` | `string` | `"psa"` | Prefix for `localStorage` keys (width, height, docking, chats). |
| `accent` | `accent` | `string` | `#004ac6` / `#b4c5ff` | Primary accent color (sets `--psa-accent`). |
| `theme` | `theme` | `"auto" \| "light" \| "dark"` | `"auto"` | Forces light/dark color scheme or follows OS preference. |
| `default-width` | `defaultWidth` | `number \| string` | `760` (`440` w/o history) | Initial panel width in px when no saved width exists. |
| `mobile-margin` | `mobileMargin` | `number \| string` | `"12px"` | Outer margin around the panel on viewports `<= 720px`. |
| `no-history` | `noHistory` | boolean attr | `false` | Hides the conversation history sidebar and toggle. |
| `no-copy` | `noCopy` | boolean attr | `false` | Hides the compact copy icon button on chat messages. |
| `no-provenance` | `noProvenance` | boolean attr | `false` | Disables the "How this answer was made" breakdown. |
| `open` | `open` | boolean attr | `false` | Opens/closes the panel reactively. |
| `partners` | `partners` | JSON string (attr) / array (prop) | `[]` | Partner MCP servers or agent networks. |
| `sandbox-worker-url` | `sandboxWorkerUrl` | `string` | bundled worker | Custom URL for `sandbox-worker.js` (e.g. for Angular). |

### JS Properties (set on the element or passed as React/Vue props)

| Property | Type | Description |
|---|---|---|
| `labels` | `Partial<Labels>` | Override or translate any UI string. |
| `starters` | `Starter[]` | One-tap prompt chips: `{ label, prompt?, run?(panel) }`. |
| `partners` | `Partner[]` | `[{ name, mcp?, network?, use? }]`. |
| `dialogs` | `Record<string, DialogWords>` | Confirmation dialog copy per irreversible action. |
| `reviewDetails` | `(action, args) => Record<string, string> \| { refusal: string }` | Extra labeled rows or refusal reason before confirmation. |
| `guard` | `async (engine) => void` | Policy check run before contacting partner sites. |
| `provenance` | `false \| { siteName?, agents?, tools? }` | Custom display names for provenance summaries. |
| `provider` | `Provider \| null` | The AI provider in Assistant settings (see [AI providers](#ai-providers)). Default: `ownServerProvider()`. |
| `renderProvider` | `false \| (container, context) => void` | Shorthand for `provider: { mount }`, or `false` for no picker. |
| `onTurn` | `(detail) => void` | Called after each turn with `{ question, steps, seconds, reply, raw, error? }`. |
| `onExport` | `(payload: ExportPayload) => boolean \| void \| Promise<…>` | Custom handler for the **Export & share** dialog. Return `false` to cancel the default Markdown download/copy. |

---

## Methods & Read-only Getters

Available on `<page-side-agent>` (and on the React `ref` / Vue exposed ref):

| Member | Description |
|---|---|
| `open(prefill?: string): Promise<engine \| null>` | Opens the panel, boots the runtime on first open, and optionally prefills the input box. |
| `close(): void` | Closes the panel. |
| `toggle(): void` | Toggles open/closed state. |
| `engine` *(getter)* | The booted runtime `Engine`, or `null` before first open. |
| `panel` *(getter)* | The underlying `SidePanel` instance (`setAccent`, `setTheme`, `setShowHistory`, `setShowCopy`, `setDefaultWidth`, `setMobileMargin`, `setSelectMode`, `renderHistory`, `clearChats`, `settings`, `showToast`, `status`, `say`). |

---

## Events

All events bubble from `<page-side-agent>`:

| Event | `event.detail` | When it fires |
|---|---|---|
| `psa-open` | — | Panel opens. |
| `psa-close` | — | Panel closes. |
| `psa-ready` | `{ engine }` | Runtime finishes booting. |
| `psa-turn` | `{ question, steps, seconds, reply?, raw?, error? }` | After a chat turn finishes or fails. |
| `psa-export` | `ExportPayload` | When the visitor clicks **Export** in **Export & share**. |

---

## Slots

| Slot | Location |
|---|---|
| `slot="settings"` *(React: `settings` prop, Vue: default slot)* | Inside **Assistant settings**, immediately below the provider picker and above **How your assistant works**. |

---

## AI providers

The picker in Assistant settings comes from a **provider**, and page-side-agent depends on none. With no `provider`, the panel uses `ownServerProvider()`: a form for an OpenAI-compatible server (address, key, model) that saves the setup in the browser.

### connect-llm-provider

Sign-in with Otari or OpenRouter (OAuth with PKCE), a credits wallet, and pasted keys. Install `connect-llm-provider` yourself and pass the module in; the adapter imports nothing:

```js
import * as clp from "connect-llm-provider";
import { connectLlmProvider } from "page-side-agent/connect-llm-provider";

el.provider = connectLlmProvider(clp, {
  wallet: { app: "my-site" },          // optional: a credits wallet such as Packetwraith Pay
  ownProviders: ["anthropic", "openai"] // the paste-a-key providers under "Use my own model"
});
```

Without a bundler, load it with an import map or a full URL: `import * as clp from "https://cdn.jsdelivr.net/npm/connect-llm-provider@0.5/src/index.js"`.

### A provider of your own

```js
el.provider = {
  name: "My gateway",
  setupMessage: "To start, paste your gateway key in ⚙ Assistant settings.", // optional
  mount(container, ctx) {
    // Draw your picker in container, then:
    //   ctx.saveSetup({ router, key, model })  keep it in this browser and use it
    //   ctx.connected({ name: "My gateway" })   say so in the chat and close the settings
  },
  // Optional, for a sign-in that leaves the page and comes back:
  async finishSignIn() { return null; },        // end it before the assistant boots
  returningFromSignIn(location, sessionStorage) { return false; }, // open the panel by itself
};
```

See [src/providers/connect-llm-provider.js](../src/providers/connect-llm-provider.js) for a full example.

### Shorthand: a `renderProvider` callback

```js
const el = document.querySelector("page-side-agent");
el.renderProvider = (container, { engine, manifest, applySetup, closeSettings, setHint }) => {
  const input = document.createElement("input");
  input.type = "password";
  input.placeholder = "Paste your API key";

  const btn = document.createElement("button");
  btn.textContent = "Connect";
  btn.addEventListener("click", () => {
    const ok = applySetup({
      router: "https://api.openai.com/v1",
      model: "gpt-4o-mini",
      key: input.value.trim(),
    });
    if (ok) closeSettings();
  });

  container.append(input, btn);
};
```

`context` passed to `mount(container, context)` and `renderProvider(container, context)`:

| Field | Type | Description |
|---|---|---|
| `engine` | `Engine` | Active runtime engine. |
| `manifest` | `object` | Loaded `agent-manifest.json`. |
| `applySetup(setup)` | `({ router?, model?, key? }) => boolean` | Applies a new provider setup live and updates the `"Answers with …"` summary. Returns `false` if rejected (e.g. sends a visitor key to a publisher-funded route). |
| `saveSetup(setup, { name }?)` | `({ router?, model?, key? }) => boolean` | Keeps the setup in this browser (it survives a reload) and applies it. |
| `useSaved()` | `() => void` | Applies the setup saved in this browser again, after the provider saved one itself. |
| `savedSetup()` | `() => { router, model, key }` | The setup saved in this browser, or applied in this tab. |
| `connected({ name?, model? })` | `(object?) => void` | Says in the chat that the visitor is connected, and closes the settings. |
| `isSiteRoute(router)` | `(string) => boolean` | Whether a router is the route this site pays for (never send a visitor key there). |
| `signInResult` | `object \| null` | What `finishSignIn()` returned as the page loaded. |
| `siteName` | `string` | The site's name, from its manifest. |
| `openSettings()` | `() => void` | Opens the settings sheet. |
| `closeSettings()` | `() => void` | Closes the settings sheet and focuses the chat input. |
| `setHint(text?, cls?)` | `(string?, string?) => void` | Shows a status/warning note below your provider UI (`cls = "warn"` for warnings). |

### No picker (`renderProvider = false`)

Use this when your site provides a publisher-funded route or manages credentials externally:

```js
el.renderProvider = false;
```

Or combine it with `slot="settings"` to mount a declarative Web Component, React, Vue, or Angular component of your own right in the settings sheet.

---

## Customizing Copy (`LABELS`)

Every visible string in the panel shell is in `LABELS` (exported from `page-side-agent`):

```js
import { LABELS } from "page-side-agent";

el.labels = {
  title: "Help center",
  subtitle: "Ask anything about your workspace.",
  chats: "Conversations",
  newChat: "Start new",
  searchChats: "Filter conversations",
  select: "Manage",
  exportBtn: "Export",
  deleteBtn: "Remove",
  cancel: "Cancel",
  placeholder: "Ask anything, or type @ for an agent",
  howItWorks: "How your assistant works",
  answersWith: "Answers with",
  change: "Change",
  downloadAllMarkdown: "Export all (.md)",
};
```

See `Labels` in [index.d.ts](../index.d.ts) for the complete list of keys.

---

## Customizing Appearance (CSS Tokens & Themes)

Override any `--psa-*` variable on `.psa-panel`, `.psa-review`, or `:root`:

| Token | Default (light / dark) | Purpose |
|---|---|---|
| `--psa-bg` | `#faf8ff` / `#11131b` | Outer panel / settings background |
| `--psa-s1` | `#ffffff` / `#0c0e16` | Primary surface (chat pane, inputs, cards) |
| `--psa-s2` | `#f3f3fe` / `#191b23` | Secondary surface (history sidebar, composer field) |
| `--psa-s3` | `#ededf9` / `#1d1f27` | Hover / subtle container tint |
| `--psa-ink` | `#191b23` / `#e1e2ed` | Primary text |
| `--psa-mute` | `#434655` / `#c3c6d7` | Secondary / muted text |
| `--psa-outline` | `#737686` / `#8d90a0` | Strong border |
| `--psa-line` | `#c3c6d7` / `#434655` | Hairline structural border |
| `--psa-accent` | `#004ac6` / `#b4c5ff` | Primary accent color |
| `--psa-on-accent` | `#ffffff` / `#002a78` | Text/icons on accent |
| `--psa-ok` | `#15803d` / `#4ade80` | Success / done status |
| `--psa-busy` | `#2563eb` / `#b4c5ff` | Working / busy status |
| `--psa-warn` | `#b45309` / `#f59e0b` | Warning / consent tint |
| `--psa-bad` | `#ba1a1a` / `#ffb4ab` | Destructive / error |
| `--psa-font` | `"Instrument Sans", system-ui, …` | UI font |
| `--psa-font-display` | `"Red Hat Display", …` | Heading font |
| `--psa-font-mono` | `"Source Code Pro", ui-monospace, …` | Timestamps & technical log font |
| `--psa-fast` | `100ms ease-out` | Transition timing |
| `--psa-radius` | `8px` | Control corner radius |
| `--psa-pill` | `9999px` | Pill/switch radius |
| `--psa-mobile-margin` | `12px` | Outer margin on viewports `<= 720px` |

### Bundled CSS framework themes

Load one after `panel.css`:

- `page-side-agent/themes/tailwind.css`
- `page-side-agent/themes/bootstrap.css`
- `page-side-agent/themes/bulma.css`
- `page-side-agent/themes/foundation.css`
- `page-side-agent/themes/pico.css`

---

## Partner Agents & `@mention` Routing

By default, messages typed in the chat bar go **straight to the connected LLM** without invoking any agent or tool. Type `@` in the chat bar to autocomplete and route to a specific helper (for example `@deepwiki`, `@context7`, or `@hermes`).

You can plug in additional agents in three ways:

### 1. Remote MCP servers (hosted or local)

Any [Model Context Protocol](https://modelcontextprotocol.io) server over HTTP/Streamable HTTP can be added via `partners`:

```js
const el = document.querySelector("page-side-agent");
el.partners = [
  // Public hosted MCP servers (no auth)
  { name: "DeepWiki", mcp: "https://mcp.deepwiki.com/mcp", use: "Public GitHub repo docs" },
  { name: "Context7", mcp: "https://mcp.context7.com/mcp", use: "Up-to-date library docs" },
  { name: "Cloudflare Docs", mcp: "https://docs.mcp.cloudflare.com/mcp", use: "Cloudflare API docs" },
  { name: "Microsoft Learn", mcp: "https://learn.microsoft.com/api/mcp", use: "Microsoft Learn guides" },
  { name: "Hugging Face", mcp: "https://huggingface.co/mcp", use: "ML models and datasets" },
  { name: "Firecrawl", mcp: "https://mcp.firecrawl.dev/v2/mcp", use: "Extract readable web pages" },

  // Local MCP agent (http:// is allowed on localhost / 127.0.0.1)
  { name: "My Local Agent", mcp: "http://localhost:8080/mcp", use: "Delegate local tasks" },
];
```

You can also pass `partners` as a JSON attribute in plain HTML:

```html
<page-side-agent
  partners='[{"name":"Context7","mcp":"https://mcp.context7.com/mcp","use":"Library docs"}]'>
</page-side-agent>
```

Each partner's `name` is normalized into an `@handle` slug (for example `"Cloudflare Docs"` → `@cloudflare-docs`). Duplicate names are disambiguated automatically (`@helper`, `@helper-2`).

### 2. Configurable / self-hosted agents (e.g. Hermes)

For agents that run on a user-specific URL (such as `hermes mcp serve`), read the URL from an environment variable or global and include the entry only when configured:

```js
// React / Vue (Vite): VITE_HERMES_MCP_URL=http://localhost:8080/mcp npm run dev
const hermesUrl = import.meta.env.VITE_HERMES_MCP_URL || "";

// Plain HTML / Angular: <script>window.HERMES_MCP_URL = "http://localhost:8080/mcp";</script>
// const hermesUrl = globalThis.HERMES_MCP_URL || "";

const partners = [
  { name: "DeepWiki", mcp: "https://mcp.deepwiki.com/mcp", use: "Repo docs" },
  ...(hermesUrl
    ? [{ name: "Hermes", mcp: hermesUrl, use: "Delegating tasks to your Hermes agent" }]
    : []),
];
```

### 3. Another site's agent network (`network`)

To federate with another `page-side-agent` / `nsdeploy` site, use `network` instead of `mcp`:

```js
el.partners = [
  {
    name: "Harbor Tours",
    network: "https://tours.example.org/agents/harbor_tours/",
    use: "Booking harbor tours and checking departure times",
  },
];
```

The visitor approves each cross-site call on a consent card before any network request is made, and the partner runs inside the visitor's browser using the visitor's model and step limit.

### 4. Plugging in your own site's actions as tools

To expose JavaScript functions on your own page as tools for the local agent (`@demo-page` in the examples), declare them in `agent-manifest.json` under `actions.agentTools` and list them in your network JSON's `tools` array (see [examples/site/](../examples/site/)). Read-only actions run immediately; actions marked `irreversible` pause for your confirmation dialog.

### 5. Policy guard (`guard`)

Run custom checks before any partner site is contacted. If `guard` throws, all partner calls are blocked:

```js
el.guard = async (engine) => {
  const allowed = await checkUserPolicy();
  if (!allowed) throw new Error("Partner calls are disabled for this workspace.");
};
```

### Requirements & security rules

- Only `https://` URLs (or `http://` on `localhost` / `127.0.0.1`) are accepted.
- Never put API keys or secrets in a partner URL — anyone can read the page.
- Partner endpoints must allow CORS from your page's origin, including `MCP-Protocol-Version` and `Mcp-Session-Id` headers.

---

## Conversation History & Export

- Multiple conversations are stored in `localStorage` under `${storageKey}:chats` and grouped into **Today**, **Yesterday**, **Previous 7 days**, and **Older**.
- At panel widths `>= 720px`, history is pinned in a `280px` left column. Below `720px`, it opens as a full-panel view via the header menu button.
- Visitors can search chats, enter **Select** mode to export or delete multiple conversations, or open **Export & share** from the chat header.
- The **Share & Markdown** tab supports **Copy Markdown**, **Download `.md`**, and **Export all (.md)** (downloads `all-chats.md`).
- Provide `onExport` (or listen to `psa-export`) to send exported conversations to Notion, Confluence, your backend, or any custom destination.

---

## Confirming Irreversible Actions

```js
el.dialogs = {
  leave_note: {
    title: "Leave this note?",
    sentence: "The note is saved for the site owner.",
    confirm: "Leave the note",
    decline: "Don't leave it",
  },
};
el.reviewDetails = (action, args) => {
  if (action !== "leave_note") return {};
  if (!args.text?.trim()) return { refusal: "The note cannot be empty." };
  return { Note: args.text };
};
```

---

## Programmatic API (`createSidePanel` / `SidePanel`)

If you prefer not to use the custom element:

```js
import { createSidePanel } from "page-side-agent";
import "page-side-agent/panel.css";

const api = createSidePanel({
  name: "Docs assistant",
  agentBase: "/agent/",
  opener: "#ask",
  accent: "#004ac6",
  theme: "auto",
  mobileMargin: "12px",
  showHistory: true,
  showCopy: true,
  renderProvider: (container, ctx) => {
    // Mount your own provider UI here, or pass `false` to omit it.
  },
  onExport: (payload) => {
    console.log("Exported", payload);
  },
});

await api.open("Hello!");
// Later:
api.destroy();
```

---

## Standards, RFCs & Specifications

`page-side-agent` builds on open web standards, public RFCs, and the **Minimum Viable Specification for a Worldwide Agentic Web**.

### Public RFCs, Protocols & Web Standards

| Standard / RFC | Where it is used | Notes |
|---|---|---|
| **OAuth 2.0** ([RFC 6749](https://datatracker.ietf.org/doc/html/rfc6749)) & **PKCE** ([RFC 7636](https://datatracker.ietf.org/doc/html/rfc7636)) | `src/runtime/openrouter-connect.js`, `src/runtime/otari-connect.js`, `src/providers/connect-llm-provider.js` | Uses the Authorization Code flow with `S256` PKCE challenges and unpadded base64url encoding so browser sign-ins obtain visitor-owned API keys without a backend secret. |
| **Model Context Protocol (MCP) `2025-06-18`** | `src/runtime/mcp.js` | Browser acts as an MCP client over **JSON-RPC 2.0** over HTTP and Server-Sent Events (SSE): `initialize` → `notifications/initialized` → `tools/list` → `tools/call`. Sends `MCP-Protocol-Version` and tracks `Mcp-Session-Id`. |
| **OpenAI-compatible Chat Completions API** | `src/runtime/llm.js`, `src/runtime/ui.js` | Communicates with hosted routers and local servers (`localhost` / `127.0.0.1`) via `/chat/completions` (streaming) and `/models`. |
| **JSON Schema** (bounded subset) | `src/runtime/actions.js`, `src/runtime/form-actions.js`, `src/runtime/cruse.js` | Validates tool/action parameters and CRUSE generative-UI form inputs; unsupported validation keywords fail closed. |
| **W3C Trusted Types** | `src/runtime/trusted-types.js` | Registers a single policy (`agentify-website`) so the panel and runtime work under `require-trusted-types-for 'script'`. |
| **W3C Subresource Integrity (SRI)** | `src/runtime/sandbox.js`, `src/runtime/engine.js` | Verifies optional `coded_tools.integrity` digests (`sha256-`, `sha384-`, `sha512-`) before executing coded-tool bundles in the sandbox worker and fails closed on mismatch. |
| **W3C Custom Elements / Web Components & Shadow DOM** | `src/element.js` | Ships `<page-side-agent>` as a standard `HTMLElement` usable directly in HTML, React, Vue, and Angular. |
| **Fetch Standard & CORS** | `src/runtime/mcp.js`, `src/runtime/llm.js`, `src/runtime/engine.js` | Cross-origin calls to LLM routers, MCP servers, and federated partner networks require CORS headers (including `MCP-Protocol-Version` and `Mcp-Session-Id` for MCP). |
| **HTML / WAI-ARIA** | `src/panel.js`, `src/runtime/ui.js` | Uses semantic roles and labels such as `role="dialog"`, `role="switch"`, `role="listbox"`, `role="status"`, `aria-label`, and focus restoration on modal dialogs. |

### Minimum Viable Specification for a Worldwide Agentic Web

The **[Minimum Viable Specification for a Worldwide Agentic Web](https://github.com/alexandre-k/agentic-web)** (building on [nsdeploy](https://github.com/cognizant-ai-lab/nsdeploy)) defines how websites can expose discoverable, composable, browser-run agent networks using ordinary web infrastructure (HTML, JSON, HTTPS, and CORS) without locking visitors into a closed vendor platform.

`page-side-agent` implements and relies on the following parts of that model:

- **Manifest & protocol discovery (`agent-manifest.json`, `.well-known/nsdeploy.json`)** — Each site describes its agent network, theme, allowed peers, actions, and router under `agentBase`. The runtime uses the `nsdeploy` protocol name for discovery files.
- **In-browser execution with visitor-owned keys** — Agent networks execute directly in the visitor's browser using the visitor's own API key or OAuth sign-in, through whichever provider the site plugs in (the built-in OpenAI-compatible server form, `connect-llm-provider`, or its own).
- **Default / publisher-funded inference (Spec §4)** — Sites may declare `llm_router.publisher_funded: true` in `agent-manifest.json`. The runtime calls `base_url` without an `Authorization` header (never sending a visitor's key there) and switches to the visitor's own provider once they add a key.
- **Site actions as tools & irreversible-action confirmation** — Local-only actions declared in `actions.agentTools` are exposed as `website_<name>` tools. Read/undoable actions run directly; actions marked `irreversible` pause for visitor confirmation via the page's dialog (`dialogs` / `reviewDetails`).
- **Cross-site federation with visitor consent & caller limits** — Sites can link to partner networks (`network`) or MCP servers (`mcp`). The visitor approves each contact, and partner networks run on the visitor's model (or the calling site's default model) within the calling site's step limit so a partner cannot dictate inference cost.
- **Private context separation (`sly_data`)** — Sensitive values such as booking codes stay out of model prompts and are filtered strictly by `slyData: { reads, writes }` on actions and `allow.to_downstream` / `allow.from_downstream` / `allow.to_upstream` rules between networks.
- **Generative UI (CRUSE) & AAOSA envelopes** — Agents can emit structured `cruse-ui` widgets (forms, tables, choices) while preserving AAOSA metadata for parent agents.
- **Provenance & sandboxed coded tools** — Turn provenance tracks where answers came from (`TurnProvenance`), and coded-tool bundles run inside a sandbox worker with optional SRI verification.
