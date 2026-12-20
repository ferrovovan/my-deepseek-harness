/** Configuration defaults and the fixed Coding Plan endpoints. */
import { describe, expect, it } from 'vitest'
import {
  Config,
  DEFAULT_API_KEY_ENV,
  DEFAULT_STREAM_IDLE_TIMEOUT_MS,
  plainCodingPlanOptions,
  ZAI_CODING_BASE_URL,
  ZAI_CODING_BASE_URL_CN,
} from '../src/config.ts'

const optionsOf = (config: Record<string, unknown> = {}) =>
  plainCodingPlanOptions(Config(config) as never)

describe('plainCodingPlanOptions', () => {
  it('defaults to the international Coding Plan endpoint and the named key reference', () => {
    const options = optionsOf()
    expect(options.apiKeyEnv).toBe(DEFAULT_API_KEY_ENV)
    expect(options.baseURL).toBe(ZAI_CODING_BASE_URL)
    expect(options.streamIdleTimeoutMs).toBe(DEFAULT_STREAM_IDLE_TIMEOUT_MS)
    expect(options.models).toEqual([])
    expect('reasoning' in options).toBe(false)
    expect(options.retryPolicy).toBeUndefined()
  })

  it('selects the mainland endpoint only for a mainland key', () => {
    expect(optionsOf({ mainland: true }).baseURL).toBe(ZAI_CODING_BASE_URL_CN)
    expect(optionsOf({ mainland: false }).baseURL).toBe(ZAI_CODING_BASE_URL)
  })

  it('carries a configured reasoning level and retry policy', () => {
    const options = optionsOf({ reasoning: 'high', retryPolicy: { mode: 'normal', maxRetries: 1 } })
    expect(options.reasoning).toBe('high')
    expect(options.retryPolicy).toMatchObject({ mode: 'normal', maxRetries: 1 })
  })

  it('refuses an empty key reference and an idle timeout outside any timer', () => {
    expect(() => Config({ apiKeyEnv: '' })).toThrow()
    expect(() => Config({ streamIdleTimeoutMs: 0 })).toThrow()
    expect(() => Config({ streamIdleTimeoutMs: 2_147_483_648 })).toThrow()
  })

  it('keeps the endpoint fixed against a stray endpoint field', () => {
    // schemastery retains unknown keys in the parsed config; the options read
    // only the endpoint the `mainland` switch selects, so a written baseURL
    // never repoints the route to a pay-as-you-go balance.
    expect(optionsOf({ baseURL: 'https://api.z.ai/api/paas/v4' }).baseURL).toBe(ZAI_CODING_BASE_URL)
  })
})
