---
description: "通过 pi-ai 适配器提供 GLM/Z.AI Coding Plan 订阅路由。"
kind: "package-reference"
---

# @deepseek-ai/dsh-llm-glm-coding

[English](README.md) | 中文

## 概要

将 Z.AI 路由注册为 GLM Coding Plan 订阅：pi-ai 适配器行以计划专用端点和计划密钥为其提供服务，模型页面将其显示为 `GLM Coding Plan`。Coding Plan 是订阅制计划，其密钥只对 `https://api.z.ai/api/coding/paas/v4`（中国大陆发行的密钥对应 `https://open.bigmodel.cn/api/coding/paas/v4`）认证，不能用于通用按量计费端点，因此端点在此固定，配置中不含端点字段。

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
- id: llm-glm-coding
  name: '@deepseek-ai/dsh-llm-glm-coding'
  config:
    apiKeyEnv: ZAI_CODING_PLAN_API_KEY   # default; a stored credential of that name works too
    mainland: false                       # true selects open.bigmodel.cn's Coding Plan endpoint
```

| 字段 | 默认值 | 含义 |
|---|---|---|
| `apiKeyEnv` | `ZAI_CODING_PLAN_API_KEY` | 每次请求解析计划密钥所用的凭据引用 |
| `mainland` | `false` | 为中国大陆控制台发行的密钥选择大陆 Coding Plan 端点 |
| `reasoning` | 供应商默认 | 请求未指定时发送的推理级别 |
| `retryPolicy` | 路由默认 | 该路由的供应商重试策略 |
| `streamIdleTimeoutMs` | `300,000` | 单次挂起流读取的空闲上限 |
| `models` | `[]` | 要提供的模型 id；空默认值提供已安装的 Z.AI 全目录 |

插件在 `llm-pi-ai` 之后启动，并从其接管 `zai` 路由。计划密钥是该订阅认证的全部：Z.AI 不为该计划提供 OAuth 登录；已命名的凭据引用解析不到任何内容时请求直接失败（`MISSING_CREDENTIAL`），而不是回退到按量计费密钥——那会记错账单。存储的 `models` 条目只写 id；每个条目从已安装的 pi-ai Z.AI 目录继承容量、输入模态与推理级别；目录未收录的 id 在加载时即被拒绝并列出可提供的模型。`retryPolicy`、`streamIdleTimeoutMs` 与 `models` 是易失字段：通过配置文件的修改无需重启路由即可作用于进行中的请求。

<a id="understand-the-implementation"></a>
## 理解实现

单个 `apply` 通过 `ctx.piAiProviders.register('zai', profile)` 注册路由，并在 `loader/volatile-update` 时替换 profile，因此该行与 [pi-ai 适配器](../llm-pi-ai/README.zh.md)的其他供应商行表现一致，在组合层撤销时让出路由。路由保持为 `zai` 目录路由，因为 pi-ai 已安装目录携带该端点所需的线级兼容开关（工具流、thinking 格式、严格模式）；固定端点并指定专用凭据引用正是把 Z.AI 路由变成 Coding Plan 的做法。模型列表取自已安装 pi-ai 包内的 `ZAI_MODELS`，pi-ai 升级即自动带入新的 GLM 模型，无需修改本包。

<a id="further-exploration"></a>
## 延伸阅读

[pi-ai 适配器](../llm-pi-ai/README.zh.md) · [供应商指南](../../../docs/user/guide/providers.zh.md)

<a id="model-experience"></a>
## 模型体验

### Coding Plan 模型请求

#### 模型看到什么

`zai` 路由的请求不含来自本插件的模型可见文本；pi-ai 适配器按 Z.AI 目录的提示词格式序列化请求。

#### Token 影响

请求不额外增加输入 token。各模型的上下文窗口与输出上限即已安装目录的值。该计划通过订阅计费，而非按 token 计费。

#### KV Cache 影响

本插件的内容不进入模型输入；请求前缀序列化由 pi-ai 适配器负责。

## 已知限制与后续工作

<a id="known-limitations-and-deferred-work"></a>

- 目录即已安装的 pi-ai Z.AI 聊天目录：计划提供但 pi-ai 未收录的模型不会出现在列表中；目录收录但计划拒绝的模型由供应商在请求中途拒绝。
- 当本插件与已配置的按量计费 `zai` 路由同时挂载时，由条目列表中位于最后的声明提供该路由。

<a id="dev-note"></a>
### 开发备注

组合测试通过 Loader 将该行挂载在 `llm-pi-ai` 之后，并把请求钉在计划端点上。
