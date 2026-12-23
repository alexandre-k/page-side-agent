// Shared by the CSS framework pages: the same panel, with starters, a confirmation
// dialog and words of its own; each page differs only in its framework and theme.
import { definePageSideAgent } from "../../src/element.js";

definePageSideAgent();
const el = document.querySelector("page-side-agent");
el.starters = [
  { label: "@demo-page What is this page about?", prompt: "@demo-page What is this page about?" },
  { label: "@demo-page Leave a note saying I liked it", prompt: "@demo-page Leave a note for the owner saying I liked the demo." },
  { label: "@deepwiki How does page-side-agent work?", prompt: "@deepwiki How does page-side-agent work?" },
];
el.dialogs = {
  leave_note: { title: "Leave this note?", sentence: "The note is kept for the page's owner.", confirm: "Leave the note", decline: "Don't leave it" },
};
el.reviewDetails = (action, args) => (action === "leave_note" ? { Note: args.text } : {});
// A partner the assistant may ask, after the visitor's OK: DeepWiki has read the code of
// public GitHub repositories, free and with no account.
el.partners = [
  { name: "DeepWiki", mcp: "https://mcp.deepwiki.com/mcp", use: "questions about how page-side-agent (GitHub: alexandre-k/page-side-agent) works, when this page doesn't say" },
];
// Optional export hook: fires when the visitor clicks Export in the Export & share dialog.
el.onExport = (payload) => {
  console.log("Exported chats:", payload.app, payload.destination, payload.chats.length);
};
