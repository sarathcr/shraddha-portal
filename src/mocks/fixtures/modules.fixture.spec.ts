import { describe, expect, it } from 'vitest'
import { buildModuleTree } from '@/modules/modules/utils/moduleTreeHelpers'
import { mockModuleMutationResponse, mockModulesResponse } from './modules.fixture'

describe('modules fixture', () => {
  const tree = buildModuleTree(mockModulesResponse.data)

  it('is a successful flat envelope', () => {
    expect(mockModulesResponse.succeeded).toBe(true)
    expect(mockModulesResponse.data.every((m) => !('subModules' in m))).toBe(true)
  })

  it('matches the backend catalog and attaches children to their parents', () => {
    const roots = tree.filter((module) => module.parentModuleId == null)
    expect(roots.map(({ id, module }) => [id, module])).toEqual([
      ['1', 'Dashboard'],
      ['3', 'Events'],
      ['10', 'Feedbacks'],
      ['4', 'Committee'],
      ['12', 'Requests'],
      ['5', 'Approvals'],
      ['6', 'Finance'],
      ['1002', 'Settings'],
    ])

    const subModules = (name: string) =>
      tree
        .find((module) => module.module === name)!
        .subModules.map(({ id, module }) => [id, module])
    expect(subModules('Finance')).toEqual([
      ['13', 'Fund Groups'],
      ['14', 'Fund Collection'],
    ])
    expect(subModules('Settings')).toEqual([
      ['2', 'Roles and Access'],
      ['15', 'Event Types'],
      ['16', 'Request Types'],
      ['17', 'General'],
    ])
  })

  it('echoes an object payload and falls back to an empty object', () => {
    expect(mockModuleMutationResponse({ module: 'X' }, 'ok').data).toEqual({ module: 'X' })
    expect(mockModuleMutationResponse(undefined, 'ok').data).toEqual({})
  })
})
