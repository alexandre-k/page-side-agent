// The React and Vue components draw the element and hand it their options.
import { expect, test } from "bun:test";
import { tick } from "./setup.js";

test("React: <PageSideAgent> sets attributes, properties and the settings slot", async () => {
  document.body.innerHTML = '<div id="root"></div>';
  const React = await import("react");
  const { createRoot } = await import("react-dom/client");
  const { act } = React;
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  const { PageSideAgent } = await import("../src/react.js");
  const ref = React.createRef();
  const starters = [{ label: "What did Alexandre build?" }];
  const root = createRoot(document.getElementById("root"));
  await act(async () => {
    root.render(React.createElement(PageSideAgent, {
      ref,
      name: "Alexandre's concierge",
      agentBase: "/agent/",
      accent: "#15803d",
      theme: "dark",
      noHistory: true,
      partners: [{ name: "DeepWiki", mcp: "https://mcp.deepwiki.com/mcp", use: "code docs" }],
      starters,
      settings: React.createElement("p", { id: "r-extra" }, "React note"),
    }));
  });
  await tick();
  const el = document.querySelector("page-side-agent");
  expect(ref.current).toBe(el);
  expect(el.getAttribute("agent-base")).toBe("/agent/");
  expect(el.getAttribute("accent")).toBe("#15803d");
  expect(el.getAttribute("theme")).toBe("dark");
  expect(el.hasAttribute("no-history")).toBe(true);
  expect(el.partners.length).toBe(1);
  expect(el.starters).toBe(starters);
  expect(document.querySelector("#psa-panel").style.getPropertyValue("--psa-accent")).toBe("#15803d");
  expect(document.querySelector("#psa-panel").dataset.psaTheme).toBe("dark");
  expect(document.querySelector("#psa-panel").dataset.psaHistory).toBe("off");
  expect(document.querySelector("#psa-heading").textContent).toBe("Alexandre's concierge");
  expect(document.querySelector(".psa-sheet-body #r-extra")).not.toBeNull();
  await act(async () => root.unmount());
  await tick();
  expect(document.getElementById("psa-panel")).toBeNull();
});

test("Vue: <PageSideAgent> sets attributes, properties and the settings slot", async () => {
  document.body.innerHTML = '<div id="app"></div>';
  const { createApp, h, ref } = await import("vue");
  const { PageSideAgent } = await import("../src/vue.js");
  const starters = [{ label: "Projects?" }];
  const comp = ref(null);
  const partners = [{ name: "DeepWiki", mcp: "https://mcp.deepwiki.com/mcp", use: "code docs" }];
  const app = createApp({
    render: () => h(PageSideAgent, {
      ref: comp, name: "Ask Vue", agentBase: "/agent/", accent: "#7c3aed", theme: "light", partners, starters,
    }, { default: () => h("p", { id: "v-extra" }, "Vue note") }),
  });
  app.config.warnHandler = () => {};
  app.mount("#app");
  await tick();
  const el = document.querySelector("page-side-agent");
  expect(el.starters).toEqual(starters);
  expect(el.partners).toEqual(partners);
  expect(el.getAttribute("accent")).toBe("#7c3aed");
  expect(el.getAttribute("theme")).toBe("light");
  expect(el.getAttribute("agent-base")).toBe("/agent/");
  expect(document.querySelector("#psa-heading").textContent).toBe("Ask Vue");
  expect(document.querySelector(".psa-sheet-body #v-extra")).not.toBeNull();
  expect(comp.value.element()).toBe(el);
  app.unmount();
  await tick();
  expect(document.getElementById("psa-panel")).toBeNull();
});
