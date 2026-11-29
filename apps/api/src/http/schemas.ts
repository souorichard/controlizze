import z from 'zod'
import { parseRecurrenceDateInput } from '../services/recurrences/calculate-next-execution-date.ts'
import { realToCents } from '../utils/amount-converter.ts'

export const amountInCentsSchema = z.coerce
  .number()
  .transform(realToCents)
  .pipe(z.int32())

export const typeSchema = z.enum(['EXPENSE', 'INCOME'])

export const statusSchema = z.enum(['PENDING', 'PAID', 'CANCELED'])

export const recurrenceStatusSchema = z.enum(['ACTIVE', 'PAUSED', 'CANCELED'])

export const recurrenceDateSchema = z.preprocess(
  parseRecurrenceDateInput,
  z.coerce.date(),
)

export const recurrenceIntervalSchema = z.coerce
  .number()
  .int()
  .positive()
  .max(2_147_483_647)

export const frequencySchema = z.enum(['DAILY', 'WEEKLY', 'MONTHLY', 'YEARLY'])

export const inviteStatusSchema = z.enum([
  'PENDING',
  'ACCEPTED',
  'REJECTED',
  'EXPIRED',
])
