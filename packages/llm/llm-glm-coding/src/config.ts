/**
 * Configuration of the GLM/Z.AI Coding Plan subscription route.
 *
 * The Coding Plan is a subscription sold at `z.ai` (and `bigmodel.cn` in
 * mainland China) whose key authenticates only against the plan's own
 * endpoint, not the general `api.z.ai/api/paas/v4` one. The endpoint is
 * therefore fixed here: repointing it silently bills a pay-as-you-go balance
 * or refuses the key, so configuration carries no endpoint field. The key
 * arrives through {@link CodingPlanConfig.apiKeyEnv}, resolved per request by
 * the pi-ai adapter over the credential seam; once a reference is named, a
 * miss fails loud rather than falling back to an unrelated ambient key.
 *
 * @module dsh-llm-glm-coding/config
 */
import type { Volatile } from '@deepseek-ai/cordis'
import z from '@deepseek-ai/schemastery'
import type { RetryPolicyConfig } from '@deepseek-ai/dsh-llm'
import { RetryPolicySchema } from '@deepseek-ai/dsh-llm'
import { MAX_TIMER_DELAY_MS } from '@deepseek-ai/dsh-timeout'
import type { PiAiProviderProfile } from '@deepseek-ai/dsh-llm-pi-ai'

/** Coding Plan endpoint outside mainland China. */
export const ZAI_CODING_BASE_URL = 'https://api.z.ai/api/coding/paas/v4'
/** Coding Plan endpoint for a key issued by the mainland China console. */
export const ZAI_CODING_BASE_URL_CN = 'https://open.bigmodel.cn/api/coding/paas/v4'
/** Environment variable carrying the Coding Plan key by default. */
export const DEFAULT_API_KEY_ENV = 'ZAI_CODING_PLAN_API_KEY'
/** Default maximum idle interval while one adapter stream read is outstanding. */
export const DEFAULT_STREAM_IDLE_TIMEOUT_MS = 300_000

/** Configuration of the subscription route; the endpoint is not configurable. */
export interface CodingPlanConfig {
  /** Environment-variable name the plan key resolves from (default `ZAI_CODING_PLAN_API_KEY`). */
  apiKeyEnv: string
  /** Whether the key was issued by the mainland China console, which selects its endpoint. */
  mainland: boolean
  /** Reasoning level sent when a request names none; absent keeps the provider's own default. */
  reasoning?: PiAiProviderProfile['reasoning']
  /** Provider retry policy for the route. */
  retryPolicy: Volatile<RetryPolicyConfig | undefined>
  /** Idle limit for one outstanding stream read, in milliseconds. */
  streamIdleTimeoutMs: Volatile<number>
  /** Model ids to serve; the empty default serves the whole installed Coding Plan catalog. */
  models: Volatile<readonly string[]>
}

export const Config = z.object({
  apiKeyEnv: z.string().min(1).default(DEFAULT_API_KEY_ENV),
  mainland: z.boolean().default(false),
  reasoning: z.union(['off', 'minimal', 'low', 'medium', 'high'] as const),
  retryPolicy: RetryPolicySchema.volatile(),
  streamIdleTimeoutMs: z.number().min(Number.MIN_VALUE).max(MAX_TIMER_DELAY_MS).default(DEFAULT_STREAM_IDLE_TIMEOUT_MS).volatile(),
  models: z.array(z.string().min(1)).default([]).volatile(),
})

/** Plain route options read from one snapshot of a validated {@link CodingPlanConfig}. */
export interface CodingPlanOptions {
  /** Credential reference for the plan key. */
  readonly apiKeyEnv: string
  /** Endpoint the route speaks to, selected by {@link CodingPlanConfig.mainland}. */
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
export function plainCodingPlanOptions(config: CodingPlanConfig): CodingPlanOptions {
  return {
    apiKeyEnv: config.apiKeyEnv,
    baseURL: config.mainland ? ZAI_CODING_BASE_URL_CN : ZAI_CODING_BASE_URL,
    ...(config.reasoning === undefined ? {} : { reasoning: config.reasoning }),
    // The snapshot deep-freezes its arrays; the profile carries mutable
    // copies, and resolveProfiles clones the profile again before reading it.
    retryPolicy: config.retryPolicy.get() as RetryPolicyConfig | undefined,
    streamIdleTimeoutMs: config.streamIdleTimeoutMs.get(),
    models: config.models.get(),
  }
}
