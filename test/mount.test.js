// The confirmation dialog's words, the sign-in return, and the answer's provenance.
import { expect, test } from "bun:test";
import { tick } from "./setup.js";
import { readFileSync } from "node:fs";

const { dialogContent, openDialog } = await import("../src/mount.js");
const { returningFromSignIn } = await import("../src/index.js");
const { TurnProvenance } = await import("../src/provenance.js");

const dialogs = { draft_email: { title: "Open this email?", sentence: "Your email app opens.", confirm: "Open it", decline: "Don't open it" } };
const item = { action: "draft_email", origin: "https://portfolio.example.org", effect: "irreversible", arguments: { to: "me@example.org" } };

test("dialogContent: the site's words, its details and the exact call", () => {
  const c = dialogContent(item, dialogs, (action, args) => ({ To: args.to }));
  expect(c.title).toBe("Open this email?");
  expect(c.details).toEqual({ To: "me@example.org" });
  expect(c.refusal).toBeUndefined();
  expect(c.exact).toContain("draft_email on https://portfolio.example.org (irreversible)");
});

test("dialogContent: a refusal is not shown as a detail", () => {
  const c = dialogContent(item, dialogs, () => ({ refusal: "Sign in first." }));
  expect(c.refusal).toBe("Sign in first.");
  expect(c.details).toEqual({});
});

test("openDialog resolves true on confirm and false on decline", async () => {
  for (const [button, want] of [["button:not(.psa-decline)", true], [".psa-decline", false]]) {
    const answer = openDialog(document, dialogContent(item, dialogs));
    await tick();
    const dlg = document.querySelector("dialog.psa-review");
    expect(dlg.querySelector("h2").textContent).toBe("Open this email?");
    dlg.querySelector(button).click();
    expect(await answer).toBe(want);
    expect(document.querySelector("dialog.psa-review")).toBeNull();
  }
});

test("returningFromSignIn: only the provider can tell, and only a sign-in this tab started", async () => {
  const clp = await import("connect-llm-provider");
  const { connectLlmProvider } = await import("../src/providers/connect-llm-provider.js");
  const provider = connectLlmProvider(clp);
  const store = { getItem: (k) => (k === "connect-llm-provider-pending-v1" ? "1" : null) };
  const none = { getItem: () => null };
  expect(returningFromSignIn({ search: "?state=bcp.x&code=1" }, none, provider)).toBe(true);
  expect(returningFromSignIn({ search: "?state=abc&code=1" }, store, provider)).toBe(true);
  expect(returningFromSignIn({ search: "?state=abc&code=1" }, none, provider)).toBe(false);
  expect(returningFromSignIn({ search: "?page=2" }, store, provider)).toBe(false);
  // With no provider, or one that has no sign-in, a page load is never a sign-in's end.
  expect(returningFromSignIn({ search: "?state=bcp.x&code=1" }, store)).toBe(false);
  expect(returningFromSignIn({ search: "?state=bcp.x&code=1" }, store, { mount() {} })).toBe(false);
});

test("provenance: the site's own names for its agents and tools, others plain", () => {
  const site = "portfolio.example.org";
  const turn = [
    { phase: "start", kind: "run", origin: site },
    { phase: "start", kind: "agent", agent: "concierge", origin: site },
    { phase: "end", kind: "tool", tool: "website_list_projects", toolKind: "toolbox", origin: site },
    { phase: "end", kind: "tool", tool: "website_get_cv", toolKind: "toolbox", origin: site },
    { phase: "end", kind: "tool", tool: "render_cruse", toolKind: "coded (sandbox)", origin: site },
    { phase: "end", kind: "tool", tool: "website_draft_email", toolKind: "toolbox", origin: site },
    { phase: "end", kind: "model_call", model: "qwen", routerHost: "openrouter.ai", mock: false },
    { phase: "end", kind: "run", origin: site },
  ];
  const s = TurnProvenance.summarize(turn, { siteHost: site, agents: { concierge: "Concierge" }, tools: { website_list_projects: "the project list", website_draft_email: "drafted an email" } });
  expect(s.agents).toEqual(["Concierge"]);
  expect(s.reads).toEqual(["the project list", "get cv"]);
  expect(s.acts).toEqual(["drafted an email"]);
  const box = TurnProvenance.render(document, s, "Alexandre's site");
  expect(box.textContent).toContain("Alexandre's site:");
  expect(box.textContent).toContain("qwen via openrouter.ai, 1 call.");
});

test("every theme sets every token the panel reads", () => {
  const panel = readFileSync(new URL("../src/panel.css", import.meta.url), "utf8");
  const tokens = [...new Set(panel.match(/--psa-[a-z0-9-]+(?=:)/g))].filter((t) => !["--psa-w", "--psa-h", "--psa-room"].includes(t));
  expect(tokens.length).toBeGreaterThan(15);
  for (const theme of ["tailwind", "bootstrap", "bulma", "foundation", "pico"]) {
    const css = readFileSync(new URL(`../src/themes/${theme}.css`, import.meta.url), "utf8");
    const missing = tokens.filter((t) => !css.includes(`${t}:`) && !["--psa-fast", "--psa-pill"].includes(t));
    expect({ theme, missing }).toEqual({ theme, missing: [] });
  }
});
