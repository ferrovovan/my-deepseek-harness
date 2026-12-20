/**
 * Configuration of the Anthropic Subscription subscription route.
 *
 * The route is authenticated by the human's own sign-in, held in the
 * credential store and refreshed by the pi-ai OAuth flow the adapter runs for
 * this provider; the subscription has no API key, so the configuration names
 * no credential and carries no endpoint field. Repointing the endpoint would
 * send the account token to a host that must not receive it.
 *
 * @module dsh-llm-anthropic-account/config
 */
import type { Volatile } from '@deepseek-ai/cordis'
import z from '@deepseek-ai/schemastery'
import type { RetryPolicyConfig } from '@deepseek-ai/dsh-llm'
import { RetryPolicySchema } from '@deepseek-ai/dsh-llm'
import { MAX_TIMER_DELAY_MS } from '@deepseek-ai/dsh-timeout'
import type { PiAiProviderProfile } from '@deepseek-ai/dsh-llm-pi-ai'

/** Fixed endpoint of the subscription; never configurable. */
export const BASE_URL = 'https://api.anthropic.com'
/** Default maximum idle interval while one adapter stream read is outstanding. */
export const DEFAULT_STREAM_IDLE_TIMEOUT_MS = 300_000

/** Configuration of the subscription route; authentication is not configurable. */
export interface AnthropicAccountConfig {
  /** Reasoning level sent when a request names none; absent keeps the provider's own default. */
  reasoning?: PiAiProviderProfile['reasoning']
  /** Provider retry policy for the route. */
  retryPolicy: Volatile<RetryPolicyConfig | undefined>
  /** Idle limit for one outstanding stream read, in milliseconds. */
  streamIdleTimeoutMs: Volatile<number>
  /** Model ids to serve; the empty default serves the whole installed catalog. */
  models: Volatile<readonly string[]>
}

export const Config = z.object({
  reasoning: z.union(['off', 'minimal', 'low', 'medium', 'high'] as const),
  retryPolicy: RetryPolicySchema.volatile(),
  streamIdleTimeoutMs: z.number().min(Number.MIN_VALUE).max(MAX_TIMER_DELAY_MS).default(DEFAULT_STREAM_IDLE_TIMEOUT_MS).volatile(),
  models: z.array(z.string().min(1)).default([]).volatile(),
})

/** Plain route options read from one snapshot of a validated {@link AnthropicAccountConfig}. */
export interface AnthropicAccountOptions {
  /** Endpoint the route speaks to. */
  readonly baseURL: string
  /** Reasoning level for a request that names none. */
  readonly reasoning?: PiAiProviderProfile['reasoning']
  /** Route retry policy as configured. */
  readonly retryPolicy: RetryPolicyConfig | undefined
  /** Idle limit for one outstanding stream read, in milliseconds. */
  readonly streamIdleTimeoutMs: number
  /** Model ids to serve; empty means the whole installed catalog. */
  readonly models: readonly string[]
}

/**
 * Read the current value behind every reference of a parsed config.
 * @param config - parsed plugin config.
 * @returns plain route options for the profile builder.
 */
export function plainOptions(config: AnthropicAccountConfig): AnthropicAccountOptions {
  return {
    baseURL: BASE_URL,
    ...(config.reasoning === undefined ? {} : { reasoning: config.reasoning }),
    // The snapshot deep-freezes its arrays; the profile carries mutable
    // copies, and resolveProfiles clones the profile again before reading it.
    retryPolicy: config.retryPolicy.get() as RetryPolicyConfig | undefined,
    streamIdleTimeoutMs: config.streamIdleTimeoutMs.get(),
    models: config.models.get(),
  }
}
