# Examples

Every example uses the demo site in [site/](site/): one agent that reads the page and leaves
a note for its owner (an `irreversible` action, so the confirmation dialog shows). Connect an
AI in the panel's ⚙ settings to try it.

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
