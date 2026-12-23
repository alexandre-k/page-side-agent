import { describe, expect, test } from "bun:test";
import { applyPartners, normalizePartners, partnerLabel, partnerNote, preferenceNote } from "../src/runtime/partners.js";

const deepwiki = { name: "DeepWiki", mcp: "https://mcp.deepwiki.com/mcp", use: "questions about this project's code" };

describe("normalizePartners", () => {
  test("keeps an MCP server and a partner network, from a list or the attribute's JSON", () => {
    const list = [deepwiki, { name: "Harbor tours", network: "https://tours.example.org/agents/harbor_tours/" }];
    for (const input of [list, JSON.stringify(list)]) {
      const { partners, problems } = normalizePartners(input);
      expect(problems).toEqual([]);
      expect(partners).toEqual([
        { name: "DeepWiki", kind: "mcp", url: "https://mcp.deepwiki.com/mcp", use: "questions about this project's code", origin: "https://mcp.deepwiki.com" },
        { name: "Harbor tours", kind: "network", url: "https://tours.example.org/agents/harbor_tours", use: "", origin: "https://tours.example.org" },
      ]);
    }
  });

  test("leaves out a partner with no name, a plain-http address or a key in its address", () => {
    const { partners, problems } = normalizePartners([
      { mcp: "https://a.example.org/mcp" },
      { name: "Plain", mcp: "http://a.example.org/mcp" },
      { name: "Keyed", mcp: "https://a.example.org/mcp?api_key=x" },
      { name: "Local", mcp: "http://localhost:3000/mcp" },
    ]);
    expect(partners.map((p) => p.name)).toEqual(["Local"]);
    expect(problems.length).toBe(3);
    expect(normalizePartners("{not json").problems).toEqual(["partners is not valid JSON."]);
    expect(normalizePartners(undefined)).toEqual({ partners: [], problems: [] });
  });
});

describe("applyPartners", () => {
  test("gives the front agent the partner and allows its origin", () => {
    const config = { tools: [{ name: "page_helper", instructions: "Help.", tools: ["website_read_page"] }, { name: "website_read_page", toolbox: "website_read_page" }] };
    const manifest = { allowed_peers: [] };
    const { partners } = normalizePartners([deepwiki]);
    expect(applyPartners(config, manifest, partners, "page_helper")).toEqual(["https://mcp.deepwiki.com/mcp"]);
    expect(applyPartners(config, manifest, partners, "page_helper")).toEqual([]); // twice adds nothing more
    expect(config.tools[0].tools).toEqual(["website_read_page", { url: "https://mcp.deepwiki.com/mcp" }]);
    expect(config.tools[0].instructions).toBe("Help.");
    expect(manifest.allowed_peers).toEqual(["https://mcp.deepwiki.com"]);
    expect(partnerLabel({ linkLabels: config.link_labels }, "https://mcp.deepwiki.com/mcp/")).toBe("DeepWiki");
  });
});

describe("the front agent's notes", () => {
  test("names the partners that are on, with when to ask each", () => {
    expect(partnerNote(normalizePartners([deepwiki]).partners)).toContain("- DeepWiki: questions about this project's code.");
    expect(partnerNote([])).toBe("");
  });

  test("turns the visitor's preferences into plain lines, and says nothing when none is set", () => {
    expect(preferenceNote({})).toBe("");
    expect(preferenceNote({ length: "concise" })).toContain("Keep answers short");
    expect(preferenceNote({ length: "detailed", links: true })).toContain("list links to the pages");
    expect(preferenceNote({ links: false })).toContain("Do not list links");
  });
});
