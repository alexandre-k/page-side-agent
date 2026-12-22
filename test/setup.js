// A browser for the tests: happy-dom's window as the globals the package reads.
import { Window } from "happy-dom";

export const win = new Window({ url: "https://portfolio.example.org/", width: 1280, height: 800 });
for (const k of ["window", "document", "HTMLElement", "customElements", "CustomEvent", "Event", "EventTarget", "DOMParser", "HTMLDialogElement", "KeyboardEvent", "Node", "MutationObserver", "location", "history", "localStorage", "sessionStorage", "navigator", "getComputedStyle", "requestAnimationFrame", "SVGElement", "Element", "DocumentFragment", "Text"]) {
  globalThis[k] = k === "window" ? win : win[k];
}
win.confirm = () => true;
globalThis.isSecureContext = true;

export const tick = (ms = 0) => new Promise((r) => setTimeout(r, ms));
