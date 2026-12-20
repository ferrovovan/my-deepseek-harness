/**
 * The subscription's model catalog, derived at load from the pi-ai
 * openai-codex catalog so a pi-ai bump carries new models without editing
 * this package. A configured selection names only model ids; each entry
 * defaults its unset fields from the installed model of the same id. An empty
 * selection serves the whole installed catalog unchanged.
 *
 * @module dsh-llm-openai-codex-account/catalog
 */
import { OPENAI_CODEX_MODELS } from '@earendil-works/pi-ai/providers/openai-codex.models'
import type { PiAiModelProfile } from '@deepseek-ai/dsh-llm-pi-ai'

/**
 * Ids of the installed openai-codex catalog, in catalog order.
 * @returns one id per chat model the installed pi-ai package describes.
 */
export function installedModelIds(): readonly string[] {
  return Object.values(OPENAI_CODEX_MODELS).map(model => model.id)
}

/**
 * The subscription route's model profiles.
 * @param selection - model ids to serve, or empty for the whole installed catalog.
 * @returns one id-only profile per served model, in catalog order.
 * @throws when the selection names an id the installed catalog does not
 *   describe: an unbacked entry would carry no capacities at all.
 */
export function subscriptionModels(selection: readonly string[]): PiAiModelProfile[] {
  const installed = new Set(installedModelIds())
  for (const id of selection) {
    if (!installed.has(id)) {
      throw new Error(`llm-openai-codex-account: model "${id}" is not in the installed openai-codex catalog; served models: ${[...installed].join(', ')}`)
    }
  }
  const ids = selection.length === 0 ? [...installed] : selection
  return ids.map(id => ({ id }))
}
