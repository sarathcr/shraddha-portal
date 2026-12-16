<script setup lang="ts">
import { computed, nextTick, useAttrs, useId, watch } from 'vue'
import AppDrawer from './AppDrawer.vue'
import AdvancedFilterField from './AdvancedFilterField.vue'
import DialogFooter from './DialogFooter.vue'
import EmptyState from './EmptyState.vue'
import AdvancedFilterSkeleton from './skeletons/AdvancedFilterSkeleton.vue'
import { useAdvancedFilter } from '@/shared/composables/useAdvancedFilter'
import type {
  FilterFieldConfig,
  FilterValue,
  FilterValues,
} from '@/shared/types/advancedFilter.types'

defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    /** Drawer visibility (`v-model:visible`) */
    visible: boolean
    /** Applied filter values (`v-model`); the drawer edits a draft copy */
    modelValue: FilterValues
    /** Field configuration; the only source of the rendered controls */
    fields: FilterFieldConfig[]
    /** Drawer header */
    title?: string
    /** Shows the skeleton and disables the footer, e.g. while options load */
    loading?: boolean
    applyLabel?: string
    resetLabel?: string
  }>(),
  {
    title: 'Filters',
    loading: false,
    applyLabel: 'Apply',
    resetLabel: 'Reset',
  },
)

const emit = defineEmits<{
  (e: 'update:visible', value: boolean): void
  (e: 'update:modelValue', value: FilterValues): void
  (e: 'apply', value: FilterValues): void
  (e: 'reset', value: FilterValues): void
}>()

const attrs = useAttrs()
const titleId = `adv-filter-title-${useId()}`

const { fields, draft, seed, apply, reset } = useAdvancedFilter(
  () => props.fields,
  () => props.modelValue,
)

const actionsDisabled = computed(() => props.loading || fields.value.length === 0)

// The default width matches HistoryDrawer; a width class from the page replaces it
const drawerClass = computed(() => {
  const extra = attrs.class as string | undefined
  const hasWidth = typeof extra === 'string' && /(^|\s)!?(w-|min-w-)/.test(extra)
  return [hasWidth ? '' : '!w-[400px]', '!max-w-[90vw] font-poppins', extra]
})

// Focus to restore when the drawer closes (the trigger that opened it)
let returnFocusTo: HTMLElement | null = null

watch(
  () => props.visible,
  (open) => {
    if (!open) return
    returnFocusTo = document.activeElement as HTMLElement | null
    seed()
  },
)

const updateField = (key: string, value: FilterValue) => {
  draft.value[key] = value
}

function focusFirstField() {
  const first = fields.value[0]
  if (!first || props.loading) return
  document.getElementById(`adv-filter-${first.key}`)?.focus()
}

async function restoreFocus() {
  await nextTick()
  if (returnFocusTo?.isConnected) returnFocusTo.focus()
  returnFocusTo = null
}

function onApply() {
  const values = apply()
  emit('update:modelValue', values)
  emit('apply', values)
  emit('update:visible', false)
}

function onReset() {
  const values = reset()
  emit('update:modelValue', values)
  emit('reset', values)
}
</script>

<template>
  <AppDrawer
    v-bind="{ ...attrs, class: undefined }"
    :visible="visible"
    position="right"
    :header="title"
    :blockScroll="true"
    :aria-labelledby="titleId"
    :class="drawerClass"
    data-testid="advanced-filter"
    @update:visible="emit('update:visible', $event)"
    @after-show="focusFirstField"
    @after-hide="restoreFocus"
  >
    <template #header>
      <div :id="titleId" class="p-drawer-title">{{ title }}</div>
    </template>

    <div class="@container pt-2 font-poppins" data-testid="advanced-filter-body">
      <AdvancedFilterSkeleton v-if="loading" :rows="fields.length || 4" :footer="false" />
      <EmptyState
        v-else-if="fields.length === 0"
        title="No filters available"
        icon="pi pi-filter-slash"
        data-testid="advanced-filter-empty"
      />
      <div v-else class="grid grid-cols-1 gap-4 @min-[40rem]:grid-cols-2">
        <AdvancedFilterField
          v-for="field in fields"
          :key="field.key"
          :field="field"
          :modelValue="draft[field.key] ?? null"
          @update:modelValue="updateField(field.key, $event)"
        />
      </div>
    </div>

    <template #footer>
      <DialogFooter
        :cancelLabel="resetLabel"
        :saveLabel="applyLabel"
        :saveDisabled="actionsDisabled"
        :cancelDisabled="actionsDisabled"
        data-testid="advanced-filter-footer"
        @cancel="onReset"
        @submit="onApply"
      />
    </template>
  </AppDrawer>
</template>
