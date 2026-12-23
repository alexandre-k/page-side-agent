import { describe, expect, test } from "bun:test";
import { Window } from "happy-dom";
import { renderMarkdown } from "../src/runtime/cruse-render.js";

function withDom(fn) {
  const win = new Window();
  const prevDoc = globalThis.document;
  globalThis.document = win.document;
  try {
    return fn(win.document);
  } finally {
    globalThis.document = prevDoc;
  }
}

describe("renderMarkdown injection safety", () => {
  test("displays raw HTML tags (script, img, svg, br) as literal non-executable text", () => {
    withDom((doc) => {
      const box = doc.createElement("div");
      const input = '<script>alert(1)</script> <img src=x onerror="alert(2)"> <svg onload="alert(3)"></svg> <br> <b>raw</b>';
      renderMarkdown(box, input);
      expect(box.querySelector("script")).toBeNull();
      expect(box.querySelector("img")).toBeNull();
      expect(box.querySelector("svg")).toBeNull();
      expect(box.querySelector("br")).toBeNull();
      expect(box.querySelector("b")).toBeNull();
      expect(box.textContent).toContain("<script>alert(1)</script>");
      expect(box.textContent).toContain('<img src=x onerror="alert(2)">');
      expect(box.textContent).toContain('<svg onload="alert(3)"></svg>');
      expect(box.textContent).toContain("<br>");
      expect(box.textContent).toContain("<b>raw</b>");
    });
  });

  test("blocks javascript: and data: links while allowing https:", () => {
    withDom((doc) => {
      const box = doc.createElement("div");
      renderMarkdown(box, "[bad](javascript:alert(1)) [data](data:text/html,<script>alert(1)</script>) [ok](https://example.com)");
      const links = [...box.querySelectorAll("a")];
      expect(links.length).toBe(1);
      expect(links[0].href).toBe("https://example.com/");
      expect(links[0].getAttribute("rel")).toBe("noopener noreferrer");
      expect(box.textContent).toContain("bad");
      expect(box.textContent).toContain("data");
    });
  });

  test("renders fenced HTML/JS code blocks as plain inert text", () => {
    withDom((doc) => {
      const box = doc.createElement("div");
      renderMarkdown(box, "```html\n<script>alert('xss')</script>\n<div onclick=\"x()\">hi</div>\n```");
      expect(box.querySelector("script")).toBeNull();
      expect(box.querySelector("[onclick]")).toBeNull();
      const code = box.querySelector("pre > code");
      expect(code).not.toBeNull();
      expect(code.textContent).toContain("<script>alert('xss')</script>");
      expect(code.textContent).toContain('<div onclick="x()">hi</div>');
    });
  });
});
