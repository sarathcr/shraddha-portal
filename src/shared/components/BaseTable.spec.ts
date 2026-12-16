import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import PrimeVue from 'primevue/config'
import BaseTable from './BaseTable.vue'
import type { ColumnDef, RowData } from '@/shared/types/baseTable.types'

describe('BaseTable.vue', () => {
  const sampleColumns: ColumnDef[] = [
    { key: 'title', label: 'Title', sortable: true, filterable: true },
    { key: 'status', label: 'Status', sortable: false, filterable: false },
  ]

  const sampleRows: RowData[] = [
    { id: '1', title: 'Task 1', status: 'Pending' },
    { id: '2', title: 'Task 2', status: 'Completed' },
  ]

  function createWrapper(props: Partial<InstanceType<typeof BaseTable>['$props']> = {}) {
    return mount(BaseTable, {
      global: {
        plugins: [PrimeVue],
      },
      props: {
        columns: sampleColumns,
        rows: sampleRows,
        totalRecords: sampleRows.length,
        loading: false,
        ...props,
      },
    })
  }

  it('renders table rows and columns correctly', () => {
    const wrapper = createWrapper()
    expect(wrapper.exists()).toBe(true)
    expect(wrapper.text()).toContain('Task 1')
    expect(wrapper.text()).toContain('Task 2')
  })

  it('supports rowClickable without crashing', async () => {
    const onRowClick = vi.fn()
    const wrapper = createWrapper({
      rowClickable: true,
      'onRow-click': onRowClick,
    })
    expect(wrapper.classes()).toContain('is-clickable')
    expect(wrapper.exists()).toBe(true)
  })

  it('renders empty state when rows are empty', () => {
    const wrapper = createWrapper({ rows: [], totalRecords: 0 })
    expect(wrapper.text()).toContain('No records found')
  })

  it('starts on the page given by initialFirst', () => {
    const onLoad = vi.fn()
    createWrapper({ initialFirst: 20, rowsPerPage: 10, totalRecords: 30, 'onLazy:load': onLoad })
    expect(onLoad).toHaveBeenCalledWith(expect.objectContaining({ first: 20, rows: 10 }))
  })

  it('renders loading skeleton when loading prop is true', () => {
    const wrapper = createWrapper({ loading: true })
    expect(wrapper.findComponent({ name: 'BaseTableSkeleton' }).exists()).toBe(true)
  })

  it('renders table-header slot when provided', () => {
    const wrapper = mount(BaseTable, {
      global: {
        plugins: [PrimeVue],
      },
      props: {
        columns: sampleColumns,
        rows: sampleRows,
        loading: false,
      },
      slots: {
        'table-header': '<div data-testid="custom-header">Custom Header</div>',
      },
    })
    expect(wrapper.find('[data-testid="custom-header"]').text()).toBe('Custom Header')
  })

  it('renders actions slot when provided', () => {
    const wrapper = mount(BaseTable, {
      global: {
        plugins: [PrimeVue],
      },
      props: {
        columns: sampleColumns,
        rows: sampleRows,
        loading: false,
      },
      slots: {
        actions: '<button class="custom-action">Edit</button>',
      },
    })
    expect(wrapper.text()).toContain('Actions')
    expect(wrapper.findAll('.custom-action').length).toBe(sampleRows.length)
  })
})
