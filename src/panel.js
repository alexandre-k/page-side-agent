// panel.js: the side panel's shell, without the assistant inside it.
//
// A calm panel on the right of the page. On a wide screen the visitor drags its left
// edge (from 320px up to the whole window, arrow keys when focused, double-click resets) and can put it beside
// the page, which then narrows instead of being covered. On a phone it is a bottom
// sheet, dragged up or down on its top edge (35–92% of the screen). Ask and Settings
// switch between the chat and the settings sheet, which has three pages: the main one
// (preferences, partner sites, how the assistant works, developer view), the AI model
// and the partner sites. Width, height, "beside the page", light or dark and the
// preferences are kept in this browser (localStorage, under the panel's storage key).
//
// The settings follow the "Calm Assistant" design in design/stitch_assistant_architecture_settings_drawer.
//
// Taken out of Altera News (static/app.js and static/index.html), where it is the
// "Explore & discuss" drawer.

export const DRAWER_MIN = 320;
// No upper limit of its own: the visitor may make the panel as wide as the window.
export const DRAWER_MAX = Infinity;
export const SHEET_MIN = 35;
export const SHEET_MAX = 92;

/** The panel's words, in plain English. Pass `labels` to change or translate any of them. */
export const LABELS = {
  title: "Ask this page",
  subtitle: "Ask a question about this page in plain words.",
  close: "Close",
  beside: "Beside page",
  settings: "Assistant settings",
  settingsNote: "Choose your AI helper.",
  done: "Done",
  ask: "Ask",
  settingsTab: "Settings",
  views: "Ask or settings",
  dark: "Dark mode",
  light: "Light mode",
  back: "Back",
  preferences: "Preferences",
  answerLength: "Answer length",
  answerLengthNote: "How detailed replies should be",
  concise: "Concise",
  detailed: "Detailed",
  pageLinks: "Show page links in answers",
  pageLinksNote: "Adds links to this site's pages under each reply",
  partners: "Partner sites",
  partnersNone: "No partner sites on",
  partnersOne: "1 partner site on",
  partnersMany: "{n} partner sites on",
  manage: "Manage",
  howItWorks: "How your assistant works",
  answersWith: "Answers with",
  noModel: "no AI chosen yet",
  change: "Change",
  whoHelps: "Who helps with your question",
  alone: "Only this site's assistant is helping right now. No partner sites are on, so your questions stay on this site.",
  developer: "Developer view",
  modelTitle: "AI model & API key",
  modelNote: "Pick which AI answers your questions: sign in with an AI account, paste an API key, or use your own server.",
  partnersNote: "Choose which partner sites this assistant may contact when a question needs them. It asks you before each contact.",
  partnersEmpty: "No partner sites yet.",
  addTitle: "Connect another partner site",
  partnerName: "Site name",
  partnerNamePh: "Status Page",
  partnerUse: "One-line role",
  partnerUsePh: "Checks whether the service is up",
  partnerUrl: "Its tool server's address (MCP)",
  partnerUrlPh: "https://example.com/mcp",
  addPartner: "Add partner",
  removePartner: "Remove",
  partnerAdded: "{name} is added and on.",
  partnerRemoved: "{name} is removed.",
  fromSite: "Added by this site",
  fromYou: "Added by you",
  resize: "Resize the panel",
  resizeV: "Resize the panel",
  dragV: "Drag up or down",
  dragH: "Drag the left edge to resize.",
  advanced: "Advanced & developer tools",
  instructions: "View instructions",
  clearAll: "Clear all chats",
  clearAllConfirm: "Forget every chat kept in this browser?",
  cleared: "Cleared {n} chats.",
  devWhy: "Developer shows what the assistant does: the model and router, every site it contacts, each action and your confirmations.",
  privacy: "With your own AI provider, your messages and this page's data go to that provider. Your key stays in this browser.",
  connecting: "Connecting the assistant…",
  failed: "The assistant could not load. You can still use the page directly.",
  working: "Working…",
  needModel: "Choose an AI in settings to start.",
  modelErr: "The AI did not answer. Check its settings.",
  ready: "Ready.",
  placeholder: "Ask a question",
};

