---
description: "供应商路由 Moonshot Kimi For Coding 订阅。"
kind: "package-reference"
---

# @deepseek-ai/dsh-llm-kimi-code-account

[English](README.md) | 中文

## 概要

将 Kimi For Coding 路由注册为 Kimi Code 订阅：pi-ai 适配器行以用户的 Kimi Code OAuth 登录（"Sign in with Kimi Code"，针对 `auth.kimi.com` 的设备码流程）在 `https://api.kimi.com/coding/v1` 为其提供服务，模型页面将其显示为 `Kimi For Coding Subscription`。登录即认证的全部：profile 不命名凭据，未登录的请求以供应商自身的登录要求失败。端点在此固定——把 Kimi 账号令牌发往其他主机绝不是可配置项。

## 目录

- [使用此包](#use-this-package)
- [理解实现](#understand-the-implementation)
- [延伸阅读](#further-exploration)
- [模型体验](#model-experience)
- [已知限制与后续工作](#known-limitations-and-deferred-work)
- [开发备注](#dev-note)

<a id="use-this-package"></a>
## 使用此包

```yaml
- id: llm-kimi-code-account
  name: '@deepseek-ai/dsh-llm-kimi-code-account'
```

| 字段 | 默认值 | 含义 |
|---|---|---|
| `reasoning` | 供应商默认 | 请求未指定时发送的推理级别 |
| `retryPolicy` | 路由默认 | 该路由的供应商重试策略 |
| `streamIdleTimeoutMs` | `300,000` | 单次挂起流读取的空闲上限 |
| `models` | `[]` | 要提供的模型 id；空默认值提供已安装的全目录 |

插件在 `llm-pi-ai` 之后启动，并从其接管 `kimi-coding` 路由。请先通过供应商的授权流程登录；本插件不添加凭据字段，因为认证靠的是账号令牌而非密钥。存储的 `models` 条目只写 id；每个条目从已安装的 pi-ai kimi-coding 目录继承容量、输入模态与推理级别；目录未收录的 id 在加载时即被拒绝并列出可提供的模型。`retryPolicy`、`streamIdleTimeoutMs` 与 `models` 是易失字段：通过配置文件的修改无需重启路由即可作用于进行中的请求。

<a id="understand-the-implementation"></a>
## 理解实现

单个 `apply` 通过 `ctx.piAiProviders.register('kimi-coding', profile)` 注册路由，并在 `loader/volatile-update` 时替换 profile，因此该行与 [pi-ai 适配器](../llm-pi-ai/README.zh.md)的其他供应商行表现一致，在组合层撤销时让出路由。profile 不命名凭据引用，适配器因此交由供应商原生 OAuth 存储——即授权流程写入并刷新的同一存储——登录与服务读取同一账号记录。模型列表取自已安装的 pi-ai kimi-coding 目录，pi-ai 升级即自动带入新模型，无需修改本包。

<a id="further-exploration"></a>
## 延伸阅读

[pi-ai 适配器](../llm-pi-ai/README.zh.md) · [供应商指南](../../../docs/user/guide/providers.zh.md)

<a id="model-experience"></a>
## 模型体验

### 订阅模型请求

#### 模型看到什么

`kimi-coding` 路由的请求不含来自本插件的模型可见文本；pi-ai 适配器按目录的提示词格式序列化请求。

#### Token 影响

请求不额外增加输入 token。各模型的上下文窗口与输出上限即已安装目录的值。该计划通过订阅计费，而非按 token 计费。

#### KV Cache 影响

本插件的内容不进入模型输入；请求前缀序列化由 pi-ai 适配器负责。

## 已知限制与后续工作

<a id="known-limitations-and-deferred-work"></a>

- 目录即已安装的 pi-ai kimi-coding 聊天目录：计划提供但 pi-ai 未收录的模型不会出现在列表中；目录收录但计划拒绝的模型由供应商在请求中途拒绝。
- Kimi 为同一端点提供 API 密钥，而本行有意不接受密钥：持有密钥者直接使用 [pi-ai 适配器](../llm-pi-ai/README.zh.md)的 `kimi-coding` 路由。
- 当本插件与基于密钥的 `kimi-coding` 路由同时挂载时，由条目列表中位于最后的声明提供该路由。

<a id="dev-note"></a>
### 开发备注

组合测试通过 Loader 将该行挂载在 `llm-pi-ai` 之后。
