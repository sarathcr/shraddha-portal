import * as yup from 'yup'

export const eventFormSchema = yup.object({
  name: yup
    .string()
    .trim()
    .required('Event name is required')
    .min(2, 'Event name must be at least 2 characters')
    .matches(/^[a-zA-Z0-9 ]+$/, 'Event name can only contain letters, numbers and spaces'),
  description: yup
    .string()
    .trim()
    .required('Description is required')
    .min(2, 'Description must be at least 10 characters'),
  eventTypeId: yup.string().trim().required('Select an event type'),
  requestId: yup.string().optional(),
  committeeId: yup.string().required('Select a committee'),
  startTime: yup
    .string()
    .trim()
    .required('Start time is required')
    .matches(/^\d{2}:\d{2}$/, 'Enter a valid start time'),
  endTime: yup
    .string()
    .trim()
    .required('End time is required')
    .matches(/^\d{2}:\d{2}$/, 'Enter a valid end time'),
  venue: yup
    .string()
    .trim()
    .required('Venue is required')
    .min(2, 'Venue must be at least 2 characters'),
  startDate: yup.date().required('Start date is required'),
  endDate: yup
    .date()
    .nullable()
    .required('End date is required')
    .min(yup.ref('startDate'), 'End date cannot be before start date'),
  status: yup.string().required('Select a status'),
})
