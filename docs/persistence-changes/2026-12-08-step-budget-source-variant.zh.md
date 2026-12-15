---
description: "记录持久化类型更改及其兼容性确认。"
kind: persistence-change
---

# 2026-12-08-step-budget-source-variant

[English](2026-12-08-step-budget-source-variant.md) | 中文

## 概述

新增个人 fork 的 step-budget guard 作为持久化消息来源的新 union 变体。

## 目录

- [声明](#declaration)
- [兼容性](#compatibility)
- [验证](#verification)
- [开发备注](#dev-note)

<a id="declaration"></a>
## 声明

```yaml persistence-change
schemaVersion: 1
id: 2026-12-08-step-budget-source-variant
baseline: false
changes:
  - root: "event:agent/inbox/spliced"
    previous: "2026-11-25-latest-reminder-source"
    after: "25f765be3d23cb44805a7bfcdb7ad61584401f4f08680ef7b4c40ce0aa7d0c5e"
    decision: same-version
  - root: "event:developer/message"
    previous: "2026-11-25-latest-reminder-source"
    after: "d353b72e1b743c66aa29cf011bae5d101e77efdf5dc192a58e7eff08b7f551f2"
    decision: same-version
  - root: "event:session/title-llm-request"
    previous: "2026-11-25-latest-reminder-source"
    after: "d13a689411f48ff6296df5345dfb54bf5194d17345953e9d4570f434a52f2ee2"
    decision: same-version
  - root: "event:user/message"
    previous: "2026-11-25-latest-reminder-source"
    after: "498770fceab4adf24029c8cf5b7393f18a67e9de3aac9f75cac8b62b7515a42f"
    decision: same-version
```

<a id="compatibility"></a>
## 兼容性

该变体仅在个人 fork 的 step-budget guard 中断步骤时写入；上游读取方永远不会产生它。不认识该 kind 的读取方保留消息正文完整，仅缺少 guard 归因，因此旧日志仍然有效，新日志无需不安全地重新解释任何现有字段即可读取。

<a id="verification"></a>
## 验证

pnpm exec vitest run packages/guard/step-budget：全部测试通过；pnpm run verify-persistence-catalog：本记录后目录为最新。

<a id="dev-note"></a>
## 开发备注

无。
