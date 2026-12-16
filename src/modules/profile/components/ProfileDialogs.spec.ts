import { describe, it, expect, afterEach, vi } from 'vitest'
import { mount, type VueWrapper } from '@vue/test-utils'
import { nextTick } from 'vue'
import PrimeVue from 'primevue/config'
import { AppDatePicker, DialogFooter } from '@/shared/components'
import ChangePasswordDialog from './ChangePasswordDialog.vue'
import EditProfileDialog from './EditProfileDialog.vue'

// happy-dom/jsdom lack matchMedia, which PrimeVue's date picker calls on mount
window.matchMedia ??= (query: string) =>
  ({
    matches: false,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }) as unknown as MediaQueryList

// Render dialog content in place so it can be queried
const global = { plugins: [PrimeVue], stubs: { teleport: true } }
let wrapper: VueWrapper
afterEach(() => {
  wrapper.unmount()
  vi.useRealTimers()
})

const submit = async () => {
  wrapper.getComponent(DialogFooter).vm.$emit('submit')
  await nextTick()
}
const cancel = async () => {
  wrapper.getComponent(DialogFooter).vm.$emit('cancel')
  await nextTick()
}
const input = (id: string) => wrapper.get<HTMLInputElement>(`input#${id}`)

describe('EditProfileDialog', () => {
  const dob = new Date(1995, 5, 15)
  const joinedDate = new Date(2020, 5, 5)
  const initialData = { name: 'Asha', phone: '+91 1', dob, joinedDate }
  const open = async (extra: Partial<typeof initialData> | { joinedDate: null } = {}) => {
    wrapper = mount(EditProfileDialog, {
      props: { visible: false, initialData: { ...initialData, ...extra } },
      global,
    })
    await wrapper.setProps({ visible: true })
  }
  const pickers = () => wrapper.findAllComponents(AppDatePicker)

  it('offers exactly the four fields in order, pre-filled and labelled', async () => {
    await open()
    expect(wrapper.findAll('label').map((l) => l.text().replace(' *', ''))).toEqual([
      'Full Name',
      'Date of Birth',
      'Joining Date',
      'Phone Number',
    ])
    expect(wrapper.findAll('input').map((i) => i.attributes('id'))).toEqual([
      'profile-name',
      'profile-dob',
      'profile-joined-date',
      'profile-phone',
    ])
    expect(input('profile-name').element.value).toBe('Asha')
    expect(input('profile-dob').element.value).toBe('Jun 15, 1995')
    expect(input('profile-joined-date').element.value).toBe('Jun 05, 2020')
    expect(input('profile-phone').element.value).toBe('+91 1')
    expect(input('profile-phone').attributes('type')).toBe('tel')
  })

  it('leaves an unsaved joining date empty with its placeholder', async () => {
    await open({ joinedDate: null })
    expect(input('profile-joined-date').element.value).toBe('')
    expect(input('profile-joined-date').attributes('placeholder')).toBe('Select joining date')
  })

  it('limits both pickers to the day the dialog was opened', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 0, 1, 23, 59))
    await open()
    await wrapper.setProps({ visible: false })
    vi.setSystemTime(new Date(2026, 0, 2, 0, 1))
    await wrapper.setProps({ visible: true })
    for (const picker of pickers()) {
      expect(picker.props('maxDate')).toEqual(new Date(2026, 0, 2, 0, 1))
    }
  })

  it('ignores a typed future date', async () => {
    await open()
    await input('profile-joined-date').trigger('keydown', { key: 'a' })
    await input('profile-joined-date').setValue('Jan 01, 2999')
    await submit()
    expect(wrapper.emitted('submit')).toEqual([[initialData]])
  })

  it('accepts today', async () => {
    const today = new Date()
    await open({ dob: today, joinedDate: today })
    await submit()
    expect(wrapper.emitted('submit')).toHaveLength(1)
  })

  it.each([
    ['dob', 'profile-dob', 'Date of birth cannot be in the future.'],
    ['joinedDate', 'profile-joined-date', 'Joining date cannot be in the future.'],
  ])('rejects a saved future %s on its field', async (key, id, message) => {
    const tomorrow = new Date()
    tomorrow.setDate(tomorrow.getDate() + 1)
    await open({ [key]: tomorrow })
    await submit()
    expect(wrapper.get(`#${id}-error`).text()).toBe(message)
    expect(input(id).attributes('aria-invalid')).toBe('true')
    expect(input(id).attributes('aria-describedby')).toBe(`${id}-error`)
    expect(wrapper.emitted('submit')).toBeUndefined()
    expect(wrapper.emitted('update:visible')).toBeUndefined()
  })

  it('requires a date of birth', async () => {
    await open()
    await input('profile-dob').trigger('keydown', { key: 'Backspace' })
    await input('profile-dob').setValue('')
    await submit()
    expect(wrapper.get('#profile-dob-error').text()).toBe('Date of birth is required.')
    expect(input('profile-dob').attributes('aria-required')).toBe('true')
    expect(wrapper.emitted('submit')).toBeUndefined()
  })

  it('submits an emptied joining date', async () => {
    await open()
    await input('profile-joined-date').trigger('keydown', { key: 'Backspace' })
    await input('profile-joined-date').setValue('')
    await submit()
    expect(wrapper.emitted('submit')).toEqual([[{ ...initialData, joinedDate: null }]])
  })

  it('rejects a blank name on the field and sends nothing', async () => {
    await open()
    await input('profile-name').setValue('   ')
    await submit()
    expect(wrapper.get('#profile-name-error').text()).toBe('Full name is required.')
    expect(input('profile-name').attributes('aria-invalid')).toBe('true')
    expect(wrapper.emitted('submit')).toBeUndefined()
    expect(wrapper.emitted('update:visible')).toBeUndefined()
  })

  it('submits the edited details and closes', async () => {
    await open()
    await input('profile-name').setValue('Asha Menon')
    const picked = new Date(2021, 2, 3)
    pickers()[1]!.vm.$emit('update:modelValue', picked)
    await submit()
    expect(wrapper.emitted('submit')).toEqual([
      [{ ...initialData, name: 'Asha Menon', joinedDate: picked }],
    ])
    expect(wrapper.emitted('update:visible')).toEqual([[false]])
  })

  it('cancels without submitting and restores saved values when reopened', async () => {
    await open()
    await input('profile-name').setValue('Changed')
    await cancel()
    expect(wrapper.emitted('cancel')).toHaveLength(1)
    expect(wrapper.emitted('submit')).toBeUndefined()
    await wrapper.setProps({ visible: false })
    await wrapper.setProps({ visible: true })
    expect(input('profile-name').element.value).toBe('Asha')
  })
})

