// turn-steps.js — the visitor's view of what a turn is doing, step by step.
//
// The status line (turn-status.js) says what is happening now. This keeps the
// whole list: each agent, tool, partner site, MCP server and model call, when it
// started, how long it took, and why it failed. The chat panel shows it folded
// under the status line while the turn runs, and under the answer afterwards.
//
// Only words built here go into a row: names, hosts, model names, durations and a
// cleaned error message. No arguments, payloads, headers, keys or hidden values.

function humanize(value, fallback) {
  const text = String(value || "")
    .replace(/^mcp_/, "")
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!text) return fallback;
  return text.replace(/\b\w/g, (letter) => letter.toUpperCase());
}

// An error as a visitor may read it: one line, no tokens or keys, cut short.
export function readableError(value, limit = 200) {
  let text = String(value || "").replace(/\s+/g, " ").trim();
  text = text
    .replace(/("?(?:authorization|api[-_]?key|x-api-key|cookie|password|secret|token)"?\s*[:=]\s*)((?:Bearer|Basic)\s+\S+|"[^"]*"|\S+)/gi, "$1[hidden]")
    .replace(/\b(Bearer|Basic)\s+[A-Za-z0-9._~+/=-]+/gi, "$1 [hidden]")
    .replace(/\b(sk|pk|rk|bk|ghp|gho|xox[abpr])[-_][A-Za-z0-9_-]{6,}/g, "[hidden]")
    .replace(/([?&](?:key|api_key|apikey|token|access_token|auth|signature|sig)=)[^&\s]+/gi, "$1[hidden]");
  if (!text) return "";
  return text.length > limit ? `${text.slice(0, limit - 1)}…` : text;
}

// The row a started event opens, or null for events that open none.
export function stepForEvent(event) {
  const agent = humanize(event.source?.agent, "An agent");
  switch (event.type) {
    case "agent.started":
      return { key: `agent:${event.source?.invocationId || event.id}`, label: `${agent} is working`, kind: "agent" };
    case "tool.started": {
      const tool = humanize(event.tool?.name, "A service");
      const kind = event.tool?.kind;
      const label = kind === "agent" ? `Asking ${tool}`
        : kind === "remote network" || kind === "linked network" ? `Contacting ${tool}`
        : kind === "MCP" ? `Checking ${tool}`
        : `Running ${tool}`;
      return { key: event.id, label, kind: "tool" };
    }
    case "step.started": {
      const s = event.step || {};
      const host = s.host || "";
      const label = s.kind === "compile" ? (s.host ? `Loading the agents of ${host}` : "Loading this site's agents")
        : s.kind === "remote_fetch" ? `Loading the agents of ${host || "a partner site"}`
        : s.kind === "remote_call" ? `${host || "The partner site"} is answering`
        : s.kind === "model_call" ? `Waiting for the model${s.model ? ` ${s.model}` : ""}${host ? ` at ${host}` : ""}`
        : s.kind === "mcp_call" ? `Calling ${host || "an MCP server"}${s.method ? ` (${s.method})` : ""}`
        : s.kind === "rest_call" ? `Calling ${host || "a web service"}`
        : `Running ${humanize(s.kind, "a step")}`;
      return { key: event.id, label, kind: s.kind };
    }
    case "step.waiting":
      return { key: `wait:${event.id}`, label: `Waiting for your OK to contact ${event.step?.label || event.step?.host || "a partner site"}`, kind: "consent" };
    default:
      return null;
  }
}

/**
 * The rows of one turn. handle(event) returns true when something changed.
 * rows() gives a copy: {label, state: running|done|failed|skipped, startedAt, ms, error}.
 */
export function createStepLog({ now = () => Date.now(), startedAt = now() } = {}) {
  const rows = [];
  const open = new Map();
  const add = (step, at) => {
    const row = { key: step.key, label: step.label, kind: step.kind, state: "running", startedAt: at, ms: null, error: "" };
    rows.push(row);
    open.set(step.key, row);
    return row;
  };
  const close = (key, state, error, at) => {
    const row = open.get(key);
    if (!row) return false;
    row.state = state;
    row.ms = Math.max(0, at - row.startedAt);
    if (error) row.error = readableError(error);
    open.delete(key);
    return true;
  };
  const closeWaits = (host, at, state) => {
    let changed = false;
    for (const [key, row] of open) {
      if (row.kind === "consent" && (!host || row.host === host)) changed = close(key, state, "", at) || changed;
    }
    return changed;
  };
  return {
    startedAt,
    handle(event) {
      const at = now();
      const step = stepForEvent(event);
      if (step) {
        if (open.has(step.key)) return false;
        const row = add(step, at);
        if (event.type === "step.waiting") row.host = event.step?.host || "";
        return true;
      }
      switch (event.type) {
        case "step.answered":
          return closeWaits(event.step?.host, at, event.step?.decision === "declined" ? "skipped" : "done");
        case "agent.completed":
          return close(`agent:${event.source?.invocationId || ""}`, "done", "", at);
        case "agent.failed":
          return close(`agent:${event.source?.invocationId || event.id}`, "failed", event.error, at) || close(event.id, "failed", event.error, at);
        case "tool.completed":
        case "step.completed":
          return close(event.id, "done", "", at);
        case "tool.failed":
        case "step.failed":
          return close(event.id, "failed", event.error, at);
        case "step.skipped": {
          const label = event.step?.label || "A step";
          const row = add({ key: `skip:${event.id}`, label, kind: "skip" }, at);
          return close(row.key, "skipped", event.step?.reason, at);
        }
        default:
          return false;
      }
    },
    // The turn ended: steps still open are done (or stopped, when it failed).
    finish(ok = true) {
      const at = now();
      for (const key of [...open.keys()]) close(key, ok ? "done" : "failed", ok ? "" : "stopped when the request ended", at);
    },
    rows() {
      return rows.map(({ label, state, startedAt: s, ms, error }) => ({ label, state, offset: Math.max(0, s - startedAt), ms, error }));
    },
    get size() { return rows.length; },
  };
}

export function formatSeconds(ms) {
  if (ms == null) return "";
  const s = ms / 1000;
  return s < 10 ? `${s.toFixed(1)} s` : `${Math.round(s)} s`;
}

// One row as plain words, for the list and for screen readers.
export function describeStep(row, nowMs = null) {
  const time = row.state === "running"
    ? (nowMs == null ? "" : formatSeconds(nowMs - row.offset))
    : formatSeconds(row.ms);
  const state = row.state === "running" ? "still running"
    : row.state === "failed" ? `failed${row.error ? `: ${row.error}` : ""}`
    : row.state === "skipped" ? `skipped${row.error ? `: ${row.error}` : ""}`
    : "done";
  return { label: row.label, state, time };
}
