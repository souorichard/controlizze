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

export const amountInCentsSchema = z.coerce
  .number()
  .transform(realToCents)
  .pipe(z.int32())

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
