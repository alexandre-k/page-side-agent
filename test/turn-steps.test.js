// What the visitor sees of a running turn: the step list under the status line,
// its words, and that it never shows payloads, keys or headers.
import { describe, expect, test } from "bun:test";
// The test browser first, so trace.js gets the same EventTarget as the other files.
import "./setup.js";
import { createStepLog, describeStep, readableError, word } from "../src/runtime/turn-steps.js";
import { statusTextForEvent } from "../src/runtime/turn-status.js";
import { createTurnEventStream } from "../src/runtime/execution-stream.js";
import { TraceBus } from "../src/runtime/trace.js";

const clock = (start = 1000) => { let t = start; return { now: () => t, add: (ms) => { t += ms; } }; };

describe("createStepLog", () => {
  test("rows open on start, close with their time, and fail with a readable reason", () => {
    const c = clock();
    const log = createStepLog({ now: c.now, startedAt: 1000 });
    log.handle({ type: "step.waiting", id: "n1", step: { host: "foxapis.com", label: "Counterparty Check" } });
    c.add(2500);
    log.handle({ type: "step.answered", id: "n2", step: { host: "foxapis.com", decision: "allowed" } });
    log.handle({ type: "tool.started", id: "s2", tool: { name: "Counterparty Check", kind: "remote network" } });
    log.handle({ type: "step.started", id: "s3", step: { kind: "remote_fetch", host: "foxapis.com" } });
    c.add(31000);
    log.handle({ type: "step.failed", id: "s3", error: "manifest fetch timed out (Authorization: Bearer sk-abcdefgh1234)" });
    log.handle({ type: "tool.failed", id: "s2", error: "Error from foxapis.com" });
    const rows = log.rows();
    expect(rows.map((r) => [r.label, r.state])).toEqual([
      ["Waiting for your OK to contact Counterparty Check", "done"],
      ["Contacting Counterparty Check", "failed"],
      ["Loading the agents of foxapis.com", "failed"],
    ]);
    expect(rows[0].ms).toBe(2500);
    expect(rows[2].ms).toBe(31000);
    expect(rows[2].error).toBe("manifest fetch timed out (Authorization: [hidden]");
    expect(describeStep(rows[2]).state).toStartWith("failed: manifest fetch timed out");
    expect(describeStep(rows[2]).time).toBe("31 s");
  });

  test("a declined card is skipped, a limit is said, and open steps close when the turn ends", () => {
    const c = clock();
    const log = createStepLog({ now: c.now, startedAt: 1000 });
    log.handle({ type: "step.waiting", id: "n1", step: { host: "rayo.example", label: "Rayo" } });
    log.handle({ type: "step.answered", id: "n2", step: { host: "rayo.example", decision: "declined" } });
    log.handle({ type: "step.skipped", id: "n3", step: { label: "lingo.example was not made", reason: "the per-query limit of 4 third-party calls was reached" } });
    log.handle({ type: "agent.started", id: "s9", source: { agent: "news_desk", invocationId: "i1" } });
    c.add(4000);
    log.finish(true);
    expect(log.rows().map((r) => [r.label, r.state, r.error])).toEqual([
      ["Waiting for your OK to contact Rayo", "skipped", ""],
      ["lingo.example was not made", "skipped", "the per-query limit of 4 third-party calls was reached"],
      ["News Desk is working", "done", ""],
    ]);
  });

  test("a running step shows how long it has been running", () => {
    const log = createStepLog({ now: () => 1000, startedAt: 1000 });
    log.handle({ type: "step.started", id: "m1", step: { kind: "model_call", host: "router.example", model: "free-model" } });
    const [row] = log.rows();
    expect(describeStep(row, 12_400)).toEqual({ label: "Waiting for the model: free-model, router.example", state: "still running", time: "12 s" });
  });
});

