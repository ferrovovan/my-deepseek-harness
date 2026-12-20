/** The subscription row takes the codex route in a composed Loader and yields it back when withdrawn. */
import { afterEach, describe, expect, it } from 'vitest'
import { Context } from '@deepseek-ai/cordis'
import Loader, { Group, type Entry, type EntryOptions } from '@deepseek-ai/cordis-plugin-loader'
import { LlmRuntime } from '@deepseek-ai/dsh-llm'
import * as LlmPiAi from '@deepseek-ai/dsh-llm-pi-ai'
import { omitsGeneratedPage } from '../../../settings/settings/tests/live-config.ts'
import * as Subscription from '../src/index.ts'

const contexts: Context[] = []

afterEach(async () => {
  while (contexts.length > 0) await contexts.pop()!.fiber.dispose()
})

async function runtime(): Promise<Context> {
  const ctx = new Context()
  contexts.push(ctx)
  await ctx.plugin(LlmRuntime)
  await ctx.plugin(Loader)
  ctx.loader.builtins['pi-ai'] = LlmPiAi
  ctx.loader.builtins['llm-openai-codex-account'] = Subscription
  ctx.loader.builtins['group'] = Group
  return ctx
}

async function create(ctx: Context, options: Omit<EntryOptions, 'id'> & { id: string }): Promise<Entry> {
  const entry = ctx.loader.resolve(await ctx.loader.create(options, null))
  await entry.fiber?.await()
  return entry
}

const adapter = (ctx: Context, providers: Record<string, LlmPiAi.PiAiProviderProfile> = {}) =>
  create(ctx, { id: 'llm-pi-ai', name: 'cordis:pi-ai', config: { providers } })

const subscription = (ctx: Context, config: Record<string, unknown> = {}) =>
  create(ctx, { id: 'llm-openai-codex-account', name: 'cordis:llm-openai-codex-account', config })

const names = (ctx: Context): string[] => ctx.llm.listProviders().map(provider => `${provider.id}=${provider.name}`)

describe('the codex subscription row in a composition', () => {
  it('takes the openai-codex route addressed at the row', async () => {
    const ctx = await runtime()
    await adapter(ctx)
    await subscription(ctx)
    expect(names(ctx)).toEqual(['openai-codex=ChatGPT Codex Subscription'])
    expect(ctx.llm.listConfigurableProviders().find(entry => entry.provider === 'openai-codex')).toMatchObject({
      settingsNs: 'llm-openai-codex-account', settingsPath: [],
    })
  })

  it('replaces the key-based openai-codex route placed before it and yields it back when withdrawn', async () => {
    const ctx = await runtime()
    await adapter(ctx, { 'openai-codex': { displayName: 'Codex' } })
    expect(names(ctx)).toEqual(['openai-codex=Codex'])
    await subscription(ctx)
    expect(names(ctx)).toEqual(['openai-codex=ChatGPT Codex Subscription'])
    ctx.loader.remove('llm-openai-codex-account')
    await ctx.loader.await()
    expect(names(ctx)).toEqual(['openai-codex=Codex'])
  })

  it('withdraws the route when the row is disposed', async () => {
    const ctx = await runtime()
    await adapter(ctx)
    await subscription(ctx)
    ctx.loader.remove('llm-openai-codex-account')
    await ctx.loader.await()
    expect(ctx.llm.listProviders()).toEqual([])
  })

  it('fails alone when stored models name an id the installed catalog does not describe', async () => {
    const ctx = await runtime()
    await ctx.plugin(LlmPiAi)
    await expect(ctx.plugin(Subscription, { models: ['no-such-model'] })).rejects.toThrow('no-such-model')
    expect(ctx.llm.listProviders()).toEqual([])
  })

  it('generates no settings page of its own', async () => {
    await omitsGeneratedPage(async (ctx) => {
      // The seam alone: mounting the adapter row would add its own
      // suppression to the fake service's call count.
      ctx.provide('piAiProviders', {
        register: () => ({ replace: () => {} }),
      } as never)
      return ctx.plugin(Subscription)
    })
  })
})
