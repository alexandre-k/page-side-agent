// Angular uses <page-side-agent> as it is: CUSTOM_ELEMENTS_SCHEMA lets the template use
// the element, [property] and [attr.*] bindings customize it, and (psa-ready) / (psa-export)
// are its events. A template reference (#agent) gives open(), close() and toggle().
// Angular's builder does not copy the runtime's sandbox worker by itself, so angular.json
// copies it and sandbox-worker-url points at it.
import { Component, CUSTOM_ELEMENTS_SCHEMA } from "@angular/core";
import { definePageSideAgent } from "page-side-agent/element";

definePageSideAgent();

@Component({
  selector: "app-root",
  standalone: true,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <main style="max-width: 680px; margin: 48px auto; padding: 24px; font-family: system-ui, sans-serif;">
      <h1>Angular page</h1>
      <p>Chat directly with your connected AI, or type <code>@demo-page</code> to read this page and leave a note (after you confirm) and <code>@deepwiki</code> to ask about this repository.</p>
      <div style="display: flex; flex-wrap: wrap; gap: 8px; align-items: center; margin-bottom: 16px;">
        <button type="button" (click)="agent.open('@demo-page What is this page about?')">Open assistant</button>
        @for (c of accents; track c) {
          <button type="button" [attr.aria-label]="'Accent ' + c" (click)="accent = c"
            [style.background]="c"
            [style.border]="accent === c ? '2px solid #191b23' : '2px solid transparent'"
            style="width: 28px; height: 28px; border-radius: 999px;"></button>
        }
        <button type="button" (click)="theme = theme === 'light' ? 'dark' : 'light'">
          {{ theme === 'light' ? 'Dark mode' : 'Light mode' }}
        </button>
        <button type="button" (click)="noHistory = !noHistory">
          {{ noHistory ? 'Show history' : 'Hide history' }}
        </button>
      </div>
      <page-side-agent #agent name="Demo page" subtitle="Chat directly, or type @ for a helper." agent-base="/" sandbox-worker-url="/sandbox-worker.js"
        [attr.accent]="accent"
        [attr.theme]="theme"
        [attr.no-history]="noHistory ? '' : null"
        welcome="Ask anything directly, or type @demo-page or @deepwiki to bring in a helper."
        [partners]="partners" [starters]="starters" [dialogs]="dialogs" [reviewDetails]="details"
        (psa-ready)="ready($event)" (psa-export)="exported($event)">
        <p slot="settings">Anything of your own can go in the settings sheet.</p>
      </page-side-agent>
    </main>
  `,
})
export class AppComponent {
  accent = "#004ac6";
  theme = "light";
  noHistory = false;
  accents = ["#004ac6", "#15803d", "#7c3aed", "#c2410c"];
  // Set window.HERMES_MCP_URL (e.g. in index.html) to enable Hermes.
  private hermesUrl = (globalThis as { HERMES_MCP_URL?: string }).HERMES_MCP_URL || "";
  partners = [
    { name: "DeepWiki", mcp: "https://mcp.deepwiki.com/mcp", use: "Questions about how page-side-agent works" },
    { name: "Context7", mcp: "https://mcp.context7.com/mcp", use: "Up-to-date library and framework documentation" },
    { name: "Cloudflare Docs", mcp: "https://docs.mcp.cloudflare.com/mcp", use: "Questions about Cloudflare products and APIs" },
    { name: "Microsoft Learn", mcp: "https://learn.microsoft.com/api/mcp", use: "Microsoft Learn technical docs and code samples" },
    { name: "Hugging Face", mcp: "https://huggingface.co/mcp", use: "Finding ML models, datasets, and Hub repositories" },
    { name: "Firecrawl", mcp: "https://mcp.firecrawl.dev/v2/mcp", use: "Extracting readable text from public web pages" },
    ...(this.hermesUrl ? [{ name: "Hermes", mcp: this.hermesUrl, use: "Delegating tasks to your Hermes agent" }] : []),
  ];
  starters = [
    { label: "@demo-page What is this page about?", prompt: "@demo-page What is this page about?" },
    { label: "@demo-page Leave a note saying I liked it", prompt: "@demo-page Leave a note for the owner saying I liked the demo." },
    { label: "@deepwiki How does page-side-agent work?", prompt: "@deepwiki How does page-side-agent work?" },
  ];
  dialogs = { leave_note: { title: "Leave this note?", sentence: "The note is kept for the page's owner.", confirm: "Leave the note", decline: "Don't leave it" } };
  details = (action: string, args: { text?: string }) => (action === "leave_note" ? { Note: args.text ?? "" } : {});
  ready(e: Event) { console.log("assistant ready", (e as CustomEvent).detail.engine); }
  exported(e: Event) { console.log("exported", (e as CustomEvent).detail); }
}
