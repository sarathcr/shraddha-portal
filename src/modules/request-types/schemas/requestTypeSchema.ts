import * as yup from 'yup'

export const requestTypeSchema = yup.object({
  name: yup
    .string()
    .trim()
    .required('Name is required')
    .min(2, 'Name must be at least 2 characters')
    .matches(/^[a-zA-Z0-9 ]+$/, 'Name can only contain letters, numbers and spaces'),
  description: yup
    .string()
    .trim()
    .nullable()
    .test('min', 'Description must be at least 2 characters', (v) => !v || v.length >= 2),
  requiresEventLogistics: yup.boolean().default(false),
  isActive: yup.boolean().default(true),
})
