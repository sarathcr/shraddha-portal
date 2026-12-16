import { nextTick, ref, watch, type Ref } from 'vue'

/**
 * PrimeVue's ToggleSwitch flips its own state on click. After emitting the change, re-sync the
 * switch from the saved status on the next tick, so a failed or pending update never leaves the
 * switch showing a status the module does not have (same pattern as RoleAccordionItem).
 */
export function useDisplayedStatus(
  savedStatus: () => boolean,
  onChange: (value: boolean) => void,
): { displayedStatus: Ref<boolean>; onStatusChange: (value: boolean) => Promise<void> } {
  const displayedStatus = ref(savedStatus())
  watch(savedStatus, (isActive) => (displayedStatus.value = isActive))

  const onStatusChange = async (value: boolean): Promise<void> => {
    displayedStatus.value = value
    onChange(value)
    await nextTick()
    displayedStatus.value = savedStatus()
  }

  return { displayedStatus, onStatusChange }
}
