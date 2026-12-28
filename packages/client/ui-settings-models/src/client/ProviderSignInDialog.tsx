/**
 * Sign-in dialog for one keyless subscription provider: it opens the Host
 * authorization stream, shows the notices it pushes, answers the prompts it
 * asks, and reports the settlement. Closing the dialog disposes the stream;
 * the Host cancels the attempt with it.
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import type {
  AuthorizationAnswer, AuthorizationFlowView, AuthorizationFrame, AuthorizationPromptWire,
} from '@deepseek-ai/dsh-api-settings-controller/types'
import type { RemoteStreamHandle } from '@deepseek-ai/dsh-typert-protocol'
import { Button, IconCloseOutlineRegular, Modal } from '@deepseek-ai/dsh-client-ui-primitives/client'
import type { ModelsOperations } from './operations.ts'
import type { en } from './locales.ts'
import styles from './ModelsSection.module.css'
import css from './ProviderSignInDialog.module.css'

/** One notice line the Host pushed. */
interface NoticeLine {
  readonly message: string
  readonly url?: string
  readonly code?: string
}

/** Props of {@link ProviderSignInDialog}. */
export interface ProviderSignInDialogProps {
  /** The flow the dialog signs in through. */
  flow: AuthorizationFlowView
  /** Display name shown in the title. */
  displayName: string
  /** The Host operations the dialog opens its stream through. */
  operations: ModelsOperations
  /** Section copy. */
  t: (key: keyof typeof en) => string
  /** Close the dialog; `signedIn` reports an authorized settlement. */
  onClose: (signedIn: boolean) => void
}

/**
 * Run one sign-in attempt: start the stream, fold its frames into rendered
 * state, and answer prompts through the same handle.
 * @param props - flow, operations, and copy.
 * @returns the dialog content inside a modal.
 */
