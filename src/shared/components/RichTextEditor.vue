<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import Editor from 'primevue/editor'
import 'quill/dist/quill.snow.css'
import AppAlert from './AppAlert.vue'
import RichTextEditorSkeleton from './skeletons/RichTextEditorSkeleton.vue'
import { restoreEmptyLines } from '@/shared/utils/richTextLines'
import {
  EDITOR_IMAGE_TYPES,
  readFileAsDataUrl,
  validateEditorImage,
} from '@/shared/utils/editorImage'
import type {
  RichTextEditorProps,
  RichTextEditorEmits,
  EditorToolbarPreset,
} from './types/editor.types'

const props = withDefaults(defineProps<RichTextEditorProps>(), {
  modelValue: '',
  placeholder: '',
  readonly: false,
  disabled: false,
  loading: false,
  height: '240px',
  minHeight: '180px',
  toolbar: 'standard',
  invalid: false,
  errorMessage: '',
  required: false,
  label: '',
  image: false,
})

const emit = defineEmits<RichTextEditorEmits>()

const isCustomArray = computed(() => Array.isArray(props.toolbar))

const toolbarPreset = computed<EditorToolbarPreset>(() =>
  props.toolbar === 'minimal' || props.toolbar === 'full' ? props.toolbar : 'standard',
)

const editorModules = computed(() => (isCustomArray.value ? { toolbar: props.toolbar } : undefined))

const computedEditorStyle = computed(() => ({ height: props.height, minHeight: props.minHeight }))

const containerRef = ref<HTMLElement | null>(null)
const fileInputRef = ref<HTMLInputElement | null>(null)
const imageError = ref<string | null>(null)
const ACCEPTED_IMAGES = EDITOR_IMAGE_TYPES.join(',')

interface QuillLike {
  theme?: { tooltip?: { boundsContainer?: HTMLElement } }
  getModule: (name: string) => { addHandler?: (format: string, fn: () => void) => void } | undefined
  getSelection: (focus?: boolean) => { index: number } | null
  getLength: () => number
  insertEmbed: (index: number, type: string, value: string, source: string) => void
  setSelection: (index: number, length: number, source: string) => void
  off: (event: string) => void
}
let quill: QuillLike | null = null

// PrimeVue's Editor drops its Quill reference on unmount but leaves its listeners attached, so a
// late selection or text change would throw. Detach them first.
onBeforeUnmount(() => {
  quill?.off('selection-change')
  quill?.off('text-change')
  quill = null
})

const onLoad = ({ instance }: { instance: QuillLike }): void => {
  quill = instance
  // Keep the link tooltip inside the editor, so a card or page edge cannot clip it
  if (instance.theme?.tooltip && containerRef.value) {
    instance.theme.tooltip.boundsContainer = containerRef.value
  }
  if (props.image) {
    instance.getModule('toolbar')?.addHandler?.('image', () => {
      imageError.value = null
      fileInputRef.value?.click()
    })
  }
}

/** Embeds the picked file as a data URL, or explains why it was rejected and inserts nothing. */
const onImagePicked = async (event: Event): Promise<void> => {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file || !quill) return
  const problem = validateEditorImage(file)
  if (problem) {
    imageError.value = problem
    return
  }
  imageError.value = null
  const dataUrl = await readFileAsDataUrl(file)
  const index = quill.getSelection(true)?.index ?? quill.getLength()
  quill.insertEmbed(index, 'image', dataUrl, 'user')
  quill.setSelection(index + 1, 0, 'silent')
}
</script>

