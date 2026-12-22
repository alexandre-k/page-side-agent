<script setup>
import { ref } from "vue";
import { PageSideAgent } from "page-side-agent/vue";

const agent = ref(null);
const starters = [{ label: "What is this page about?" }, { label: "Leave a note saying I liked it" }];
const dialogs = { leave_note: { title: "Leave this note?", sentence: "The note is kept for the page's owner.", confirm: "Leave the note", decline: "Don't leave it" } };
const details = (action, args) => (action === "leave_note" ? { Note: args.text } : {});
</script>

<template>
  <main>
    <h1>Vue page</h1>
    <p>The assistant reads this page and can leave a note, after you confirm.</p>
    <button type="button" @click="agent.open('What is this page about?')">Ask about this page</button>
    <PageSideAgent ref="agent" name="Vue helper" agent-base="/" welcome="Ask about this page, or leave a note for its owner."
      :starters="starters" :dialogs="dialogs" :review-details="details" @ready="(engine) => console.log('assistant ready', engine)">
      <p>Anything of your own can go in the settings sheet.</p>
    </PageSideAgent>
  </main>
</template>
