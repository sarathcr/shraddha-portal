import { computed, ref, onMounted, watch } from 'vue'
import { useForm, useField } from 'vee-validate'
import { useToast } from 'primevue/usetoast'
import type {
  Committee,
  CommitteeFormData,
  CommitteeUser,
} from '@/modules/committee/types/committee.types'
import {
  committeeRoles,
  getRolesData,
  getUsersData,
  useCommittee,
  ACTIVE_COMMITTEE_WARNING,
} from './useCommitte'
import { committeeSchema, type CommitteePeriod } from '../schemas/committeeSchema'
import { formatDateForCommitteeAPI, parseDDMMYYYY } from '@/shared/utils/dateUtils'
import { CommitteeRoles } from '@/shared/constants/committeeRoles.enum'
import type { OptionItem } from '@/modules/roles/types/user.types'
import {
  deriveCommitteeYear,
  filterAllowedCommitteeUsers,
  formatRoleName,
  getInitialCommitteeData,
  getMandatoryRoleIds,
  hasCommitteeChanged,
  withMandatoryRoles,
} from '../utils/committeeFormHelpers'

export interface CommitteeFormProps {
  coremembers: { label: string; value: string }[]
  executivemembers: { label: string; value: string }[]
  committee?: Committee | null
  hasActiveCommittee?: boolean
  otherPeriods?: CommitteePeriod[]
}

export interface CommitteeFormEmit {
  (e: 'submit', payload: Committee): void
  (e: 'cancel'): void
}

