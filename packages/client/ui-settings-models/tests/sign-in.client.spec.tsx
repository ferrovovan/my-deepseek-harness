// @vitest-environment jsdom
/** Sign-in dialog: the frames the Host pushes drive what the card shows, answers reach the stream, and the settlement closes the loop. */
import type {
  AuthorizationAnswer, AuthorizationFlowView, AuthorizationFrame,
} from '@deepseek-ai/dsh-api-settings-controller/types'
import type { RemoteStreamHandle } from '@deepseek-ai/dsh-typert-protocol'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { ProviderSignInDialog } from '../src/client/ProviderSignInDialog.tsx'
import type { ModelsOperations } from '../src/client/operations.ts'
import type { en } from '../src/client/locales.ts'

afterEach(cleanup)

const t = (key: keyof typeof en): string => key

const flow: AuthorizationFlowView = {
  scope: 'llm-pi-ai', id: 'kimi-coding', label: 'Kimi For Coding',
  methods: [{ id: 'oauth', label: 'Sign in with browser' }], inFlight: false,
}

/** An open stream the test pushes frames into, recording every uplink item. */
function pushable(): {
  readonly handle: RemoteStreamHandle<AuthorizationFrame, AuthorizationAnswer>
  readonly sent: AuthorizationAnswer[]
  push(frame: AuthorizationFrame): void
  end(): void
  fail(error: Error): void
  disposed(): boolean
} {
  const queue: AuthorizationFrame[] = []
  let wake: (() => void) | undefined
  let done = false
  let failure: Error | undefined
  let disposed = false
  const sent: AuthorizationAnswer[] = []
  const source: AsyncIterable<AuthorizationFrame> = {
    async *[Symbol.asyncIterator]() {
      for (;;) {
        while (queue.length === 0 && !done && failure === undefined) {
          await new Promise<void>(resolve => { wake = resolve })
        }
        while (queue.length > 0) yield queue.shift()!
        if (failure !== undefined) throw failure
        if (done) return
      }
    },
  }
  const settle = (): void => { wake?.() }
  return {
    sent,
    handle: {
      [Symbol.asyncIterator]: () => source[Symbol.asyncIterator](),
      send: item => { sent.push(item) },
      end: () => { done = true; settle() },
      dispose: () => { disposed = true; done = true; settle() },
    },
    push: (frame) => { queue.push(frame); settle() },
    end: () => { done = true; settle() },
    fail: (error) => { failure = error; settle() },
    disposed: () => disposed,
  }
}

function mount(stream: ReturnType<typeof pushable>, onClose = vi.fn()) {
  const operations: ModelsOperations = {
    openSignIn: vi.fn(() => stream.handle),
    listAuthorization: vi.fn(() => Promise.resolve([])),
    storeCredential: vi.fn(),
    removeCredential: vi.fn(),
    writeSettings: vi.fn(),
    discoverModels: vi.fn(),
  }
  render(<ProviderSignInDialog flow={flow} displayName="Kimi For Coding" operations={operations} t={t} onClose={onClose} />)
  return { operations, onClose }
}

describe('ProviderSignInDialog', () => {
  it('opens the stream on the flow address and shows pushed notices with their link and code', async () => {
    const stream = pushable()
    const { operations } = mount(stream)
    expect(operations.openSignIn).toHaveBeenCalledWith('llm-pi-ai', 'kimi-coding', 'oauth')
    stream.push({ kind: 'notice', message: 'Enter this code', url: 'https://auth.example/x', code: 'ABCD-1234' })
    expect(await screen.findByText('Enter this code')).toBeDefined()
    expect(screen.getByRole('link', { name: 'signInOpenLink' }).getAttribute('href')).toBe('https://auth.example/x')
    expect(screen.getByText('signInCode')).toBeDefined()
  })

  it('answers a text prompt through the stream and sends a decline without a value', async () => {
    const stream = pushable()
    mount(stream)
    stream.push({ kind: 'prompt', promptId: 'p1', prompt: { kind: 'text', message: 'Your device name' } })
    const field = await screen.findByLabelText('Your device name')
    fireEvent.change(field, { target: { value: 'laptop' } })
    fireEvent.submit(field.closest('form')!)
    expect(stream.sent).toEqual([{ kind: 'answer', promptId: 'p1', value: 'laptop' }])
    stream.push({ kind: 'prompt', promptId: 'p2', prompt: { kind: 'select', message: 'Pick an account', options: [{ id: 'a', label: 'Ann' }, { id: 'b', label: 'Ben' }] } })
    const picker = await screen.findByLabelText('Pick an account')
    // The decline sits in the prompt's own form; the dialog footer keeps its
    // separate Cancel that withdraws the whole attempt.
    fireEvent.click(within(picker.closest('form')!).getByRole('button', { name: 'cancel' }))
    expect(stream.sent).toEqual([
      { kind: 'answer', promptId: 'p1', value: 'laptop' },
      { kind: 'decline', promptId: 'p2' },
    ])
    expect(picker).toBeDefined()
  })

  it('clears a prompt the Host withdraws', async () => {
    const stream = pushable()
    mount(stream)
    stream.push({ kind: 'prompt', promptId: 'p1', prompt: { kind: 'secret', message: 'One-time code' } })
    await screen.findByLabelText('One-time code')
    stream.push({ kind: 'prompt-withdrawn', promptId: 'p1' })
    await waitFor(() => { expect(screen.queryByLabelText('One-time code')).toBeNull() })
  })

  it('reports the authorized settlement and closes as signed in', async () => {
    const stream = pushable()
    const { onClose } = mount(stream)
    stream.push({ kind: 'settled', status: 'authorized' })
    fireEvent.click(await screen.findByRole('button', { name: 'close' }))
    expect(onClose).toHaveBeenCalledWith(true)
  })

  it('reports a cancelled or failed attempt and retries with a fresh stream', async () => {
    const stream = pushable()
    const { operations } = mount(stream)
    stream.push({ kind: 'failed', message: 'provider said no' })
    fireEvent.click(await screen.findByRole('button', { name: 'retry' }))
    expect(await screen.findByText('provider said no')).toBeDefined()
    expect(screen.queryByRole('button', { name: 'retry' })).toBeNull()
    expect(stream.disposed()).toBe(true)
    expect(operations.openSignIn).toHaveBeenCalledTimes(2)
  })

  it('disposes the stream when the dialog closes mid-attempt', async () => {
    const stream = pushable()
    const { onClose } = mount(stream)
    await screen.findByRole('button', { name: 'cancel' })
    fireEvent.click(screen.getByRole('button', { name: 'cancel' }))
    expect(onClose).toHaveBeenCalledWith(false)
    expect(stream.disposed()).toBe(true)
  })
})
