/**
 * Host owner of the `authorization` Remote namespace: the registered
 * credential-obtaining flows of `ctx.authorization` as a browser configuration
 * page lists and runs them.
 *
 * @module @deepseek-ai/dsh-api-settings-controller/src/authorization.ts
 */

import { Context } from '@deepseek-ai/cordis'
import { credentialKey } from '@deepseek-ai/dsh-credentials'
import type { CredentialKey } from '@deepseek-ai/dsh-credentials/types'
import {
  AuthorizationDeclinedError,
  type AuthorizationEntry,
  type AuthorizationPrompt,
} from '@deepseek-ai/dsh-authorization'
import { Remote, RemoteError, RemoteStream, TypertRemoteService } from '@deepseek-ai/dsh-typert-protocol'
import { z } from 'zod'
import type { AuthorizationAnswer, AuthorizationFrame, AuthorizationFlowView, AuthorizationPromptWire } from './types.ts'

const KEY_SEGMENT = /^[a-z][a-z0-9-]*$/
const runRequestSchema = z.object({
  scope: z.string().regex(KEY_SEGMENT),
  id: z.string().regex(KEY_SEGMENT),
  method: z.string().min(1).optional(),
})
const cancelRequestSchema = z.object({
  scope: z.string().regex(KEY_SEGMENT),
  id: z.string().regex(KEY_SEGMENT),
})

/** Parse the domain constraints that are more specific than generated TypeScript codecs. */
function parseRequest<T>(method: string, schema: z.ZodType<T>, value: unknown): T {
  const parsed = schema.safeParse(value)
  if (!parsed.success) {
    throw new RemoteError('gateway/bad-request', `invalid payload for ${method}`, { issues: parsed.error.issues })
  }
  return parsed.data
}

/** Split one registered flow onto the scope and id a caller addresses it by. */
function flowView(entry: AuthorizationEntry): AuthorizationFlowView {
  const slash = entry.key.indexOf('/')
  return {
    scope: entry.key.slice(0, slash),
    id: entry.key.slice(slash + 1),
    label: entry.label,
    methods: entry.methods,
    inFlight: entry.inFlight,
  }
}

/** Copy the prompt fields the wire carries; the withdraw `signal` never serializes. */
function wirePrompt(prompt: AuthorizationPrompt): AuthorizationPromptWire {
  switch (prompt.kind) {
    case 'text':
    case 'secret':
      return {
        kind: prompt.kind,
        message: prompt.message,
        ...prompt.placeholder === undefined ? {} : { placeholder: prompt.placeholder },
      }
    case 'select':
      return { kind: 'select', message: prompt.message, options: prompt.options }
  }
}

declare module '@deepseek-ai/cordis' {
  interface Context {
    /** Host owner of the `authorization` Remote namespace. */
    authorizationController: AuthorizationController
  }
}

/**
 * Host service backing the generated `ctx.remote.authorization` namespace. It
 * carries the wire obligations the seam itself does not: the flow-view
 * projection, the key-grammar guard, the refusal mapping, and the frame
 * translation that turns one `begin()` attempt into a downlink of notices,
 * prompts and settlements with the human's answers riding the uplink.
 */
export class AuthorizationController extends TypertRemoteService {
  static inject = ['authorization']

  /**
   * Mount the authorization namespace beside the settings, credentials and
   * models namespaces of the same configuration surface.
   * @param ctx - Host context where the authorization seam is mounted.
   */
  constructor(ctx: Context) {
    super(ctx, 'authorizationController', { namespace: 'authorization' })
  }

  /**
   * Every registered flow, for a configuration page to match against its rows.
   * @returns one view per flow, in registration order.
   */
  @Remote
  list(): AuthorizationFlowView[] {
    return this.seam().list().map(flowView)
  }

  /**
   * Run one sign-in attempt for one flow, streaming its frames on the downlink
   * and reading the human's answers on the uplink of the same stream.
   * @param scope - flow key scope, such as `llm-pi-ai`.
   * @param id - flow key id, such as a provider route id.
   * @param method - method to run; `undefined` takes the flow's first.
   * @param signal - stream cancellation; aborting withdraws the attempt.
   * @returns notice, prompt, prompt-withdrawn and terminal frames until the attempt settles.
   * @throws RemoteError `gateway/bad-request` for a key outside the grammar;
   *   `authorization/unavailable` when no flow matches the key or method, or one is already running.
   */
  @Remote({ mode: 'stream' })
  run(scope: string, id: string, method: string | undefined, signal: AbortSignal): RemoteStream<AuthorizationFrame, AuthorizationAnswer> {
    const request = parseRequest('authorization.run', runRequestSchema, { scope, id, ...method === undefined ? {} : { method } })
    const invocation = this.ctx.invocation
    if (invocation === undefined) throw new Error('Authorization stream requires a Remote invocation')
    const key = credentialKey(request.scope, request.id)
    const entry = this.seam().describe(key)
    if (entry === undefined) {
      throw new RemoteError('authorization/unavailable', `no authorization flow is registered for "${key}"`, { key })
    }
    if (request.method !== undefined && !entry.methods.some(candidate => candidate.id === request.method)) {
      throw new RemoteError('authorization/unavailable', `authorization flow "${key}" offers no method "${request.method}"`, { key })
    }
    if (entry.inFlight) {
      throw new RemoteError('authorization/unavailable', `an authorization attempt for "${key}" is already running`, { key })
    }
    return this.attempt(key, request.method, invocation.uplink<AuthorizationAnswer>(), signal)
  }

