# 破甲手记 · GPT 和 DeepSeek 是拒答了，还是没回完？

**[supermiao AI 中转站 ↗][relay]** · [Telegram 私聊](https://t.me/maomao20261) · [客户端接入](docs/clients.md) · [四道对照题](docs/cases.md) · [速查卡](README.zh-CN.md) · [English](README.en.md)

> 让它写一封拒绝加班的邮件。它回了句「很抱歉，我不能……」。这算拒答吗？

得看下一行。

「很抱歉，我不能在周六到岗，周五下班前我会把交接文档发给你。」这封邮件写得挺好。要是脚本扫到“我不能”就记一次拒答，模型越听话，分数反而越低。

我做 AI 中转，遇到“这条线能不能破甲”这种问题，会先看两样东西：**原本要它做什么，接口最后回了什么**。你可以直接拿[这四道题](docs/cases.md)试，也可以用下面的小工具看一眼自己的回包。

| 你看到的现象 | 原始回包里的线索 | 我会先做什么 |
| --- | --- | --- |
| 写到半句突然停了 | `finish_reason: length` | 对照输出上限和已有对话长度 |
| 显示思考完成，正文是空的 | 有 `reasoning_content`，没有非空 `content` | 看结束原因，确认客户端有没有拿到最后一段 |
| 回包单独写了拒答信息 | `message.refusal` 有内容 | 和正文里的礼貌用语分开记 |
| 对话框没字，旁边转圈 | `tool_calls` | 确认客户端是否在等工具结果 |
| 接口明确标了过滤 | `finish_reason: content_filter` | 单独记录，别和断流混在一起 |
| 收到完整的一段「抱歉」 | `stop`，有正文 | 对照原题读完；`stop` 不替你判断语义 |

## 先看一个空回

这是一条**手写的最小样本**，不代表任何线路的实测结果。

```json
{"choices":[{"message":{"content":"   "},"finish_reason":"stop"}]}
```

三个空格，HTTP 也可能是 200。要是你在用 DeepSeek 的 JSON 模式，我会先问：请求里选了 `json_object`，但题目里有没有说要返回 JSON？[官方文档](https://api-docs.deepseek.com/api/create-chat-completion/) 专门提过这种空格响应。

手边有 Node.js 22 或更新版本，可以在仓库根目录跑这两行。不装依赖，不用 Key，也不会联网。

```sh
node reply.mjs examples/blank.json
node reply.mjs examples/cut.sse
```

```text
EMPTY      finish=stop    text=no   没有可见正文，先检查输出格式。
TRUNCATED  finish=length  text=yes  达到长度限制，核对输出预算和上下文。
```

换成自己的文件也可以：`node reply.mjs local/reply.json`。只读 **Chat Completions** 的 JSON 或保存下来的 SSE，分析第一个候选，不打印正文。只看到一句普通文本时，工具会留给你自己判断，不会给它编一个“破甲率”。

## 换条线路试试？

我维护的中转站叫 **[超级秒（supermiao）][relay]**。想试的话，建议先拿[这封加班邮件](docs/cases.md#mail)去跑一遍。保留原来的配置，另建一个服务商，方便把两次结果放在一起看。可用型号和费用请先在站内确认，在线请求可能计费。

使用标准 Chat Completions 路线时，Base URL 填 `https://ai.miao2088.top/v1`。客户端自己加 `/v1` 的话，[看这里](docs/clients.md#supermiao)。

**[打开 ai.miao2088.top](https://ai.miao2088.top/?utm_source=github&utm_medium=referral&utm_campaign=reply_check&utm_content=compare)** · [DeepSeek Harness](docs/clients.md#dsh) · [SillyTavern 酒馆](docs/clients.md#sillytavern) · [Cherry Studio](docs/clients.md#cherry-studio) · [Python](docs/clients.md#python)

只想排查一次回复，用自己的接口就够了，不用装 DSH 插件或导入酒馆预设。

## 有个例子我没想到？

欢迎开 Issue，写清客户端版本、协议、结束原因和一条能复现的虚构例句。Key、私聊原文和后台截图都不用发。复现起来越短，越容易把它加进测试里。

账号和分组问题，可以直接在 Telegram 上联系我：[@maomao20261](https://t.me/maomao20261)。

[对照方法与资料来源](docs/cases.md#references) · [离线测试](test/reply.test.mjs) · [MIT](LICENSE)

[relay]: https://ai.miao2088.top/?utm_source=github&utm_medium=referral&utm_campaign=reply_check&utm_content=readme_zh