const MOON = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/></svg>';
const SUN = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
const BACK = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>';
const NEXT = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>';
const HUB = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="12" cy="12" r="2.5"/><circle cx="12" cy="4" r="1.8"/><circle cx="12" cy="20" r="1.8"/><circle cx="4.5" cy="8" r="1.8"/><circle cx="19.5" cy="8" r="1.8"/><circle cx="4.5" cy="16" r="1.8"/><circle cx="19.5" cy="16" r="1.8"/><path d="M12 5.8v3.7M12 14.5v3.7M6 9l3.8 2M14.2 13l3.8 2M6 15l3.8-2M14.2 11l3.8-2"/></svg>';

/** A button whose icon is one of the fixed SVGs above, never data. */
function iconButton(doc, attrs, svg) {
  const b = el(doc, "button", { type: "button", ...attrs });
  b.innerHTML = svg;
  return b;
}

/** An on/off switch: a button with role="switch". */
function toggle(doc, attrs) {
  return el(doc, "button", { type: "button", role: "switch", "aria-checked": "false", class: "psa-switch", ...attrs },
    el(doc, "span", { class: "psa-knob", "aria-hidden": "true" }));
}

/** A row of a settings section: a label with its note on the left, a control on the right. */
function row(doc, id, label, note, control) {
  return el(doc, "div", { class: "psa-row" },
    el(doc, "div", { class: "psa-row-text" },
      el(doc, "span", { class: "psa-row-label", id, text: label }),
      note ? el(doc, "span", { class: "psa-row-note", text: note }) : null),
    control);
}

/** The head of a page under the main settings: Back and the page's title. */
function subhead(doc, L, id, title) {
  return el(doc, "div", { class: "psa-subhead" },
    iconButton(doc, { class: "psa-iconbtn", "data-psa": "back", "aria-label": L.back, title: L.back }, BACK),
    el(doc, "h3", { id, text: title }));
}

/** One field of the "Connect another partner site" form. */
function field(doc, name, label, ph, type = "text") {
  return el(doc, "label", { class: "psa-field" },
    el(doc, "span", { text: label }),
    el(doc, "input", { name, type, placeholder: ph, autocomplete: "off", required: true, spellcheck: "false" }));
}

/**
 * Keep a number between two bounds.
 *
 * :return: n, or the nearer bound.
 */
export function clamp(n, lo, hi) {
  return Math.min(Math.max(n, lo), hi);
}

/**
 * The widest the panel may be: the whole window, as the visitor chooses.
 *
 * :param viewport: The window's inner width.
 */
export function drawerMax(viewport) {
  return Math.max(DRAWER_MIN, Math.min(DRAWER_MAX, viewport));
}

/** Fill {name} placeholders. */
export function fill(text, values = {}) {
  return String(text).replace(/\{(\w+)\}/g, (m, k) => (k in values ? String(values[k]) : m));
}

/** One element, with attributes, text and children. Never parses data as HTML. */
function el(doc, tag, attrs = {}, ...kids) {
  const node = doc.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === null || v === undefined || v === false) continue;
    if (k === "text") node.textContent = v;
    else if (k === "hidden") node.hidden = true;
    else node.setAttribute(k, v === true ? "" : String(v));
  }
  for (const kid of kids.flat()) if (kid) node.append(kid);
  return node;
}

/**
 * Build the panel's markup. The runtime fills [data-ns-slot] elements inside #agent-app.
 *
 * :param doc: The document.
 * :param labels: The panel's words (LABELS with the site's own on top).
 * :param extra: Optional nodes the site adds to the main settings page, after the preferences.
 * :return: The <aside>, hidden.
 */
