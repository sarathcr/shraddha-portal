export const primeVuePassThrough = {
  button: {
    root: {
      class: '[&:not(.p-button-rounded)]:!rounded-xl !font-semibold [&.p-button-sm]:!rounded-lg',
    },
  },
  dialog: {
    root: { class: '!mx-[15px]' },
    header: { class: 'border-b border-slate-200 !py-2 px-5' },
    content: { class: '!p-5' },
    footer: { class: 'border-t border-slate-200 !p-5' },
    pcCloseButton: {
      root: {
        class:
          'focus:outline-none focus-visible:outline-none active:outline-none focus-within:outline-none',
      },
    },
  },
  multiselect: {
    root: {
      class:
        '!rounded-lg !border-neutral-border transition-all hover:!border-slate-300 focus-within:!border-brand-primary focus-within:!shadow-[0_0_0_3px_rgba(68,87,165,0.15)]',
    },
    label: { class: 'flex-wrap' },
    pcHeaderCheckbox: {
      root: { class: 'app-multiselect-checkbox' },
    },
    pcOptionCheckbox: {
      root: { class: 'app-multiselect-checkbox' },
    },
  },
  select: {
    root: {
      class:
        '!rounded-lg !border-neutral-border transition-all hover:!border-slate-300 focus-within:!border-brand-primary focus-within:!shadow-[0_0_0_3px_rgba(68,87,165,0.15)]',
    },
    label: { class: 'whitespace-break-spaces' },
  },
  toast: {
    root: { class: '!max-w-[calc(100%_-_3rem)]' },
    messageIcon: { class: '!mt-1.5' },
    closeButton: {
      class:
        'focus:outline-none focus-visible:outline-none active:outline-none focus-within:outline-none',
    },
  },
  toggleswitch: {
    slider: { class: '[.p-toggleswitch-checked_&]:!bg-brand-primary' },
  },
}