describe('ChangePasswordDialog', () => {
  const open = async () => {
    wrapper = mount(ChangePasswordDialog, { props: { visible: false }, global })
    await wrapper.setProps({ visible: true })
  }
  const fill = async (current: string, next: string, confirm: string) => {
    await input('current-password').setValue(current)
    await input('new-password').setValue(next)
    await input('confirm-password').setValue(confirm)
    await submit()
  }

  it.each([
    ['   ', 'newpass1', 'newpass1', 'Current password is required.'],
    ['current', 'short', 'short', 'New password must be at least 6 characters long.'],
    ['current', 'newpass1', 'newpass2', 'New password and confirm password do not match.'],
  ])('validates %j / %j / %j', async (current, next, confirm, message) => {
    await open()
    await fill(current, next, confirm)
    expect(wrapper.get('[role="alert"]').text()).toBe(message)
    expect(wrapper.emitted('submit')).toBeUndefined()
  })

  it('submits the three values and leaves closing to the caller', async () => {
    await open()
    await fill('current', 'newpass1', 'newpass1')
    expect(wrapper.emitted('submit')).toEqual([
      [{ currentPass: 'current', newPass: 'newpass1', confirmPass: 'newpass1' }],
    ])
    expect(wrapper.emitted('update:visible')).toBeUndefined()
  })

  it('is empty when opened again', async () => {
    await open()
    await fill('current', 'short', 'short')
    await cancel()
    await wrapper.setProps({ visible: false })
    await wrapper.setProps({ visible: true })
    expect(wrapper.find('[role="alert"]').exists()).toBe(false)
    for (const id of ['current-password', 'new-password', 'confirm-password']) {
      expect(input(id).element.value).toBe('')
    }
  })
})
