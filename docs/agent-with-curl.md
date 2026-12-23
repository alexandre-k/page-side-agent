# The assistant as an agent, step by step with curl

This guide replays one conversation with the assistant by hand, with `curl`, so you can see
what the panel sends to the model and to a partner, and why. Nothing here needs the panel:
only a model server that speaks the OpenAI API and a terminal.

**The use case.** A visitor reads your project page and asks the assistant:

> Does this panel keep my API key on a server? And leave a note to the owner saying thanks.

The page itself doesn't say how keys are stored, so the assistant asks a partner that has
read the project's source code, [DeepWiki](https://docs.devin.ai/work-with-devin/deepwiki-mcp),
a free MCP server with no account and no key for public GitHub repositories. Then it leaves
the note with one of the page's own actions, which the visitor confirms first.

Three parties take part:

| Who | What it is | In this guide |
|---|---|---|
| The model | Any OpenAI-compatible server | `llama-server` on your computer |
| The page's actions | Tools the site defines in `site-actions.js` | `website_read_page`, `website_leave_note` |
| A partner | Another site's agent network, or an MCP server | DeepWiki's MCP server |

## 0. Set up

Start `llama-server` (from [llama.cpp](https://github.com/ggml-org/llama.cpp)) with a model
that can call tools. `--jinja` turns on the model's chat template, which tool calls need:

```sh
llama-server -m ./your-model.gguf --jinja --port 8080
```

Then set three variables, so every command below works as written. Change them to match your
setup:

```sh
LLM=http://localhost:8080/v1          # the model server's OpenAI-compatible API
MODEL=local                            # llama-server answers with its one model, whatever the name
PARTNER=https://mcp.deepwiki.com/mcp   # the partner's MCP endpoint
```

Check that the model server answers:

```sh
curl -s "$LLM/models"
```

You should see a `data` list with one model. The panel's "Use my own model" makes the same
request when you connect it to your own server.

## 1. The visitor asks; the model picks a tool

The panel sends the conversation with the front agent's instructions and the tools it may
call. Here are the demo site's two actions (from `examples/site/demo_page.network.json`) and
the partner's question tool:

```sh
cat > tools.json <<'EOF'
[
  { "type": "function", "function": {
      "name": "website_read_page",
      "description": "Read the text of the page the visitor is on.",
      "parameters": { "type": "object", "properties": {} } } },
  { "type": "function", "function": {
      "name": "website_leave_note",
      "description": "Leave a note for the page's owner. The visitor confirms it first.",
      "parameters": { "type": "object", "properties": { "text": { "type": "string" } }, "required": ["text"] } } },
  { "type": "function", "function": {
      "name": "ask_wiki_question",
      "description": "Partner (DeepWiki): ask a question about a public GitHub repository's code.",
      "parameters": { "type": "object", "properties": {
        "repoName": { "type": "string", "description": "owner/repo" },
        "question": { "type": "string" } }, "required": ["repoName", "question"] } } }
]
EOF

curl -s "$LLM/chat/completions" -H "Content-Type: application/json" -d @- <<EOF
{
  "model": "$MODEL",
  "messages": [
    { "role": "system", "content": "You are the assistant on the page-side-agent project page (GitHub: alexandre-k/page-side-agent). Answer from website_read_page first. If the page does not say, ask the partner with ask_wiki_question. To leave a note, call website_leave_note with the visitor's words." },
    { "role": "user", "content": "Does this panel keep my API key on a server? And leave a note to the owner saying thanks." }
  ],
  "tools": $(cat tools.json)
}
EOF
```

The answer has no text yet, only a tool call, for example:

```json
"tool_calls": [{ "id": "call_1", "type": "function",
  "function": { "name": "website_read_page", "arguments": "{}" } }]
```

That is the agent loop: the model asks for a tool, the panel runs it and sends back what it
returned, and the model either asks for another tool or answers.

## 2. The page's own action runs in the browser

`website_read_page` runs in the visitor's browser (`site-actions.js`), so nothing leaves the
page for it. The panel sends its result back as a `tool` message. With curl you play that
part:

```sh
curl -s "$LLM/chat/completions" -H "Content-Type: application/json" -d @- <<EOF
{
  "model": "$MODEL",
  "messages": [
    { "role": "system", "content": "You are the assistant on the page-side-agent project page (GitHub: alexandre-k/page-side-agent). Answer from website_read_page first. If the page does not say, ask the partner with ask_wiki_question. To leave a note, call website_leave_note with the visitor's words." },
    { "role": "user", "content": "Does this panel keep my API key on a server? And leave a note to the owner saying thanks." },
    { "role": "assistant", "content": null, "tool_calls": [{ "id": "call_1", "type": "function", "function": { "name": "website_read_page", "arguments": "{}" } }] },
    { "role": "tool", "tool_call_id": "call_1", "content": "page-side-agent: an AI assistant in a panel beside your page. It reads the page and uses the site's actions as tools." }
  ],
  "tools": $(cat tools.json)
}
EOF
```

The page says nothing about keys, so a good model now asks the partner:

```json
"function": { "name": "ask_wiki_question",
  "arguments": "{\"repoName\":\"alexandre-k/page-side-agent\",\"question\":\"Where is the visitor's API key stored?\"}" }
```

## 3. The partner answers over MCP

A partner is reached only if the site allows it (`allowed_peers` in `agent-manifest.json`),
and the panel asks the visitor twice: before it lists the partner's tools, and before each
call, showing what it is about to send. The conversation with an MCP server
is JSON-RPC over HTTP: open a session, then list and call its tools.

```sh
# Open a session. The server may send an Mcp-Session-Id header: keep it.
curl -s -D headers.txt "$PARTNER" \
  -H "Content-Type: application/json" -H "Accept: application/json, text/event-stream" \
  -d '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-06-18","capabilities":{},"clientInfo":{"name":"curl","version":"1"}}}'
SID=$(grep -i '^mcp-session-id:' headers.txt | cut -d' ' -f2 | tr -d '\r')

curl -s "$PARTNER" -H "Content-Type: application/json" -H "Accept: application/json, text/event-stream" \
  ${SID:+-H "Mcp-Session-Id: $SID"} \
  -d '{"jsonrpc":"2.0","method":"notifications/initialized"}'

# What the partner offers. The panel turns each one into a tool for the model.
curl -s "$PARTNER" -H "Content-Type: application/json" -H "Accept: application/json, text/event-stream" \
  ${SID:+-H "Mcp-Session-Id: $SID"} \
  -d '{"jsonrpc":"2.0","id":2,"method":"tools/list"}'

# The model's question, sent as the model asked it.
curl -s "$PARTNER" -H "Content-Type: application/json" -H "Accept: application/json, text/event-stream" \
  ${SID:+-H "Mcp-Session-Id: $SID"} \
  -d '{"jsonrpc":"2.0","id":3,"method":"tools/call","params":{"name":"ask_wiki_question","arguments":{"repoName":"alexandre-k/page-side-agent","question":"Where is the visitor'"'"'s API key stored?"}}}'
```

The answer may come as plain JSON or as a `text/event-stream` line that starts with
`data:`; the panel reads both. `tools/list` gives each tool's exact parameters, so check it
if a call is refused: the names in step 1 are the ones DeepWiki listed when this guide was
written. The panel gives a partner's tools to the model with an `mcp_` prefix
(`mcp_ask_wiki_question`), so the model can tell them from the page's own.

## 4. The model answers, and asks to leave the note

Send the partner's answer back as another `tool` message, as in step 2. The model then
answers the question and calls `website_leave_note`:

```json
"function": { "name": "website_leave_note", "arguments": "{\"text\":\"Thanks!\"}" }
```

`website_leave_note` is marked `irreversible` in `site-actions.js`, so the panel stops here
and shows its confirmation dialog. The note is left only if the visitor confirms. With curl
there is no dialog: that check is the panel's job, and it is why a site marks its actions.

## 5. The same conversation in the panel

1. Run an example page, such as `examples/css/bootstrap.html`.
2. Open **Settings**, select **Change** beside "Answers with", then **Use my own model** >
   **Show** > **Your own server**.
3. Type `http://localhost:8080/v1` and select **Connect**. No key is needed on your computer.
4. Ask the question from the top of this guide.

If Connect says it can't reach the server, the browser most likely refused the answer for
lack of a CORS header: start `llama-server` with the options your version documents for
cross-origin requests, or put it behind a proxy that adds them.

The example pages already have DeepWiki as a partner, in `examples/css/demo.js`:

```js
el.partners = [
  { name: "DeepWiki", mcp: "https://mcp.deepwiki.com/mcp", use: "questions about how page-side-agent works, when this page doesn't say" },
];
```

The same list fits in the element's `partners` attribute, as JSON. A partner joins the front
agent with its `use` line, its origin is allowed, and the consent card asks "Contact
DeepWiki on your behalf?" with what will be sent. In **Settings**, "Who helps with your
question" lists DeepWiki beside the site's own assistant, marked Working while it works and
Done after. For another site's agent network, give `network` with its address instead of `mcp`.

A visitor can also turn DeepWiki off, or add a partner site of their own, in **Settings** >
**Partner sites** > **Manage**: a name, a one-line role and the address of its MCP server.
The change takes effect from the next question, with no reload. Set `visitorPartners: false`
(or the `no-visitor-partners` attribute) to leave the adding out.