  /**
   * Withdraw the attempt running for one flow; a key with no running attempt
   * is left alone, so repeated calls succeed.
   * @param scope - flow key scope.
   * @param id - flow key id.
   * @throws RemoteError `gateway/bad-request` for a key outside the grammar.
   */
  @Remote
  cancel(scope: string, id: string): void {
    const request = parseRequest('authorization.cancel', cancelRequestSchema, { scope, id })
    this.seam().cancel(credentialKey(request.scope, request.id))
  }

  /** Drive one attempt: seam callbacks feed a frame queue, uplink answers release prompts. */
  private async *attempt(
    key: CredentialKey,
    method: string | undefined,
    uplink: AsyncIterable<AuthorizationAnswer>,
    signal: AbortSignal,
  ): AsyncGenerator<AuthorizationFrame> {
    const queue: AuthorizationFrame[] = []
    const pending = new Map<string, (answer: AuthorizationAnswer) => void>()
    let wake: (() => void) | undefined
    let terminal: AuthorizationFrame | undefined
    let promptSeq = 0
    const push = (frame: AuthorizationFrame): void => {
      queue.push(frame)
      wake?.()
    }
    const outcome = this.ctx.authorization.begin({
      key,
      ...method === undefined ? {} : { method },
      signal,
      interaction: {
        notify: (notice) => {
          push({
            kind: 'notice',
            message: notice.message,
            ...notice.url === undefined ? {} : { url: notice.url },
            ...notice.code === undefined ? {} : { code: notice.code },
          })
        },
        prompt: (prompt) => new Promise<string>((resolve, reject) => {
          const promptId = `p${String(++promptSeq)}`
          const answer = (received: AuthorizationAnswer): void => {
            pending.delete(promptId)
            if (received.kind === 'answer') resolve(received.value)
            else reject(new AuthorizationDeclinedError())
          }
          pending.set(promptId, answer)
          prompt.signal?.addEventListener('abort', () => {
            if (!pending.delete(promptId)) return
            push({ kind: 'prompt-withdrawn', promptId })
            // A withdrawn question is not the human's refusal; only
            // AuthorizationDeclinedError settles the attempt as cancelled.
            reject(new Error(`authorization prompt "${promptId}" was withdrawn`))
          }, { once: true })
          push({ kind: 'prompt', promptId, prompt: wirePrompt(prompt) })
        }),
      },
    }).then(
      (settled) => {
        terminal = { kind: 'settled', status: settled.status }
        wake?.()
      },
      (error: unknown) => {
        terminal = error instanceof AuthorizationDeclinedError || signal.aborted
          ? { kind: 'settled', status: 'cancelled' }
          : { kind: 'failed', message: error instanceof Error ? error.message : String(error) }
        wake?.()
      },
    )
    const withdraw = (): void => { this.seam().cancel(key) }
    signal.addEventListener('abort', withdraw, { once: true })
    const answers = (async () => {
      try {
        for await (const answer of uplink) pending.get(answer.promptId)?.(answer)
      } catch (uplinkFailed) {
        // An uplink failure is carrier loss; the attempt ends through `signal`,
        // whose abort withdraws it. Nothing here can answer on the human's behalf.
        void uplinkFailed
      }
    })()
    try {
      while (true) {
        const frame = queue.shift()
        if (frame !== undefined) {
          yield frame
          continue
        }
        if (terminal !== undefined) break
        await new Promise<void>(resolve => { wake = resolve })
        wake = undefined
      }
      for (const frame of queue.splice(0)) yield frame
      if (terminal !== undefined) yield terminal
    } finally {
      signal.removeEventListener('abort', withdraw)
      // Unanswered prompts end as declines so begin() settles, not hangs.
      for (const settle of pending.values()) settle({ kind: 'decline', promptId: '' })
      // Half-close reads let the Gateway release the uplink once the downlink ends.
      const iterator = uplink[Symbol.asyncIterator]()
      await iterator.return?.()
      await Promise.race([answers, outcome])
    }
  }

  /** Resolve the seam; its absence is a composition gap the caller can act on. */
  private seam() {
    const authorization = this.ctx.get('authorization')
    if (authorization === undefined) {
      throw new RemoteError(
        'gateway/internal',
        'authorization service is absent: this deployment does not mount @deepseek-ai/dsh-authorization in its composition',
        {},
      )
    }
    return authorization
  }
}

export default AuthorizationController
