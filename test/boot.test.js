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
        m.llm_router = { base_url: "browser://mock", mock: true };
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
  // The visitor turns DeepWiki off in the settings: it leaves the tools and the cards at once.
  const spec = () => engine.top.network.getAgentSpec(engine.top.network.findFrontMan());
  document.querySelector('.psa-pitem [role="switch"]').click();
  expect(spec().tools).not.toContainEqual({ url: "https://mcp.deepwiki.com/mcp" });
  expect(engine.visitorNote()).not.toContain("DeepWiki");
  expect(document.getElementById("ns-anodes").textContent).not.toContain("DeepWiki");
  expect(document.querySelector('[data-psa="partner-count"]').textContent).toBe("No partner sites on");
  document.querySelector('.psa-pitem [role="switch"]').click();
  expect(spec().tools).toContainEqual({ url: "https://mcp.deepwiki.com/mcp" });
  // The visitor's preferences reach the front agent's note.
  document.querySelector('[data-psa-length="concise"]').click();
  expect(engine.visitorNote()).toContain("Keep answers short");
  // Calm Assistant: model summary bar updates from the runtime, helper cards expand inline,
  // and Developer view switch toggles aria-checked and data-dev while keeping helper cards mounted.
  expect(document.querySelector('[data-psa="model-summary"]').textContent).toBe("Demo mock (no real model)");
  const helperCards = document.querySelectorAll("#ns-anodes .ns-anode");
  expect(helperCards.length).toBe(2);
  expect(helperCards[0].querySelector(".ns-status-pill").textContent).toBe("Idle");
  expect(helperCards[1].querySelector(".ns-arole").textContent).toBe("questions about this project's code");
  const trigger = helperCards[0].querySelector(".ns-anode-trigger");
  const details = helperCards[0].querySelector(".ns-anode-details");
  expect(trigger.getAttribute("aria-expanded")).toBe("false");
  expect(details.hidden).toBe(true);
  trigger.click();
  expect(trigger.getAttribute("aria-expanded")).toBe("true");
  expect(details.hidden).toBe(false);
  expect(details.textContent).toContain("Instructions");
  expect(details.textContent).toContain("What it did this session");
  const devSwitch = document.getElementById("ns-devtoggle");
  expect(devSwitch.getAttribute("role")).toBe("switch");
  expect(devSwitch.getAttribute("aria-checked")).toBe("false");
  devSwitch.click();
  expect(devSwitch.getAttribute("aria-checked")).toBe("true");
  expect(document.getElementById("agent-app").dataset.dev).toBe("true");
  expect(document.querySelectorAll("#ns-anodes .ns-anode").length).toBe(2);
  const panel = document.querySelector("connect-llm-provider");
  expect(panel).not.toBeNull();
  expect(panel.getAttribute("max-own-providers")).toBe("2");
  // The panel's "Use my own model" is capped to at most 2 key providers.
  expect(panel.providers.map((p) => p.id)).toEqual(["otari", "openrouter", "anthropic", "openai"]);
  const shown = () => [...panel.shadowRoot.querySelectorAll("[data-provider]")].map((t) => t.dataset.provider);
  expect(shown()).toEqual(["otari", "openrouter"]);
  panel.shadowRoot.querySelector(".own-toggle").click();
  expect(shown()).toEqual(["otari", "openrouter", "anthropic", "openai"]);

  // @ autocomplete opens, filters, inserts on Enter without sending, and closes on Escape.
  const input = document.getElementById("ns-input");
  const menu = document.getElementById("ns-mention-menu");
  expect(menu.hidden).toBe(true);
  input.value = "@";
  input.setSelectionRange(1, 1);
  input.dispatchEvent(new Event("input", { bubbles: true }));
  expect(menu.hidden).toBe(false);
  expect([...menu.querySelectorAll(".ns-mention-handle")].map((n) => n.textContent)).toContain("@deepwiki");
  input.value = "@deep";
  input.setSelectionRange(5, 5);
  input.dispatchEvent(new Event("input", { bubbles: true }));
  expect([...menu.querySelectorAll(".ns-mention-handle")].map((n) => n.textContent)).toEqual(["@deepwiki"]);
  input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
  expect(input.value).toBe("@deepwiki ");
  expect(menu.hidden).toBe(true);
  // Escape closes the @ menu without closing the panel.
  input.value = "@";
  input.setSelectionRange(1, 1);
  input.dispatchEvent(new Event("input", { bubbles: true }));
  expect(menu.hidden).toBe(false);
  input.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
  expect(menu.hidden).toBe(true);
  expect(api.panel.isOpen).toBe(true);

  // Direct LLM turn (no @mention) runs without starting any agent span.
  const seenKindsDirect = [];
  const onTraceDirect = (e) => { if (e.detail.phase === "start") seenKindsDirect.push(e.detail.kind); };
  engine.trace.addEventListener("event", onTraceDirect);
  const directRes = await engine.runTurn("Hello directly", { agents: [] });
  engine.trace.removeEventListener("event", onTraceDirect);
  expect(directRes.direct).toBe(true);
  expect(seenKindsDirect).toContain("model_call");
  expect(seenKindsDirect).not.toContain("agent");

  // Explicit @mention turn runs the agent span.
  const seenKindsAgent = [];
  const onTraceAgent = (e) => { if (e.detail.phase === "start") seenKindsAgent.push(e.detail.kind); };
  engine.trace.addEventListener("event", onTraceAgent);
  const agentRes = await engine.runTurn("Hello helper", { agents: [{ host: location.host, handle: "demo-page" }] });
  engine.trace.removeEventListener("event", onTraceAgent);
  expect(agentRes.direct).toBeUndefined();
  expect(seenKindsAgent).toContain("agent");
  api.destroy();
});

test("shows the calm empty-partners sentence when no partner sites are connected", async () => {
  document.body.innerHTML = '<button id="ask">Ask</button>';
  localStorage.clear();
  const { createSidePanel } = await import("../src/index.js");
  const api = createSidePanel({
    name: "Solo assistant",
    agentBase: "/agent/",
    opener: "#ask",
    storageKey: "solo",
    provenance: false,
  });
  const engine = await api.open();
  expect(engine).not.toBeNull();
  await tick(20);
  const note = document.querySelector("#ns-anodes .ns-solo-note");
  expect(note).not.toBeNull();
  expect(note.textContent).toContain("Only this site’s assistant is helping right now");
  api.destroy();
});

test("renderProvider replaces connect-llm-provider with a custom UI", async () => {
  document.body.innerHTML = '<button id="ask">Ask</button>';
  localStorage.clear();
  let ctx = null;
  const { createSidePanel } = await import("../src/index.js");
  const api = createSidePanel({
    name: "Custom provider demo",
    agentBase: "/agent/",
    opener: "#ask",
    storageKey: "custom-prov",
    provenance: false,
    renderProvider: (container, context) => {
      ctx = context;
      const btn = document.createElement("button");
      btn.id = "my-custom-provider";
      btn.textContent = "Use custom provider";
      container.append(btn);
    },
  });
  const engine = await api.open();
  expect(engine).not.toBeNull();
  await tick(20);
  expect(document.querySelector("connect-llm-provider")).toBeNull();
  expect(document.getElementById("my-custom-provider")).not.toBeNull();
  expect(ctx.engine).toBe(engine);
  expect(typeof ctx.applySetup).toBe("function");
  expect(typeof ctx.closeSettings).toBe("function");
  expect(typeof ctx.setHint).toBe("function");
  api.destroy();
});
