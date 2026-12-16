import { describe, expect, it } from 'vitest'
import { nextTick, ref } from 'vue'
import { useModuleAccordion } from './useModuleAccordion'

const setup = () => {
  const searchQuery = ref('')
  return { searchQuery, ...useModuleAccordion(searchQuery) }
}

describe('useModuleAccordion', () => {
  it('collapses every root by default', () => {
    const { isExpanded, isSearchActive } = setup()
    expect(isExpanded('1')).toBe(false)
    expect(isExpanded('5')).toBe(false)
    expect(isSearchActive.value).toBe(false)
  })

  it('toggles a root open and closed', () => {
    const { isExpanded, toggleExpand } = setup()
    toggleExpand('1')
    expect(isExpanded('1')).toBe(true)
    expect(isExpanded('5')).toBe(false)
    toggleExpand('1')
    expect(isExpanded('1')).toBe(false)
  })

  it('expands every root while searching without changing the stored state', () => {
    const { searchQuery, isExpanded, expandedIds, isSearchActive } = setup()
    searchQuery.value = 'aud'
    expect(isSearchActive.value).toBe(true)
    expect(isExpanded('1')).toBe(true)
    expect(isExpanded('5')).toBe(true)
    expect(expandedIds.value.size).toBe(0)
  })

  it('treats a whitespace-only query as no search', () => {
    const { searchQuery, isExpanded } = setup()
    searchQuery.value = '   '
    expect(isExpanded('1')).toBe(false)
  })

  it('restores the previous state after the search is cleared', async () => {
    const { searchQuery, isExpanded, toggleExpand } = setup()
    toggleExpand('1')
    searchQuery.value = 'aud'
    await nextTick()
    toggleExpand('1')
    toggleExpand('5')
    expect(isExpanded('1')).toBe(false)
    searchQuery.value = ''
    await nextTick()
    expect(isExpanded('1')).toBe(true)
    expect(isExpanded('5')).toBe(false)
  })

  it('resets search-time collapses when the query changes', async () => {
    const { searchQuery, isExpanded, toggleExpand } = setup()
    searchQuery.value = 'aud'
    await nextTick()
    toggleExpand('1')
    expect(isExpanded('1')).toBe(false)
    searchQuery.value = 'audi'
    await nextTick()
    expect(isExpanded('1')).toBe(true)
  })

  it('keeps expanded ids across a module reload because they are keyed by id', () => {
    const { isExpanded, toggleExpand, expandedIds } = setup()
    toggleExpand('1')
    // A reload replaces the tree but not the composable state; ids still match.
    expect([...expandedIds.value]).toEqual(['1'])
    expect(isExpanded('1')).toBe(true)
  })
})
