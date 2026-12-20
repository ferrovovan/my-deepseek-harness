/**
 * GLM/Z.AI Coding Plan subscription provider route.
 *
 * One plugin row registers the Z.AI route with the pi-ai adapter through
 * `ctx.piAiProviders`, pinned to the Coding Plan endpoint fixed in
 * {@link ./config.ts} and authenticated with the plan key resolved per
 * request over the credential seam from {@link CodingPlanConfig.apiKeyEnv}.
 * The route stays the Z.AI catalog route because pi-ai's installed catalog
 * carries the wire-compatibility switches the endpoint needs (tool streaming,
 * thinking format, strict mode); pinning the endpoint and naming a dedicated
 * credential reference is what turns the Z.AI route into the Coding Plan.
 * Z.AI offers no OAuth sign-in for the plan, so the key is the whole of the
 * subscription's authentication: a named reference that resolves to nothing
 * fails the request loud (`MISSING_CREDENTIAL` from the seam) instead of
 * falling back to a pay-as-you-go key, which would bill the wrong thing.
 *
 * The route contributes no per-token dollars to the token meter: the plan is
 * billed by the subscription, and accounting reports it as a subscription
 * provider (see the `llm` seam `subscription` provider info).
 *
 * ```yaml
 * - id: llm-glm-coding
 *   name: '@deepseek-ai/dsh-llm-glm-coding'
 *   config:
 *     apiKeyEnv: ZAI_CODING_PLAN_API_KEY   # default; a stored credential of that name works too
 *     mainland: false                       # true selects open.bigmodel.cn's Coding Plan endpoint
 * ```
 *
 * @module @deepseek-ai/dsh-llm-glm-coding
 */
import type {} from '@deepseek-ai/cordis-plugin-loader'
import type {} from '@deepseek-ai/dsh-settings'
import type { Context } from '@deepseek-ai/cordis'
import { codingPlanModels } from './catalog.ts'
import { plainCodingPlanOptions } from './config.ts'
import type { CodingPlanConfig } from './config.ts'
import type { PiAiProviderProfile } from '@deepseek-ai/dsh-llm-pi-ai'

export { Config } from './config.ts'
export type { CodingPlanConfig, CodingPlanOptions } from './config.ts'
export { DEFAULT_API_KEY_ENV, ZAI_CODING_BASE_URL, ZAI_CODING_BASE_URL_CN } from './config.ts'

/** Route key this plugin declares. */
export const PROVIDER = 'zai'

export const name = 'llm-glm-coding'
export const inject = ['piAiProviders']

/** The pi-ai profile one config generation declares. */
function profileOf(config: CodingPlanConfig): PiAiProviderProfile {
  const options = plainCodingPlanOptions(config)
  const models = codingPlanModels(options.models)
  return {
    displayName: 'GLM Coding Plan',
    baseURL: options.baseURL,
    apiKeyEnv: options.apiKeyEnv,
    ...models.length === 0 ? {} : { models },
    ...options.reasoning === undefined ? {} : { reasoning: options.reasoning },
    ...options.retryPolicy === undefined ? {} : { retryPolicy: options.retryPolicy },
    streamIdleTimeoutMs: options.streamIdleTimeoutMs,
  }
}

/** Register the Coding Plan route with the pi-ai adapter and keep it current. */
export function apply(ctx: Context, config: CodingPlanConfig): void {
  // The configuration must describe served models even before it is stored:
  // an id the catalog does not describe registers a route that answers nothing.
  profileOf(config)
  const registration = ctx.piAiProviders.register(PROVIDER, profileOf(config))
  ctx.on('loader/volatile-update', () => { registration.replace(profileOf(config)) })
  // The Models page shows this route through the adapter's directory; the row
  // itself generates no settings page. Settings is optional: a composition
  // without it simply has no page to suppress.
  ctx.inject(['settings'], (child) => {
    child.effect(() => child.settings.configure({ auto: false }, ctx.fiber))
  })
}
