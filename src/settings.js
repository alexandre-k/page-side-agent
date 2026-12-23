// settings.js: the parts of the settings sheet that need the assistant. The panel
// (panel.js) draws the sheet and keeps the visitor's choices; this file hands them to
// the engine and shows what the engine does:
//
// - the preferences (answer length, page links), read by the front agent each turn;
// - the partner sites: the site's own (options.partners), which the visitor may turn
//   off, and the visitor's own, added on the Partner sites page. The engine changes its
//   tools at once (engine.setPartners), and each contact still waits for the visitor's yes;
// - "Answers with …": which model answers, through which service, on whose key;
// - who helps (the runtime's helper cards) and the note when only this site helps;
// - the Developer view switch, which shows the runtime's log.

import { normalizePartners } from "./runtime/partners.js";
import { fill } from "./panel.js";

// The services a key or a sign-in reaches, by the host of their address.
const SERVICES = {
  "api.anthropic.com": "Anthropic",
  "api.x.ai": "xAI",
  "api.openai.com": "OpenAI",
  "generativelanguage.googleapis.com": "Google Gemini",
  "api.deepseek.com": "DeepSeek",
  "api.fireworks.ai": "Fireworks",
  "api.cerebras.ai": "Cerebras",
  "openrouter.ai": "OpenRouter",
};

/** Read a JSON value the panel kept, or `fallback`. */
function readJson(panel, name, fallback) {
  try {
    const v = JSON.parse(panel.saved(name) || "null");
    return v ?? fallback;
  } catch {
    return fallback;
  }
}

/** A partner as the `partners` option takes it, from a normalized one. */
function rawOf(p) {
  return p.kind === "mcp" ? { name: p.name, mcp: p.url, use: p.use } : { name: p.name, network: p.url, use: p.use };
}

/**
 * The partner sites the visitor may choose from: the site's, the visitor's own, and
 * those turned off.
 *
 * :param panel: The SidePanel (it keeps the visitor's choices).
 * :param sitePartners: The page's `partners` option.
 * :return: {site, mine, off}: two normalized lists and a Set of turned-off addresses.
 */
export function partnerChoices(panel, sitePartners) {
  const site = normalizePartners(sitePartners).partners;
  const known = new Set(site.map((p) => p.url));
  const mine = normalizePartners(readJson(panel, "partners", [])).partners.filter((p) => !known.has(p.url));
  return { site, mine, off: new Set(readJson(panel, "partners-off", [])) };
}

/** The partners that are on, as the `partners` option takes them. */
export function enabledPartners(choices) {
  return [...choices.site, ...choices.mine].filter((p) => !choices.off.has(p.url)).map(rawOf);
}

/**
 * What the "Answers with …" line says: the model, the service and whose key.
 *
 * :param engine: The runtime's engine.
 * :param labels: The panel's words (noModel).
 */
export function describeModel(engine, labels) {
  if (engine.mockLLM) return "a test model (no real AI)";
  if (engine.publisherFundedLLM) return "this site's model";
  const base = engine.routerOverride || engine.top?.llm?.baseUrl || "";
  let host = "";
  try { host = new URL(base).hostname; } catch { /* No address yet. */ }
  const local = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(host) || host.endsWith(".localhost");
  const key = !!(engine.byokKey && engine.byokKey !== "demo");
  if (!host || (!key && !local)) return labels.noModel;
  const service = local ? "your own server" : SERVICES[host] || host;
  const spec = engine.topFrontSpec?.();
  const model = engine.modelOverride || spec?.llm_config?.model_name || "";
  return `${model ? `${model} via ` : ""}${service}${key ? ", your key" : ""}`;
}

/**
 * Hand the visitor's settings to the engine and keep the sheet in step with it.
 *
 * :param panel: The SidePanel.
 * :param engine: The runtime's engine.
 * :param trace: The runtime's trace.
 * :param options.choices: partnerChoices(...), as the engine was started with.
 * :param options.visitorPartners: false hides "Connect another partner site".
 */
