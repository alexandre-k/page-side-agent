// The demo page's two actions. agent-manifest.json loads this module through
// "actions.module"; each name in "actions.agentTools" becomes a website_<name> tool.

/** Read the page's title and main text. */
function readPage() {
  const main = document.querySelector("main") || document.body;
  return { title: document.title, text: main.innerText.slice(0, 8000) };
}

/** Keep a note in this browser (a real site would send it). Irreversible: the visitor confirms first. */
function leaveNote({ text }) {
  const notes = JSON.parse(localStorage.getItem("demo-notes") || "[]");
  notes.push({ text, at: new Date().toISOString() });
  localStorage.setItem("demo-notes", JSON.stringify(notes));
  return { ok: true, saved: notes.length };
}

export function registerActions(actions) {
  actions.register({
    name: "read_page",
    description: "Read this page's title and main text.",
    effect: "read",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    execute: readPage,
  });
  actions.register({
    name: "leave_note",
    description: "Leave a note for the page's owner.",
    effect: "irreversible",
    inputSchema: { type: "object", properties: { text: { type: "string", description: "The note." } }, required: ["text"], additionalProperties: false },
    execute: leaveNote,
  });
}
