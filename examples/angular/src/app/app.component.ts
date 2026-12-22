// Angular uses <page-side-agent> as it is: CUSTOM_ELEMENTS_SCHEMA lets the template use
// the element, [property] bindings set its options, and (psa-ready) and friends are its
// events. A template reference (#agent) gives open(), close() and toggle().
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
    <main>
      <h1>Angular page</h1>
      <p>The assistant reads this page and can leave a note, after you confirm.</p>
      <button type="button" (click)="agent.open('What is this page about?')">Ask about this page</button>
      <page-side-agent #agent name="Angular helper" agent-base="/" sandbox-worker-url="/sandbox-worker.js"
        welcome="Ask about this page, or leave a note for its owner."
        [starters]="starters" [dialogs]="dialogs" [reviewDetails]="details"
        (psa-ready)="ready($event)">
        <p slot="settings">Anything of your own can go in the settings sheet.</p>
      </page-side-agent>
    </main>
  `,
})
export class AppComponent {
  starters = [{ label: "What is this page about?" }, { label: "Leave a note saying I liked it" }];
  dialogs = { leave_note: { title: "Leave this note?", sentence: "The note is kept for the page's owner.", confirm: "Leave the note", decline: "Don't leave it" } };
  details = (action: string, args: { text?: string }) => (action === "leave_note" ? { Note: args.text ?? "" } : {});
  ready(e: Event) { console.log("assistant ready", (e as CustomEvent).detail.engine); }
}
