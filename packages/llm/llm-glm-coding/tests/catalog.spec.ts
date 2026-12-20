/** The served models are the installed Z.AI chat catalog, selected by id. */
import { describe, expect, it } from 'vitest'
import { codingPlanModels, installedModelIds } from '../src/catalog.ts'

describe('codingPlanModels', () => {
  it('serves the whole installed catalog when nothing is selected', () => {
    const ids = installedModelIds()
    expect(ids).toContain('glm-5.2')
    expect(codingPlanModels([])).toEqual(ids.map(id => ({ id })))
  })

  it('serves the selection in the configured order as id-only profiles', () => {
    expect(codingPlanModels(['glm-4.7', 'glm-5.2'])).toEqual([{ id: 'glm-4.7' }, { id: 'glm-5.2' }])
  })

  it('refuses a selection naming an id the installed catalog does not describe', () => {
    expect(() => codingPlanModels(['glm-999'])).toThrow('glm-999')
    expect(() => codingPlanModels(['glm-999'])).toThrow('glm-5.2')
  })
})
