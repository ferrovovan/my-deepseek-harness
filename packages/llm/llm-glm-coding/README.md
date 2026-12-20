---
description: "GLM/Z.AI Coding Plan subscription route over the pi-ai adapter."
kind: "package-reference"
---

# @deepseek-ai/dsh-llm-glm-coding

English | [中文](README.zh.md)

## Summary

Registers the Z.AI route as the GLM Coding Plan subscription: the pi-ai adapter row serves it at the plan's own endpoint with the plan key, and the Models page shows it as `GLM Coding Plan`. The Coding Plan is a subscription whose key authenticates only against `https://api.z.ai/api/coding/paas/v4` (or `https://open.bigmodel.cn/api/coding/paas/v4` for a mainland-issued key), never the general pay-as-you-go endpoint, so the endpoint is fixed here and configuration carries no endpoint field.

## Table of Contents

- [Use this package](#use-this-package)
- [Understand the implementation](#understand-the-implementation)
- [Further Exploration](#further-exploration)
- [Model Experience](#model-experience)
- [Known Limitations and Deferred Work](#known-limitations-and-deferred-work)
- [Dev Note](#dev-note)

<a id="use-this-package"></a>
## Use this package

```yaml
- id: llm-glm-coding
  name: '@deepseek-ai/dsh-llm-glm-coding'
  config:
    apiKeyEnv: ZAI_CODING_PLAN_API_KEY   # default; a stored credential of that name works too
    mainland: false                       # true selects open.bigmodel.cn's Coding Plan endpoint
```

| Field | Default | Meaning |
|---|---|---|
| `apiKeyEnv` | `ZAI_CODING_PLAN_API_KEY` | Credential reference the plan key resolves from, per request |
| `mainland` | `false` | Selects the mainland Coding Plan endpoint for a key issued by the mainland console |
| `reasoning` | provider default | Reasoning level sent when a request names none |
| `retryPolicy` | route default | Provider retry policy for the route |
| `streamIdleTimeoutMs` | `300,000` | Idle limit for one outstanding stream read |
| `models` | `[]` | Model ids to serve; the empty default serves the whole installed Z.AI catalog |

The plugin starts behind `llm-pi-ai` and takes the `zai` route from it. The plan key is the whole of the subscription's authentication: Z.AI offers no OAuth sign-in for the plan, and a named reference that resolves to nothing fails the request loud (`MISSING_CREDENTIAL`) instead of falling back to a pay-as-you-go key, which would bill the wrong balance. Stored `models` entries name ids only; each inherits its capacities, modalities, and reasoning levels from the installed pi-ai Z.AI catalog, and an id the catalog does not describe is refused at load naming the served models. `retryPolicy`, `streamIdleTimeoutMs`, and `models` are volatile: an edit through the profile reaches running requests without restarting the route.

<a id="understand-the-implementation"></a>
## Understand the implementation

One `apply` registers the route through `ctx.piAiProviders.register('zai', profile)` and replaces the profile on `loader/volatile-update`, so the row reads as any other provider row of the [pi-ai adapter](../llm-pi-ai/README.md) and yields the route back when a composed layer withdraws it. The route stays the `zai` catalog route because pi-ai's installed catalog carries the wire-compatibility switches the endpoint needs (tool streaming, thinking format, strict mode); pinning the endpoint and naming a dedicated credential reference is what turns the Z.AI route into the Coding Plan. The model list comes from `ZAI_MODELS` in the installed pi-ai package, so a pi-ai bump carries new GLM models without editing this package.

<a id="further-exploration"></a>
## Further Exploration

[pi-ai adapter](../llm-pi-ai/README.md) · [Providers guide](../../../docs/user/guide/providers.md)

<a id="model-experience"></a>
## Model Experience

### Coding Plan model requests

#### What the model sees

Requests on `zai` carry no model-visible text from this plugin; the pi-ai adapter serializes them with the Z.AI catalog's prompt formatting.

#### Token effect

The request adds no input tokens. Each model's context window and output cap are the installed catalog's. The plan bills through the subscription, not per token.

#### KV Cache effect

Nothing here enters model input; the pi-ai adapter owns request-prefix serialization.

## Known Limitations and Deferred Work

<a id="known-limitations-and-deferred-work"></a>

- The catalog is the installed pi-ai Z.AI chat catalog: a model the plan serves that pi-ai does not list is not offered, and a listed model the plan refuses is refused by the provider mid-request.
- When this plugin and a configured pay-as-you-go `zai` route are both mounted, the declaration placed last in the entry list serves the route.

<a id="dev-note"></a>
### Dev Note

The composition tests mount the row behind `llm-pi-ai` through the Loader and pin the request to the plan endpoint.
