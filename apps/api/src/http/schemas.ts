import z from 'zod'
import {
  frequencyEnum,
  inviteStatusEnum,
  recurrencesStatusEnum,
  statusEnum,
  typeEnum,
} from '../db/schema/enums.ts'
import { parseRecurrenceDateInput } from '../services/recurrences/calculate-next-execution-date.ts'
import { realToCents } from '../utils/amount-converter.ts'

const errorMessageSchema = z.object({ message: z.string() })

export const unauthorizedResponseSchema = errorMessageSchema.describe(
  'Authentication is required or the session is invalid',
)
export const forbiddenResponseSchema = errorMessageSchema.describe(
  'The authenticated user does not have permission',
)
export const conflictResponseSchema = errorMessageSchema.describe(
  'The request conflicts with an existing resource',
)

const minimumAmountSchema = z.number().min(0.01, 'Amount must be at least 0.01')

export const amountInCentsSchema = z
  .union(
    [
      minimumAmountSchema,
      z
        .string()
        .trim()
        .min(1, 'Enter a valid amount')
        .describe('Numeric string representing an amount of at least 0.01')
        .pipe(z.coerce.number({ error: 'Enter a valid amount' }))
        .pipe(minimumAmountSchema),
    ],
    { error: 'Enter a valid amount' },
  )
  .transform(realToCents)
  .pipe(z.int32())

const transactionDateString = z.string().refine((value) => {
  const text = value.trim()
  if (!text) return false

  const isoDay = /^([+-]\d{6}|\d{4})-(\d{2})-(\d{2})(?=$|[Tt\s])/.exec(text)
  if (!isoDay) return true

  const [date, year, month, day] = isoDay
  const instant = new Date(`${date}T00:00:00.000Z`)
  return (
    instant.getUTCFullYear() === Number(year) &&
    instant.getUTCMonth() + 1 === Number(month) &&
    instant.getUTCDate() === Number(day)
  )
}, 'Invalid transaction date')

export const transactionDateSchema = z
  .union([transactionDateString, z.number()], {
    error: 'Invalid transaction date',
  })
  .pipe(z.coerce.date({ error: 'Invalid transaction date' }))

export const typeSchema = z.enum(typeEnum.enumValues)

export const statusSchema = z.enum(statusEnum.enumValues)

export const recurrenceStatusSchema = z.enum(recurrencesStatusEnum.enumValues)

export const recurrenceDateSchema = z.string().transform((value, ctx) => {
  const date = parseRecurrenceDateInput(value)
  if (!date) {
    ctx.addIssue({ code: 'custom', message: 'Invalid recurrence date' })
    return z.NEVER
  }
  return date
})

export const recurrenceIntervalSchema = z.coerce
  .number()
  .int()
  .positive()
  .max(2_147_483_647)

export const frequencySchema = z.enum(frequencyEnum.enumValues)

export const inviteStatusSchema = z.enum(inviteStatusEnum.enumValues)
