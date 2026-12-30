import { MODULE_IDS } from '@/core/permissions/moduleIds'
/* eslint-disable max-lines-per-function */
import { computed, onMounted, ref, type Ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useEvents } from '@/modules/events/composables/useEvents'
import { useEventFormList } from '@/modules/events/composables/useEventFormList'
import { useModulePermissions } from '@/shared/composables/useModulePermissions'
import { deleteEvent } from '@/modules/events/services/event.services'
import { useAppToast } from '@/shared/composables/useAppToast'

interface EventListViewState {
  deleteDialogVisible: Ref<boolean>
  eventToDelete: Ref<{ id?: string; name: string } | null>
  selectedCommitteeId: Ref<string>
}

const createViewState = (): EventListViewState => ({
  deleteDialogVisible: ref(false),
  eventToDelete: ref<{ id?: string; name: string } | null>(null),
  selectedCommitteeId: ref(''),
})

const resolveRouteContext = (route: ReturnType<typeof useRoute>) => {
  const rawId = route.params.id
  const eventTypeId = rawId && rawId !== 'undefined' ? String(rawId) : ''
  const eventTypeName =
    (Array.isArray(route.query.name) ? route.query.name[0] : route.query.name) ||
    (eventTypeId ? '' : 'All Events')

  return { eventTypeId, eventTypeName }
}

const buildRefreshFilters = (eventTypeId: string, committeeId: string): Record<string, string> => ({
  ...(eventTypeId ? { eventTypeId } : {}),
  ...(committeeId ? { committeeId } : {}),
})

const createDeleteHandlers = (
  state: EventListViewState,
  eventsState: ReturnType<typeof useEvents>,
  eventTypeId: string,
) => {
  const toast = useAppToast()
  const handleDeleteConfirmation = (row: Record<string, unknown>): void => {
    state.eventToDelete.value = {
      id: String(row.id ?? ''),
      name: String(row.name ?? 'this event'),
    }
    state.deleteDialogVisible.value = true
  }

  const onDeleteEvent = async (): Promise<void> => {
    if (!state.eventToDelete.value?.id) return

    try {
      const response = await deleteEvent(state.eventToDelete.value.id)
      const succeeded =
        response.succeeded === true ||
        response.success === true ||
        (typeof response.statusCode === 'number' &&
          response.statusCode >= 200 &&
          response.statusCode < 300)

      if (!succeeded && response.succeeded === false) {
        throw new Error(response.message || 'Unable to delete event.')
      }

      state.deleteDialogVisible.value = false
      state.eventToDelete.value = null
      await eventsState.loadEvents(
        buildRefreshFilters(eventTypeId, state.selectedCommitteeId.value),
      )
      toast.add({
        severity: 'success',
        summary: 'Event deleted',
        detail: 'Event deleted successfully.',
        life: 4000,
      })
    } catch (err) {
      state.deleteDialogVisible.value = false
      state.eventToDelete.value = null
      toast.add({
        severity: 'error',
        summary: 'Delete failed',
        detail: err instanceof Error ? err.message : 'Unable to delete event.',
        life: 5000,
      })
    }
  }

  return { handleDeleteConfirmation, onDeleteEvent }
}

const createCommitteeChangeHandler =
  (state: EventListViewState, eventsState: ReturnType<typeof useEvents>) =>
  async (value: unknown): Promise<void> => {
    const committeeId = String(value ?? '')
    state.selectedCommitteeId.value = committeeId
    await eventsState.loadEvents({ committeeId })
  }

const createCardDeleteHandler =
  (
    eventsState: ReturnType<typeof useEvents>,
    handleDeleteConfirmation: (row: Record<string, unknown>) => void,
  ) =>
  (id?: string): void => {
    const current = eventsState.filteredEvents.value.find((item) => item.id === id)
    if (current) handleDeleteConfirmation(current as unknown as Record<string, unknown>)
  }

const createEventsListRuntime = (
  route: ReturnType<typeof useRoute>,
  router: ReturnType<typeof useRouter>,
) => {
  const permissions = useModulePermissions(MODULE_IDS.Events)
  const readOnlyUser =
    !permissions.canCreate.value && !permissions.canUpdate.value && !permissions.canDelete.value
  const state = createViewState()
  const routeContext = resolveRouteContext(route)
  const eventsState = useEvents(
    routeContext.eventTypeId ? { eventTypeId: routeContext.eventTypeId } : {},
    { readOnly: readOnlyUser },
  )
  const eventFormList = useEventFormList()

  return { permissions, state, routeContext, eventsState, eventFormList, router }
}

