---
description: "Records a persistence type transition and its compatibility acknowledgement."
kind: persistence-change
---

# 2026-12-08-step-budget-source-variant

English | [中文](2026-12-08-step-budget-source-variant.zh.md)

## Summary

Adds the fork's step-budget guard as a new persisted message source variant.

## Table of Contents

- [Declaration](#declaration)
- [Compatibility](#compatibility)
- [Verification](#verification)
- [Dev Note](#dev-note)

<a id="declaration"></a>
## Declaration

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
## Compatibility

The variant is written only when the personal fork's step-budget guard interrupts a step; upstream readers never produce it. Readers that do not know the kind keep the message body intact and only lose the guard attribution, so old logs stay valid and new logs remain readable without unsafe reinterpretation of any existing field.

<a id="verification"></a>
## Verification

pnpm exec vitest run packages/guard/step-budget: all tests passed; pnpm run verify-persistence-catalog: catalog up to date after this record.

<a id="dev-note"></a>
## Dev Note

None.
