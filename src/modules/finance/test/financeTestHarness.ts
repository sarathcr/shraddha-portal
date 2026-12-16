/**
 * Test harness for finance views: the API runs through the real mock interceptor routes, so
 * view specs exercise the views, composables, services and the mock contract together.
 */
import { defineComponent, h } from 'vue'
import { flushPromises, mount, type DOMWrapper, type VueWrapper } from '@vue/test-utils'
import { createMemoryHistory, createRouter, RouterView, type Router } from 'vue-router'
import PrimeVue from 'primevue/config'
import { ActionMenuStub } from './actionMenuStub'
export { financePerms } from './financeMockApi'
import FundGroupListView from '../views/FundGroupListView.vue'
import FundGroupDetailView from '../views/FundGroupDetailView.vue'
import FundCollectionView from '../views/FundCollectionView.vue'
import MonthlyContributionDetailView from '../views/MonthlyContributionDetailView.vue'
import VoluntaryContributionDetailView from '../views/VoluntaryContributionDetailView.vue'
import GeneralSettingsView from '../views/GeneralSettingsView.vue'

const passthrough = (tag = 'div') =>
  defineComponent({
    inheritAttrs: true,
    setup:
      (_props, { slots }) =>
      () =>
        h(tag, slots.default?.()),
  })

const BaseTableStub = defineComponent({
  name: 'BaseTable',
  props: ['columns', 'rows', 'loading', 'rowClickable', 'lazy'],
  emits: ['row-click'],
  setup(props, { slots, emit }) {
    return () =>
      h(
        'div',
        { class: 'base-table' },
        props.loading
          ? [h('div', { class: 'table-loading' })]
          : (props.rows as Record<string, unknown>[]).map((row) =>
              h(
                'div',
                {
                  class: 'table-row',
                  'data-row': String(row.id),
                  onClick: () => emit('row-click', row),
                },
                [
                  ...(props.columns as { key: string }[]).map((column) =>
                    h(
                      'span',
                      { class: `cell-${column.key}` },
                      slots[`body-${column.key}`]?.({ row }) ?? String(row[column.key] ?? ''),
                    ),
                  ),
                  h(
                    'span',
                    { class: 'cell-actions', onClick: (e: Event) => e.stopPropagation() },
                    slots.actions?.({ row }),
                  ),
                ],
              ),
            ),
      )
  },
})

const RecordActionMenuStub = defineComponent({
  props: {
    title: String,
    canView: Boolean,
    canUpdate: Boolean,
    canDelete: Boolean,
    canViewHistory: Boolean,
  },
  emits: ['view', 'edit', 'delete', 'history'],
  setup:
    (props, { emit }) =>
    () => {
      const item = (show: boolean, label: string, event: 'view' | 'edit' | 'delete' | 'history') =>
        show ? h('button', { 'data-action': label, onClick: () => emit(event) }, label) : null
      return h('span', { class: 'action-menu' }, [
        item(props.canView, 'View', 'view'),
        item(props.canUpdate, 'Edit', 'edit'),
        item(props.canViewHistory, 'History', 'history'),
        item(props.canDelete, 'Delete', 'delete'),
      ])
    },
})

const HistoryDrawerStub = defineComponent({
  name: 'HistoryDrawer',
  props: ['visible', 'historyData', 'loading', 'error', 'title', 'subject'],
  setup: (props) => () =>
    props.visible
      ? h('div', { class: 'history-drawer', 'data-title': props.title }, [
          ...((props.historyData ?? []) as { id: string; description?: string }[]).map((entry) =>
            h('p', { class: 'history-entry' }, entry.description ?? ''),
          ),
        ])
      : null,
})

const AppDialogStub = defineComponent({
  props: ['visible', 'header'],
  emits: ['update:visible'],
  setup:
    (props, { slots }) =>
    () =>
      props.visible
        ? h('div', { class: 'dialog', 'data-header': props.header }, [
            slots.default?.(),
            slots.footer?.(),
          ])
        : null,
})