export function useCommitteeFormData(props: CommitteeFormProps, emit: CommitteeFormEmit) {
  const toast = useToast()
  const isLoadingCoremembers = ref(true)
  const isLoadingExecutiveMemebers = ref(true)
  const isSubmitted = ref(false)
  const isSubmitting = ref(false)
  const roleError = ref<string | null>(null)
  const isEditMode = ref(!!props.committee?.id)
  const { handleSubmit } = useForm<CommitteeFormData>({
    validationSchema: committeeSchema(isEditMode.value, props.otherPeriods ?? []),
  })
  const { value: startDate, errorMessage: startDateError } = useField<Date | null>('startDate')
  const {
    value: endDate,
    errorMessage: endDateError,
    validate: validateEndDate,
  } = useField<Date | null>('endDate')
  const startDateTouched = ref(false)
  const endDateTouched = ref(false)
  const showStartDateError = computed(
    () => (isSubmitted.value || startDateTouched.value) && !!startDateError.value,
  )
  const showEndDateError = computed(
    () => (isSubmitted.value || endDateTouched.value) && !!endDateError.value,
  )
  const onStartDateInput = async (): Promise<void> => {
    startDateTouched.value = true
    if (endDate.value) {
      endDateTouched.value = true
      await validateEndDate()
    }
  }
  const { value: isActive } = useField<boolean>('isActive')
  const { value: coreMembers, errorMessage: coreMembersError } =
    useField<CommitteeUser[]>('coreMembers')
  const { value: executiveMembers, errorMessage: executiveMembersError } =
    useField<CommitteeUser[]>('executiveMembers')
  const committeeYear = computed(() => deriveCommitteeYear(startDate.value, endDate.value))
  const roleOptions = ref<{ label: string; value: string; disabled?: boolean }[]>([])
  const mandatoryRoleIds = ref<string[]>([])
  const selectedCoreRoleIds = ref<string[]>([])
  const roleUserErrors = ref<Record<string, string>>({})
  const executiveRole = ref<{ id: string; name: string } | null>(null)
  const selectedCoreMembers = ref<Record<string, string>>({})
  const selectedExecutiveMember = ref<string[]>([])
  const userOptions = ref<{ label: string; value: string }[]>([])

  const { addCommittee, handleEdit } = useCommittee()
  const originalCommittee = ref<Committee | null>(null)

  onMounted(async () => {
    try {
      await loadLookups()
    } finally {
      isLoadingCoremembers.value = false
      isLoadingExecutiveMemebers.value = false
    }
  })

  const loadLookups = async (): Promise<void> => {
    const [, allUsers] = await Promise.all([getRolesData(), getUsersData()])

    userOptions.value = filterAllowedCommitteeUsers(allUsers)
    const normalize = (s: string) => s.replace(/\s+/g, '').toLowerCase()
    mandatoryRoleIds.value = getMandatoryRoleIds(committeeRoles.value)
    roleOptions.value = committeeRoles.value.map((r) => ({
      label: formatRoleName(r.label),
      value: r.value,
      disabled: mandatoryRoleIds.value.includes(r.value),
    }))
    const exec = committeeRoles.value.find(
      (r) => normalize(r.label) === normalize(CommitteeRoles.ExecutiveMember),
    )
    executiveRole.value = exec ? { id: exec.value, name: formatRoleName(exec.label) } : null
  }

  watch(
    [selectedCoreMembers, selectedCoreRoleIds],
    () => {
      coreMembers.value = selectedCoreRoleIds.value
        .filter((roleId) => selectedCoreMembers.value[roleId])
        .map((roleId) => ({ roleId, userId: selectedCoreMembers.value[roleId] }))
    },
    { deep: true },
  )

  // President, Secretary and Treasurer are always selected, so their user fields show from the start
  watch(
    [selectedCoreRoleIds, mandatoryRoleIds],
    ([ids, mandatory]) => (selectedCoreRoleIds.value = withMandatoryRoles(ids, mandatory)),
    { immediate: true },
  )

  watch(selectedCoreRoleIds, (ids) => {
    for (const roleId of Object.keys(selectedCoreMembers.value)) {
      if (!ids.includes(roleId)) delete selectedCoreMembers.value[roleId]
    }
  })

  watch(selectedExecutiveMember, (val) => {
    executiveMembers.value = val.map((userId) => ({
      userId,
      roleId: executiveRole.value?.id ?? '',
    }))
  })

  watch(
    [selectedCoreMembers, selectedExecutiveMember],
    () => {
      const selectedUsers = new Set<string>()
      let duplicateFound = false

      for (const userId of Object.values(selectedCoreMembers.value)) {
        if (!userId) continue
        if (selectedUsers.has(userId)) {
          duplicateFound = true
          break
        }
        selectedUsers.add(userId)
      }

      for (const userId of selectedExecutiveMember.value) {
        if (!userId) continue
        if (selectedUsers.has(userId)) {
          duplicateFound = true
          break
        }
        selectedUsers.add(userId)
      }

      roleError.value = duplicateFound ? 'A user cannot be assigned to multiple roles.' : null
    },
    { deep: true },
  )

  watch(
    [(): Committee | null | undefined => props.committee, (): number => userOptions.value.length],
    ([newCommittee, userCount]: [Committee | null | undefined, number]): void => {
      if (!newCommittee || userCount === 0) {
        originalCommittee.value = JSON.parse(JSON.stringify(newCommittee))
        const initial = getInitialCommitteeData()
        startDate.value = initial.startDate
        endDate.value = initial.endDate
        isActive.value = initial.isActive
        selectedCoreMembers.value = initial.selectedCoreMembers
        selectedCoreRoleIds.value = []
        selectedExecutiveMember.value = initial.selectedExecutiveMember
        return
      }
      startDate.value = parseDDMMYYYY(newCommittee.startDate ?? undefined)
      endDate.value = parseDDMMYYYY(newCommittee.endDate ?? undefined)
      isActive.value = newCommittee.isActive ?? false

      selectedCoreMembers.value = {}
      for (const member of newCommittee.coreMembers ?? []) {
        if (member.roleId && member.userId) selectedCoreMembers.value[member.roleId] = member.userId
      }
      selectedCoreRoleIds.value = Object.keys(selectedCoreMembers.value)

      selectedExecutiveMember.value = (newCommittee.executiveMembers ?? [])
        .map((m) => m.userId)
        .filter(Boolean)
    },
    { immediate: true },
  )

  const getAvailableUsers = (currentRoleId?: string): OptionItem[] => {
    const selectedIds = new Set([
      ...Object.entries(selectedCoreMembers.value)
        .filter(([roleId]) => roleId !== currentRoleId)
        .map(([, userId]) => userId),
      ...selectedExecutiveMember.value,
    ])
    return userOptions.value.filter(
      (u) =>
        !selectedIds.has(u.value) ||
        (currentRoleId
          ? selectedCoreMembers.value[currentRoleId] === u.value
          : selectedExecutiveMember.value.includes(u.value)),
    )
  }

  const isCommitteeChanged = (): boolean => {
    return hasCommitteeChanged(
      props.committee,
      originalCommittee.value,
      {
        startDate: startDate.value,
        endDate: endDate.value,
        isActive: isActive.value,
        selectedCoreMembers: selectedCoreMembers.value,
        selectedExecutiveMember: selectedExecutiveMember.value,
      },
      userOptions.value,
    )
  }

  const roleLabel = (roleId: string): string =>
    roleOptions.value.find((r) => r.value === roleId)?.label ?? ''

  const submitCommittee = async (): Promise<void> => {
    const apiPayload = {
      id: props.committee?.id ?? '',
      year: committeeYear.value,
      startDate: startDate.value ? formatDateForCommitteeAPI(startDate.value) : null,
      endDate: endDate.value ? formatDateForCommitteeAPI(endDate.value) : null,
      isActive: isActive.value,
      coreMembers: coreMembers.value,
      executiveMembers: executiveMembers.value,
    }

    isSubmitting.value = true
    try {
      const result = props.committee?.id
        ? await handleEdit(apiPayload)
        : await (
            await addCommittee(apiPayload)
          )?.data

      if (result) emit('submit', result)
    } finally {
      isSubmitting.value = false
    }
  }

  const onSubmit = async (): Promise<void> => {
    isSubmitted.value = true

    roleUserErrors.value = {}
    for (const roleId of selectedCoreRoleIds.value) {
      if (!selectedCoreMembers.value[roleId])
        roleUserErrors.value[roleId] = 'This field is required'
    }
    const isValid = await handleSubmit(() => true)()
    if (!isValid || roleError.value || Object.keys(roleUserErrors.value).length) return

    if (isActive.value && props.hasActiveCommittee) {
      toast.add({
        severity: 'warn',
        summary: 'Warning',
        detail: ACTIVE_COMMITTEE_WARNING,
        life: 3000,
      })
      return
    }

    if (isEditMode.value && !isCommitteeChanged()) {
      toast.add({
        severity: 'info',
        summary: 'No Changes',
        detail: 'No modifications were made.',
        life: 3000,
      })
      return
    }

    await submitCommittee()
  }

  return {
    committeeYear,
    coreMembersError,
    endDate,
    endDateError,
    endDateTouched,
    executiveMembersError,
    executiveRole,
    getAvailableUsers,
    isActive,
    isEditMode,
    isLoadingCoremembers,
    isLoadingExecutiveMemebers,
    isSubmitted,
    onStartDateInput,
    onSubmit,
    roleError,
    roleLabel,
    roleOptions,
    roleUserErrors,
    selectedCoreMembers,
    selectedCoreRoleIds,
    selectedExecutiveMember,
    showEndDateError,
    showStartDateError,
    startDate,
    startDateError,
    isSubmitting,
  }
}