export function wireSettings(panel, engine, trace, { choices, visitorPartners = true } = {}) {
  const L = panel.labels, doc = panel.doc, app = panel.q("#agent-app");
  if (!panel.q('[data-psa-page="partners"]')) return;
  const signal = panel.abort.signal;

  // Preferences: the front agent reads them with each question.
  engine.setPreferences?.(panel.prefs());
  panel.root.addEventListener("psa-prefs", (e) => engine.setPreferences?.(e.detail), { signal });

  // "Answers with …".
  const modelName = panel.q('[data-psa="model-name"]');
  const showModel = () => { modelName.textContent = describeModel(engine, L); };
  showModel();
  const onTrace = (e) => {
    const ev = e.detail;
    if (ev.phase === "note" && ev.kind === "setup_applied") showModel();
  };
  trace.addEventListener("event", onTrace);
  signal.addEventListener("abort", () => trace.removeEventListener("event", onTrace));

  // Who helps: a note in place of the cards when only this site's assistant helps.
  const alone = panel.q('[data-psa="alone"]');
  const showAlone = () => { alone.hidden = !!app.querySelector(".ns-anode:not(.local)"); };
  app.addEventListener("ns-helpers-changed", showAlone, { signal });
  showAlone();

  // Developer view: the switch shows the runtime's own log (its ⚙ Developer toggle).
  const devSwitch = panel.q('[data-psa="dev"]');
  const showDev = () => devSwitch.setAttribute("aria-checked", String(app.dataset.dev === "true"));
  devSwitch.addEventListener("click", () => { doc.getElementById("ns-devtoggle")?.click(); showDev(); }, { signal });
  const devWatch = new MutationObserver(showDev);
  devWatch.observe(app, { attributes: true, attributeFilter: ["data-dev"] });
  signal.addEventListener("abort", () => devWatch.disconnect());
  showDev();

  // Partner sites.
  const state = choices || partnerChoices(panel, null);
  const list = panel.q('[data-psa="partner-list"]');
  const empty = panel.q('[data-psa="partner-empty"]');
  const count = panel.q('[data-psa="partner-count"]');
  const form = panel.q('[data-psa="partner-form"]');
  const msg = panel.q('[data-psa="partner-msg"]');
  form.hidden = visitorPartners === false;
  const keep = () => {
    panel.save("partners", JSON.stringify(state.mine.map(rawOf)));
    panel.save("partners-off", JSON.stringify([...state.off]));
  };
  const apply = () => {
    keep();
    engine.setPartners?.(enabledPartners(state));
    draw();
  };
  const say = (text, bad = false) => {
    msg.textContent = text;
    if (bad) msg.dataset.state = "bad";
    else delete msg.dataset.state;
  };
  const item = (p, own) => {
    const on = !state.off.has(p.url);
    const id = `psa-p-${list.children.length}`;
    const sw = doc.createElement("button");
    sw.type = "button";
    sw.className = "psa-switch";
    sw.setAttribute("role", "switch");
    sw.setAttribute("aria-checked", String(on));
    sw.setAttribute("aria-labelledby", id);
    const knob = doc.createElement("span");
    knob.className = "psa-knob";
    sw.append(knob);
    sw.addEventListener("click", () => {
      if (state.off.has(p.url)) state.off.delete(p.url);
      else state.off.add(p.url);
      apply();
      list.querySelector(`[aria-labelledby="${id}"]`)?.focus();
    });
    const text = doc.createElement("span");
    text.className = "psa-row-text";
    const name = doc.createElement("span");
    name.className = "psa-row-label";
    name.id = id;
    name.textContent = p.name;
    const use = doc.createElement("span");
    use.className = "psa-row-note";
    use.textContent = p.use || new URL(p.url).host;
    const from = doc.createElement("span");
    from.className = "psa-pfrom";
    from.textContent = `${own ? L.fromYou : L.fromSite} · ${new URL(p.url).host}`;
    text.append(name, use, from);
    const row = doc.createElement("div");
    row.className = "psa-pitem";
    row.setAttribute("role", "listitem");
    row.append(text);
    if (own) {
      const remove = doc.createElement("button");
      remove.type = "button";
      remove.className = "psa-textbtn";
      remove.textContent = L.removePartner;
      remove.setAttribute("aria-label", `${L.removePartner} ${p.name}`);
      remove.addEventListener("click", () => {
        state.mine = state.mine.filter((x) => x.url !== p.url);
        state.off.delete(p.url);
        apply();
        say(fill(L.partnerRemoved, { name: p.name }));
        form.querySelector("input")?.focus();
      });
      row.append(remove);
    }
    row.append(sw);
    return row;
  };
  function draw() {
    list.replaceChildren();
    for (const p of state.site) list.append(item(p, false));
    for (const p of state.mine) list.append(item(p, true));
    empty.hidden = list.children.length > 0;
    const n = enabledPartners(state).length;
    count.textContent = n === 0 ? L.partnersNone : n === 1 ? L.partnersOne : fill(L.partnersMany, { n });
  }
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const data = Object.fromEntries([...form.querySelectorAll("input")].map((i) => [i.name, i.value]));
    const name = String(data.name || "").trim(), url = String(data.url || "").trim();
    for (const input of form.querySelectorAll("input")) input.removeAttribute("aria-invalid");
    const missing = [...form.querySelectorAll("input")].find((i) => i.name !== "use" && !i.value.trim());
    if (missing) {
      missing.setAttribute("aria-invalid", "true");
      missing.focus();
      say(missing.name === "name" ? "Give the partner site a name." : "Give the address of its tool server.", true);
      return;
    }
    const checked = normalizePartners([{ name, mcp: url, use: data.use }]);
    if (!checked.partners.length) {
      const input = form.querySelector('[name="url"]');
      input.setAttribute("aria-invalid", "true");
      input.focus();
      const problem = checked.problems[0] || "";
      say(/must use https/.test(problem) ? "The address must start with https:// (or http:// for a server on this computer)."
        : /no key/.test(problem) ? "Put no key in the address: a key in an address can leak."
        : "That is not a full address. It looks like https://example.com/mcp.", true);
      return;
    }
    const p = checked.partners[0];
    if ([...state.site, ...state.mine].some((x) => x.url === p.url)) {
      say(`${p.name} is already in the list.`, true);
      return;
    }
    state.mine.push(p);
    state.off.delete(p.url);
    apply();
    form.reset();
    say(fill(L.partnerAdded, { name: p.name }));
  }, { signal });
  draw();
}
