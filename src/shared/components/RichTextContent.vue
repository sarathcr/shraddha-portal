<script setup lang="ts">
import { computed } from 'vue'
import { sanitizeRichText } from '@/shared/utils/sanitizeRichText'
import { restoreEmptyLines } from '@/shared/utils/richTextLines'

const props = defineProps<{
  content?: string | null
}>()

// The editor saves every space as &nbsp;, which would stop long text from wrapping, and
// blank lines as empty paragraphs, which would collapse to nothing
const sanitizedHtml = computed((): string =>
  restoreEmptyLines(sanitizeRichText(props.content).replace(/&nbsp;/g, ' ')),
)
</script>

<template>
  <!-- eslint-disable-next-line vue/no-v-html -- sanitized by DOMPurify above -->
  <div class="rich-text-content" v-html="sanitizedHtml"></div>
</template>

<style scoped>
/* Formatting for RichTextEditor output, so callers don't restyle the rendered HTML */
.rich-text-content :deep(h1) {
  font-size: var(--text-shr-xl);
  font-weight: 700;
}

.rich-text-content :deep(h2) {
  font-size: var(--text-shr-lg);
  font-weight: 700;
}

.rich-text-content :deep(h3) {
  font-size: var(--text-shr-md);
  font-weight: 600;
}

.rich-text-content :deep(ul),
.rich-text-content :deep(ol) {
  padding-left: var(--spacing-shr-xl);
}

.rich-text-content :deep(ul) {
  list-style: disc;
}

.rich-text-content :deep(ol) {
  list-style: decimal;
}

.rich-text-content :deep(a) {
  color: var(--color-brand-primary);
  text-decoration: underline;
}

/* Images are embedded at their natural size, so scale them down to fit the card */
.rich-text-content :deep(img) {
  max-width: 100%;
  height: auto;
}

/* Quill's alignment and indent classes, the only classes the sanitizer keeps */
.rich-text-content :deep(.ql-align-center) {
  text-align: center;
}

.rich-text-content :deep(.ql-align-right) {
  text-align: right;
}

.rich-text-content :deep(.ql-align-justify) {
  text-align: justify;
}

.rich-text-content :deep(.ql-indent-1) {
  padding-left: 3em;
}

.rich-text-content :deep(.ql-indent-2) {
  padding-left: 6em;
}

.rich-text-content :deep(.ql-indent-3) {
  padding-left: 9em;
}

.rich-text-content :deep(.ql-indent-4) {
  padding-left: 12em;
}

.rich-text-content :deep(.ql-indent-5) {
  padding-left: 15em;
}

.rich-text-content :deep(.ql-indent-6) {
  padding-left: 18em;
}

.rich-text-content :deep(.ql-indent-7) {
  padding-left: 21em;
}

.rich-text-content :deep(.ql-indent-8) {
  padding-left: 24em;
}
</style>