const AppTabsStub = defineComponent({
  name: 'AppTabs',
  props: ['value'],
  emits: ['update:value'],
  setup:
    (_props, { slots }) =>
    () =>
      h('div', { class: 'tabs' }, slots.default?.()),
})

const AppTabListStub = defineComponent({
  props: ['tabs', 'selectedValue'],
  setup(props) {
    return () =>
      h(
        'div',
        { class: 'tab-list' },
        (props.tabs as { value: string; title: string }[]).map((tab) =>
          h(
            'button',
            { 'data-tab': tab.value, 'aria-selected': String(tab.value === props.selectedValue) },
            tab.title,
          ),
        ),
      )
  },
})

const AppSelectStub = defineComponent({
  props: ['modelValue', 'options', 'optionLabel', 'optionValue'],
  emits: ['update:modelValue'],
  setup: (props) => () =>
    h('div', { class: 'app-select', 'data-value': String(props.modelValue ?? '') }),
})

const PageLayoutStub = defineComponent({
  props: ['title', 'backLabel', 'subtitle'],
  emits: ['back'],
  setup:
    (props, { slots, emit }) =>
    () =>
      h('div', [
        props.backLabel
          ? h('button', { 'data-testid': 'page-back', onClick: () => emit('back') })
          : null,
        h('h1', props.title),
        h('div', { class: 'page-actions' }, slots.actions?.()),
        slots.default?.(),
      ]),
})

export const FINANCE_STUBS = {
  AppToast: true,
  AppDialog: AppDialogStub,
  BaseTable: BaseTableStub,
  RecordActionMenu: RecordActionMenuStub,
  ActionMenu: ActionMenuStub,
  HistoryDrawer: HistoryDrawerStub,
  AppTabs: AppTabsStub,
  AppTabList: AppTabListStub,
  AppTabPanels: passthrough(),
  AppTabPanel: passthrough(),
  AppSelect: AppSelectStub,
  AppMultiSelect: AppSelectStub,
  PageLayout: PageLayoutStub,
  AppSkeleton: { template: '<div class="skeleton" />' },
  AppDatePicker: { template: '<div class="date-picker" />' },
}

const FINANCE_ROUTES = [
  { path: '/admin/finance/fund-groups', component: FundGroupListView },
  {
    path: '/admin/finance/fund-groups/:id',
    component: FundGroupDetailView,
  },
  {
    path: '/admin/finance/fund-collection',
    component: FundCollectionView,
  },
  {
    path: '/admin/finance/fund-collection/monthly/:month',
    component: MonthlyContributionDetailView,
  },
  {
    path: '/admin/finance/fund-collection/voluntary/:id',
    component: VoluntaryContributionDetailView,
  },
  { path: '/settings/general', component: GeneralSettingsView },
]

/** Lets pending navigation, lazy components and API promises settle */
export const settle = async (): Promise<void> => {
  for (let i = 0; i < 4; i += 1) {
    await flushPromises()
    await new Promise((resolve) => setTimeout(resolve, 0))
  }
}

export const mountFinance = async (
  url: string,
): Promise<{ wrapper: VueWrapper; router: Router }> => {
  const router = createRouter({ history: createMemoryHistory(), routes: FINANCE_ROUTES })
  await router.push(url)
  await router.isReady()
  const wrapper = mount(defineComponent({ render: () => h(RouterView) }), {
    global: { plugins: [router, PrimeVue], stubs: FINANCE_STUBS },
  })
  await settle()
  return { wrapper, router }
}

/** Data attributes of the visible buttons, e.g. `data-action` or `data-testid` */
export const buttonsBy = (
  wrapper: Pick<VueWrapper, 'findAll'> | Pick<DOMWrapper<Element>, 'findAll'>,
  attribute: string,
): string[] =>
  wrapper.findAll(`[${attribute}]`).map((element) => element.attributes(attribute) ?? '')
