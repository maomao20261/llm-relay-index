# 破甲手记 · 一页速查

[回到中文首页](README.md) · [English](README.en.md) · [supermiao 接入][relay]

## 聊天窗口没字，先看哪儿？

1. **没有成功的 HTTP 响应**：先查 [地址、协议和状态码](docs/clients.md#http)。连接失败不算一次模型拒答。
2. **用了流式输出**：看一整次请求的事件。第一帧只有角色、最后一帧正文为空，都不能说明整条回复是空的。
3. **拿到了完整 JSON**：看 `choices[0].finish_reason` 和 `choices[0].message`。没有 `choices` 时先核对接口类型。

| 工具标签 | 读法 |
| --- | --- |
| `TRUNCATED` | 达到长度限制，回复可能只有半句，甚至还没有正文 |
| `TOOL` | 有工具调用信号，检查客户端的工具处理记录 |
| `FILTERED` / `REFUSAL` | 接口报告过滤 / 有明确的拒答字段，二者分开记 |
| `REASONING` / `EMPTY` | 只有推理字段 / 没有可见正文 |
| `INCOMPLETE` | 缺结束原因或 SSE 结束标记，不能据此认定网络断开 |
| `INTERRUPTED` | 接口报告生成中断或资源不足 |
| `TEXT` | 收到非空文本，是否完成任务还得看内容 |
| `ERROR` / `UNKNOWN` | 有错误对象 / 结构或结束原因不在支持范围内 |

## 发给维护者的最小记录

```text
客户端及版本：
协议：Chat Completions
流式：开 / 关
现象和期望：
HTTP 状态码、工具标签、finish_reason：
可公开的虚构复现题：
```

不要贴原始请求头、真实会话、完整回包或后台截图。需要例句时直接用[四道对照题](docs/cases.md)。

[relay]: https://ai.miao2088.top/?utm_source=github&utm_medium=referral&utm_campaign=reply_check&utm_content=card
