import * as yup from 'yup'

export interface CommitteeFormData {
  startDate: Date | null
  endDate: Date | null
  coreMembers: { userId: string; roleId: string }[]
  executiveMembers: { userId: string; roleId: string }[]
}

export interface CommitteePeriod {
  startDate: Date
  endDate: Date
}

const overlaps = (start: Date, end: Date, others: CommitteePeriod[]): boolean =>
  others.some((o) => start <= o.endDate && end >= o.startDate)

export const committeeSchema = (
  isEdit = false,
  otherPeriods: CommitteePeriod[] = [],
): yup.ObjectSchema<CommitteeFormData> =>
  yup
    .object({
      startDate: (isEdit
        ? yup.date().nullable().defined()
        : yup.date().required('Start date is required').defined()
      ).test(
        'no-overlap',
        'Committee period overlaps with an existing committee',
        function (value) {
          const end = this.parent.endDate
          if (!value || !end) return true
          return !overlaps(value, end, otherPeriods)
        },
      ),
      endDate: yup
        .date()
        .required('End date is required')
        .test(
          'minimum-one-year',
          'End date must be at least 1 year after start date',
          function (value) {
            const startDate = this.parent.startDate
            if (!startDate || !value) return false
            const minDate = new Date(startDate)
            minDate.setFullYear(minDate.getFullYear() + 1)
            return value >= minDate
          },
        )
        .test('maximum-one-year', 'Committee period cannot be more than 1 year', function (value) {
          const startDate = this.parent.startDate
          if (!startDate || !value) return true
          const maxDate = new Date(startDate)
          maxDate.setFullYear(maxDate.getFullYear() + 1)
          return value <= maxDate
        })
        .test(
          'consecutive-years',
          'End year must be one year after the start year (e.g. 2021-2022)',
          function (value) {
            const startDate = this.parent.startDate
            if (!startDate || !value) return true
            return value.getFullYear() === startDate.getFullYear() + 1
          },
        )
        .test(
          'no-overlap',
          'Committee period overlaps with an existing committee',
          function (value) {
            const start = this.parent.startDate
            if (!start || !value) return true
            return !overlaps(start, value, otherPeriods)
          },
        )
        .defined(),

      coreMembers: yup
        .array()
        .of(
          yup.object({
            userId: yup.string().required('User is required').defined(),
            roleId: yup.string().required('Role is required').defined(),
          }),
        )
        .min(3, 'Select at least 3 core members')
        .defined(),

      executiveMembers: yup
        .array()
        .of(
          yup.object({
            userId: yup.string().required('User is required').defined(),
            roleId: yup.string().required('Role is required').defined(),
          }),
        )
        .min(1, 'At least one Executive Member is required')
        .defined(),
    })
    .defined()
