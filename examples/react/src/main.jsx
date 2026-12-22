import { createRoot } from "react-dom/client";
import { useRef } from "react";
import { PageSideAgent } from "page-side-agent/react";
import "page-side-agent/panel.css";

const starters = [{ label: "What is this page about?" }, { label: "Leave a note saying I liked it" }];
const dialogs = { leave_note: { title: "Leave this note?", sentence: "The note is kept for the page's owner.", confirm: "Leave the note", decline: "Don't leave it" } };

function App() {
  const agent = useRef(null);
  return (
    <main>
      <h1>React page</h1>
      <p>The assistant reads this page and can leave a note, after you confirm.</p>
      <button type="button" onClick={() => agent.current.open("What is this page about?")}>Ask about this page</button>
      <PageSideAgent
        ref={agent}
        name="React helper"
        agentBase="/"
        welcome="Ask about this page, or leave a note for its owner."
        starters={starters}
        dialogs={dialogs}
        reviewDetails={(action, args) => (action === "leave_note" ? { Note: args.text } : {})}
        labels={{ close: "Close", beside: "Beside page" }}
        onReady={(engine) => console.log("assistant ready", engine)}
        settings={<p>Anything of your own can go in the settings sheet.</p>}
      />
    </main>
  );
}

createRoot(document.getElementById("root")).render(<App />);
