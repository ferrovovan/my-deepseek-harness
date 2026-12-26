/**
 * Moonshot Kimi For Coding subscription (Kimi Code OAuth) provider route.
 *
 * One plugin row registers the route with the pi-ai adapter through
 * `ctx.piAiProviders`, pinned to the subscription endpoint fixed in
 * {@link ./config.ts} and authenticated by the human's own sign-in: the
 * profile names no credential, which lets the adapter defer to the provider's
 * native OAuth store the adapter already owns and refreshes — pi-ai runs the
 * subscription's device-code sign-in ("Sign in with Kimi Code") for this
 * route and a sign-out deletes the record sign-in and serving share.
 *
 * The plan is billed by the subscription rather than per token, and the token
 * meter reports token counts only, so the route carries no dollar accounting.
 *
 * ```yaml
 * - id: llm-kimi-code-account
 *   name: '@deepseek-ai/dsh-llm-kimi-code-account'
 * ```
 *
 * @module @deepseek-ai/dsh-llm-kimi-code-account
 */
import type {} from '@deepseek-ai/cordis-plugin-loader'
import type {} from '@deepseek-ai/dsh-settings'
import type { Context } from '@deepseek-ai/cordis'
import { subscriptionModels } from './catalog.ts'
import { plainOptions } from './config.ts'
import type { KimiCodeAccountConfig } from './config.ts'
import type { PiAiProviderProfile } from '@deepseek-ai/dsh-llm-pi-ai'

export { Config } from './config.ts'
export type { KimiCodeAccountConfig, KimiCodeAccountOptions } from './config.ts'
export { BASE_URL } from './config.ts'

/** Route key this plugin declares. */
export const PROVIDER = 'kimi-coding'

export const name = 'llm-kimi-code-account'
export const inject = ['piAiProviders']

/** The pi-ai profile one config generation declares. */
function profileOf(config: KimiCodeAccountConfig): PiAiProviderProfile {
  const options = plainOptions(config)
  const models = subscriptionModels(options.models)
  return {
    displayName: 'Kimi For Coding Subscription',
    baseURL: options.baseURL,
    ...models.length === 0 ? {} : { models },
    ...options.reasoning === undefined ? {} : { reasoning: options.reasoning },
    ...options.retryPolicy === undefined ? {} : { retryPolicy: options.retryPolicy },
    streamIdleTimeoutMs: options.streamIdleTimeoutMs,
  }
}

/** Register the subscription route with the pi-ai adapter and keep it current. */
export function apply(ctx: Context, config: KimiCodeAccountConfig): void {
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
