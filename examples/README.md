# Examples

Every example matches the `design/stitch_ai_side_panel_history/` design system (cobalt
`#004AC6` primary, split `280px` conversation history sidebar at `>= 720px`, search, select
mode, Export & Share dialog, and `@agent` mentions) and uses the demo site in [site/](site/)
with the **DeepWiki** partner site.

Customization works uniformly across HTML, React, Vue, and Angular via attributes/props:
`accent`, `theme` (`"auto" | "light" | "dark"`), `default-width` / `defaultWidth`,
`no-history` / `noHistory`, `partners`, `labels`, `starters`, `dialogs`, `onExport`
(`psa-export`), and the `settings` slot.

In **Assistant settings**, open **How your assistant works** to see which model answers,
who helps with your question, and the **Developer view** toggle. Under **Use my own model**,
up to 2 key providers are enabled (`Anthropic` and `OpenAI`). In the chat bar, messages go
straight to the connected AI model unless you explicitly mention a helper with `@` (for
example `@demo-page` or `@deepwiki`) using autocomplete.

| Example | What it shows |
|---|---|
| [minimal/](minimal/) | The element in plain HTML, with an import map for `connect-llm-provider`. |
| [css/](css/) | The same panel themed by Tailwind CSS, Bootstrap, Bulma, Foundation and Pico; [css/demo.js](css/demo.js) sets the starters and the dialog. |
| [react/](react/) | `<PageSideAgent>` from `page-side-agent/react`, with a ref that opens it. |
| [vue/](vue/) | `<PageSideAgent>` from `page-side-agent/vue`, with the settings slot. |
| [angular/](angular/) | The custom element with `CUSTOM_ELEMENTS_SCHEMA` and property bindings. |

Serve the plain pages from the repository folder (`python3 -m http.server 8000`), then open
http://localhost:8000/examples/minimal/. The framework apps: `npm install && npm run dev`
(`npm start` for Angular) in their folder.