<template>
  <div
    class="rich-text-editor-wrapper flex w-full flex-col font-poppins"
    :class="{
      'is-invalid': invalid,
      'is-disabled cursor-not-allowed opacity-60 pointer-events-none': disabled,
      'is-readonly': readonly,
      'has-custom-array-toolbar': isCustomArray,
    }"
    @focusin="emit('focus', $event)"
    @focusout="emit('blur', $event)"
  >
    <RichTextEditorSkeleton
      v-if="loading"
      :has-label="Boolean(label)"
      :height="height"
      :has-toolbar="!isCustomArray"
    />

    <template v-else>
      <label
        v-if="label"
        class="rich-text-editor-label mb-shr-xs block text-shr-sm font-medium text-neutral-text"
      >
        {{ label }}
        <span v-if="required" class="ml-0.5 font-bold text-semantic-error">*</span>
      </label>

      <div ref="containerRef" class="rich-text-editor-container relative">
        <Editor
          :model-value="restoreEmptyLines(modelValue)"
          :readonly="readonly || disabled"
          :placeholder="placeholder"
          :invalid="invalid"
          :editor-style="computedEditorStyle"
          :modules="editorModules"
          class="rich-text-editor-instance"
          @update:model-value="emit('update:modelValue', restoreEmptyLines($event))"
          @text-change="emit('text-change', $event)"
          @selection-change="emit('selection-change', $event)"
          @load="onLoad"
        >
          <template #toolbar>
            <slot v-if="$slots.toolbar" name="toolbar" />

            <span v-else-if="isCustomArray" class="rich-text-editor-empty-toolbar hidden"></span>

            <template v-else>
              <!-- Quill's convention: the empty, selected option is Normal, labelled by the theme -->
              <span v-if="toolbarPreset !== 'minimal'" class="ql-formats">
                <select class="ql-header" aria-label="Text style">
                  <template v-if="toolbarPreset === 'full'">
                    <option
                      v-for="level in [1, 2, 3, 4, 5, 6]"
                      :key="level"
                      :value="level"
                    ></option>
                  </template>
                  <template v-else>
                    <option value="2"></option>
                    <option value="3"></option>
                  </template>
                  <option selected></option>
                </select>
              </span>
              <span class="ql-formats">
                <button class="ql-bold" type="button" aria-label="Bold"></button>
                <button class="ql-italic" type="button" aria-label="Italic"></button>
                <button class="ql-underline" type="button" aria-label="Underline"></button>
                <button
                  v-if="toolbarPreset !== 'minimal'"
                  class="ql-strike"
                  type="button"
                  aria-label="Strikethrough"
                ></button>
              </span>
              <span v-if="toolbarPreset === 'full'" class="ql-formats">
                <button class="ql-script" value="sub" type="button" aria-label="Subscript"></button>
                <button
                  class="ql-script"
                  value="super"
                  type="button"
                  aria-label="Superscript"
                ></button>
              </span>
              <span v-if="toolbarPreset !== 'minimal'" class="ql-formats">
                <button
                  class="ql-list"
                  value="ordered"
                  type="button"
                  aria-label="Numbered List"
                ></button>
                <button
                  class="ql-list"
                  value="bullet"
                  type="button"
                  aria-label="Bullet List"
                ></button>
                <template v-if="toolbarPreset === 'full'">
                  <button
                    class="ql-indent"
                    value="-1"
                    type="button"
                    aria-label="Decrease Indent"
                  ></button>
                  <button
                    class="ql-indent"
                    value="+1"
                    type="button"
                    aria-label="Increase Indent"
                  ></button>
                </template>
              </span>
              <span v-if="toolbarPreset === 'full'" class="ql-formats">
                <select class="ql-align" aria-label="Alignment">
                  <option selected></option>
                  <option value="center"></option>
                  <option value="right"></option>
                  <option value="justify"></option>
                </select>
                <button class="ql-blockquote" type="button" aria-label="Blockquote"></button>
                <button class="ql-code-block" type="button" aria-label="Code Block"></button>
              </span>
              <span class="ql-formats">
                <button class="ql-link" type="button" aria-label="Insert Link"></button>
                <button
                  v-if="image"
                  class="ql-image"
                  type="button"
                  aria-label="Insert Image"
                ></button>
              </span>
              <span v-if="toolbarPreset !== 'minimal'" class="ql-formats">
                <button class="ql-clean" type="button" aria-label="Clear Formatting"></button>
              </span>
            </template>
          </template>
        </Editor>
        <input
          v-if="image"
          ref="fileInputRef"
          type="file"
          class="hidden"
          :accept="ACCEPTED_IMAGES"
          data-testid="rich-text-editor-image-input"
          @change="onImagePicked"
        />
      </div>

      <AppAlert
        v-if="imageError"
        tone="error"
        :message="imageError"
        class="mt-shr-sm"
        data-testid="rich-text-editor-image-error"
      />
      <small
        v-if="invalid && errorMessage"
        class="rich-text-editor-error mt-shr-xs text-shr-xs font-medium text-semantic-error"
        role="alert"
      >
        {{ errorMessage }}
      </small>
    </template>
  </div>
</template>

<!-- Editor chrome lives in one scoped stylesheet; see the comment at its top -->
<style scoped src="./RichTextEditor.scoped.css"></style>
