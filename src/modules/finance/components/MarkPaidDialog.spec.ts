import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import MarkPaidDialog from './MarkPaidDialog.vue'

const mountDialog = (props: Record<string, unknown> = {}) =>
  mount(MarkPaidDialog, {
    props: { memberName: 'Ravi Kumar', error: '', ...props },
    global: {
      stubs: {
        AppDialog: {
          props: ['header', 'visible'],
          emits: ['update:visible'],
          template: `<div :data-header="header" :data-visible="visible"><button class="hide" @click="$emit('update:visible', false)" /><slot /><slot name="footer" /></div>`,
        },
        AppFloatLabel: { template: '<div><slot /></div>' },
        AppTextarea: {
          props: ['modelValue'],
          emits: ['update:modelValue'],
          template: `<textarea class="comment" :value="modelValue" @input="$emit('update:modelValue', $event.target.value)" />`,
        },
        DialogFooter: {
          props: ['saveLabel'],
          emits: ['submit', 'cancel'],
          template: `<div><button class="save" @click="$emit('submit')">{{ saveLabel }}</button><button class="cancel" @click="$emit('cancel')" /></div>`,
        },
      },
    },
  })

describe('MarkPaidDialog', () => {
  it('titles the Not Paid variant and notes that the member counts as not paid', () => {
    const wrapper = mountDialog({ variant: 'not-paid' })
    expect(wrapper.get('[data-header]').attributes('data-header')).toBe('Mark as Not Paid')
    expect(wrapper.get('.save').text()).toBe('Mark as Not Paid')
    expect(wrapper.text()).toContain("Collected doesn't change; the member counts as not paid.")
  })

  it('names the member and requires a comment', async () => {
    const wrapper = mountDialog()
    expect(wrapper.get('[data-header]').attributes('data-header')).toBe('Mark as Paid')
    expect(wrapper.text()).toContain('Ravi Kumar')
    expect(wrapper.get('.save').text()).toBe('Mark as Paid')
    await wrapper.get('.save').trigger('click')
    expect(wrapper.get('[data-testid="mark-paid-error"]').text()).toBe('Comment is required.')
    await wrapper.get('textarea').setValue('x'.repeat(501))
    await wrapper.get('.save').trigger('click')
    expect(wrapper.get('[data-testid="mark-paid-error"]').text()).toBe(
      'Comment must be 500 characters or fewer.',
    )
    expect(wrapper.emitted('save')).toBeUndefined()
  })

  it('emits the trimmed comment, shows API errors and closes', async () => {
    const wrapper = mountDialog()
    await wrapper.get('textarea').setValue('  Waived by committee.  ')
    await wrapper.get('.save').trigger('click')
    expect(wrapper.emitted('save')![0]).toEqual(['Waived by committee.'])
    await wrapper.setProps({ error: 'Down' })
    expect(wrapper.get('[data-testid="mark-paid-error"]').text()).toBe('Down')
    await wrapper.get('.cancel').trigger('click')
    await wrapper.get('.hide').trigger('click')
    expect(wrapper.emitted('close')).toHaveLength(2)
  })

  it('clears the comment when opened for another member, and hides without one', async () => {
    const wrapper = mountDialog()
    await wrapper.get('textarea').setValue('Draft')
    await wrapper.setProps({ memberName: null })
    expect(wrapper.get('[data-header]').attributes('data-visible')).toBe('false')
    await wrapper.setProps({ memberName: 'Aarav Mehta' })
    expect(wrapper.get<HTMLTextAreaElement>('textarea').element.value).toBe('')
  })
})
