import { describe, expect, test } from "bun:test";
import { ChatHistoryStore, formatChatMarkdown, groupChats } from "../src/history.js";

function memStorage() {
  const m = new Map();
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
  };
}

describe("history", () => {
  test("groupChats buckets chats into Today, Yesterday, Previous 7 days, and Older", () => {
    const now = new Date(2026, 11, 23, 15, 0, 0).getTime();
    const day = 24 * 60 * 60 * 1000;
    const groups = groupChats([
      { id: "1", title: "Now", updatedAt: now - 10_000 },
      { id: "2", title: "Yesterday", updatedAt: now - day },
      { id: "3", title: "This week", updatedAt: now - 4 * day },
      { id: "4", title: "Long ago", updatedAt: now - 20 * day },
    ], now);
    expect(groups.map((g) => g.label)).toEqual(["Today", "Yesterday", "Previous 7 days", "Older"]);
    expect(groups[1].items[0].timeLabel).toBe("Yesterday");
  });

  test("formatChatMarkdown renders readable Markdown for one or more chats", () => {
    const md = formatChatMarkdown([
      {
        title: "Q4 RFC",
        updatedAt: Date.UTC(2026, 11, 23, 10, 0, 0),
        messages: [
          { role: "user", text: "Summarize risks" },
          { role: "assistant", text: "Dual-write latency during cutover." },
        ],
      },
    ]);
    expect(md).toContain("# Q4 RFC");
    expect(md).toContain("## You");
    expect(md).toContain("Summarize risks");
    expect(md).toContain("## Assistant");
    expect(md).toContain("Dual-write latency during cutover.");
  });

  test("ChatHistoryStore creates, records, searches, renames, removes, and clears chats", () => {
    const store = new ChatHistoryStore("test", memStorage());
    const c1 = store.create("Alpha chat", 1000);
    store.recordTurn({ question: "About Stripe?", reply: "Retries exponentially.", at: 2000 });
    const c2 = store.create("New chat", 3000);
    store.recordTurn({ question: "Summarize Q4 RFC draft", reply: "Risks center on latency.", at: 4000 });
    expect(store.get(c2.id).title).toBe("Summarize Q4 RFC draft");
    expect(store.list().length).toBe(2);
    expect(store.list("stripe").map((c) => c.id)).toEqual([c1.id]);
    store.rename(c1.id, "Stripe retries");
    expect(store.get(c1.id).title).toBe("Stripe retries");
    expect(store.remove([c1.id])).toBe(1);
    expect(store.list().length).toBe(1);
    expect(store.clear()).toBe(1);
    expect(store.list().length).toBe(0);
  });

  test("a turn that failed is kept as failed, so its error is not taken for an answer", () => {
    const store = new ChatHistoryStore("test", memStorage());
    store.recordTurn({ question: "Why?", error: "The AI provider did not accept the key (HTTP 401)." });
    store.recordTurn({ question: "Why?", reply: "Because." });
    const marks = store.get(store.activeId()).messages.map((m) => [m.role, m.failed === true]);
    expect(marks).toEqual([["user", true], ["assistant", true], ["user", false], ["assistant", false]]);
  });
});
