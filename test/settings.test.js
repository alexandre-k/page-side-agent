// The settings sheet's parts that need the assistant: partner sites, preferences, the model line.
import { beforeEach, describe, expect, test } from "bun:test";
import "./setup.js";

const { SidePanel, LABELS } = await import("../src/panel.js");
const { describeModel, enabledPartners, partnerChoices, wireSettings } = await import("../src/settings.js");

const deepwiki = { name: "DeepWiki", mcp: "https://mcp.deepwiki.com/mcp", use: "questions about the code" };

/** An engine that keeps what it is given, as the runtime's does. */
function fakeEngine() {
  return {
    partners: [], prefs: null, byokKey: "sk-test", routerOverride: "https://api.anthropic.com/v1", modelOverride: "claude-haiku-4-5",
    setPartners(list) { this.partners = list; },
    setPreferences(p) { this.prefs = p; },
  };
}

beforeEach(() => {
  document.body.innerHTML = "";
  localStorage.clear();
});

describe("partner sites", () => {
  test("the site's partners are on until the visitor turns one off; the visitor's own come after", () => {
    const p = new SidePanel();
    localStorage.setItem("psa:partners", JSON.stringify([{ name: "Status", mcp: "https://status.example.org/mcp" }, deepwiki]));
    localStorage.setItem("psa:partners-off", JSON.stringify(["https://mcp.deepwiki.com/mcp"]));
    const choices = partnerChoices(p, [deepwiki]);
    expect(choices.site.map((x) => x.name)).toEqual(["DeepWiki"]);
    expect(choices.mine.map((x) => x.name)).toEqual(["Status"]); // the site's own is not repeated
    expect(enabledPartners(choices)).toEqual([{ name: "Status", mcp: "https://status.example.org/mcp", use: "" }]);
    p.destroy();
  });

  test("the Partner sites page turns a partner off, adds one, refuses a bad address, and removes one", () => {
    const p = new SidePanel();
    const engine = fakeEngine();
    const trace = new EventTarget();
    wireSettings(p, engine, trace, { choices: partnerChoices(p, [deepwiki]) });
    expect(p.q('[data-psa="partner-count"]').textContent).toBe(LABELS.partnersOne);
    p.q('.psa-pitem [role="switch"]').click();
    expect(engine.partners).toEqual([]);
    expect(p.q('[data-psa="partner-count"]').textContent).toBe(LABELS.partnersNone);
    const form = p.q('[data-psa="partner-form"]');
    form.querySelector('[name="name"]').value = "Status";
    form.querySelector('[name="url"]').value = "http://status.example.org/mcp";
    form.dispatchEvent(new Event("submit", { cancelable: true }));
    expect(p.q('[data-psa="partner-msg"]').textContent).toContain("https://");
    expect(engine.partners).toEqual([]);
    form.querySelector('[name="url"]').value = "https://status.example.org/mcp";
    form.dispatchEvent(new Event("submit", { cancelable: true }));
    expect(engine.partners).toEqual([{ name: "Status", mcp: "https://status.example.org/mcp", use: "" }]);
    expect(JSON.parse(localStorage.getItem("psa:partners"))).toHaveLength(1);
    p.q('.psa-pitem .psa-textbtn').click();
    expect(engine.partners).toEqual([]);
    expect(p.q('[data-psa="partner-msg"]').textContent).toBe("Status is removed.");
    p.destroy();
  });

  test("a site can leave out the visitor's own partner sites", () => {
    const p = new SidePanel();
    wireSettings(p, fakeEngine(), new EventTarget(), { choices: partnerChoices(p, []), visitorPartners: false });
    expect(p.q('[data-psa="partner-form"]').hidden).toBe(true);
    p.destroy();
  });
});

describe("preferences and the model line", () => {
  test("the engine gets the preferences now and each time they change", () => {
    const p = new SidePanel();
    const engine = fakeEngine();
    wireSettings(p, engine, new EventTarget(), { choices: partnerChoices(p, []) });
    expect(engine.prefs).toEqual({ length: "", links: undefined });
    p.q('[data-psa-length="detailed"]').click();
    expect(engine.prefs.length).toBe("detailed");
    expect(p.q('[data-psa="model-name"]').textContent).toBe("claude-haiku-4-5 via Anthropic, your key");
    p.destroy();
  });

  test("says which model answers, through which service, on whose key", () => {
    expect(describeModel({ mockLLM: true }, LABELS)).toContain("test model");
    expect(describeModel({ publisherFundedLLM: true }, LABELS)).toBe("this site's model");
    expect(describeModel({ routerOverride: "http://localhost:11434/v1", modelOverride: "llama3.2" }, LABELS)).toBe("llama3.2 via your own server");
    expect(describeModel({ routerOverride: "https://openrouter.ai/api/v1" }, LABELS)).toBe(LABELS.noModel);
  });
});
