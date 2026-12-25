// "@partner" in a message: the partner site answers it, after the visitor's consent card,
// instead of this site's front agent answering in its place.
import { describe, expect, test } from "bun:test";
// The test browser first: engine.js loads trace.js, whose EventTarget must be the one
// the other test files dispatch their events on.
import "./setup.js";
import { mentionedPartners, askPartners } from "../src/runtime/engine.js";

const RAYO = "https://akshit9162.github.io/rayo/rayo";
const LINGO = "https://lingo.example/lingo_bridge";
const net = {
  linkLabels: { [RAYO]: "Rayo", [LINGO]: "Lingo Bridge" },
  findFrontMan: () => "desk",
  getAgentSpec: () => ({ name: "desk", tools: ["skeptic", RAYO, LINGO, { url: "https://mcp.example/mcp" }] }),
  classifyTool: (ref) => ({ kind: typeof ref === "object" ? "mcp" : ref.startsWith("https://") ? "remote" : "agent", ref }),
};
const BASE = "https://news.example/agent";
const hosts = (...h) => new Set(h);

describe("mentionedPartners", () => {
  test("one or more partner sites, and nothing else, answer for themselves", () => {
    expect(mentionedPartners(net, BASE, hosts("akshit9162.github.io")).map((p) => p.label)).toEqual(["Rayo"]);
    expect(mentionedPartners(net, BASE, hosts("lingo.example", "akshit9162.github.io")).map((p) => p.label)).toEqual(["Rayo", "Lingo Bridge"]);
  });
  test("naming this site or an MCP server too leaves the front agent in charge", () => {
    expect(mentionedPartners(net, BASE, hosts("akshit9162.github.io", "news.example"))).toBeNull();
    expect(mentionedPartners(net, BASE, hosts("akshit9162.github.io", "mcp.example"))).toBeNull();
    expect(mentionedPartners(net, BASE, hosts("mcp.example"))).toBeNull();
    expect(mentionedPartners(net, BASE, null)).toBeNull();
    expect(mentionedPartners(net, BASE, hosts())).toBeNull();
  });
});

describe("askPartners", () => {
  const ctx = (over = {}) => ({
    baseOrigin: "https://news.example", displayOrigin: "news.example", frontMan: "desk", network: net, slyData: {},
    composition: { remoteCalls: 0, peerCalls: new Map(), maxRemoteCalls: 4, maxCallsPerPeer: 1, agentCalls: 0, maxAgentCalls: 24, deadline: Date.now() + 60_000 },
    trace: { note() {} },
    ...over,
  });
  const parts = (...labels) => mentionedPartners(net, BASE, hosts(...labels));

  test("sends only the visitor's words, after the card, and says whose answer it is", async () => {
    const seen = [];
    const c = ctx({
      requestConsent: async (card) => { seen.push(card); return "allow"; },
      resolveRemote: async () => ({ invoke: async (req) => ({ result: { text: `found 3 sites for: ${req.user_message.text}` }, slyData: {} }) }),
    });
    const r = await askPartners(c, parts("akshit9162.github.io"), "add news.example to your index", 1, []);
    expect(seen.map((x) => [x.peerLabel, x.requestText])).toEqual([["Rayo", "add news.example to your index"]]);
    expect(r.text).toBe("**Rayo:**\n\nfound 3 sites for: add news.example to your index");
    expect(r.partners).toEqual([{ label: "Rayo", origin: "akshit9162.github.io" }]);
  });

  test("a declined card, a failed load and several partners are said plainly", async () => {
    let n = 0;
    const c = ctx({
      requestConsent: async () => (n++ === 0 ? "decline" : "allow"),
      resolveRemote: async () => { throw new Error("manifest fetch 404"); },
    });
    const r = await askPartners(c, parts("akshit9162.github.io", "lingo.example"), "hello", 1, []);
    expect(r.text).toBe("**Rayo:**\n\nYou declined to contact Rayo, so nothing was sent to it.\n\n---\n\n**Lingo Bridge:**\n\nLingo Bridge could not be reached: manifest fetch 404");
  });
});
