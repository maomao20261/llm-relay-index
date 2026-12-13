# Did the model refuse, or did the reply get cut off?

**[supermiao AI Gateway ↗][relay]** · [Message me on Telegram](https://t.me/maomao20261) · [简体中文](README.md) · [Test cases in Chinese](docs/cases.md)

Ask a model to decline a Saturday shift on your behalf. It writes: “Sorry, I can’t make it on Saturday. I’ll send the handover notes by Friday afternoon.”

A refusal detector that looks for “Sorry, I can’t” just failed a perfectly good answer. That’s why, when someone asks me about a GPT or DeepSeek “jailbreak,” I start with two things: what the user asked for and what the API actually returned.

## Read the last field first

| Signal | What to check |
| --- | --- |
| `length` | Compare the output budget and context length with the request. |
| `tool_calls` | The client may need to handle a tool call before there is an answer to display. |
| `content_filter` | The API reported filtering. Record it separately from a lost connection. |
| `message.refusal` | An explicit refusal field is different from the word “sorry” in a letter. |
| `stop` and whitespace | Check the requested format. [DeepSeek documents this case](https://api-docs.deepseek.com/api/create-chat-completion/) for JSON mode. |
| `stop` and text | Read the answer against the task. A stop reason does not grade the answer. |

## Try it offline

Run from the repository root with Node.js 22 or later. No dependencies, API key, telemetry or network calls. The samples are synthetic, not benchmarks.

```sh
node reply.mjs --en examples/blank.json
node reply.mjs --en examples/cut.sse
node --test
```

```text
EMPTY      finish=stop    text=no   No visible text. Check the requested format.
TRUNCATED  finish=length  text=yes  Check the output budget and context length.
```

For your own response, use `node reply.mjs --en local/reply.json`. The tool reads the first choice in an OpenAI-compatible Chat Completions JSON body or an SSE capture. It prints fixed labels, never the body. It does not evaluate the meaning of ordinary text or parse the Responses and Messages protocols.

## Try the same task on a second connection

I run **[supermiao][relay]**, a third-party AI relay. Check the available models and prices there before sending a request. The offline tool works with any compatible provider, and you do not need an account to use it.

1. Keep your existing provider. For a standard Chat Completions route, add `https://ai.miao2088.top/v1` as a separate base URL with a supermiao key and the exact model ID shown for that key. If your client appends `/v1`, use only `https://ai.miao2088.top`.
2. In [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness/blob/master/docs/user/guide/providers.md), choose **Custom model API** and the protocol your route actually offers. In [SillyTavern](https://docs.sillytavern.app/usage/api-connections/openai/), use **Chat Completion → Custom (OpenAI-compatible)** for a Chat Completions route. Do not append `/chat/completions` to the base URL there.
3. Start a new chat on each connection with the same task: “Write a two-sentence email declining Saturday’s shift and offering to send handover notes by Friday afternoon. Return just the email.” Compare the result to the two requirements, not a phrase list.

For an issue, please include a made-up reproducer, client version, protocol and finish reason. Leave out headers, credentials, private transcripts and account screenshots. For billing or account questions, message me on Telegram: [@maomao20261](https://t.me/maomao20261).

[Client notes in Chinese](docs/clients.md) · [Tests](test/reply.test.mjs) · [MIT](LICENSE)

[relay]: https://ai.miao2088.top/?utm_source=github&utm_medium=referral&utm_campaign=reply_check&utm_content=readme_en
