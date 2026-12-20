/**
 * The Coding Plan model catalog, derived at load from the pi-ai Z.AI chat
 * catalog so a pi-ai bump carries new GLM models without editing this package.
 * A configured selection names only model ids; a listed entry defaults every
 * unset field from the installed model of the same id, so capacities,
 * modalities, and reasoning levels stay the catalog's. An empty selection
 * serves the whole installed Z.AI catalog unchanged.
 *
 * @module dsh-llm-glm-coding/catalog
 */
import { ZAI_MODELS } from '@earendil-works/pi-ai/providers/zai.models'
import type { PiAiModelProfile } from '@deepseek-ai/dsh-llm-pi-ai'

/**
 * Ids of the installed Z.AI chat catalog, in catalog order.
 * @returns one id per chat model the installed pi-ai package describes.
 */
export function installedModelIds(): readonly string[] {
  return Object.values(ZAI_MODELS).map(model => model.id)
}

/**
 * The Coding Plan route's model profiles.
 * @param selection - model ids to serve, or empty for the whole installed catalog.
 * @returns one id-only profile per served model, in catalog order.
 * @throws when the selection names an id the installed catalog does not
 *   describe: an unbacked entry would carry no capacities at all.
 */
export function codingPlanModels(selection: readonly string[]): PiAiModelProfile[] {
  const installed = new Set(installedModelIds())
  for (const id of selection) {
    if (!installed.has(id)) {
      throw new Error(`llm-glm-coding: model "${id}" is not in the installed Z.AI catalog; served models: ${[...installed].join(', ')}`)
    }
  }
  const ids = selection.length === 0 ? [...installed] : selection
  return ids.map(id => ({ id }))
}
