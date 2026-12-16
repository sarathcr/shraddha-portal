<script setup lang="ts">
import { onBeforeUnmount, watch } from 'vue'
import AppButton from './AppButton.vue'
import AppInputText from './AppInputText.vue'

const props = withDefaults(
  defineProps<{
    modelValue: string
    inputId: string
    placeholder?: string
    buttonLabel?: string
    debounce?: number
    minSearchLength?: number
    iconOnly?: boolean
  }>(),
  // One search behaviour app-wide: icon button, search 300ms after typing stops, from 3 characters
  {
    placeholder: 'Search',
    buttonLabel: 'Search',
    debounce: 300,
    minSearchLength: 3,
    iconOnly: true,
  },
)

const emit = defineEmits<{
  (e: 'update:modelValue', value: string): void
  (e: 'search', value: string): void
}>()

let debounceTimer: ReturnType<typeof setTimeout> | undefined
let lastSearchedValue = props.modelValue.trim()

const emitSearch = (): void => {
  if (debounceTimer) clearTimeout(debounceTimer)
  debounceTimer = undefined

  const query = props.modelValue.trim()
  const queryLength = Array.from(query).length
  if (queryLength > 0 && queryLength < props.minSearchLength) {
    if (Array.from(lastSearchedValue).length >= props.minSearchLength) {
      lastSearchedValue = ''
      emit('search', '')
    }
    return
  }

  lastSearchedValue = query
  emit('search', query)
}

watch(
  () => props.modelValue,
  () => {
    if (props.debounce <= 0) return
    if (debounceTimer) clearTimeout(debounceTimer)
    debounceTimer = setTimeout(() => {
      emitSearch()
    }, props.debounce)
  },
)

onBeforeUnmount(() => {
  if (debounceTimer) clearTimeout(debounceTimer)
})
</script>

<template>
  <form
    class="flex w-full min-w-0 items-center sm:max-w-sm"
    role="search"
    @submit.prevent="emitSearch"
  >
    <label :for="inputId" class="sr-only">{{ placeholder }}</label>
    <AppInputText
      :id="inputId"
      :data-testid="inputId"
      :modelValue="modelValue"
      :placeholder="placeholder"
      type="search"
      class="!h-9 min-w-0 flex-1 !rounded-l-shr-12 !rounded-r-none border border-neutral-border bg-neutral-surface px-shr-md py-shr-sm font-poppins text-role-label text-neutral-text placeholder:text-neutral-text-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary sm:!h-10"
      @update:modelValue="$emit('update:modelValue', $event ?? '')"
    />
    <AppButton
      :label="iconOnly ? undefined : buttonLabel"
      :icon="iconOnly ? 'pi pi-search' : undefined"
      :aria-label="buttonLabel"
      :title="buttonLabel"
      type="submit"
      class="[&.p-button:not(.p-button-rounded)]:!rounded-l-none !px-3 active:!scale-100"
    />
  </form>
</template>
