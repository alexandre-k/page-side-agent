// The whole thing booted in happy-dom on the examples' demo site, with the runtime's
// mock model, so nothing leaves the test.
import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { win, tick } from "./setup.js";

const site = new URL("../examples/site/", import.meta.url);
// Bun cannot import a module from a made-up https address, so the test leaves the site's
// actions out: the test checks the panel and the runtime's boot, not an action module.
globalThis.fetch = win.fetch = async (input) => {
  const url = new URL(typeof input === "string" ? input : input.url, "https://portfolio.example.org/");
  if (url.origin === "https://portfolio.example.org") {
    if (!url.pathname.startsWith("/agent/")) return new Response("not found", { status: 404 });
    try {
      let body = readFileSync(new URL(url.pathname.slice("/agent/".length), site), "utf8");
      if (url.pathname.endsWith("agent-manifest.json")) {
        const m = JSON.parse(body);
        m.llm_router = { base_url: "mock://", mock: true };
        delete m.actions;
        body = JSON.stringify(m);
      }
      const type = url.pathname.endsWith(".js") ? "text/javascript" : "application/json";
      return new Response(body, { status: 200, headers: { "content-type": type } });
    } catch { return new Response("not found", { status: 404 }); }
  }
  // Nothing else leaves the test either.
  return new Response("offline", { status: 503 });
};

test("boots the runtime in the panel and shows the greeting and starters", async () => {
  document.body.innerHTML = '<button id="ask">Ask</button>';
  const { createSidePanel } = await import("../src/index.js");
  let ready = null;
  const api = createSidePanel({
    name: "Ask the guesthouse",
    agentBase: "/agent/",
    opener: "#ask",
    greeting: "Hello from the test.",
    welcome: "Ask about rooms.",
    starters: [{ label: "Rooms?", prompt: "Which rooms are free?" }],
    provenance: false,
    partners: [{ name: "DeepWiki", mcp: "https://mcp.deepwiki.com/mcp", use: "questions about this project's code" }],
    onReady: (e) => { ready = e; },
  });
  const engine = await api.open("Prefilled question");
  if (!engine) console.error(document.getElementById("assistant-status")?.textContent);
  expect(engine).not.toBeNull();
  expect(ready).toBe(engine);
  await tick(20);
  expect(document.querySelector("#ns-msgs")).not.toBeNull();
  expect(document.querySelector(".psa-start .psa-welcome").textContent).toBe("Ask about rooms.");
  expect(document.querySelector(".psa-starter").textContent).toBe("Rooms?");
  expect(document.getElementById("ns-input").value).toBe("Prefilled question");
  expect(document.querySelector("#psa-heading").textContent).toBe("Ask the guesthouse");
  // The settings panel is connect-llm-provider, from npm.
  // The page's partner joined the front agent, is allowed, and is listed by name.
  const front = engine.top.network.getAgentSpec(engine.top.network.findFrontMan());
  expect(front.tools).toContainEqual({ url: "https://mcp.deepwiki.com/mcp" });
  expect(engine.top.manifest.allowed_peers).toContain("https://mcp.deepwiki.com");
  expect(document.getElementById("ns-anodes").textContent).toContain("DeepWiki");
  expect(engine.visitorNote()).toContain("- DeepWiki: questions about this project's code.");
  // The visitor turns DeepWiki off in Settings > Partner sites: it leaves the tools at once.
  document.querySelector('.psa-pitem [role="switch"]').click();
  expect(engine.top.network.getAgentSpec(engine.top.network.findFrontMan()).tools).not.toContainEqual({ url: "https://mcp.deepwiki.com/mcp" });
  expect(engine.visitorNote()).not.toContain("DeepWiki");
  expect(document.getElementById("ns-anodes").textContent).not.toContain("DeepWiki");
  expect(document.querySelector('[data-psa="alone"]').hidden).toBe(false);
  document.querySelector('.psa-pitem [role="switch"]').click();
  expect(engine.top.network.getAgentSpec(engine.top.network.findFrontMan()).tools).toContainEqual({ url: "https://mcp.deepwiki.com/mcp" });
  const panel = document.querySelector("connect-llm-provider");
  expect(panel).not.toBeNull();
  // The panel's "Use my own model" holds the paste-a-key services and the visitor's own server.
  expect(panel.providers.map((p) => p.id)).toEqual(expect.arrayContaining(["otari", "openrouter", "anthropic", "xai", "own-server"]));
  const shown = () => [...panel.shadowRoot.querySelectorAll("[data-provider]")].map((t) => t.dataset.provider);
  expect(shown()).toEqual(["otari", "openrouter"]);
  panel.shadowRoot.querySelector(".own-toggle").click();
  expect(shown()).toEqual(expect.arrayContaining(["anthropic", "xai", "own-server"]));
  api.destroy();
});
