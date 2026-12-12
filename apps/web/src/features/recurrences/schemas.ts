import z from 'zod/v3'
import {
  recurrenceFrequencySchema,
  recurrenceStatusSchema,
  recurrenceTypeSchema,
} from '@/interfaces/recurrence'

export const recurrenceSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  description: z.string().optional(),
  type: recurrenceTypeSchema,
  category: z.string().uuid(),
  amount: z.number().min(0.01, 'Amount must be greater than 0'),
  status: recurrenceStatusSchema,
  frequency: recurrenceFrequencySchema,
  interval: z
    .number()
    .int('Interval must be a whole number')
    .min(1, 'Interval must be at least 1'),
  startDate: z.string().min(1, 'Start recurrence date is required'),
  endDate: z.string().optional(),
})

export type RecurrenceData = z.infer<typeof recurrenceSchema>
