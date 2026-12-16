import { describe, it, expect, beforeAll, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { h } from 'vue'
import PrimeVue from 'primevue/config'
import AppMenu from './AppMenu.vue'
import AppDialog from './AppDialog.vue'
import AppDrawer from './AppDrawer.vue'
import AppConfirmPopup from './AppConfirmPopup.vue'
import AppDataTable from './AppDataTable.vue'
import AppColumn from './AppColumn.vue'
import AppTabs from './AppTabs.vue'
import AppTabList from './AppTabList.vue'
import AppPopover from './AppPopover.vue'
import AppTabPanels from './AppTabPanels.vue'
import AppTabPanel from './AppTabPanel.vue'

beforeAll(() => {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: () => ({
      matches: false,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    }),
  })
})

describe('Shared Overlay & Structural Wrappers', () => {
  it('renders AppMenu and exposes toggle, show, hide methods', () => {
    const wrapper = mount(AppMenu, {
      global: { plugins: [PrimeVue] },
      props: {
        model: [{ label: 'Item 1' }],
        popup: true,
      },
    })
    expect(wrapper.exists()).toBe(true)
    const vm = wrapper.vm as {
      toggle: (e: Event) => void
      show: (e: Event) => void
      hide: () => void
    }
    expect(typeof vm.toggle).toBe('function')
    expect(typeof vm.show).toBe('function')
    expect(typeof vm.hide).toBe('function')
    const evt = new MouseEvent('click')
    vm.toggle(evt)
    vm.show(evt)
    vm.hide()
  })

  it('renders AppDialog and handles visible updates and slots', () => {
    const wrapper = mount(AppDialog, {
      global: { plugins: [PrimeVue] },
      props: { visible: true, header: 'Test Dialog' },
      slots: {
        header: 'Custom Header',
        default: 'Dialog Content',
        footer: '<button>OK</button>',
      },
    })
    expect(wrapper.exists()).toBe(true)
    const child = wrapper.findComponent({ name: 'Dialog' })
    if (child.exists()) {
      child.vm.$emit('update:visible', false)
      child.vm.$emit('hide')
      child.vm.$emit('show')
      expect(wrapper.emitted('update:visible')).toBeTruthy()
      expect(wrapper.emitted('hide')).toBeTruthy()
      expect(wrapper.emitted('show')).toBeTruthy()
    }
  })

  it('renders AppDrawer and handles visible updates and slots', () => {
    const wrapper = mount(AppDrawer, {
      global: { plugins: [PrimeVue] },
      props: { visible: true, header: 'Test Drawer' },
      slots: {
        header: 'Drawer Header',
        default: 'Drawer Content',
      },
    })
    expect(wrapper.exists()).toBe(true)
    const child = wrapper.findComponent({ name: 'Drawer' })
    if (child.exists()) {
      child.vm.$emit('update:visible', false)
      child.vm.$emit('hide')
      child.vm.$emit('show')
      expect(wrapper.emitted('update:visible')).toBeTruthy()
      expect(wrapper.emitted('hide')).toBeTruthy()
      expect(wrapper.emitted('show')).toBeTruthy()
    }
  })

  it('renders AppDataTable and AppColumn with slots and events', () => {
    const wrapper = mount(AppDataTable, {
      global: { plugins: [PrimeVue] },
      props: {
        value: [{ id: 1, name: 'Item 1' }],
        rows: 5,
        paginator: true,
      },
      slots: {
        default: '<div class="custom-col">Column Content</div>',
        empty: '<div>No records</div>',
      },
    })
    expect(wrapper.exists()).toBe(true)
    const col = mount(AppColumn, {
      global: { plugins: [PrimeVue] },
      props: { field: 'name', header: 'Name' },
    })
    expect(col.exists()).toBe(true)

    const child = wrapper.findComponent({ name: 'DataTable' })
    if (child.exists()) {
      child.vm.$emit('update:selection', [])
      child.vm.$emit('page', { first: 0, rows: 5, page: 0, pageCount: 1 })
      child.vm.$emit('sort', { sortField: 'id', sortOrder: 1, multiSortMeta: [] })
      child.vm.$emit('filter', { filters: {} })
      child.vm.$emit('rowClick', { originalEvent: new Event('click'), data: {}, index: 0 })
      child.vm.$emit('row-click', { originalEvent: new Event('click'), data: {}, index: 0 })
      expect(wrapper.emitted('update:selection')).toBeTruthy()
      expect(wrapper.emitted('page')).toBeTruthy()
      expect(wrapper.emitted('sort')).toBeTruthy()
      expect(wrapper.emitted('filter')).toBeTruthy()
      expect(wrapper.emitted('rowClick')).toBeTruthy()
      expect(wrapper.emitted('row-click')).toBeTruthy()
    }
  })

  it('renders AppTabs hierarchy and AppConfirmPopup', () => {
    const popup = mount(AppConfirmPopup, { global: { plugins: [PrimeVue] } })
    expect(popup.exists()).toBe(true)

    const tabsWrapper = mount(AppTabs, {
      global: { plugins: [PrimeVue] },
      props: { value: 'tab1' },
      slots: {
        default: '<div>Tabs</div>',
      },
    })
    expect(tabsWrapper.exists()).toBe(true)
    const child = tabsWrapper.findComponent({ name: 'Tabs' })
    if (child.exists()) {
      child.vm.$emit('update:value', 'tab2')
      expect(tabsWrapper.emitted('update:value')).toBeTruthy()
    }

    const tabList = mount(AppTabs, {
      global: { plugins: [PrimeVue] },
      props: { value: 'users' },
      slots: {
        default: () =>
          h(AppTabList, {
            tabs: [
              { value: 'users', title: 'Users', icon: 'pi pi-users' },
              { value: 'roles', title: 'Roles' },
            ],
            selectedValue: 'users',
          }),
      },
    })
    expect(tabList.findAll('[role="tab"]')).toHaveLength(2)
    expect(tabList.text()).toContain('Users')
    expect(tabList.find('.pi-users').exists()).toBe(true)

    const panels = mount(AppTabPanels, {
      global: { plugins: [PrimeVue] },
      slots: { default: '<div>Panels</div>' },
    })
    expect(panels.exists()).toBe(true)

    const panel = mount(AppTabPanel, {
      global: { plugins: [PrimeVue] },
      props: { value: 'tab1' },
      slots: { default: '<div>Panel 1</div>' },
    })
    expect(panel.exists()).toBe(true)
  })

  it('renders AppPopover and forwards toggle, show and hide to the PrimeVue popover', () => {
    const wrapper = mount(AppPopover, {
      global: { plugins: [PrimeVue] },
      slots: { default: '<p>Popover body</p>' },
    })
    const inner = wrapper.vm.popoverRef as unknown as Record<string, (e?: Event) => void>
    const toggle = vi.spyOn(inner, 'toggle').mockImplementation(() => {})
    const show = vi.spyOn(inner, 'show').mockImplementation(() => {})
    const hide = vi.spyOn(inner, 'hide').mockImplementation(() => {})
    const event = new Event('click')

    wrapper.vm.toggle(event)
    wrapper.vm.show(event)
    wrapper.vm.hide()

    expect(toggle).toHaveBeenCalledWith(event)
    expect(show).toHaveBeenCalledWith(event)
    expect(hide).toHaveBeenCalled()
  })

  it('keeps PrimeVue defaults for dialog and drawer controls when props are omitted', () => {
    const dialog = mount(AppDialog, { global: { plugins: [PrimeVue] }, props: { visible: false } })
    const innerDialog = dialog.findComponent({ name: 'Dialog' })
    expect(innerDialog.props('closable')).toBe(true)
    expect(innerDialog.props('closeOnEscape')).toBe(true)

    const drawer = mount(AppDrawer, { global: { plugins: [PrimeVue] }, props: { visible: false } })
    const innerDrawer = drawer.findComponent({ name: 'Drawer' })
    expect(innerDrawer.props('showCloseIcon')).toBe(true)
    expect(innerDrawer.props('dismissable')).toBe(true)
    expect(innerDrawer.props('modal')).toBe(true)
  })

  it('still lets callers turn the close controls off', () => {
    const dialog = mount(AppDialog, {
      global: { plugins: [PrimeVue] },
      props: { visible: false, closable: false, closeOnEscape: false },
    })
    expect(dialog.findComponent({ name: 'Dialog' }).props('closable')).toBe(false)
    expect(dialog.findComponent({ name: 'Dialog' }).props('closeOnEscape')).toBe(false)

    const drawer = mount(AppDrawer, {
      global: { plugins: [PrimeVue] },
      props: { visible: false, showCloseIcon: false },
    })
    expect(drawer.findComponent({ name: 'Drawer' }).props('showCloseIcon')).toBe(false)
  })
})
