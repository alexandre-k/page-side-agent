// The panel's shell: markup, words, open and close, width, docking, settings, Escape.
import { beforeEach, describe, expect, test } from "bun:test";
import { win } from "./setup.js";

const { SidePanel, LABELS, drawerMax, clamp, fill, DRAWER_MIN } = await import("../src/panel.js");

beforeEach(() => {
  document.body.innerHTML = '<button id="ask">Ask</button>';
  localStorage.clear();
});

describe("SidePanel", () => {
  test("builds a hidden panel with the runtime's slots", () => {
    const p = new SidePanel();
    expect(p.root.hidden).toBe(true);
    for (const slot of ["chat", "settings", "header", "agents", "helpers"]) expect(p.q(`[data-ns-slot="${slot}"]`)).not.toBeNull();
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
    expect(p.q('[data-psa="close"]').textContent).toBe("Fermer");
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

  test("Settings opens the sheet on its main page; Escape goes back a page, closes it, then the panel", () => {
    const p = new SidePanel();
    p.open();
    const settings = p.q('[data-psa-view="settings"]');
    settings.click();
    expect(p.sheet.hidden).toBe(false);
    expect(settings.getAttribute("aria-pressed")).toBe("true");
    expect(p.currentPage).toBe("main");
    p.q('[data-psa-go="partners"]').click();
    expect(p.currentPage).toBe("partners");
    win.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    expect(p.currentPage).toBe("main");
    expect(document.activeElement).toBe(p.q('[data-psa-go="partners"]'));
    p.q('[data-psa-go="model"]').click();
    p.q('[data-psa-page="model"] [data-psa="back"]').click();
    expect(p.currentPage).toBe("main");
    win.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    expect(p.sheet.hidden).toBe(true);
    expect(p.isOpen).toBe(true);
    settings.click();
    p.q('[data-psa-view="ask"]').click();
    expect(p.sheet.hidden).toBe(true);
    win.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    expect(p.isOpen).toBe(false);
    p.destroy();
  });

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

  test("the light or dark button sets the panel's colours and keeps the choice", () => {
    const p = new SidePanel();
    const b = p.q('[data-psa="theme"]');
    const before = p.dark();
    b.click();
    expect(p.dark()).toBe(!before);
    expect(p.root.style.colorScheme).toBe(before ? "light" : "dark");
    expect(b.getAttribute("aria-label")).toBe(before ? LABELS.dark : LABELS.light);
    p.destroy();
    expect(document.documentElement.dataset.psaTheme).toBeUndefined();
  });

  test("the runtime's ns-open-settings opens the sheet", () => {
    const p = new SidePanel();
    p.open();
    document.dispatchEvent(new CustomEvent("ns-open-settings"));
    expect(p.sheet.hidden).toBe(false);
    expect(p.currentPage).toBe("main");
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

  test("settingsExtra goes into the main settings page, after the preferences", () => {
    const card = document.createElement("div");
    card.id = "mine";
    const p = new SidePanel({ settingsExtra: [card] });
    const body = p.q(".psa-sheet-body");
    expect(body.children[0].querySelector("[data-psa-length]")).not.toBeNull();
    expect(body.children[1].id).toBe("mine");
    expect(p.q('[data-psa-page="model"] [data-ns-slot="settings"]')).not.toBeNull();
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

  test("fill() fills placeholders", () => {
    expect(fill("Cleared {n} chats, {x}.", { n: 3 })).toBe("Cleared 3 chats, {x}.");
  });
});
