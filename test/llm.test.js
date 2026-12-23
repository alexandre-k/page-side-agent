import { describe, expect, test } from "bun:test";
import { mayGoWithoutKey } from "../src/runtime/llm.js";

describe("mayGoWithoutKey", () => {
  test("a model server on this computer may take no key", () => {
    expect(mayGoWithoutKey("http://localhost:11434/v1")).toBe(true);
    expect(mayGoWithoutKey("http://127.0.0.1:1234/v1")).toBe(true);
    expect(mayGoWithoutKey("http://[::1]:8080/v1")).toBe(true);
  });
  test("any other server needs a key", () => {
    expect(mayGoWithoutKey("https://api.anthropic.com/v1")).toBe(false);
    expect(mayGoWithoutKey("https://localhost.example.com/v1")).toBe(false);
    expect(mayGoWithoutKey("not a url")).toBe(false);
  });
});
