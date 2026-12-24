# Examples

Every example matches the `design/stitch_ai_side_panel_history/` design system (cobalt
`#004AC6` primary, split `280px` conversation history sidebar at `>= 720px`, search, select
mode, Export & Share dialog, and `@agent` mentions) and uses the demo site in [site/](site/)
with 6 public no-auth MCP partner sites (plus optional **Hermes**):

| Partner | `@handle` | URL |
|---|---|---|
| **DeepWiki** | `@deepwiki` | `https://mcp.deepwiki.com/mcp` |
| **Context7** | `@context7` | `https://mcp.context7.com/mcp` |
| **Cloudflare Docs** | `@cloudflare-docs` | `https://docs.mcp.cloudflare.com/mcp` |
| **Microsoft Learn** | `@microsoft-learn` | `https://learn.microsoft.com/api/mcp` |
| **Hugging Face** | `@hugging-face` | `https://huggingface.co/mcp` |
| **Firecrawl** | `@firecrawl` | `https://mcp.firecrawl.dev/v2/mcp` |
| **Hermes** *(optional)* | `@hermes` | Configured via env var / global (below) |

### Trying Hermes

Hermes (`hermes mcp serve`) runs locally or on your own host rather than at a single shared
public URL. It is omitted automatically when unset:

- **React / Vue (Vite):** set `VITE_HERMES_MCP_URL` in your environment or `.env.local`:
  ```sh
  VITE_HERMES_MCP_URL=http://localhost:8080/mcp npm run dev
  ```
- **Plain HTML / CSS demos / Angular:** set `window.HERMES_MCP_URL` before the module loads
  (for example in a `<script>` tag in `index.html`):
  ```html
  <script>window.HERMES_MCP_URL = "http://localhost:8080/mcp";</script>
  ```

`page-side-agent` accepts `https://` URLs and `http://` URLs on `localhost` / `127.0.0.1`
(put no API keys in the URL). Because calls run in the visitor's browser, your Hermes server
or proxy must allow CORS from the example origin.

Customization works uniformly across HTML, React, Vue, and Angular via attributes/props:
`accent`, `theme` (`"auto" | "light" | "dark"`), `default-width` / `defaultWidth`,
`mobile-margin` / `mobileMargin` (default `12px` on viewports `<= 720px`),
`no-copy` / `noCopy`, `no-history` / `noHistory`, `partners`, `labels`, `starters`, `dialogs`, `onExport`
(`psa-export`), and the `settings` slot.

In **Assistant settings**, open **How your assistant works** to see which model answers,
who helps with your question, and the **Developer view** toggle. Under **Use my own model**,
up to 2 key providers are enabled (`Anthropic` and `OpenAI`). In the chat bar, messages go
straight to the connected AI model unless you explicitly mention a helper with `@` (for
example `@demo-page` or `@deepwiki`) using autocomplete.

| Example | What it shows |
|---|---|
| [minimal/](minimal/) | The element in plain HTML, with connect-llm-provider plugged in as its AI provider. |
| [css/](css/) | The same panel themed by Tailwind CSS, Bootstrap, Bulma, Foundation and Pico; [css/demo.js](css/demo.js) sets the starters and the dialog. |
| [react/](react/) | `<PageSideAgent>` from `page-side-agent/react`, with a ref that opens it. |
| [vue/](vue/) | `<PageSideAgent>` from `page-side-agent/vue`, with the settings slot. |
| [angular/](angular/) | The custom element with `CUSTOM_ELEMENTS_SCHEMA` and property bindings. |

Serve the plain pages from the repository folder (`python3 -m http.server 8000`), then open
http://localhost:8000/examples/minimal/. The framework apps: `npm install && npm run dev`
(`npm start` for Angular) in their folder.
