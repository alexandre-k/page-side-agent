import { describe, expect, test } from "bun:test";
import {
  agentHandle,
  buildMentionAgents,
  filterMentionCandidates,
  findActiveMentionQuery,
  parseAgentMentions,
} from "../src/runtime/mentions.js";

describe("mentions", () => {
  const agents = buildMentionAgents([
    { host: "example.org", label: "Demo page", role: "Reads this site", kind: "local" },
    { host: "mcp.deepwiki.com", label: "DeepWiki", role: "GitHub docs", kind: "mcp" },
    { host: "other.example", label: "DeepWiki", role: "Duplicate label", kind: "remote" },
  ]);

  test("agentHandle normalizes display labels into slugs", () => {
    expect(agentHandle("DeepWiki")).toBe("deepwiki");
    expect(agentHandle("Demo page")).toBe("demo-page");
    expect(agentHandle("  Ask: Altera News! ")).toBe("ask-altera-news");
  });

  test("buildMentionAgents deduplicates colliding handles", () => {
    expect(agents.map((a) => a.handle)).toEqual(["demo-page", "deepwiki", "deepwiki-2"]);
  });

  test("findActiveMentionQuery detects active @ tokens before the cursor", () => {
    expect(findActiveMentionQuery("@")).toEqual({ start: 0, end: 1, query: "" });
    expect(findActiveMentionQuery("Ask @deep", 9)).toEqual({ start: 4, end: 9, query: "deep" });
    expect(findActiveMentionQuery("(@demo-p", 8)).toEqual({ start: 1, end: 8, query: "demo-p" });
    expect(findActiveMentionQuery("me@example.org", 14)).toBeNull();
    expect(findActiveMentionQuery("hello world", 11)).toBeNull();
  });

  test("filterMentionCandidates prefers prefix matches over substring matches", () => {
    const list = buildMentionAgents([
      { host: "a", label: "Wiki Notes", kind: "remote" },
      { host: "b", label: "DeepWiki", kind: "mcp" },
      { host: "c", label: "Demo page", kind: "local" },
    ]);
    expect(filterMentionCandidates(list, "wiki").map((a) => a.handle)).toEqual(["wiki-notes", "deepwiki"]);
    expect(filterMentionCandidates(list, "deep").map((a) => a.handle)).toEqual(["deepwiki"]);
    expect(filterMentionCandidates(list, "").length).toBe(3);
  });

  test("parseAgentMentions matches handles, strips them, and ignores emails", () => {
    const hit = parseAgentMentions("Please check @DeepWiki how this works", agents);
    expect(hit.matched.map((a) => a.handle)).toEqual(["deepwiki"]);
    expect(hit.strippedText).toBe("Please check how this works");

    const email = parseAgentMentions("Email me@deepwiki for info", agents);
    expect(email.matched).toEqual([]);
    expect(email.strippedText).toBe("Email me@deepwiki for info");

    const none = parseAgentMentions("Just explain closures in JS", agents);
    expect(none.matched).toEqual([]);
    expect(none.strippedText).toBe("Just explain closures in JS");
  });
});
