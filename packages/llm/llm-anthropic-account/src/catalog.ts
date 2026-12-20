/**
 * The subscription's model catalog, derived at load from the pi-ai
 * anthropic catalog so a pi-ai bump carries new models without editing
 * this package. A configured selection names only model ids; each entry
 * defaults its unset fields from the installed model of the same id. An empty
 * selection serves the whole installed catalog unchanged.
 *
 * @module dsh-llm-anthropic-account/catalog
 */
import { ANTHROPIC_MODELS } from '@earendil-works/pi-ai/providers/anthropic.models'
import type { PiAiModelProfile } from '@deepseek-ai/dsh-llm-pi-ai'

/**
 * Ids of the installed anthropic catalog, in catalog order.
 * @returns one id per chat model the installed pi-ai package describes.
 */
export function installedModelIds(): readonly string[] {
  return Object.values(ANTHROPIC_MODELS).map(model => model.id)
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
      throw new Error(`llm-anthropic-account: model "${id}" is not in the installed anthropic catalog; served models: ${[...installed].join(', ')}`)
    }
  }
  const ids = selection.length === 0 ? [...installed] : selection
  return ids.map(id => ({ id }))
}
