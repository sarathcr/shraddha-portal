import { describe, expect, it } from 'vitest'
import { effectScope, nextTick, reactive } from 'vue'
import { useHasList } from './useHasList'

const setup = (initial: { filtered?: boolean } = {}) => {
  const state = reactive({ settled: false, empty: true, filtered: false, ...initial })
  const hasList = effectScope().run(() =>
    useHasList({
      isSettled: () => state.settled,
      isEmpty: () => state.empty,
      isFiltered: () => state.filtered,
    }),
  )!
  const load = async (empty: boolean) => {
    state.settled = false
    await nextTick()
    Object.assign(state, { settled: true, empty })
    await nextTick()
  }
  return { state, hasList, load }
}

describe('useHasList', () => {
  it('is off until the first load finds records', async () => {
    const { hasList, load } = setup()
    expect(hasList.value).toBe(false)
    await load(true)
    expect(hasList.value).toBe(false)
    await load(false)
    expect(hasList.value).toBe(true)
  })

  it('stays on when a filter matches nothing, until an unfiltered load is empty', async () => {
    const { state, hasList, load } = setup()
    await load(false)
    state.filtered = true
    await load(true)
    expect(hasList.value).toBe(true)
    state.filtered = false
    await nextTick()
    expect(hasList.value).toBe(true)
    await load(true)
    expect(hasList.value).toBe(false)
  })

  it('starts on when the page opens with a filter', () => {
    expect(setup({ filtered: true }).hasList.value).toBe(true)
  })
})
