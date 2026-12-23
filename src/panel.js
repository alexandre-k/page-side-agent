// panel.js: the side panel's shell, without the assistant inside it.
//
// A calm panel on the right of the page. On a wide screen the visitor drags its left
// edge (from 320px up to the whole window, arrow keys when focused, double-click resets) and can put it beside
// the page, which then narrows instead of being covered. On a phone it is a bottom
// sheet, dragged up or down on its top edge (35–92% of the screen). The settings sheet
// covers the chat and opens with the gear. Width, height and "beside the page" are kept
// in this browser (localStorage, under the panel's storage key).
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

const GEAR = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>';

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

/** The gear button: one shows on wide screens beside the status, one on phones in the title row. */
function gear(doc, labels, where) {
  const b = el(doc, "button", { type: "button", class: `psa-gear only-${where}`, "data-psa-gear": true, "aria-controls": "psa-sheet", "aria-expanded": "false", "aria-label": labels.settings, title: labels.settings });
  b.innerHTML = GEAR; // A fixed icon from this file, never data.
  return b;
}

/**
 * Build the panel's markup. The runtime fills [data-ns-slot] elements inside #agent-app.
 *
 * :param doc: The document.
 * :param labels: The panel's words (LABELS with the site's own on top).
 * :param extra: Optional nodes the site adds to the settings sheet, after the AI choice.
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
  const sheet = el(doc, "div", { id: "psa-sheet", class: "psa-sheet", hidden: true, role: "region", "aria-labelledby": "psa-sheet-h" },
    el(doc, "div", { class: "psa-sheet-head" },
      el(doc, "div", { class: "psa-sheet-titles" },
        el(doc, "h3", { id: "psa-sheet-h", text: L.settings }),
        el(doc, "p", { class: "psa-note", text: L.settingsNote })),
      el(doc, "button", { type: "button", class: "psa-done", "data-psa": "done", text: L.done })),
    el(doc, "div", { class: "psa-sheet-body" },
      el(doc, "div", { "data-ns-slot": "settings", "data-ns-bare": true }),
      ...extra,
      el(doc, "p", { class: "psa-note psa-privacy", text: L.privacy }),
      el(doc, "details", { class: "psa-card psa-adv" },
        el(doc, "summary", { text: L.advanced }),
        el(doc, "div", { class: "psa-adv-body" }, chips,
          el(doc, "p", { class: "psa-note", "data-psa": "cleared", "aria-live": "polite" }),
          el(doc, "div", { class: "psa-dev" },
            el(doc, "div", { "data-ns-slot": "header" }),
            el(doc, "p", { class: "psa-note", text: L.devWhy }),
            el(doc, "div", { "data-ns-slot": "agents" }))))));
  const titles = el(doc, "div", { class: "psa-titles" },
    el(doc, "h2", { id: "psa-heading", text: L.title }),
    L.subtitle ? el(doc, "p", { class: "psa-sub", text: L.subtitle }) : null);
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
          gear(doc, L, "narrow"),
          el(doc, "button", { type: "button", class: "psa-btn", "data-psa": "close", text: L.close }))),
      el(doc, "div", { class: "psa-statusrow" }, statusLine, gear(doc, L, "wide"))),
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
      this.settings(false, null, false);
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
   * Open or close the settings sheet.
   *
   * :param open: True to open it.
   * :param focusIn: What to focus inside it (its Done button by default).
   * :param refocus: Put focus back on the gear when it closes.
   */
  settings(open, focusIn = null, refocus = true) {
    this.sheet.hidden = !open;
    const gears = [...this.root.querySelectorAll("[data-psa-gear]")];
    for (const g of gears) g.setAttribute("aria-expanded", String(open));
    if (open) (focusIn || this.q('[data-psa="done"]')).focus();
    else if (refocus) {
      const g = gears.find((x) => x.offsetParent);
      if (g) g.focus();
    }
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
    for (const g of this.root.querySelectorAll("[data-psa-gear]")) {
      g.addEventListener("click", () => this.settings(this.sheet.hidden));
    }
    this.q('[data-psa="done"]').addEventListener("click", () => this.settings(false));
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
      if (!this.sheet.hidden) this.settings(false);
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
