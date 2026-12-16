import { defineComponent, h } from 'vue'

/** Renders each menu item as a button whose test id is the item key, e.g. `add-fg-1-u1` */
export const ActionMenuStub = defineComponent({
  props: { items: { type: Array, default: () => [] }, title: String },
  setup: (props) => () =>
    h(
      'span',
      { class: 'action-menu', 'data-title': props.title },
      (
        props.items as {
          key: string
          label: string
          disabled?: boolean
          title?: string
          command: () => void
        }[]
      ).map((item) =>
        h(
          'button',
          {
            'data-testid': item.key,
            disabled: item.disabled || undefined,
            title: item.title,
            onClick: () => item.command(),
          },
          item.label,
        ),
      ),
    ),
})