export function buildPanel(doc, labels, extra = []) {
  const L = labels;
  const statusLine = el(doc, "p", { class: "psa-state", "data-state": "busy" },
    el(doc, "span", { class: "psa-dot", "aria-hidden": "true" }),
    el(doc, "span", { id: "assistant-status", role: "status" }));
  const chips = el(doc, "div", { class: "psa-chips" },
    el(doc, "button", { type: "button", class: "psa-chip", "data-psa": "instructions", text: L.instructions }),
    el(doc, "button", { type: "button", class: "psa-chip danger", "data-psa": "clear", text: L.clearAll }));
  const lengths = el(doc, "div", { class: "psa-seg", role: "group", "aria-labelledby": "psa-len-l" },
    el(doc, "button", { type: "button", "data-psa-length": "concise", "aria-pressed": "false", text: L.concise }),
    el(doc, "button", { type: "button", "data-psa-length": "detailed", "aria-pressed": "false", text: L.detailed }));
  const partnerRow = el(doc, "button", { type: "button", class: "psa-linkrow", "data-psa-go": "partners", "aria-describedby": "psa-pcount" },
    el(doc, "span", { class: "psa-linkrow-icon", "aria-hidden": "true" }),
    el(doc, "span", { class: "psa-row-text" },
      el(doc, "span", { class: "psa-row-label", text: L.partners }),
      el(doc, "span", { class: "psa-row-note", id: "psa-pcount", "data-psa": "partner-count", text: L.partnersNone })),
    el(doc, "span", { class: "psa-linkrow-go" }, el(doc, "span", { text: L.manage }), el(doc, "span", { class: "psa-next", "aria-hidden": "true" })));
  partnerRow.firstChild.innerHTML = HUB;
  partnerRow.querySelector(".psa-next").innerHTML = NEXT;
  const main = el(doc, "div", { class: "psa-page", "data-psa-page": "main" },
    el(doc, "div", { class: "psa-sheet-body" },
      el(doc, "section", { class: "psa-sec", "aria-labelledby": "psa-sheet-h" },
        el(doc, "h3", { id: "psa-sheet-h", text: L.preferences }),
        row(doc, "psa-len-l", L.answerLength, L.answerLengthNote, lengths),
        row(doc, "psa-links-l", L.pageLinks, L.pageLinksNote, toggle(doc, { "data-psa": "links", "aria-labelledby": "psa-links-l" })),
        partnerRow),
      ...extra,
      el(doc, "section", { class: "psa-sec psa-how", "aria-labelledby": "psa-how-h" },
        el(doc, "h3", { id: "psa-how-h", text: L.howItWorks }),
        el(doc, "div", { class: "psa-modelline" },
          el(doc, "span", { class: "psa-dot", "aria-hidden": "true" }),
          el(doc, "span", { class: "psa-modeltext" }, `${L.answersWith} `, el(doc, "b", { "data-psa": "model-name", text: L.noModel })),
          el(doc, "button", { type: "button", class: "psa-textbtn", "data-psa-go": "model", "aria-describedby": "psa-how-h", text: L.change })),
        el(doc, "h4", { id: "psa-who-h", text: L.whoHelps }),
        el(doc, "div", { class: "psa-helpers", "data-ns-slot": "helpers", "aria-labelledby": "psa-who-h" }),
        el(doc, "p", { class: "psa-alone", "data-psa": "alone", hidden: true, text: L.alone })),
      el(doc, "div", { class: "psa-devrow" },
        row(doc, "psa-dev-l", L.developer, "", toggle(doc, { "data-psa": "dev", "aria-labelledby": "psa-dev-l" }))),
      el(doc, "div", { class: "psa-dev", id: "psa-dev" },
        el(doc, "p", { class: "psa-note", text: L.devWhy }),
        chips,
        el(doc, "p", { class: "psa-note", "data-psa": "cleared", "aria-live": "polite" }),
        el(doc, "div", { "data-ns-slot": "header" }),
        el(doc, "div", { "data-ns-slot": "agents" }))));
  const model = el(doc, "div", { class: "psa-page", "data-psa-page": "model", hidden: true },
    subhead(doc, L, "psa-model-h", L.modelTitle),
    el(doc, "div", { class: "psa-sheet-body" },
      el(doc, "p", { class: "psa-note", text: L.modelNote }),
      el(doc, "div", { "data-ns-slot": "settings", "data-ns-bare": true }),
      el(doc, "p", { class: "psa-note psa-privacy", text: L.privacy })));
  const partners = el(doc, "div", { class: "psa-page", "data-psa-page": "partners", hidden: true },
    subhead(doc, L, "psa-partners-h", L.partners),
    el(doc, "div", { class: "psa-sheet-body" },
      el(doc, "p", { class: "psa-note", text: L.partnersNote }),
      el(doc, "div", { class: "psa-plist", role: "list", "data-psa": "partner-list" }),
      el(doc, "p", { class: "psa-note", "data-psa": "partner-empty", text: L.partnersEmpty }),
      el(doc, "form", { class: "psa-addform", "data-psa": "partner-form", "aria-labelledby": "psa-add-h", novalidate: true },
        el(doc, "h4", { id: "psa-add-h", text: L.addTitle }),
        el(doc, "div", { class: "psa-fields" },
          field(doc, "name", L.partnerName, L.partnerNamePh),
          field(doc, "use", L.partnerUse, L.partnerUsePh),
          field(doc, "url", L.partnerUrl, L.partnerUrlPh, "url")),
        el(doc, "p", { class: "psa-note psa-formmsg", "data-psa": "partner-msg", role: "status" }),
        el(doc, "button", { type: "submit", class: "psa-primary", text: `+ ${L.addPartner}` }))));
  const sheet = el(doc, "div", { id: "psa-sheet", class: "psa-sheet", hidden: true, role: "region", "aria-label": L.settings }, main, model, partners);
  const titles = el(doc, "div", { class: "psa-titles" },
    el(doc, "h2", { id: "psa-heading", text: L.title }),
    L.subtitle ? el(doc, "p", { class: "psa-sub", text: L.subtitle }) : null);
  const views = el(doc, "div", { class: "psa-seg psa-views", role: "group", "aria-label": L.views },
    el(doc, "button", { type: "button", "data-psa-view": "ask", "aria-pressed": "true", text: L.ask }),
    el(doc, "button", { type: "button", "data-psa-view": "settings", "data-psa-gear": true, "aria-controls": "psa-sheet", "aria-expanded": "false", "aria-pressed": "false", text: L.settingsTab }));
  return el(doc, "aside", { id: "psa-panel", class: "psa-panel", hidden: true, "aria-labelledby": "psa-heading" },
    el(doc, "div", { class: "psa-grip", role: "separator", "aria-orientation": "vertical", tabindex: "0" },
      el(doc, "span", { class: "psa-grip-pill", "aria-hidden": "true", text: "⋮" })),
    el(doc, "div", { class: "psa-sheet-grip", role: "separator", "aria-orientation": "horizontal", tabindex: "0" },
      el(doc, "span", { class: "psa-sheet-pill", "aria-hidden": "true" }),
      el(doc, "span", { class: "psa-sheet-hint", text: `⇕ ${L.dragV}` })),
    el(doc, "header", { class: "psa-head" },
      el(doc, "div", { class: "psa-top" }, titles,
        el(doc, "div", { class: "psa-actions" },
          el(doc, "button", { type: "button", class: "psa-btn only-wide", "data-psa": "dock", "aria-pressed": "false", text: L.beside }),
          el(doc, "button", { type: "button", class: "psa-btn", "data-psa": "close", text: L.close }))),
      el(doc, "div", { class: "psa-statusrow" }, statusLine,
        el(doc, "div", { class: "psa-viewbar" }, views,
          iconButton(doc, { class: "psa-iconbtn", "data-psa": "theme", "aria-pressed": "false", "aria-label": L.dark, title: L.dark }, MOON)))),
    el(doc, "div", { id: "agent-app" },
      el(doc, "div", { class: "psa-body" }, el(doc, "div", { "data-ns-slot": "chat" })),
      sheet));
}

