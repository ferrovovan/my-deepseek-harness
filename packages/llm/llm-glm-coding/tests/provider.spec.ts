/** The Coding Plan row takes the Z.AI route in a composed Loader and speaks to the plan endpoint. */
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Context } from '@deepseek-ai/cordis'
import Loader, { Group, type Entry, type EntryOptions } from '@deepseek-ai/cordis-plugin-loader'
import { BlockAssembler, LlmRuntime } from '@deepseek-ai/dsh-llm'
import * as LlmPiAi from '@deepseek-ai/dsh-llm-pi-ai'
import { liveConfig, omitsGeneratedPage } from '../../../settings/settings/tests/live-config.ts'
import { textEvents } from '../../llm-pi-ai/tests/mock-server.ts'
import * as CodingPlan from '../src/index.ts'
import { ZAI_CODING_BASE_URL } from '../src/config.ts'

const contexts: Context[] = []

afterEach(async () => {
  while (contexts.length > 0) await contexts.pop()!.fiber.dispose()
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
})

async function runtime(): Promise<Context> {
  const ctx = new Context()
  contexts.push(ctx)
  await ctx.plugin(LlmRuntime)
  await ctx.plugin(Loader)
  ctx.loader.builtins['pi-ai'] = LlmPiAi
  ctx.loader.builtins['llm-glm-coding'] = CodingPlan
  ctx.loader.builtins['group'] = Group
  return ctx
}

async function create(ctx: Context, options: Omit<EntryOptions, 'id'> & { id: string }, position?: number): Promise<Entry> {
  const entry = ctx.loader.resolve(await ctx.loader.create(options, null, position))
  await entry.fiber?.await()
  return entry
}

const adapter = (ctx: Context, providers: Record<string, LlmPiAi.PiAiProviderProfile> = {}) =>
  create(ctx, { id: 'llm-pi-ai', name: 'cordis:pi-ai', config: { providers } })

const plan = (ctx: Context, config: Record<string, unknown> = {}) =>
  create(ctx, { id: 'llm-glm-coding', name: 'cordis:llm-glm-coding', config })

const names = (ctx: Context): string[] => ctx.llm.listProviders().map(provider => `${provider.id}=${provider.name}`)

describe('the coding plan row in a composition', () => {
  it('takes the Z.AI route and addresses its configuration at the row', async () => {
    const ctx = await runtime()
    await adapter(ctx)
    await plan(ctx)
    expect(names(ctx)).toEqual(['zai=GLM Coding Plan'])
    // The directory addresses the route at this row; `zai` is a catalog route,
    // so it is not reported as a hand-declared one.
    expect(ctx.llm.listConfigurableProviders().find(entry => entry.provider === 'zai')).toMatchObject({
      settingsNs: 'llm-glm-coding', settingsPath: [], declared: false,
    })
  })

  it('withdraws the route when the row is disposed', async () => {
    const ctx = await runtime()
    await adapter(ctx)
    await plan(ctx)
    ctx.loader.remove('llm-glm-coding')
    await ctx.loader.await()
    expect(ctx.llm.listProviders()).toEqual([])
    // The catalog route stays addressed by the adapter dict, as it is when
    // nothing configures it; the row's declaration is gone.
    const entry = ctx.llm.listConfigurableProviders().find(candidate => candidate.provider === 'zai')
    expect(entry?.declared).toBe(false)
    expect(entry?.settingsNs).toBe('llm-pi-ai')
  })

  it('replaces the pay-as-you-go Z.AI route placed before it and yields it back when withdrawn', async () => {
    const ctx = await runtime()
    await adapter(ctx, { zai: { displayName: 'Z.AI' } })
    expect(names(ctx)).toEqual(['zai=Z.AI'])
    await plan(ctx)
    expect(names(ctx)).toEqual(['zai=GLM Coding Plan'])
    ctx.loader.remove('llm-glm-coding')
    await ctx.loader.await()
    expect(names(ctx)).toEqual(['zai=Z.AI'])
  })

  it('sends plan requests to the pinned endpoint with the plan key', async () => {
    vi.stubEnv('ZAI_CODING_PLAN_API_KEY', 'plan-key')
    const ctx = await runtime()
    await adapter(ctx)
    await plan(ctx)
    const seen: string[] = []
    vi.stubGlobal('fetch', (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
      const headers = new Headers(init?.headers as HeadersInit | undefined)
      seen.push(`${url} auth=${headers.get('authorization') ?? (input instanceof Request ? input.headers.get('authorization') : null)}`)
      return Promise.resolve(new Response(textEvents.map(line => `data: ${line}\n\n`).join(''), {
        headers: { 'content-type': 'text/event-stream' },
      }))
    })
    const assembler = new BlockAssembler()
    for await (const chunk of ctx.llm.stream({ provider: 'zai', model: 'glm-5.2', messages: [] })) assembler.push(chunk)
    expect({ seen, finish: assembler.finish }).toEqual({
      seen: [`${ZAI_CODING_BASE_URL}/chat/completions auth=Bearer plan-key`],
      finish: { kind: 'stop' },
    })
  })

  it('narrows the served catalog through a volatile edit without restarting the route', async () => {
    vi.stubEnv('ZAI_CODING_PLAN_API_KEY', 'plan-key')
    const ctx = await runtime()
    await adapter(ctx)
    const planEntry = await liveConfig(ctx, CodingPlan, { models: [] })
    expect(names(ctx)).toEqual(['zai=GLM Coding Plan'])
    const whole = (await ctx.llm.listModels('zai')).map(model => model.id)
    expect(whole.length).toBeGreaterThan(1)

    await planEntry.update({ models: ['glm-4.7'] })
    expect(names(ctx)).toEqual(['zai=GLM Coding Plan'])
    expect((await ctx.llm.listModels('zai')).map(model => model.id)).toEqual(['glm-4.7'])
  })

  it('fails alone when stored models name an id the installed catalog does not describe', async () => {
    const ctx = await runtime()
    await ctx.plugin(LlmPiAi)
    await expect(ctx.plugin(CodingPlan, { models: ['glm-999'] })).rejects.toThrow('glm-999')
    expect(ctx.llm.listProviders()).toEqual([])
  })

  it('generates no settings page of its own', async () => {
    await omitsGeneratedPage(async (ctx) => {
      // The seam alone: mounting the adapter row would add its own
      // suppression to the fake service's call count.
      ctx.provide('piAiProviders', {
        register: () => ({ replace: () => {} }),
      } as never)
      return ctx.plugin(CodingPlan)
    })
  })
})
