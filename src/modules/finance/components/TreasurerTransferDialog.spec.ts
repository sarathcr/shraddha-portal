import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import TreasurerTransferDialog from './TreasurerTransferDialog.vue'
import { fundGroupCollectionsSample } from '@/stories/fixtures/fundCollection.sample'

// Annual Fund: ₹950 collected
const GROUP = fundGroupCollectionsSample[0]!

const mountDialog = (props: Record<string, unknown> = {}) =>
  mount(TreasurerTransferDialog, {
    props: { group: GROUP, fieldErrors: {}, error: '', ...props },
    global: {
      stubs: {
        AppDialog: {
          props: ['header', 'visible'],
          emits: ['update:visible'],
          template: `<div :data-header="header"><button class="hide" @click="$emit('update:visible', false)" /><slot /><slot name="footer" /></div>`,
        },
        AppFloatLabel: { template: '<div><slot /></div>' },
        AppInputText: {
          props: ['modelValue'],
          template: `<input class="amount" :value="modelValue" readonly />`,
        },
        AppButton: { props: ['label'], template: '<button class="choose">{{ label }}</button>' },
        DialogFooter: {
          props: ['saveLabel'],
          emits: ['submit', 'cancel'],
          template: `<div><button class="save" @click="$emit('submit')">{{ saveLabel }}</button><button class="cancel" @click="$emit('cancel')" /></div>`,
        },
      },
    },
  })

const attach = async (wrapper: ReturnType<typeof mountDialog>, file: File | null) => {
  const input = wrapper.get('[data-testid="transfer-file"]')
  Object.defineProperty(input.element, 'files', { value: file ? [file] : [], configurable: true })
  await input.trigger('change')
}
const png = (size = 1024) =>
  new File([new Uint8Array(size)], 'upi-receipt.png', { type: 'image/png' })

describe('TreasurerTransferDialog', () => {
  it('shows the title and the full collected amount read-only', () => {
    const wrapper = mountDialog()
    expect(wrapper.find('[data-header]').attributes('data-header')).toBe(
      'Transfer to Treasurer – Annual Fund',
    )
    const amount = wrapper.get<HTMLInputElement>('input.amount')
    expect(amount.element.value).toBe('₹950.00')
    expect(amount.attributes()).toHaveProperty('readonly')
    expect(wrapper.find('.save').text()).toBe('Transfer')
  })

  it('requires a PNG, JPG, WEBP or PDF up to 5 MB', async () => {
    const wrapper = mountDialog()
    const message = 'Upload a PNG, JPG, WEBP or PDF up to 5 MB.'
    await wrapper.get('.save').trigger('click')
    expect(wrapper.get('[data-testid="transfer-file-error"]').text()).toBe(message)
    await attach(wrapper, new File(['x'], 'a.gif', { type: 'image/gif' }))
    expect(wrapper.get('[data-testid="transfer-file-error"]').text()).toBe(message)
    await attach(wrapper, png(5 * 1024 * 1024 + 1))
    await wrapper.get('.save').trigger('click')
    expect(wrapper.emitted('submit')).toBeUndefined()
  })

  it('submits the collected amount and the file', async () => {
    const wrapper = mountDialog()
    const file = png()
    await attach(wrapper, file)
    expect(wrapper.text()).toContain('upi-receipt.png')
    expect(wrapper.find('.choose').text()).toBe('Change file')
    await wrapper.get('.save').trigger('click')
    expect(wrapper.emitted('submit')![0]).toEqual([{ amount: 950, screenshot: file }])
  })

  it('shows API field and general errors, and closes', async () => {
    const wrapper = mountDialog()
    await wrapper.setProps({
      fieldErrors: { amount: 'Amount must equal the collected amount.', screenshot: 'Bad file' },
      error: 'Down',
    })
    expect(wrapper.text()).toContain('Amount must equal the collected amount.')
    expect(wrapper.get('[data-testid="transfer-file-error"]').text()).toBe('Bad file')
    expect(wrapper.get('[role="alert"]').text()).toBe('Down')
    await wrapper.get('.cancel').trigger('click')
    await wrapper.get('.hide').trigger('click')
    expect(wrapper.emitted('close')).toHaveLength(2)
  })

  it('resets the file when opened for another group', async () => {
    const wrapper = mountDialog()
    await attach(wrapper, png())
    await wrapper.setProps({ group: null })
    await wrapper.setProps({ group: fundGroupCollectionsSample[1] })
    expect(wrapper.text()).toContain('PNG, JPG, WEBP or PDF, up to 5 MB')
    expect(wrapper.get<HTMLInputElement>('input.amount').element.value).toBe('₹500.00')
  })
})