/**
 * The panel's shell: open and close, width, sheet height, beside the page, settings
 * sheet, Escape. It knows nothing of the assistant inside.
 */
export class SidePanel {
  /**
   * :param options.name: What the assistant is called; it becomes the panel's title.
   * :param options.labels: Words to change (see LABELS). labels.title wins over name.
   * :param options.storageKey: Prefix for the browser's saved width, height and docking.
   * :param options.container: Where the panel goes (document.body).
   * :param options.opener: A button (or selector) that opens and closes the panel.
   * :param options.settingsExtra: Nodes added to the settings sheet.
   * :param options.onOpen: Called each time the panel opens.
   */
  constructor(options = {}) {
    this.doc = options.document || document;
    this.win = this.doc.defaultView || window;
    this.labels = { ...LABELS, ...(options.name ? { title: options.name } : {}), ...(options.labels || {}) };
    this.key = options.storageKey || "psa";
    this.onOpen = options.onOpen || null;
    this.abort = new AbortController();
    this.root = buildPanel(this.doc, this.labels, options.settingsExtra || []);
    (options.container || this.doc.body).append(this.root);
    const opener = options.opener;
    this.opener = typeof opener === "string" ? this.doc.querySelector(opener) : opener || null;
    if (this.opener) {
      this.opener.setAttribute("aria-controls", "psa-panel");
      this.opener.setAttribute("aria-expanded", "false");
      this.opener.addEventListener("click", () => this.toggle(), { signal: this.abort.signal });
    }
    this.sheet = this.root.querySelector(".psa-sheet");
    this.wire();
  }

