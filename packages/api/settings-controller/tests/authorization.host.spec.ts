import { describe, expect, it } from 'vitest'
import { Context } from '@deepseek-ai/cordis'
import { credentialKey } from '@deepseek-ai/dsh-credentials'
import AuthorizationService, { type AuthorizationFlow } from '@deepseek-ai/dsh-authorization'
import { remoteErrorOf, remoteMethods, type PeerId, type RemoteInvocation } from '@deepseek-ai/dsh-typert-protocol'
import AuthorizationController from '../src/authorization.ts'
import type { AuthorizationAnswer, AuthorizationFrame } from '../src/types.ts'
import { MemoryCredentials } from '../../../credentials/authorization/tests/memory.ts'

const KEY = credentialKey('llm-pi-ai', 'openai-codex')

/** A flow that notifies, asks one question, and commits a grant when answered. */
function flow(ctx: Context, overrides: Partial<AuthorizationFlow> = {}): AuthorizationFlow {
  return {
    key: KEY,
    label: 'ChatGPT (Codex)',
    methods: [{ id: 'oauth', label: 'Sign in with ChatGPT' }, { id: 'device', label: 'Device code' }],
    async run(session) {
      session.notify({ message: 'Open the sign-in page', url: 'https://example.test/auth' })
      const answer = await session.prompt({ kind: 'text', message: 'Paste the code' })
      expect(answer).toBe('abc')
      await ctx.credentials.modifyRecord(KEY, () => Promise.resolve({ kind: 'grant', payload: { token: 'granted' } }))
    },
    ...overrides,
  }
}

/** A controller with the seam, one registered flow, and the record store behind it. */
async function harness(overrides: Partial<AuthorizationFlow> = {}): Promise<{ ctx: Context; controller: AuthorizationController; dispose(): void }> {
  const ctx = new Context()
  await ctx.plugin(MemoryCredentials)
  await ctx.plugin(AuthorizationService)
  await ctx.plugin(AuthorizationController)
  const dispose = ctx.authorization.registerFlow(flow(ctx, overrides))
  return { ctx, controller: ctx.authorizationController, dispose }
}

/** A running attempt: the downlink iterator plus the uplink answers ride. */
interface Attempt {
  next(): Promise<IteratorResult<AuthorizationFrame>>
  answers(answer: AuthorizationAnswer): void
}

/** Open one attempt through a stand-in Remote invocation with a manual uplink. */
function run(ctx: Context, scope: string, id: string, method?: string, signal = new AbortController().signal): Attempt {
  const queue: AuthorizationAnswer[] = []
  let wake: ((answer: AuthorizationAnswer) => void) | undefined
  const uplink: AsyncIterable<AuthorizationAnswer> = {
    async *[Symbol.asyncIterator]() {
      while (true) {
        const answer = queue.shift() ?? await new Promise<AuthorizationAnswer>(resolve => { wake = resolve })
        yield answer
      }
    },
  }
  const invocation: RemoteInvocation = {
    request: { namespace: 'authorization', method: 'run', args: {} },
    service: 'authorizationController',
    signal,
    peer: { id: 'test-peer' as PeerId, ctx, principal: { kind: 'owner' }, interactions: 'answer', signal, dispose: async () => {} },
    uplink: <In,>() => uplink as AsyncIterable<In>,
  }
  const stream = ctx.extend({ invocation }).authorizationController.run(scope, id, method, signal)
  const frames = stream[Symbol.asyncIterator]()
  return {
    next: () => frames.next(),
    answers: (answer) => { queue.push(answer); wake?.(answer); wake = undefined },
  }
}

/** Drain the downlink through the terminal frame. */
async function settle(attempt: Attempt): Promise<AuthorizationFrame[]> {
  const frames: AuthorizationFrame[] = []
  while (true) {
    const { value, done } = await attempt.next()
    if (done) return frames
    frames.push(value)
    if (value.kind === 'settled' || value.kind === 'failed') return frames
  }
}

/** Open an attempt and take the refusal, which the call raises before streaming starts. */
async function refusal(open: () => Attempt): Promise<unknown> {
  try {
    await open().next()
    return undefined
  } catch (error: unknown) {
    return error
  }
}

