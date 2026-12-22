// Shared by the CSS framework pages: the same panel, with starters, a confirmation
// dialog and words of its own; each page differs only in its framework and theme.
import { definePageSideAgent } from "../../src/element.js";

definePageSideAgent();
const el = document.querySelector("page-side-agent");
el.starters = [
  { label: "What is this page about?" },
  { label: "Leave a note saying I liked it", prompt: "Leave a note for the owner saying I liked the demo." },
];
el.dialogs = {
  leave_note: { title: "Leave this note?", sentence: "The note is kept for the page's owner.", confirm: "Leave the note", decline: "Don't leave it" },
};
el.reviewDetails = (action, args) => (action === "leave_note" ? { Note: args.text } : {});