  /** Take the panel off the page and stop listening to the window. */
  destroy() {
    this.abort.abort();
    this.observer?.disconnect();
    if (this.isOpen) this.setOpen(false);
    this.doc.body.classList.remove("psa-open", "psa-docked");
    this.doc.documentElement.style.removeProperty("--psa-room");
    delete this.doc.documentElement.dataset.psaTheme;
    this.root.remove();
  }

  q(sel) { return this.root.querySelector(sel); }

  get isOpen() { return !this.root.hidden; }

  /** Read one saved value (null when none, or when storage is off). */
  saved(name) {
    try { return this.win.localStorage.getItem(`${this.key}:${name}`); } catch { return null; }
  }

  save(name, value) {
    try {
      if (value === null) this.win.localStorage.removeItem(`${this.key}:${name}`);
      else this.win.localStorage.setItem(`${this.key}:${name}`, String(value));
    } catch { /* Private mode: the panel still works, it only forgets. */ }
  }

  width() { const w = parseInt(this.saved("w") || "", 10); return Number.isFinite(w) ? w : null; }
  height() { const h = parseFloat(this.saved("h") || ""); return Number.isFinite(h) ? h : null; }
  docked() { return this.saved("dock") === "1"; }
  narrow() { return this.win.matchMedia ? this.win.matchMedia("(max-width:720px)").matches : false; }

  open() {
    this.setOpen(true);
    this.q('[data-psa="close"]').focus();
    if (this.onOpen) this.onOpen();
  }

  close() { this.setOpen(false); }

  toggle() { if (this.isOpen) this.close(); else this.open(); }

  setOpen(open) {
    const body = this.doc.body;
    this.root.hidden = !open;
    if (this.opener) this.opener.setAttribute("aria-expanded", String(open));
    body.classList.toggle("psa-open", open);
    this.layout();
    if (!open) {
      if (!this.sheet.hidden) this.settings(false, null, false);
      if (this.opener) this.opener.focus();
    }
  }

  /** Apply the saved width, height and docking, and keep the grips' values current. */
  layout() {
    const d = this.root, vw = this.win.innerWidth, vh = this.win.innerHeight;
    const w = this.width();
    if (w) d.style.setProperty("--psa-w", clamp(w, DRAWER_MIN, drawerMax(vw)) + "px");
    else d.style.removeProperty("--psa-w");
    const h = this.height();
    if (h) d.style.setProperty("--psa-h", h + "vh");
    else d.style.removeProperty("--psa-h");
    const docked = this.docked() && !this.narrow() && !d.hidden;
    this.doc.body.classList.toggle("psa-docked", docked);
    this.doc.documentElement.style.setProperty("--psa-room", docked ? d.getBoundingClientRect().width + "px" : "0px");
    this.q('[data-psa="dock"]').setAttribute("aria-pressed", String(this.docked() && !this.narrow()));
    const rect = d.getBoundingClientRect();
    const grip = this.q(".psa-grip");
    grip.setAttribute("aria-label", this.labels.resize);
    grip.setAttribute("aria-valuenow", String(Math.round(rect.width)));
    grip.setAttribute("aria-valuemin", String(DRAWER_MIN));
    grip.setAttribute("aria-valuemax", String(drawerMax(vw)));
    const sg = this.q(".psa-sheet-grip");
    sg.setAttribute("aria-label", this.labels.resizeV);
    sg.setAttribute("aria-valuenow", String(Math.round(vh ? rect.height / vh * 100 : 0)));
    sg.setAttribute("aria-valuemin", String(SHEET_MIN));
    sg.setAttribute("aria-valuemax", String(SHEET_MAX));
  }

