import z from 'zod/v3'
import {
  recurrenceFrequencySchema,
  recurrenceStatusSchema,
  recurrenceTypeSchema,
} from '@/interfaces/recurrence'

export const recurrenceSchema = z.object({
  title: z.string({ message: 'Enter a title' }).min(1, 'Enter a title'),
  description: z.string({ message: 'Enter a valid description' }).optional(),
  type: z.enum(recurrenceTypeSchema.options, {
    errorMap: () => ({ message: 'Select a type' }),
  }),
  category: z
    .string({ message: 'Select a category' })
    .uuid('Select a category'),
  amount: z
    .number({
      required_error: 'Enter an amount',
      invalid_type_error: 'Enter a valid amount',
    })
    .min(0.01, 'Amount must be at least R$ 0,01'),
  status: z.enum(recurrenceStatusSchema.options, {
    errorMap: () => ({ message: 'Select a status' }),
  }),
  frequency: z.enum(recurrenceFrequencySchema.options, {
    errorMap: () => ({ message: 'Select a frequency' }),
  }),
  interval: z
    .number({
      required_error: 'Enter an interval',
      invalid_type_error: 'Interval must be a whole number',
    })
    .int('Interval must be a whole number')
    .min(1, 'Interval must be at least 1'),
  startDate: z
    .string({ message: 'Select a start date' })
    .min(1, 'Select a start date'),
  endDate: z.string({ message: 'Select a valid end date' }).optional(),
})

export type RecurrenceData = z.infer<typeof recurrenceSchema>
