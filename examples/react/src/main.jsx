import { createRoot } from "react-dom/client";
import { useRef, useState } from "react";
import { PageSideAgent } from "page-side-agent/react";
import "page-side-agent/panel.css";

const starters = [
  { label: "@demo-page What is this page about?", prompt: "@demo-page What is this page about?" },
  { label: "@demo-page Leave a note saying I liked it", prompt: "@demo-page Leave a note for the owner saying I liked the demo." },
  { label: "@deepwiki How does page-side-agent work?", prompt: "@deepwiki How does page-side-agent work?" },
];
// Set VITE_HERMES_MCP_URL in your environment (e.g. .env.local) to enable Hermes.
const hermesUrl = import.meta.env.VITE_HERMES_MCP_URL || "";
const partners = [
  { name: "DeepWiki", mcp: "https://mcp.deepwiki.com/mcp", use: "Questions about how page-side-agent works" },
  { name: "Context7", mcp: "https://mcp.context7.com/mcp", use: "Up-to-date library and framework documentation" },
  { name: "Cloudflare Docs", mcp: "https://docs.mcp.cloudflare.com/mcp", use: "Questions about Cloudflare products and APIs" },
  { name: "Microsoft Learn", mcp: "https://learn.microsoft.com/api/mcp", use: "Microsoft Learn technical docs and code samples" },
  { name: "Hugging Face", mcp: "https://huggingface.co/mcp", use: "Finding ML models, datasets, and Hub repositories" },
  { name: "Firecrawl", mcp: "https://mcp.firecrawl.dev/v2/mcp", use: "Extracting readable text from public web pages" },
  ...(hermesUrl ? [{ name: "Hermes", mcp: hermesUrl, use: "Delegating tasks to your Hermes agent" }] : []),
];
const dialogs = { leave_note: { title: "Leave this note?", sentence: "The note is kept for the page's owner.", confirm: "Leave the note", decline: "Don't leave it" } };
const ACCENTS = ["#004ac6", "#15803d", "#7c3aed", "#c2410c"];

function App() {
  const agent = useRef(null);
  const [accent, setAccent] = useState("#004ac6");
  const [theme, setTheme] = useState("light");
  const [noHistory, setNoHistory] = useState(false);

  return (
    <main style={{ maxWidth: 680, margin: "48px auto", padding: 24, fontFamily: "system-ui, sans-serif" }}>
      <h1>React page</h1>
      <p>Chat directly with your connected AI, or type <code>@demo-page</code> to read this page and leave a note (after you confirm) and <code>@deepwiki</code> to ask about this repository.</p>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center", marginBottom: 16 }}>
        <button type="button" onClick={() => agent.current.open("@demo-page What is this page about?")}>Open assistant</button>
        {ACCENTS.map((c) => (
          <button key={c} type="button" aria-label={`Accent ${c}`} onClick={() => setAccent(c)}
            style={{ width: 28, height: 28, borderRadius: 999, background: c, border: accent === c ? "2px solid #191b23" : "2px solid transparent" }} />
        ))}
        <button type="button" onClick={() => setTheme(theme === "light" ? "dark" : "light")}>
          {theme === "light" ? "Dark mode" : "Light mode"}
        </button>
        <button type="button" onClick={() => setNoHistory((h) => !h)}>
          {noHistory ? "Show history" : "Hide history"}
        </button>
      </div>
      <PageSideAgent
        ref={agent}
        name="Demo page"
        subtitle="Chat directly, or type @ for a helper."
        agentBase="/"
        accent={accent}
        theme={theme}
        noHistory={noHistory}
        partners={partners}
        welcome="Ask anything directly, or type @demo-page or @deepwiki to bring in a helper."
        starters={starters}
        dialogs={dialogs}
        reviewDetails={(action, args) => (action === "leave_note" ? { Note: args.text } : {})}
        labels={{ close: "Close", beside: "Beside page" }}
        onReady={(engine) => console.log("assistant ready", engine)}
        onExport={(payload) => console.log("exported", payload)}
        settings={<p>Anything of your own can go in the settings sheet.</p>}
      />
    </main>
  );
}

createRoot(document.getElementById("root")).render(<App />);