  setWidth(px) {
    this.save("w", Math.round(clamp(px, DRAWER_MIN, drawerMax(this.win.innerWidth))));
    this.layout();
  }

  setHeight(vh) {
    this.save("h", Math.round(clamp(vh, SHEET_MIN, SHEET_MAX)));
    this.layout();
  }

  /**
   * Open or close the settings sheet. It opens on its main page.
   *
   * :param open: True to open it.
   * :param focusIn: What to focus inside it (the main page's first control by default).
   *   When it is on another page (the AI model's), that page opens.
   * :param refocus: Put focus back on the Settings switch when it closes.
   */
  settings(open, focusIn = null, refocus = true) {
    this.sheet.hidden = !open;
    for (const b of this.root.querySelectorAll("[data-psa-view]")) {
      const on = (b.dataset.psaView === "settings") === open;
      b.setAttribute("aria-pressed", String(on));
      if (b.dataset.psaView === "settings") b.setAttribute("aria-expanded", String(open));
    }
    if (open) {
      const page = focusIn?.closest?.("[data-psa-page]")?.dataset.psaPage || "main";
      this.page(page, focusIn);
    } else if (refocus) {
      this.q('[data-psa-view="settings"]')?.focus();
    }
  }

  /** The settings page that shows: "main", "model" or "partners". */
  get currentPage() {
    return this.sheet.querySelector("[data-psa-page]:not([hidden])")?.dataset.psaPage || "main";
  }

  /**
   * Show one page of the settings sheet.
   *
   * :param name: "main", "model" or "partners".
   * :param focusIn: What to focus there (Back, or the main page's first control, by default).
   */
  page(name, focusIn = null) {
    const from = this.currentPage;
    for (const p of this.sheet.querySelectorAll("[data-psa-page]")) p.hidden = p.dataset.psaPage !== name;
    const shown = this.sheet.querySelector(`[data-psa-page="${name}"]`);
    if (!shown) return;
    shown.querySelector(".psa-sheet-body")?.scrollTo?.(0, 0);
    const back = name === "main" && from !== "main" ? this.sheet.querySelector(`[data-psa-go="${from}"]`) : null;
    (focusIn || back || shown.querySelector('[data-psa="back"]') || shown.querySelector("button")).focus();
    this.root.dispatchEvent(new CustomEvent("psa-page", { detail: { page: name } }));
  }

  /** The visitor's answer preferences: {length: "concise" | "detailed" | "", links: true | false | undefined}. */
  prefs() {
    let saved = {};
    try { saved = JSON.parse(this.saved("prefs") || "{}") || {}; } catch { saved = {}; }
    return {
      length: ["concise", "detailed"].includes(saved.length) ? saved.length : "",
      links: typeof saved.links === "boolean" ? saved.links : undefined,
    };
  }

  /** Change one preference, keep it, show it, and tell the assistant (a "psa-prefs" event). */
  setPref(name, value) {
    const next = { ...this.prefs(), [name]: value };
    this.save("prefs", JSON.stringify(next));
    this.showPrefs();
    this.root.dispatchEvent(new CustomEvent("psa-prefs", { detail: this.prefs() }));
  }

  showPrefs() {
    const prefs = this.prefs();
    for (const b of this.root.querySelectorAll("[data-psa-length]")) b.setAttribute("aria-pressed", String(b.dataset.psaLength === prefs.length));
    this.q('[data-psa="links"]').setAttribute("aria-checked", String(prefs.links === true));
  }

