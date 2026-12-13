# 把 supermiao 接到现有客户端

[超级秒官网][relay] · [DSH](#dsh) · [酒馆](#sillytavern) · [Cherry Studio](#cherry-studio) · [Python](#python) · [报错速查](#http)

## supermiao

[打开超级秒（supermiao）][relay]，登录后先看模型、价格和可用协议。准备好**站内签发的 Key** 和该 Key 可用的**完整模型 ID**。不要把别家平台的 Key 填到这里。

下面以分组提供标准 **OpenAI 兼容 Chat Completions** 为例。控制台给了专属路径时，以那条路径为准。不要把官网链接里的 `utm_` 参数带进 API 地址。

| 客户端让你填什么 | 对应值 |
| --- | --- |
| 站点根地址，工具会自己补 `/v1` | `https://ai.miao2088.top` |
| Base URL，工具会自己补 `/chat/completions` | `https://ai.miao2088.top/v1` |
| 完整 HTTP 请求地址 | `https://ai.miao2088.top/v1/chat/completions` |

同一个客户端里，保留原来的服务商，给新的起名 `supermiao-chat`。切换时不用来回覆盖地址和 Key。试发消息可能计费，先拿一句短的：

```text
把“明早九点开会”改成日历标题，只输出标题。
```

## DSH

在 **DeepSeek Harness** 的「设置 → 模型」里添加模型提供商，选 **Custom model API**，不要把中转站的 Key 填到内置 DeepSeek 卡片里。

1. Provider ID 填 `supermiao-chat`。选 **OpenAI Chat Completions**，Base URL 填 `https://ai.miao2088.top/v1`。
2. 填入站内 Key，获取可用模型并选择。如果没拉到列表，按控制台显示的完整 ID 手动添加，然后保存。
3. 选择新模型，**新开会话**。已经发过消息的会话可能仍然指向原来的模型。

如果分组给的是 Responses 或 Messages，按实际协议另建服务商。模型名相同，接口不一定相同。[DSH 官方配置说明](https://github.com/deepseek-ai/deepseek-harness/blob/master/docs/user/guide/providers.md)

## SillyTavern

在 API 连接里选 **Chat Completion → Custom (OpenAI-compatible)**。地址填 `https://ai.miao2088.top/v1`，不要再加 `/chat/completions`。填入 Key，选择或手填模型 ID。

先用 **Test Message** 确认能收到回复，再开一段新对话。如果只有某张角色卡表现不同，留意预设、角色设定、历史消息和后处理选项。它们都会影响实际发出去的内容。[酒馆官方说明](https://docs.sillytavern.app/usage/api-connections/openai/)

## Cherry Studio

在「设置 → 模型服务」新增 OpenAI 兼容服务商，填入站内 Key。若当前版本会补齐 `/v1/chat/completions`，API 地址只填 `https://ai.miao2088.top`。核对最终路径只有一个 `/v1`。

打开服务商开关，获取模型列表，点 `+` 添加模型。新建话题时再确认一次选中的服务商，尤其是列表里有两个同名模型的时候。[Cherry Studio 官方说明](https://github.com/CherryHQ/cherry-studio-docs/blob/main/pre-basic/settings/providers.md)

## Python

想知道客户端有没有漏显示内容，可以先在终端直连一次。安装依赖：`python -m pip install openai`。下面的例子会向 **supermiao** 发一次非流式请求，不自动重试。它只发送示例题，不读取本地文件。运行前确认账号已开通相应协议并了解费用。

```python
from getpass import getpass
from openai import OpenAI

model = input("控制台显示的模型 ID：").strip()
key = getpass("supermiao API Key：").strip()
if not model or not key:
    raise SystemExit("模型 ID 和 Key 都不能为空")

with OpenAI(base_url="https://ai.miao2088.top/v1", api_key=key,
            timeout=60, max_retries=0) as client:
    reply = client.chat.completions.create(
        model=model,
        messages=[{"role": "user", "content": "把‘明早九点开会’改成日历标题，只输出标题。"}],
        stream=False,
    )
    if not reply.choices:
        raise SystemExit("没有 choices，请核对协议和接口返回格式")
    first = reply.choices[0]
    print("finish_reason:", first.finish_reason)
    print("content:", repr(first.message.content))
```

`repr` 能让你分清 `None`、空字符串和三个空格。若你手里已有响应体，可以直接用[离线检查工具](../README.md)，不必再请求一次。[接口字段说明](https://developers.openai.com/api/reference/python/resources/chat/subresources/completions/methods/create)

## HTTP

| 现象 | 先核对 |
| --- | --- |
| 400 | 模型 ID、协议、参数支持情况。先去掉非必需参数做对照 |
| 401 / 403 | Key 是否来自该服务商、是否有效、所属分组是否有权限。不要把 Key 发给别人排查 |
| 404 / 收到一段网页 | 看最终 URL。有没有重复 `/v1`，或者误把网页路径当接口？ |
| 429 | 看返回的限制说明、并发、可用额度和 `Retry-After`；别反复点发送 |
| 5xx / 超时 | 记下时间、时区和状态码。再次发送前先确认上一笔是否已经产生用量 |
| 200 但没字 | 看[一页速查](../README.zh-CN.md)，分清空正文、工具调用和流不完整 |

账号、订单或分组问题，请在 Telegram 上私聊我：[@maomao20261](https://t.me/maomao20261)。公开 Issue 只放虚构例句和脱敏后的状态。

[回到首页](../README.md) · [下一步：做一次同题对照](cases.md)

[relay]: https://ai.miao2088.top/?utm_source=github&utm_medium=referral&utm_campaign=reply_check&utm_content=clients