describe("readableError", () => {
  test("hides keys and tokens and keeps one short line", () => {
    expect(readableError("401 https://x.example/v1?key=abc123&q=1 api_key: \"sk-live-998877\"")).toBe("401 https://x.example/v1?key=[hidden]&q=1 api_key: [hidden]");
    expect(readableError("x".repeat(500)).length).toBe(200);
  });
});

describe("status line", () => {
  test("says what waits: the setup check, a consent card, a partner's agents, the model", () => {
    expect(statusTextForEvent({ type: "turn.preparing" })).toBe("Sending your request…");
    expect(statusTextForEvent({ type: "step.waiting", step: { label: "Counterparty Check" } })).toBe("Waiting for your OK to contact Counterparty Check…");
    expect(statusTextForEvent({ type: "step.started", step: { kind: "remote_fetch", host: "foxapis.com" } })).toBe("Loading the agents of foxapis.com…");
    expect(statusTextForEvent({ type: "step.started", step: { kind: "compile" } })).toBe("Loading this site's agents…");
  });
});

describe("execution stream", () => {
  test("projects the steps of this turn with names and hosts only", async () => {
    const trace = new TraceBus();
    const stream = createTurnEventStream(trace, async () => {
      const run = trace.start("run", { origin: "news.example", input: "q", streamToken: "t1" });
      trace.note("consent", { parent: run, peerOrigin: "foxapis.com", peerLabel: "Counterparty Check", decision: "waiting" });
      trace.note("consent", { parent: run, peerOrigin: "foxapis.com", peerLabel: "Counterparty Check", decision: "allowed" });
      const f = trace.start("remote_fetch", { parent: run, peerOrigin: "foxapis.com", url: "https://foxapis.com/agentic/counterparty_check" });
      trace.end(f, { fetchedUrls: { manifest: "https://foxapis.com/agent-manifest.json" } });
      const m = trace.start("model_call", { parent: run, model: "free", routerHost: "router.example", keySource: "local BYOK (not shown)", endpoint: "https://router.example/v1/chat/completions" });
      trace.fail(m, new Error("HTTP 429"));
      const other = trace.start("model_call", { model: "x", routerHost: "elsewhere.example" }); // another turn's
      trace.end(other);
      trace.end(run);
      return { text: "ok", turnId: run };
    }, "t1");
    const events = [];
    for await (const e of stream) events.push(e);
    const steps = events.filter((e) => e.type.startsWith("step."));
    expect(steps.map((e) => e.type)).toEqual(["step.waiting", "step.answered", "step.started", "step.completed", "step.started", "step.failed"]);
    expect(steps[2].step).toEqual({ kind: "remote_fetch", host: "foxapis.com" });
    expect(steps[4].step).toEqual({ kind: "model_call", host: "router.example", model: "free" });
    expect(JSON.stringify(steps)).not.toContain("keySource");
    expect(JSON.stringify(steps)).not.toContain("chat/completions");
    expect(steps[5].error).toBe("HTTP 429");
  });
});

describe("the site's words", () => {
  test("a site's labels translate the status line and the steps, and missing keys stay English", () => {
    const fr = { stepConsent: "En attente de votre accord pour contacter {name}", stateDone: "terminé", turnPreparing: "Envoi de votre demande…" };
    expect(statusTextForEvent({ type: "turn.preparing" }, fr)).toBe("Envoi de votre demande…");
    expect(statusTextForEvent({ type: "turn.started" }, fr)).toBe("Planning your request…");
    const log = createStepLog({ now: () => 1000, startedAt: 1000, words: fr });
    log.handle({ type: "step.waiting", id: "n1", step: { host: "foxapis.com", label: "Counterparty Check" } });
    log.handle({ type: "step.answered", id: "n2", step: { host: "foxapis.com", decision: "allowed" } });
    const [row] = log.rows();
    expect(row.label).toBe("En attente de votre accord pour contacter Counterparty Check");
    expect(describeStep(row, null, fr).state).toBe("terminé");
    expect(word(fr, "stepsDone", { count: 3, time: "4.0 s" })).toBe("Steps (3), 4.0 s");
  });
});