describe('the authorization Remote namespace a configuration page calls', () => {
  it('publishes the authorization namespace from its own service key', async () => {
    const { controller, dispose } = await harness()
    const binding = controller.typertRemote
    expect(binding.serviceKey).toBe('authorizationController')
    expect(binding.namespace).toBe('authorization')
    expect(remoteMethods(controller)).toEqual([
      { method: 'list', invocation: { kind: 'direct' } },
      { method: 'run', mode: 'stream', invocation: { kind: 'direct' } },
      { method: 'cancel', invocation: { kind: 'direct' } },
    ])
    dispose()
  })

  it('projects each registered flow onto its scope, id, label, methods and in-flight state', async () => {
    const { controller, dispose } = await harness()
    expect(controller.list()).toEqual([{
      scope: 'llm-pi-ai',
      id: 'openai-codex',
      label: 'ChatGPT (Codex)',
      methods: [{ id: 'oauth', label: 'Sign in with ChatGPT' }, { id: 'device', label: 'Device code' }],
      inFlight: false,
    }])
    dispose()
  })

  it('streams the notice, the prompt, the answer round trip, and the authorized settlement', async () => {
    const { ctx, controller, dispose } = await harness()
    const attempt = run(ctx, 'llm-pi-ai', 'openai-codex')
    const notice = (await attempt.next()).value
    expect(notice).toEqual({ kind: 'notice', message: 'Open the sign-in page', url: 'https://example.test/auth' })
    const prompt = (await attempt.next()).value
    expect(prompt).toEqual({
      kind: 'prompt',
      promptId: expect.any(String),
      prompt: { kind: 'text', message: 'Paste the code' },
    })
    if (prompt.kind !== 'prompt') throw new Error('expected a prompt frame')
    attempt.answers({ kind: 'answer', promptId: prompt.promptId, value: 'abc' })
    // The notice and prompt frames were already taken above; only the
    // settlement remains on the downlink.
    expect(await settle(attempt)).toEqual([{ kind: 'settled', status: 'authorized' }])
    dispose()
  })

  it('settles as cancelled when the human declines the prompt', async () => {
    const { ctx, controller, dispose } = await harness()
    const attempt = run(ctx, 'llm-pi-ai', 'openai-codex')
    await attempt.next()
    const prompt = (await attempt.next()).value
    if (prompt.kind !== 'prompt') throw new Error('expected a prompt frame')
    attempt.answers({ kind: 'decline', promptId: prompt.promptId })
    const frames = await settle(attempt)
    expect(frames[frames.length - 1]).toEqual({ kind: 'settled', status: 'cancelled' })
    dispose()
  })

  it('withdraws the attempt when its stream signal aborts and frees the key', async () => {
    const { ctx, controller, dispose } = await harness({
      async run(session) { await session.prompt({ kind: 'text', message: 'Wait' }) },
    })
    const abort = new AbortController()
    const attempt = run(ctx, 'llm-pi-ai', 'openai-codex', undefined, abort.signal)
    await attempt.next()
    abort.abort()
    const frames = await settle(attempt)
    expect(frames[frames.length - 1]).toEqual({ kind: 'settled', status: 'cancelled' })
    expect(ctx.authorization.describe(KEY)?.inFlight).toBe(false)
    dispose()
  })

  it('refuses a second attempt while one runs, an unknown flow, an unknown method, and a malformed key', async () => {
    const { ctx, controller, dispose } = await harness({
      async run(session) { await session.prompt({ kind: 'text', message: 'Wait' }) },
    })
    const first = run(ctx, 'llm-pi-ai', 'openai-codex')
    await first.next()
    expect(remoteErrorOf(await refusal(() => run(ctx, 'llm-pi-ai', 'openai-codex')))?.code).toBe('authorization/unavailable')
    expect(remoteErrorOf(await refusal(() => run(ctx, 'llm-pi-ai', 'nope')))?.code).toBe('authorization/unavailable')
    expect(remoteErrorOf(await refusal(() => run(ctx, 'llm-pi-ai', 'openai-codex', 'missing-method')))?.code).toBe('authorization/unavailable')
    expect(remoteErrorOf(await refusal(() => run(ctx, 'LLM Pi AI', 'openai-codex')))?.code).toBe('gateway/bad-request')
    dispose()
  })

  it('reports a failed attempt when the flow itself throws', async () => {
    const { ctx, controller, dispose } = await harness({
      async run() { throw new Error('provider unreachable') },
    })
    const frames = await settle(run(ctx, 'llm-pi-ai', 'openai-codex'))
    expect(frames[frames.length - 1]).toEqual({ kind: 'failed', message: 'provider unreachable' })
    dispose()
  })

  it('withdraws a running attempt through cancel and succeeds on an idle key', async () => {
    const { ctx, controller, dispose } = await harness({
      async run(session) { await session.prompt({ kind: 'text', message: 'Wait' }) },
    })
    const attempt = run(ctx, 'llm-pi-ai', 'openai-codex')
    await attempt.next()
    controller.cancel('llm-pi-ai', 'openai-codex')
    const frames = await settle(attempt)
    expect(frames[frames.length - 1]).toEqual({ kind: 'settled', status: 'cancelled' })
    controller.cancel('llm-pi-ai', 'openai-codex')
    expect(ctx.authorization.describe(KEY)?.inFlight).toBe(false)
    dispose()
  })
})
