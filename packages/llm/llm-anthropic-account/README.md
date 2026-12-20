---
description: "Anthropic Claude subscription (Claude Pro/Max) provider route."
kind: "package-reference"
---

# @deepseek-ai/dsh-llm-anthropic-account

English | [中文](README.zh.md)

## Summary

Registers the Anthropic route as the Claude subscription: the pi-ai adapter row serves it at `https://api.anthropic.com` authenticated by the human's Claude Pro/Max OAuth sign-in, and the Models page shows it as `Anthropic Subscription`. The sign-in is the whole of the authentication: there is no API key, and a signed-out request fails with the provider's own sign-in requirement instead of billing an API-key balance. The endpoint is fixed here — sending an account token to another host is never a configuration choice.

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
- id: llm-anthropic-account
  name: '@deepseek-ai/dsh-llm-anthropic-account'
```

| Field | Default | Meaning |
|---|---|---|
| `reasoning` | provider default | Reasoning level sent when a request names none |
| `retryPolicy` | route default | Provider retry policy for the route |
| `streamIdleTimeoutMs` | `300,000` | Idle limit for one outstanding stream read |
| `models` | `[]` | Model ids to serve; the empty default serves the whole installed catalog |

The plugin starts behind `llm-pi-ai` and takes the `anthropic` route from it. Sign in through the provider's authorization flow first; the plugin adds no credential fields because the account token, not a key, is what authenticates. Stored `models` entries name ids only; each inherits its capacities, modalities, and reasoning levels from the installed pi-ai anthropic catalog, and an id the catalog does not describe is refused at load naming the served models. `retryPolicy`, `streamIdleTimeoutMs`, and `models` are volatile: an edit through the profile reaches running requests without restarting the route.

<a id="understand-the-implementation"></a>
## Understand the implementation

One `apply` registers the route through `ctx.piAiProviders.register('anthropic', profile)` and replaces the profile on `loader/volatile-update`, so the row reads as any other provider row of the [pi-ai adapter](../llm-pi-ai/README.md) and yields the route back when a composed layer withdraws it. The profile names no credential reference, which lets the adapter defer to the provider's native OAuth store — the same store the adapter's authorization flow writes and refreshes — so sign-in and serving read one account record. The model list comes from the installed pi-ai anthropic catalog, so a pi-ai bump carries new models without editing this package.

<a id="further-exploration"></a>
## Further Exploration

[pi-ai adapter](../llm-pi-ai/README.md) · [Providers guide](../../../docs/user/guide/providers.md)

<a id="model-experience"></a>
## Model Experience

### Subscription model requests

#### What the model sees

Requests on `anthropic` carry no model-visible text from this plugin; the pi-ai adapter serializes them with the catalog's prompt formatting.

#### Token effect

The request adds no input tokens. Each model's context window and output cap are the installed catalog's. The plan bills through the subscription, not per token.

#### KV Cache effect

Nothing here enters model input; the pi-ai adapter owns request-prefix serialization.

## Known Limitations and Deferred Work

<a id="known-limitations-and-deferred-work"></a>

- The catalog is the installed pi-ai anthropic chat catalog: a model the plan serves that pi-ai does not list is not offered, and a listed model the plan refuses is refused by the provider mid-request.
- When this plugin and a key-based `anthropic` route are both mounted, the declaration placed last in the entry list serves the route.

<a id="dev-note"></a>
### Dev Note

The composition tests mount the row behind `llm-pi-ai` through the Loader.