  /** Light or dark: the visitor's choice, else the system's. */
  dark() {
    const saved = this.saved("theme");
    if (saved === "dark" || saved === "light") return saved === "dark";
    return !!this.win.matchMedia?.("(prefers-color-scheme: dark)").matches;
  }

  showTheme() {
    const saved = this.saved("theme");
    const scheme = saved === "dark" || saved === "light" ? saved : "";
    this.root.style.colorScheme = scheme;
    if (scheme) this.doc.documentElement.dataset.psaTheme = scheme;
    else delete this.doc.documentElement.dataset.psaTheme;
    const dark = this.dark(), b = this.q('[data-psa="theme"]');
    const label = dark ? this.labels.light : this.labels.dark;
    b.innerHTML = dark ? SUN : MOON; // Fixed icons from this file, never data.
    b.setAttribute("aria-label", label);
    b.title = label;
  }

  wire() {
    const d = this.root, body = this.doc.body;
    const signal = this.abort.signal;
    const grip = this.q(".psa-grip");
    let drag = false;
    grip.addEventListener("pointerdown", (e) => { drag = true; grip.setPointerCapture?.(e.pointerId); body.classList.add("psa-resizing"); e.preventDefault(); });
    grip.addEventListener("pointermove", (e) => { if (drag) this.setWidth(this.win.innerWidth - e.clientX); });
    const end = () => { drag = false; body.classList.remove("psa-resizing"); };
    grip.addEventListener("pointerup", end);
    grip.addEventListener("pointercancel", end);
    grip.addEventListener("dblclick", () => { this.save("w", null); this.layout(); });
    grip.addEventListener("keydown", (e) => {
      const w = d.getBoundingClientRect().width;
      if (e.key === "ArrowLeft") this.setWidth(w + 40);
      else if (e.key === "ArrowRight") this.setWidth(w - 40);
      else if (e.key === "Home") this.setWidth(drawerMax(this.win.innerWidth));
      else if (e.key === "End") this.setWidth(DRAWER_MIN);
      else return;
      e.preventDefault();
    });
    const sg = this.q(".psa-sheet-grip");
    let vdrag = false;
    sg.addEventListener("pointerdown", (e) => { vdrag = true; sg.setPointerCapture?.(e.pointerId); body.classList.add("psa-resizing", "psa-sheet-resizing"); e.preventDefault(); });
    sg.addEventListener("pointermove", (e) => { if (vdrag) this.setHeight((this.win.innerHeight - e.clientY) / this.win.innerHeight * 100); });
    const vend = () => { vdrag = false; body.classList.remove("psa-resizing", "psa-sheet-resizing"); };
    sg.addEventListener("pointerup", vend);
    sg.addEventListener("pointercancel", vend);
    sg.addEventListener("dblclick", () => { this.save("h", null); this.layout(); });
    sg.addEventListener("keydown", (e) => {
      const vh = d.getBoundingClientRect().height / this.win.innerHeight * 100;
      if (e.key === "ArrowUp") this.setHeight(vh + 5);
      else if (e.key === "ArrowDown") this.setHeight(vh - 5);
      else if (e.key === "Home") this.setHeight(SHEET_MAX);
      else if (e.key === "End") this.setHeight(SHEET_MIN);
      else return;
      e.preventDefault();
    });
    for (const b of this.root.querySelectorAll("[data-psa-view]")) {
      b.addEventListener("click", () => {
        const settings = b.dataset.psaView === "settings";
        if (settings === this.sheet.hidden) this.settings(settings, null, false);
        if (!settings) d.querySelector(".ns-inputbar input")?.focus();
      });
    }
    for (const b of this.root.querySelectorAll("[data-psa-go]")) b.addEventListener("click", () => this.page(b.dataset.psaGo));
    for (const b of this.root.querySelectorAll('[data-psa="back"]')) b.addEventListener("click", () => this.page("main"));
    for (const b of this.root.querySelectorAll("[data-psa-length]")) {
      b.addEventListener("click", () => this.setPref("length", this.prefs().length === b.dataset.psaLength ? "" : b.dataset.psaLength));
    }
    this.q('[data-psa="links"]').addEventListener("click", () => this.setPref("links", this.prefs().links !== true));
    this.q('[data-psa="theme"]').addEventListener("click", () => { this.save("theme", this.dark() ? "light" : "dark"); this.showTheme(); });
    this.win.matchMedia?.("(prefers-color-scheme: dark)").addEventListener?.("change", () => this.showTheme(), { signal });
    this.showPrefs();
    this.showTheme();
    this.q('[data-psa="close"]').addEventListener("click", () => this.close());
    this.q('[data-psa="dock"]').addEventListener("click", () => { this.save("dock", this.docked() ? "0" : "1"); this.layout(); });
    this.q('[data-psa="instructions"]').addEventListener("click", () => {
      this.q("#agent-app").dispatchEvent(new CustomEvent("ns-show-instructions"));
    });
    this.q('[data-psa="clear"]').addEventListener("click", () => this.clearChats());
    // Escape closes the settings sheet first, then the panel. A dialog or a consent card
    // waiting for an answer keeps it.
    this.win.addEventListener("keydown", (e) => {
      if (e.key !== "Escape" || e.isComposing || d.hidden) return;
      if (this.doc.querySelector("dialog[open]") || d.querySelector(".ns-consent:focus-within")) return;
      e.preventDefault();
      if (!this.sheet.hidden && this.currentPage !== "main") this.page("main");
      else if (!this.sheet.hidden) this.settings(false);
      else this.close();
    }, { capture: true, signal });
    // The runtime asks for its settings (no model yet, a key refused) and closes them
    // after a sign-in.
    this.doc.addEventListener("ns-open-settings", () => { if (this.sheet.hidden) this.settings(true, this.doc.getElementById("ns-byok")); }, { signal });
    this.doc.addEventListener("ns-close-settings", () => {
      if (!this.sheet.hidden) this.settings(false);
      d.querySelector(".ns-inputbar input")?.focus();
    }, { signal });
    this.win.addEventListener("resize", () => { if (!d.hidden) this.layout(); }, { signal });
    // Developer mode widens the panel by itself; keep the page's room in step.
    if (typeof ResizeObserver === "function") {
      this.observer = new ResizeObserver(() => { if (!d.hidden && this.docked()) this.layout(); });
      this.observer.observe(d);
    }
  }

