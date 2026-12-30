/** Stubs shared by the Request and Approval list view specs. */
export const LIST_STUBS = {
  PageLayout: {
    template: '<div><h1>{{ title }}</h1><slot /></div>',
    props: ['title'],
  },
  TableSearch: {
    template:
      '<form role="search" class="table-search-stub" @submit.prevent="$emit(\'search\', modelValue.trim())"><input :id="inputId" :data-testid="inputId" :value="modelValue" @input="$emit(\'update:modelValue\', $event.target.value)" /><button type="submit">Search</button></form>',
    props: ['modelValue', 'inputId', 'placeholder'],
    emits: ['update:modelValue', 'search'],
  },
  AppButton: {
    template:
      '<button class="app-button" :disabled="disabled" @click="$emit(\'click\', $event)"><slot>{{ label }}</slot></button>',
    props: ['label', 'disabled', 'loading', 'icon'],
    emits: ['click'],
  },
  BaseTable: {
    name: 'BaseTable',
    template: `
      <div class="base-table-stub">
        <div
          v-for="row in rows"
          :key="row.id"
          class="table-row"
          :data-testid="'table-row-' + row.id"
          @click="$emit('row-click', row)"
        >
          <slot name="body-title" :row="row"><span>{{ row.title }}</span></slot>
          <slot name="body-createdBy" :row="row"><span class="requester">{{ row.createdBy }}</span></slot>
          <slot name="body-status" :row="row"><span class="status">{{ row.status }}</span></slot>
          <slot name="actions" :row="row"></slot>
        </div>
      </div>
    `,
    props: [
      'columns',
      'rows',
      'loading',
      'rowClickable',
      'totalRecords',
      'rowsPerPage',
      'initialFirst',
      'lazy',
    ],
    emits: ['row-click', 'lazy:load'],
  },
  // Renders one button per enabled item, so specs can check the listed actions and their events
  RecordActionMenu: {
    name: 'RecordActionMenu',
    template: `
      <div class="record-action-menu-stub" :data-testid="$attrs['data-testid']" :title="title">
        <button v-if="canView" :data-testid="$attrs['data-testid'] + '-view'" @click.stop="$emit('view')">View</button>
        <button v-if="canUpdate" :data-testid="$attrs['data-testid'] + '-edit'" @click.stop="$emit('edit')">Edit</button>
        <button v-if="canDelete" :data-testid="$attrs['data-testid'] + '-delete'" @click.stop="$emit('delete')">Delete</button>
      </div>
    `,
    props: {
      title: String,
      canView: Boolean,
      canUpdate: Boolean,
      canViewHistory: Boolean,
      canDelete: Boolean,
    },
    emits: ['view', 'edit', 'history', 'delete'],
  },
  AppSelect: {
    name: 'AppSelect',
    template:
      '<div class="select-stub" :data-testid="$attrs[\'data-testid\']"><slot name="value" :value="modelValue" /></div>',
    props: ['modelValue', 'options'],
    emits: ['update:modelValue'],
  },
}