export function ProviderSignInDialog(props: ProviderSignInDialogProps): ReactNode {
  const { flow, displayName, operations, t, onClose } = props
  const [notices, setNotices] = useState<readonly NoticeLine[]>([])
  const [prompt, setPrompt] = useState<{ readonly promptId: string; readonly prompt: AuthorizationPromptWire } | undefined>()
  const [outcome, setOutcome] = useState<'running' | 'authorized' | 'cancelled' | 'failed'>('running')
  const [failure, setFailure] = useState<string | undefined>()
  const [attempt, setAttempt] = useState(0)
  const handle = useRef<RemoteStreamHandle<AuthorizationFrame, AuthorizationAnswer> | undefined>(undefined)
  const settledRef = useRef(false)

  useEffect(() => {
    // A genuinely new external event per attempt: the authorization frame
    // downlink. The stream lives only while the dialog is open.
    settledRef.current = false
    const stream = operations.openSignIn(flow.scope, flow.id, flow.methods[0]?.id)
    handle.current = stream
    let stopped = false
    void (async () => {
      try {
        for await (const frame of stream) {
          if (stopped) break
          if (frame.kind === 'notice') {
            setNotices(current => [...current, { message: frame.message, ...frame.url === undefined ? {} : { url: frame.url }, ...frame.code === undefined ? {} : { code: frame.code } }])
          } else if (frame.kind === 'prompt') {
            setPrompt({ promptId: frame.promptId, prompt: frame.prompt })
          } else if (frame.kind === 'prompt-withdrawn') {
            setPrompt(current => current?.promptId === frame.promptId ? undefined : current)
          } else if (frame.kind === 'settled') {
            settledRef.current = true
            setPrompt(undefined)
            setOutcome(frame.status === 'authorized' ? 'authorized' : 'cancelled')
          } else {
            settledRef.current = true
            setPrompt(undefined)
            setFailure(frame.message)
            setOutcome('failed')
          }
        }
      } catch {
        // The stream itself broke (transport loss): retry restarts the attempt.
        if (stopped) return
        settledRef.current = true
        setFailure(undefined)
        setOutcome('failed')
      }
    })()
    return () => {
      stopped = true
      stream.dispose()
      handle.current = undefined
    }
  }, [operations, flow.scope, flow.id, attempt])

  const dismiss = useCallback((): void => {
    // Closing mid-attempt withdraws it here, not only on unmount, so the Host
    // stops waiting on the human as soon as the dialog is dismissed.
    if (outcome === 'running') handle.current?.dispose()
    onClose(settledRef.current && outcome === 'authorized')
  }, [onClose, outcome])

  const retry = useCallback((): void => {
    // The previous failure stays on screen: the human retries knowing what stopped the first attempt.
    setNotices([])
    setPrompt(undefined)
    setOutcome('running')
    setAttempt(current => current + 1)
  }, [])

  const answer = useCallback((promptId: string, value: string): void => {
    handle.current?.send({ kind: 'answer', promptId, value })
    setPrompt(undefined)
  }, [])
  const decline = useCallback((promptId: string): void => {
    handle.current?.send({ kind: 'decline', promptId })
    setPrompt(undefined)
  }, [])

  const submitPrompt = useCallback((event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault()
    if (prompt === undefined) return
    const field = new FormData(event.currentTarget).get('value')
    answer(prompt.promptId, typeof field === 'string' ? field : '')
  }, [answer, prompt])

  const title = t('signInTitle').replace('{provider}', () => displayName)
  const signedIn = outcome === 'authorized'
  return <Modal open headless title={title} onClose={dismiss} className={css['dialog'] as string}>
    <div className={css['content']}>
      <div className={css['header']}>
        <h2 className={css['title']}>{title}</h2>
        <button type="button" className={css['close']} aria-label={t('close')} onClick={dismiss}>
          <IconCloseOutlineRegular size={14} />
        </button>
      </div>
      {signedIn && <p className={css['notice']} data-signed-in>{t('signInSuccess')}</p>}
      {notices.map((notice, index) => (
        <div key={index} className={css['notice']}>
          <span>{notice.message}</span>
          {notice.url === undefined ? null : <a className={css['link']} href={notice.url} target="_blank" rel="noreferrer">{t('signInOpenLink')}</a>}
          {notice.code === undefined ? null : <span className={css['code']}>{t('signInCode').replace('{code}', () => notice.code ?? '')}</span>}
        </div>
      ))}
      {prompt === undefined || outcome !== 'running' ? null : (
        <PromptForm prompt={prompt} t={t} onSubmit={submitPrompt} onDecline={() => { decline(prompt.promptId) }} />
      )}
      {failure !== undefined && <p className={css['error']} role="alert">{failure}</p>}
      {outcome === 'failed' && failure === undefined && <p className={css['error']} role="alert">{t('loadFailed')}</p>}
      {outcome === 'cancelled' && <p className={css['notice']}>{t('signInCancelled')}</p>}
    </div>
    <div className={css['actions']}>
      {outcome === 'running'
        ? <Button variant="outline" className={css['secondaryButton']} onClick={dismiss}>{t('cancel')}</Button>
        : <Button variant="outline" className={css['secondaryButton']} onClick={dismiss}>{t('close')}</Button>}
      {outcome === 'running' || signedIn ? null
        : <Button variant="primary" className={css['primaryButton']} onClick={retry}>{t('retry')}</Button>}
      {signedIn
        ? <Button variant="primary" className={css['primaryButton']} onClick={dismiss}>{t('close')}</Button>
        : null}
    </div>
  </Modal>
}

/** One prompt as its own form: text/secret submit a value, select sends the chosen id. */
function PromptForm({ prompt, t, onSubmit, onDecline }: {
  readonly prompt: { readonly promptId: string; readonly prompt: AuthorizationPromptWire }
  readonly t: (key: keyof typeof en) => string
  readonly onSubmit: (event: FormEvent<HTMLFormElement>) => void
  readonly onDecline: () => void
}) {
  return <form className={css['prompt']} onSubmit={onSubmit}>
    <p className={css['promptMessage']}>{prompt.prompt.message}</p>
    {prompt.prompt.kind === 'select'
      ? <select className={`${styles['input']} ${styles['selectInput']}`} name="value" aria-label={prompt.prompt.message} defaultValue={prompt.prompt.options[0]?.id}>
        {prompt.prompt.options.map(option => <option key={option.id} value={option.id}>{option.label}</option>)}
      </select>
      : <input
        className={css['input']}
        name="value"
        type={prompt.prompt.kind === 'secret' ? 'password' : 'text'}
        aria-label={prompt.prompt.message}
        placeholder={prompt.prompt.placeholder ?? ''}
        autoFocus
      />}
    <div className={css['promptActions']}>
      <Button type="button" variant="ghost" onClick={onDecline}>{t('cancel')}</Button>
      <Button type="submit" variant="primary">{t('signInSubmit')}</Button>
    </div>
  </form>
}
