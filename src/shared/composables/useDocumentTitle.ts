import { onBeforeUnmount, watchEffect, type Ref } from 'vue'

/** Sets the browser tab title while the page is shown, and restores the previous one after */
export function useDocumentTitle(title: Ref<string>): void {
  const previous = document.title
  watchEffect(() => {
    document.title = title.value
  })
  onBeforeUnmount(() => {
    document.title = previous
  })
}
