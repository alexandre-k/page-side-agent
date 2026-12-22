# page-side-agent

**An AI assistant in a panel beside your page.** It reads the page, uses your site's own
actions as tools, asks before anything that can't be undone, and runs on the visitor's own
AI account or key. You pay for no model and keep no keys.

It is the "Explore & discuss" panel of [Altera News](https://github.com/alexandre-k/altera-news),
taken out so any site can have it: a custom element that works in plain HTML and every
framework, React and Vue components, Angular through the element, and themes for Tailwind
CSS, Bootstrap, Bulma, Foundation and Pico. You choose its name and every word it shows.

- **Beside the page or over it.** On a wide screen the visitor drags its left edge (320 to
  720 px) and can put it beside the page, which narrows to make room. On a phone it is a
  bottom sheet dragged up or down. Both are remembered in the browser.
- **The visitor's own AI.** The ⚙ settings sheet is
  [connect-llm-provider](https://github.com/alexandre-k/connect-llm-provider): sign in with
  Otari or OpenRouter, or paste a key. Keys stay in the browser.
- **Your site's actions as tools.** The assistant is an agent network your site publishes
  (`agent-manifest.json` and its network file). Reads run at once; actions marked
  `irreversible` wait for your own confirmation dialog, with the details in plain words.
- **How each answer was made**, under each reply: which agents worked, what they read, which
  partner site answered and which model wrote it.

## Two lines, and you're done

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/page-side-agent@0.1/src/panel.css">
<script type="importmap">
{ "imports": { "connect-llm-provider": "https://cdn.jsdelivr.net/npm/connect-llm-provider@0.4/src/index.js" } }
</script>
<script type="module" src="https://cdn.jsdelivr.net/npm/page-side-agent@0.1/src/define.js"></script>

<button id="ask">Ask</button>
<page-side-agent name="Ask about my work" opener="#ask" agent-base="/agent/"></page-side-agent>
```

`agent-base` is the folder that holds your `agent-manifest.json` (the page's own folder when
left out). [examples/site/](examples/site/) is a small one to start from, and the
[agentify-website](https://github.com/alexandre-k/agentic-web) skill builds one for a whole
site. The import map is only for pages with no build step: a bundler finds
`connect-llm-provider` by itself.

The CDN addresses work once 0.1.0 is on npm.

## Install

```sh
npm install page-side-agent
```

```js
import "page-side-agent/define";          // registers <page-side-agent>
import "page-side-agent/panel.css";
import "page-side-agent/themes/tailwind.css"; // optional: one of five themes
```

## Name it, and say it your way

| What | How |
|---|---|
| The assistant's name | `name="Alexandre's concierge"` (the panel's title) |
| The line under it | `subtitle="Ask about my projects."` |
| Every other word | `el.labels = { close: "Fermer", beside: "À côté", … }` (see `LABELS` in [src/panel.js](src/panel.js)) |
| The first message | `greeting="Hi! Ask me about…"` |
| A welcome card and one-tap questions | `welcome="…"` and `el.starters = [{ label, prompt }]` |
| The confirmation dialog for each irreversible action | `el.dialogs = { draft_email: { title, sentence, confirm, decline } }` and `el.reviewDetails = (action, args) => ({ To: args.to })` |
| Your own cards in the settings sheet | children with `slot="settings"` |
| The element's own tag | `definePageSideAgent("my-concierge")`, then `<my-concierge>` |
| Colours, fonts, corners | the `--psa-*` variables, or a theme (below) |

`reviewDetails` can also refuse an action before the dialog opens, with
`{ refusal: "Sign in first." }`; the assistant is told why.

## Frameworks

### React (18 and 19)

```jsx
import { PageSideAgent } from "page-side-agent/react";
import "page-side-agent/panel.css";

const agent = useRef(null);
<button onClick={() => agent.current.open("What did you build with Rust?")}>Ask</button>
<PageSideAgent ref={agent} name="Ask about my work" agentBase="/agent/"
  starters={[{ label: "Your Rust projects?" }]} dialogs={dialogs}
  onReady={(engine) => {}} settings={<p>My own card</p>} />
```

### Vue 3

```vue
<script setup>
import { PageSideAgent } from "page-side-agent/vue";
import "page-side-agent/panel.css";
</script>
<template>
  <PageSideAgent ref="agent" name="Ask about my work" agent-base="/agent/" :starters="starters" @ready="onReady">
    <p>My own card in the settings sheet</p>
  </PageSideAgent>
</template>
```

Tell Vue's compiler that the tag is a custom element:
`vue({ template: { compilerOptions: { isCustomElement: (tag) => tag === "page-side-agent" } } })`.

### Angular

Angular uses the element as it is: add `CUSTOM_ELEMENTS_SCHEMA`, call `definePageSideAgent()`,
and bind its options with `[starters]`, `[dialogs]` and `[reviewDetails]`, and its events with
`(psa-ready)`. Copy the runtime's sandbox worker with your assets and point
`sandbox-worker-url` at it (see [examples/angular](examples/angular/)), because Angular's
builder does not copy it by itself. Vite and webpack do.

### Plain JavaScript

```js
import { createSidePanel } from "page-side-agent";
const agent = createSidePanel({ name: "Ask about my work", opener: "#ask", agentBase: "/agent/" });
agent.open("A question for the visitor to send or change");
```

## Themes

Load one after `panel.css`. Each maps the framework's own variables to the panel's, so the
panel follows the page's colours and its light or dark mode.

| Framework | File | Takes |
|---|---|---|
| Tailwind CSS v4 | `themes/tailwind.css` | `--color-primary` (else indigo), zinc greys, `--font-sans`, `--radius-xl`; `html.dark` |
| Bootstrap 5.3 | `themes/bootstrap.css` | `--bs-primary`, `--bs-body-*`, `--bs-border-*`; `data-bs-theme` |
| Bulma 1 | `themes/bulma.css` | `--bulma-primary-h/s/l`, `--bulma-scheme-*`, `--bulma-text-*`; `data-theme` |
| Foundation 6 | `themes/foundation.css` | Foundation's default palette (it keeps colours in Sass): set `--psa-accent` to your `$primary-color` |
| Pico CSS 2 | `themes/pico.css` | `--pico-primary-*`, `--pico-background-color`, `--pico-muted-*`; `data-theme` |

Any other site sets the variables itself: `--psa-bg`, `--psa-s1` to `--psa-s3` (surfaces),
`--psa-ink`, `--psa-mute`, `--psa-line`, `--psa-outline`, `--psa-accent`, `--psa-on-accent`,
`--psa-ok`, `--psa-busy`, `--psa-warn`, `--psa-bad`, `--psa-font`, `--psa-font-display`,
`--psa-font-mono`, `--psa-radius` and `--psa-pill`.

## Options

| Attribute | Property / option | What it does |
|---|---|---|
| `name` | `name` | The assistant's name: the panel's title |
| `subtitle` | `labels.subtitle` | The line under the title |
| `agent-base` | `agentBase` | The folder with `agent-manifest.json` |
| `opener` | `opener` | A button (selector) that opens and closes the panel |
| `welcome`, `greeting` | `welcome`, `greeting` | The welcome card, and the chat's first message |
| `storage-key` | `storageKey` | Prefix of what the panel keeps in localStorage (`psa`) |
| `sandbox-worker-url` | `sandboxWorkerUrl` | Where the runtime's sandbox worker is served |
| `open` | | Present: the panel is open |
| `no-provenance` | `provenance: false` | Leaves out "How this answer was made" |
| | `labels` | Every word of the panel |
| | `starters` | One-tap questions: `{label, prompt}`, or `{label, run(panel)}` |
| | `dialogs`, `reviewDetails` | The confirmation dialog for irreversible actions |
| | `guard` | `async (engine) => …` before any partner site is called; if it throws, partner calls are off |
| | `provenance` | `{ siteName, agents, tools }`: readable names for your agents and tools |
| | `wallet` | `{ app }` for a credits wallet in connect-llm-provider |
| | `onTurn` | Each turn's record (question, steps, reply): for your own logs. Never the key |

Events: `psa-open`, `psa-close`, `psa-ready` (`detail.engine`), `psa-turn`.
Methods: `open(prefill)`, `close()`, `toggle()`; `engine` and `panel` for the rest.

One panel per page: the runtime gives its chat fixed ids.

## Examples

| Example | Run it |
|---|---|
| [minimal/](examples/minimal/) | `python3 -m http.server 8000` in this folder, then http://localhost:8000/examples/minimal/ |
| [css/](examples/css/): Tailwind, Bootstrap, Bulma, Foundation, Pico | the same server, then `/examples/css/tailwind.html` and the others |
| [react/](examples/react/), [vue/](examples/vue/) | `npm install && npm run dev` in its folder |
| [angular/](examples/angular/) | `npm install && npm start` in its folder |

## Develop

```sh
npm install
bun test
```

The tests run in happy-dom: the panel, the element, the React and Vue components, the
confirmation dialog, provenance, the themes, and a whole boot of the runtime on the demo site
with its mock model. [docs/publishing.md](docs/publishing.md) says how a release reaches npm.

## License

Apache License 2.0. `src/runtime/` comes from
[nsdeploy](https://github.com/cognizant-ai-lab/nsdeploy) (Apache 2.0), with the edits that
[runtime/README.md](src/runtime/README.md) lists. See [NOTICE](NOTICE).
