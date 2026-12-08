import z from 'zod'
import { centsToReal, realToCents } from '../../../utils/amount-converter.ts'
import {
  frequencySchema,
  recurrenceDateSchema,
  recurrenceIntervalSchema,
  recurrenceStatusSchema,
  typeSchema,
} from '../../schemas.ts'

const recurrenceBodyFields = {
  title: z.string().refine((title) => title.trim().length > 0, {
    message: 'Title is required',
  }),
  description: z.string().nullable().optional(),
  type: typeSchema,
  categoryId: z.uuid(),
  amount: z.coerce
    .number()
    .min(0.01, 'Amount must be at least 0.01')
    .transform(realToCents)
    .pipe(z.int32()),
  status: recurrenceStatusSchema,
  frequency: frequencySchema,
  interval: recurrenceIntervalSchema,
  startDate: recurrenceDateSchema,
  endDate: recurrenceDateSchema.optional(),
}

function validateEndDate(
  { startDate, endDate }: { startDate: Date; endDate?: Date },
  ctx: z.RefinementCtx,
) {
  if (endDate && endDate <= startDate) {
    ctx.addIssue({
      code: 'custom',
      message: 'The end date must be after the start date',
      path: ['endDate'],
    })
  }
}

export const updateRecurrenceBodySchema = z
  .object(recurrenceBodyFields)
  .superRefine(validateEndDate)

export const createRecurrenceBodySchema = z
  .object({
    ...recurrenceBodyFields,
    type: typeSchema.default('expense'),
    status: recurrenceStatusSchema.default('active'),
    frequency: frequencySchema.default('monthly'),
  })
  .superRefine(validateEndDate)

export const recurrenceResponseSchema = z.object({
  id: z.uuid(),
  title: z.string(),
  description: z.string().nullable().optional(),
  type: typeSchema,
  category: z
    .object({
      id: z.uuid(),
      name: z.string(),
      color: z.string(),
    })
    .nullable(),
  amount: z.number(),
  status: recurrenceStatusSchema,
  frequency: frequencySchema,
  interval: z.number(),
  startDate: z.date(),
  endDate: z.date().nullable(),
  nextExecutionDate: z.date(),
  lastGeneratedAt: z.date().nullable(),
  isScheduleEnded: z.boolean(),
  owner: z.object({
    id: z.uuid(),
    name: z.string().nullable(),
    avatarUrl: z.url().nullable(),
  }),
  createdAt: z.date(),
})

export function formatRecurrence(
  recurrence: Omit<z.infer<typeof recurrenceResponseSchema>, 'isScheduleEnded'>,
) {
  return {
    ...recurrence,
    amount: centsToReal(recurrence.amount),
    isScheduleEnded:
      recurrence.endDate !== null &&
      recurrence.nextExecutionDate > recurrence.endDate,
  }
}
