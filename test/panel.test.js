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

  test("fill() fills placeholders", () => {
    expect(fill("Cleared {n} chats, {x}.", { n: 3 })).toBe("Cleared 3 chats, {x}.");
  });
});
