<script setup lang="ts">
import { computed, ref } from 'vue'
import Tooltip from 'primevue/tooltip'
import { capitalizeFirst } from '@/shared/utils/nameUtils'

/**
 * One line of text, capitalised (emails and links excepted), cut with an ellipsis when it outgrows `maxWidth`.
 * The full text appears in a tooltip only when it was actually cut.
 */
const props = withDefaults(
  defineProps<{
    text?: string | number | null
    maxWidth?: string
  }>(),
  { text: '', maxWidth: '16rem' },
)

const vTooltip = Tooltip

const el = ref<HTMLElement | null>(null)
const isTruncated = ref(false)
// Emails and links are case-sensitive identifiers, so they stay exactly as typed
const isIdentifier = (text: string): boolean => /^\S+@\S+$|^(https?:\/\/|www\.)/i.test(text)
const display = computed(() => {
  const text = String(props.text ?? '')
  return isIdentifier(text) ? text : capitalizeFirst(text)
})

// Measured on hover so resizes and late font loads are always accounted for
const measure = (): void => {
  isTruncated.value = !!el.value && el.value.scrollWidth > el.value.clientWidth
}
</script>

<template>
  <span
    ref="el"
    v-tooltip.top="isTruncated ? display : undefined"
    class="block truncate"
    :style="{ maxWidth: props.maxWidth }"
    @mouseenter="measure"
    @focusin="measure"
  >
    {{ display }}
  </span>
</template>