const createEventListActions = (
  state: EventListViewState,
  routeContext: { eventTypeId: string },
  route: ReturnType<typeof useRoute>,
  router: ReturnType<typeof useRouter>,
  eventFormList: ReturnType<typeof useEventFormList>,
  eventsState: ReturnType<typeof useEvents>,
  canCreatePermission: Ref<boolean>,
) => {
  const openCreateEventDialog = (): void => {
    if (!canCreatePermission.value) return
    if (
      !canCreateEventForCommittee(eventFormList.committees.value, state.selectedCommitteeId.value)
    )
      return
    void router.push({
      path: '/events/create',
      query: state.selectedCommitteeId.value
        ? { committeeId: state.selectedCommitteeId.value }
        : undefined,
    })
  }

  const handleEditEvent = (row: Record<string, unknown>): void => {
    const id = String(row.id ?? '')
    const status = String(row.status ?? '')
    if (id && !['Completed', 'Cancelled'].includes(status)) {
      void router.push(`/events/${encodeURIComponent(id)}/edit`)
    }
  }

  const handleCardEdit = (id?: string | number): void => {
    if (id !== undefined && id !== null) {
      const event = eventsState.filteredEvents.value.find((item) => String(item.id) === String(id))
      if (!event || ['Completed', 'Cancelled'].includes(event.status)) return
      void router.push(`/events/${encodeURIComponent(String(id))}/edit`)
    }
  }

  const onStatusTabChange = (value: string | number): void => {
    eventsState.selectedStatus.value = String(value) as typeof eventsState.selectedStatus.value
  }

  const navigateToDetail = (id?: string): void => {
    if (id) void router.push(`/events/${encodeURIComponent(id)}`)
  }

  const selectedCommittee = computed(() =>
    findCommitteeById(eventFormList.committees.value, state.selectedCommitteeId.value),
  )
  const canCreateEvent = computed(
    () => canCreatePermission.value && isCommitteeActive(selectedCommittee.value?.isActive),
  )
  const deleteHandlers = createDeleteHandlers(state, eventsState, routeContext.eventTypeId)
  const handleCommitteeChange = createCommitteeChangeHandler(state, eventsState)
  const handleCardDelete = createCardDeleteHandler(
    eventsState,
    deleteHandlers.handleDeleteConfirmation,
  )

  const handleCardHistory = (id?: string | number): void => {
    if (id !== undefined && id !== null) {
      void router.push({
        path: `/events/${encodeURIComponent(String(id))}`,
        query: { tab: 'history' },
      })
    }
  }

  return {
    openCreateEventDialog,
    onStatusTabChange,
    navigateToDetail,
    handleCommitteeChange,
    selectedCommittee,
    canCreateEvent,
    handleCardDelete,
    handleEditEvent,
    handleCardEdit,
    handleCardHistory,
    ...deleteHandlers,
    ...eventsState,
  }
}

export function useEventsListView() {
  const route = useRoute()
  const router = useRouter()
  const { permissions, state, routeContext, eventsState, eventFormList } = createEventsListRuntime(
    route,
    router,
  )

  const {
    openCreateEventDialog,
    onStatusTabChange,
    navigateToDetail,
    selectedCommittee,
    canCreateEvent,
    handleCommitteeChange,
    handleCardDelete,
    handleEditEvent,
    handleCardEdit,
    handleCardHistory,
    ...deleteHandlers
  } = createEventListActions(
    state,
    routeContext,
    route,
    router,
    eventFormList,
    eventsState,
    permissions.canCreate,
  )

  onMounted(async () => {
    await eventFormList.loadCommittees()
    const activeCommittee = eventFormList.committees.value.find((committee) =>
      isCommitteeActive(committee.isActive),
    )
    const committeeId = activeCommittee?.id ?? eventFormList.committees.value[0]?.id ?? ''
    if (committeeId) {
      await handleCommitteeChange(committeeId)
    } else {
      await eventsState.loadEvents({})
    }
  })

  return {
    ...permissions,
    ...routeContext,
    ...state,
    committees: eventFormList.committees,
    committeesLoading: eventFormList.loading,
    openCreateEventDialog,
    onStatusTabChange,
    navigateToDetail,
    handleCommitteeChange,
    handleCardDelete,
    ...deleteHandlers,
    ...eventsState,
    handleEditEvent,
    handleCardEdit,
    handleCardHistory,
    selectedCommittee,
    canCreateEvent,
  }
}

interface CommitteeStatusOption {
  id: string
  isActive?: boolean | string | number
}

export const isCommitteeActive = (status: unknown): boolean =>
  status === true ||
  status === 1 ||
  status === '1' ||
  (typeof status === 'string' && ['true', 'active'].includes(status.toLowerCase()))

export const findCommitteeById = (committees: CommitteeStatusOption[], committeeId: string) =>
  committees.find((committee) => committee.id === committeeId)

export const canCreateEventForCommittee = (
  committees: CommitteeStatusOption[],
  committeeId: string,
): boolean => isCommitteeActive(findCommitteeById(committees, committeeId)?.isActive)
