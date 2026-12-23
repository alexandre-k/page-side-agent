// The panel's shell: markup, words, open and close, width, docking, settings, Escape.
import { beforeEach, describe, expect, test } from "bun:test";
import { win } from "./setup.js";

const { SidePanel, LABELS, drawerMax, clamp, fill, DRAWER_MIN } = await import("../src/panel.js");

beforeEach(() => {
  document.body.innerHTML = '<button id="ask">Ask</button>';
  localStorage.clear();
});

describe("SidePanel", () => {
  test("the preferences are kept and announced", () => {
    const p = new SidePanel({ storageKey: "t" });
    const heard = [];
    p.root.addEventListener("psa-prefs", (e) => heard.push(e.detail));
    expect(p.prefs()).toEqual({ length: "", links: undefined });
    p.q('[data-psa-length="concise"]').click();
    p.q('[data-psa="links"]').click();
    expect(p.prefs()).toEqual({ length: "concise", links: true });
    expect(JSON.parse(localStorage.getItem("t:prefs"))).toEqual({ length: "concise", links: true });
    expect(p.q('[data-psa-length="concise"]').getAttribute("aria-pressed")).toBe("true");
    expect(p.q('[data-psa="links"]').getAttribute("aria-checked")).toBe("true");
    p.q('[data-psa-length="concise"]').click(); // a second press clears it
    expect(heard.at(-1)).toEqual({ length: "", links: true });
    p.destroy();
  });

  test("builds a hidden panel with the runtime's slots", () => {
    const p = new SidePanel();
    expect(p.root.hidden).toBe(true);
    for (const slot of ["chat", "settings", "header", "agents"]) expect(p.q(`[data-ns-slot="${slot}"]`)).not.toBeNull();
    expect(p.q("#agent-app")).not.toBeNull();
    expect(p.q("#psa-heading").textContent).toBe(LABELS.title);
    p.destroy();
  });

  test("the assistant's name is the title, and labels win over it", () => {
    let p = new SidePanel({ name: "Alexandre's concierge" });
    expect(p.q("#psa-heading").textContent).toBe("Alexandre's concierge");
    p.destroy();
    p = new SidePanel({ name: "Ignored", labels: { title: "Ask Altera News", close: "Fermer" } });
    expect(p.q("#psa-heading").textContent).toBe("Ask Altera News");
    expect(p.q('[data-psa="close"]').getAttribute("aria-label")).toBe("Fermer");
    p.destroy();
  });

  test("the opener opens and closes it and says so", () => {
    const btn = document.getElementById("ask");
    let opened = 0;
    const p = new SidePanel({ opener: "#ask", onOpen: () => opened++ });
    btn.click();
    expect(p.isOpen).toBe(true);
    expect(btn.getAttribute("aria-expanded")).toBe("true");
    expect(document.body.classList.contains("psa-open")).toBe(true);
    expect(opened).toBe(1);
    btn.click();
    expect(p.isOpen).toBe(false);
    expect(btn.getAttribute("aria-expanded")).toBe("false");
    p.destroy();
  });

  test("width is kept between 320px and the whole window", () => {
    expect(drawerMax(1280)).toBe(1280);
    expect(drawerMax(2560)).toBe(2560);
    expect(drawerMax(700)).toBe(700);
    expect(drawerMax(300)).toBe(DRAWER_MIN);
    expect(clamp(5, 10, 20)).toBe(10);
    const p = new SidePanel({ storageKey: "t" });
    p.open();
    p.setWidth(9999);
    const full = String(Math.max(DRAWER_MIN, window.innerWidth));
    expect(localStorage.getItem("t:w")).toBe(full);
    expect(p.root.style.getPropertyValue("--psa-w")).toBe(`${full}px`);
    p.setWidth(10);
    expect(localStorage.getItem("t:w")).toBe("320");
    p.setHeight(200);
    expect(localStorage.getItem("t:h")).toBe("92");
    p.destroy();
  });

  test("beside the page: the dock button sets and clears docking", () => {
    const p = new SidePanel();
    p.open();
    const dock = p.q('[data-psa="dock"]');
    dock.click();
    expect(localStorage.getItem("psa:dock")).toBe("1");
    expect(dock.getAttribute("aria-pressed")).toBe("true");
    expect(document.body.classList.contains("psa-docked")).toBe(true);
    dock.click();
    expect(document.body.classList.contains("psa-docked")).toBe(false);
    p.destroy();
    expect(document.body.classList.contains("psa-docked")).toBe(false);
  });

  test("the gear opens the settings sheet, Escape closes it, then the panel", () => {
    const p = new SidePanel();
    p.open();
    p.q("[data-psa-gear]").click();
    expect(p.sheet.hidden).toBe(false);
    win.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    expect(p.sheet.hidden).toBe(true);
    expect(p.isOpen).toBe(true);
    win.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    expect(p.isOpen).toBe(false);
    p.destroy();
  });

  test("the runtime's ns-open-settings opens the sheet", () => {
    const p = new SidePanel();
    p.open();
    document.dispatchEvent(new CustomEvent("ns-open-settings"));
    expect(p.sheet.hidden).toBe(false);
    document.dispatchEvent(new CustomEvent("ns-close-settings"));
    expect(p.sheet.hidden).toBe(true);
    p.destroy();
  });

  test("clear all forgets the runtime's chats and nothing else", () => {
    localStorage.setItem("nsweb-chat:a", "1");
    localStorage.setItem("nsweb-chat:b", "1");
    localStorage.setItem("mine", "1");
    const p = new SidePanel();
    expect(p.clearChats()).toBe(2);
    expect(localStorage.getItem("mine")).toBe("1");
    expect(p.q('[data-psa="cleared"]').textContent).toBe("Cleared 2 chats.");
    p.destroy();
  });

  test("settingsExtra goes into the sheet, after the AI choice", () => {
    const card = document.createElement("div");
    card.id = "mine";
    const p = new SidePanel({ settingsExtra: [card] });
    const body = p.q(".psa-sheet-body");
    expect(body.children[0].getAttribute("data-ns-slot")).toBe("settings");
    expect(body.children[1].id).toBe("mine");
    p.destroy();
  });

  test("destroy takes it off the page and stops listening", () => {
    const p = new SidePanel({ opener: "#ask" });
    p.destroy();
    expect(document.getElementById("psa-panel")).toBeNull();
    document.getElementById("ask").click();
    expect(p.isOpen).toBe(false);
  });

  test("the status line reads the runtime's state", () => {
    const p = new SidePanel();
    expect(p.status()).toBeNull();
    p.q('[data-ns-slot="chat"]').innerHTML = '<div id="ns-msgs"></div><span class="ns-llmbadge error">Key required</span><div class="ns-inputbar"></div>';
    expect(p.status()).toBe("warn");
    expect(p.q("#assistant-status").textContent).toBe(LABELS.needModel);
    p.q(".ns-inputbar").setAttribute("data-turn-active", "true");
    expect(p.status()).toBe("busy");
    p.destroy();
  });

  test("How your assistant works updates on ns-model-change and Change focuses settings", () => {
    const p = new SidePanel();
    p.open();
    p.q("[data-psa-gear]").click();
    const summary = p.q('[data-psa="model-summary"]');
    expect(summary.textContent).toBe(LABELS.modelUnset);
    p.q("#agent-app").dispatchEvent(new CustomEvent("ns-model-change", {
      detail: { summary: "Claude Haiku via Anthropic, your key" },
      bubbles: true,
    }));
    expect(summary.textContent).toBe("Claude Haiku via Anthropic, your key");
    const byok = document.createElement("div");
    byok.id = "ns-byok";
    byok.tabIndex = -1;
    p.q('[data-ns-slot="settings"]').append(byok);
    p.q('[data-psa="change-model"]').click();
    expect(document.activeElement?.id).toBe("ns-byok");
    p.destroy();
  });

  test("customization options apply accent, theme, defaultWidth, mobileMargin, and showHistory", () => {
    const p = new SidePanel({ accent: "#15803d", theme: "dark", defaultWidth: 820, mobileMargin: 16, showHistory: false });
    p.open();
    expect(p.root.style.getPropertyValue("--psa-accent")).toBe("#15803d");
    expect(p.root.dataset.psaTheme).toBe("dark");
    expect(p.root.dataset.psaHistory).toBe("off");
    expect(p.root.style.getPropertyValue("--psa-w")).toBe("820px");
    expect(p.root.style.getPropertyValue("--psa-mobile-margin")).toBe("16px");
    p.setMobileMargin("20px");
    expect(p.root.style.getPropertyValue("--psa-mobile-margin")).toBe("20px");
    p.setMobileMargin(null);
    expect(p.root.style.getPropertyValue("--psa-mobile-margin")).toBe("");
    p.setShowCopy(false);
    expect(p.root.dataset.psaCopy).toBe("off");
    p.setShowCopy(true);
    expect(p.root.dataset.psaCopy).toBeUndefined();
    p.setAccent("#7c3aed");
    expect(p.root.style.getPropertyValue("--psa-accent")).toBe("#7c3aed");
    p.setTheme("light");
    expect(p.root.dataset.psaTheme).toBe("light");
    p.setShowHistory(true);
    expect(p.root.dataset.psaHistory).toBeUndefined();
    p.destroy();
  });

  test("history sidebar records turns, searches, selects, deletes, and exports", async () => {
    let exported = null;
    const p = new SidePanel({
      storageKey: "hist-test",
      onExport: (payload) => { exported = payload; return false; },
    });
    p.open();
    p.history.create("New chat", Date.now());
    p.q("#agent-app").dispatchEvent(new CustomEvent("ns-turn-log", {
      detail: { question: "Summarize Q4 RFC", reply: "Dual-write latency matters." },
      bubbles: true,
    }));
    expect(p.root.querySelectorAll(".psa-hist-row").length).toBe(1);
    const search = p.q('[data-psa="search-chats"]');
    search.value = "nomatch";
    search.dispatchEvent(new Event("input", { bubbles: true }));
    expect(p.q('[data-psa="history-empty"]').hidden).toBe(false);
    p.q('[data-psa="clear-search"]').click();
    expect(p.root.querySelectorAll(".psa-hist-row").length).toBe(1);

    // Select mode + export hook.
    p.q('[data-psa="select-mode"]').click();
    p.root.querySelector(".psa-hist-row").click();
    expect(p.q('[data-psa="selected-count"]').textContent).toBe("1 selected");
    p.q('[data-psa="export-selected"]').click();
    p.q('[data-psa="export-submit"]').click();
    await new Promise((r) => setTimeout(r, 0));
    expect(exported).not.toBeNull();
    expect(exported.chats.length).toBe(1);
    expect(exported.markdown).toContain("Summarize Q4 RFC");

    // Select mode + delete confirmation.
    p.q('[data-psa="select-mode"]').click();
    p.root.querySelector(".psa-hist-row").click();
    p.q('[data-psa="delete-selected"]').click();
    p.q('[data-psa="delete-confirm"]').click();
    expect(p.root.querySelectorAll(".psa-hist-row").length).toBe(0);

    // Export all chats as Markdown triggers a connected <a download="all-chats.md"> click.
    p.history.create("First chat", Date.now());
    p.q("#agent-app").dispatchEvent(new CustomEvent("ns-turn-log", {
      detail: { question: "First question", reply: "First answer." },
      bubbles: true,
    }));
    p.history.create("Second chat", Date.now());
    p.q("#agent-app").dispatchEvent(new CustomEvent("ns-turn-log", {
      detail: { question: "Second question", reply: "Second answer." },
      bubbles: true,
    }));
    const clicked = [];
    const origClick = win.HTMLAnchorElement.prototype.click;
    win.HTMLAnchorElement.prototype.click = function () { clicked.push({ download: this.download, inDoc: this.isConnected }); };
    try {
      p.q('[data-psa="export-active"]').click();
      p.q('[data-psa="export-tab-md"]').click();
      p.q('[data-psa="export-all-md"]').click();
    } finally {
      win.HTMLAnchorElement.prototype.click = origClick;
    }
    expect(clicked).toEqual([{ download: "all-chats.md", inDoc: true }]);
    p.destroy();
  });

  test("fill() fills placeholders", () => {
    expect(fill("Cleared {n} chats, {x}.", { n: 3 })).toBe("Cleared 3 chats, {x}.");
  });
});
