// <page-side-agent>: attributes, properties, children, events and a tag of your own.
import { beforeEach, expect, test } from "bun:test";
import { tick } from "./setup.js";

const { definePageSideAgent, PageSideAgentElement } = await import("../src/element.js");
definePageSideAgent();

beforeEach(() => { document.body.innerHTML = '<button id="ask">Ask</button>'; localStorage.clear(); });

test("attributes name and subtitle draw the panel, opener opens it", async () => {
  document.body.insertAdjacentHTML("beforeend", '<page-side-agent name="Ask Altera" subtitle="About this story." opener="#ask"></page-side-agent>');
  await tick();
  const el = document.querySelector("page-side-agent");
  expect(document.querySelector("#psa-heading").textContent).toBe("Ask Altera");
  expect(document.querySelector(".psa-sub").textContent).toBe("About this story.");
  const seen = [];
  el.addEventListener("psa-open", () => seen.push("open"));
  el.addEventListener("psa-close", () => seen.push("close"));
  el.panel.open();
  el.close();
  expect(seen).toEqual(["open", "close"]);
  el.setAttribute("name", "Ask me");
  expect(document.querySelector("#psa-heading").textContent).toBe("Ask me");
  el.remove();
  await tick();
  expect(document.getElementById("psa-panel")).toBeNull();
});

test("labels set as a property before the first build are used, and later ones rebuild it", async () => {
  const el = document.createElement("page-side-agent");
  el.labels = { close: "Fermer", title: "Demandez" };
  document.body.append(el);
  await tick();
  expect(document.querySelector('[data-psa="close"]').getAttribute("aria-label")).toBe("Fermer");
  el.labels = { close: "閉じる" };
  expect(document.querySelector('[data-psa="close"]').getAttribute("aria-label")).toBe("閉じる");
  expect(document.querySelectorAll("#psa-panel").length).toBe(1);
  el.remove();
  await tick();
});

test("children with slot=settings go into the settings sheet", async () => {
  document.body.insertAdjacentHTML("beforeend", '<page-side-agent><p slot="settings" id="extra">My note</p></page-side-agent>');
  await tick();
  expect(document.querySelector(".psa-sheet-body #extra").textContent).toBe("My note");
  document.querySelector("page-side-agent").remove();
  await tick();
});

test("a tag of your own", async () => {
  const Cls = definePageSideAgent("my-concierge");
  expect(customElements.get("my-concierge")).toBe(Cls);
  expect(Cls.prototype instanceof PageSideAgentElement).toBe(true);
  expect(definePageSideAgent("my-concierge")).toBe(Cls);
  document.body.insertAdjacentHTML("beforeend", '<my-concierge name="Concierge"></my-concierge>');
  await tick();
  expect(document.querySelector("#psa-heading").textContent).toBe("Concierge");
  document.querySelector("my-concierge").remove();
  await tick();
});

test("boot-time properties set after the build still reach the first open", async () => {
  const el = document.createElement("page-side-agent");
  document.body.append(el);
  await tick();
  el.starters = [{ label: "Hi" }];
  expect(el._live.starters).toEqual([{ label: "Hi" }]);
  el.remove();
  await tick();
});
