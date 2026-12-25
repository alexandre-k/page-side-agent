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
  // With no provider given, the settings hold the built-in form for an OpenAI-compatible
  // server, and no other package is loaded.
  expect(document.querySelector("connect-llm-provider")).toBeNull();
  expect(document.querySelector("#ns-provider-mount form.ns-own-server")).not.toBeNull();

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

test("the built-in provider saves an OpenAI-compatible server and uses it", async () => {
  document.body.innerHTML = '<button id="ask">Ask</button>';
  localStorage.clear();
  sessionStorage.clear();
  const { createSidePanel } = await import("../src/index.js");
  const api = createSidePanel({ name: "Own server demo", agentBase: "/agent/", opener: "#ask", storageKey: "own-srv", provenance: false });
  const engine = await api.open();
  expect(engine).not.toBeNull();
  await tick(20);
  const form = document.querySelector("form.ns-own-server");
  const set = (id, v) => { document.getElementById(id).value = v; };
  // An address that isn't https is refused, and nothing is saved.
  set("ns-own-router", "ftp://llm.example.org/v1");
  form.dispatchEvent(new Event("submit", { cancelable: true }));
  expect(document.getElementById("ns-profile-hint").textContent).toContain("https address");
  expect(localStorage.getItem("nsweb-byok-profiles-v1")).toBeNull();
  set("ns-own-router", "https://llm.example.org/v1/");
  set("ns-own-key", "sk-test-123");
  set("ns-own-model", "small-model");
  form.dispatchEvent(new Event("submit", { cancelable: true }));
  expect(engine.byokKey).toBe("sk-test-123");
  expect(engine.routerOverride).toBe("https://llm.example.org/v1");
  expect(engine.modelOverride).toBe("small-model");
  expect(JSON.parse(localStorage.getItem("nsweb-byok-profiles-v1")).profiles[0].router).toBe("https://llm.example.org/v1");
  expect(document.getElementById("ns-own-key").value).toBe("");
  expect(document.getElementById("ns-msgs").textContent).toContain("Connected to llm.example.org with small-model");
  api.destroy();
});

test("connect-llm-provider plugs in as a provider: its panel, providers and wallet", async () => {
  document.body.innerHTML = '<button id="ask">Ask</button>';
  localStorage.clear();
  sessionStorage.clear();
  const clp = await import("connect-llm-provider");
  const { connectLlmProvider } = await import("../src/providers/connect-llm-provider.js");
  expect(() => connectLlmProvider({})).toThrow("needs the connect-llm-provider module");
  const { createSidePanel } = await import("../src/index.js");
  const api = createSidePanel({
    name: "Wallet demo", agentBase: "/agent/", opener: "#ask", storageKey: "clp-demo", provenance: false,
    provider: connectLlmProvider(clp, { wallet: { app: "news" } }),
  });
  const engine = await api.open();
  expect(engine).not.toBeNull();
  await tick(20);
  const panel = document.querySelector("#ns-provider-mount connect-llm-provider#ns-byok");
  expect(panel).not.toBeNull();
  expect(panel.getAttribute("max-own-providers")).toBe("2");
  expect(panel.providers.map((p) => p.id)).toEqual(["otari", "openrouter", "packetwraith-pay", "anthropic", "openai"]);
  expect(panel.querySelector('[slot="before-account"] #ns-site-name').textContent).toBe("Built-in Demo page helper");
  expect(document.querySelector("form.ns-own-server")).toBeNull();
  api.destroy();
});

test("no file of the package imports connect-llm-provider", () => {
  const { readdirSync, statSync } = require("node:fs");
  const walk = (dir) => readdirSync(dir).flatMap((f) => {
    const p = `${dir}/${f}`;
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
  const root = new URL("../src", import.meta.url).pathname;
  const importers = walk(root).filter((f) => /\.(m?js)$/.test(f))
    // Comments may show how a site imports it; code may not.
    .filter((f) => /(from\s+|import\(\s*)["']connect-llm-provider/.test(readFileSync(f, "utf8").replace(/^\s*(\/\/|\*).*$/gm, "")));
  expect(importers).toEqual([]);
  const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
  expect(pkg.dependencies?.["connect-llm-provider"]).toBeUndefined();
  expect(pkg.peerDependencies?.["connect-llm-provider"]).toBeUndefined();
});

test("a sent question shows at once, a second press of Send starts nothing, and the steps fold under the answer", async () => {
  document.body.innerHTML = '<button id="ask">Ask</button>';
  localStorage.clear();
  const { createSidePanel } = await import("../src/index.js");
  globalThis.cancelAnimationFrame ??= win.cancelAnimationFrame?.bind(win) ?? clearTimeout;
  const api = createSidePanel({ name: "Steps", agentBase: "/agent/", opener: "#ask", storageKey: "steps", provenance: false });
  const engine = await api.open();
  expect(engine).not.toBeNull();
  await tick(20);
  let turns = 0;
  const streamTurn = engine.streamTurn.bind(engine);
  engine.streamTurn = (...args) => { turns++; return streamTurn(...args); };
  const input = document.getElementById("ns-input");
  const send = document.getElementById("ns-send");
  const msgs = document.getElementById("ns-msgs");
  const users = () => [...msgs.querySelectorAll(".ns-msg.user")].map((b) => b.firstChild?.textContent || b.textContent);
  input.value = "What is on this page?";
  send.click();
  // Taken at once: the question is in the chat, the box is empty, the status line runs.
  expect(users()).toEqual(["What is on this page?"]);
  expect(input.value).toBe("");
  expect(msgs.querySelector(".ns-turn-status")?.getAttribute("role")).toBe("status");
  // The same words again, while it runs, start no second turn and add no guidance.
  input.value = "what is on  this page?";
  send.click();
  expect(input.value).toBe("");
  for (let i = 0; i < 100 && !msgs.querySelector(".ns-steps summary")?.textContent.startsWith("Steps:"); i++) await tick(20);
  expect(turns).toBe(1);
  expect(users()).toEqual(["What is on this page?"]);
  const steps = msgs.querySelector(".ns-steps");
  expect(steps.open).toBe(false);
  expect(steps.querySelector("summary").textContent).toMatch(/^Steps \(\d+\), [\d.]+ s$/);
  steps.open = true;
  steps.dispatchEvent(new Event("toggle"));
  expect(steps.querySelectorAll(".ns-step").length).toBeGreaterThan(0);
  expect(steps.textContent).not.toMatch(/BYOK|chat\/completions|Bearer/);
  // The list sits above the answer, and comes back with the chat after a reload.
  const answer = steps.closest(".ns-steps-msg").nextElementSibling;
  expect(answer.classList.contains("bot")).toBe(true);
  const stored = [localStorage, sessionStorage].flatMap((s) => [...Array(s.length).keys()].map((i) => s.getItem(s.key(i)) || ""));
  expect(stored.some((v) => v.includes('"steps":{"total"'))).toBe(true);
  api.destroy();
});
