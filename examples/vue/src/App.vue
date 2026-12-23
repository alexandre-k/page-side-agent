<script setup>
import { ref } from "vue";
import { PageSideAgent } from "page-side-agent/vue";

const agent = ref(null);
const accent = ref("#004ac6");
const theme = ref("light");
const noHistory = ref(false);
const accents = ["#004ac6", "#15803d", "#7c3aed", "#c2410c"];

const starters = [
  { label: "@demo-page What is this page about?", prompt: "@demo-page What is this page about?" },
  { label: "@demo-page Leave a note saying I liked it", prompt: "@demo-page Leave a note for the owner saying I liked the demo." },
  { label: "@deepwiki How does page-side-agent work?", prompt: "@deepwiki How does page-side-agent work?" },
];
const partners = [
  { name: "DeepWiki", mcp: "https://mcp.deepwiki.com/mcp", use: "Questions about how page-side-agent works" },
];
const dialogs = { leave_note: { title: "Leave this note?", sentence: "The note is kept for the page's owner.", confirm: "Leave the note", decline: "Don't leave it" } };
const details = (action, args) => (action === "leave_note" ? { Note: args.text } : {});
const onExport = (payload) => console.log("exported", payload);
</script>

<template>
  <main style="max-width: 680px; margin: 48px auto; padding: 24px; font-family: system-ui, sans-serif;">
    <h1>Vue page</h1>
    <p>Chat directly with your connected AI, or type <code>@demo-page</code> to read this page and leave a note (after you confirm) and <code>@deepwiki</code> to ask about this repository.</p>
    <div style="display: flex; flex-wrap: wrap; gap: 8px; align-items: center; margin-bottom: 16px;">
      <button type="button" @click="agent.open('@demo-page What is this page about?')">Open assistant</button>
      <button v-for="c in accents" :key="c" type="button" :aria-label="`Accent ${c}`"
        @click="accent = c"
        :style="{ width: '28px', height: '28px', borderRadius: '999px', background: c, border: accent === c ? '2px solid #191b23' : '2px solid transparent' }" />
      <button type="button" @click="theme = theme === 'light' ? 'dark' : 'light'">
        {{ theme === "light" ? "Dark mode" : "Light mode" }}
      </button>
      <button type="button" @click="noHistory = !noHistory">
        {{ noHistory ? "Show history" : "Hide history" }}
      </button>
    </div>
    <PageSideAgent ref="agent" name="Demo page" subtitle="Chat directly, or type @ for a helper." agent-base="/"
      :accent="accent" :theme="theme" :no-history="noHistory"
      :partners="partners"
      welcome="Ask anything directly, or type @demo-page or @deepwiki to bring in a helper."
      :starters="starters" :dialogs="dialogs" :review-details="details"
      @ready="(engine) => console.log('assistant ready', engine)"
      @export="onExport">
      <p>Anything of your own can go in the settings sheet.</p>
    </PageSideAgent>
  </main>
</template>