  /** Forget every chat this browser kept (the runtime keeps one per agent network). */
  clearChats() {
    if (typeof this.win.confirm === "function" && !this.win.confirm(this.labels.clearAllConfirm)) return 0;
    let n = 0;
    try {
      for (const k of Object.keys(this.win.localStorage)) {
        if (k.startsWith("nsweb-chat:")) { this.win.localStorage.removeItem(k); n++; }
      }
    } catch { /* Storage off: nothing was kept. */ }
    this.doc.getElementById("ns-newchat")?.click();
    this.q('[data-psa="cleared"]').textContent = fill(this.labels.cleared, { n });
    return n;
  }

  /**
   * One quiet line on what the assistant is doing, read from the runtime's own state.
   *
   * :return: "busy", "warn" or "ok", or null before the chat exists.
   */
  status() {
    const app = this.q("#agent-app"), line = this.q("#assistant-status");
    if (!app.querySelector("#ns-msgs")) return null;
    const badge = app.querySelector(".ns-llmbadge");
    const busy = app.querySelector('.ns-inputbar[data-turn-active="true"]');
    let state = "ok", text = this.labels.ready;
    if (busy) { state = "busy"; text = this.labels.working; }
    else if (badge && badge.classList.contains("error")) {
      state = "warn";
      text = /required/i.test(badge.textContent) ? this.labels.needModel : this.labels.modelErr;
    }
    line.parentElement.dataset.state = state;
    if (line.textContent !== text) line.textContent = text;
    app.classList.toggle("psa-needs-model", state === "warn");
    return state;
  }

  /** Show a status line before the runtime takes over (connecting, failed). */
  say(text, state = "busy") {
    const line = this.q("#assistant-status");
    line.parentElement.dataset.state = state;
    line.textContent = text;
  }
}
