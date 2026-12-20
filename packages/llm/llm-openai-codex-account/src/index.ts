/**
 * OpenAI ChatGPT subscription (Codex over a ChatGPT plan) provider route.
 *
 * One plugin row registers the route with the pi-ai adapter through
 * `ctx.piAiProviders`, pinned to the account endpoint fixed in
 * {@link ./config.ts} and authenticated by the human's own sign-in: the
 * profile names no credential, which lets the adapter defer to the provider's
 * native OAuth store the adapter already owns and refreshes. There is no API
 * key fallback: a signed-out request fails with the provider's own sign-in
 * requirement rather than silently billing an API-key balance.
 *
 * The route contributes no per-token dollars to the token meter: the plan is
 * billed by the subscription, and accounting reports it as a subscription
 * provider (see the `llm` seam `subscription` provider info).
 *
 * ```yaml
 * - id: llm-openai-codex-account
 *   name: '@deepseek-ai/dsh-llm-openai-codex-account'
 * ```
 *
 * @module @deepseek-ai/dsh-llm-openai-codex-account
 */
import type {} from '@deepseek-ai/cordis-plugin-loader'
import type {} from '@deepseek-ai/dsh-settings'
import type { Context } from '@deepseek-ai/cordis'
import { subscriptionModels } from './catalog.ts'
import { plainOptions } from './config.ts'
import type { CodexAccountConfig } from './config.ts'
import type { PiAiProviderProfile } from '@deepseek-ai/dsh-llm-pi-ai'

export { Config } from './config.ts'
export type { CodexAccountConfig, CodexAccountOptions } from './config.ts'
export { BASE_URL } from './config.ts'

/** Route key this plugin declares. */
export const PROVIDER = 'openai-codex'

export const name = 'llm-openai-codex-account'
export const inject = ['piAiProviders']

/** The pi-ai profile one config generation declares. */
function profileOf(config: CodexAccountConfig): PiAiProviderProfile {
  const options = plainOptions(config)
  const models = subscriptionModels(options.models)
  return {
    displayName: 'ChatGPT Codex Subscription',
    baseURL: options.baseURL,
    ...models.length === 0 ? {} : { models },
    ...options.reasoning === undefined ? {} : { reasoning: options.reasoning },
    ...options.retryPolicy === undefined ? {} : { retryPolicy: options.retryPolicy },
    streamIdleTimeoutMs: options.streamIdleTimeoutMs,
  }
}

/** Register the subscription route with the pi-ai adapter and keep it current. */
export function apply(ctx: Context, config: CodexAccountConfig): void {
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
