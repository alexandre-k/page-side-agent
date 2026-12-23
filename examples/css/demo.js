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
// Partners the assistant may ask when explicitly @mentioned (each after the visitor's OK).
// Set window.HERMES_MCP_URL (e.g. "http://localhost:8080/mcp") to enable Hermes.
const hermesUrl = window.HERMES_MCP_URL || "";
el.partners = [
  { name: "DeepWiki", mcp: "https://mcp.deepwiki.com/mcp", use: "questions about how page-side-agent (GitHub: alexandre-k/page-side-agent) works, when this page doesn't say" },
  { name: "Context7", mcp: "https://mcp.context7.com/mcp", use: "up-to-date library and framework documentation" },
  { name: "Cloudflare Docs", mcp: "https://docs.mcp.cloudflare.com/mcp", use: "questions about Cloudflare products and APIs" },
  { name: "Microsoft Learn", mcp: "https://learn.microsoft.com/api/mcp", use: "Microsoft Learn technical docs and code samples" },
  { name: "Hugging Face", mcp: "https://huggingface.co/mcp", use: "finding ML models, datasets, and Hub repositories" },
  { name: "Firecrawl", mcp: "https://mcp.firecrawl.dev/v2/mcp", use: "extracting readable text from public web pages" },
  ...(hermesUrl ? [{ name: "Hermes", mcp: hermesUrl, use: "delegating tasks to your Hermes agent" }] : []),
];
// Optional export hook: fires when the visitor clicks Export in the Export & share dialog.
el.onExport = (payload) => {
  console.log("Exported chats:", payload.app, payload.destination, payload.chats.length);
};
