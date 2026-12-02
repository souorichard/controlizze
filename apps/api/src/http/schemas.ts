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

export const amountInCentsSchema = z.coerce
  .number()
  .transform(realToCents)
  .pipe(z.int32())

export const typeSchema = z.enum(typeEnum.enumValues)

export const statusSchema = z.enum(statusEnum.enumValues)

export const recurrenceStatusSchema = z.enum(recurrencesStatusEnum.enumValues)

export const recurrenceDateSchema = z.preprocess(
  parseRecurrenceDateInput,
  z.coerce.date(),
)

export const recurrenceIntervalSchema = z.coerce
  .number()
  .int()
  .positive()
  .max(2_147_483_647)

export const frequencySchema = z.enum(frequencyEnum.enumValues)

export const inviteStatusSchema = z.enum(inviteStatusEnum.enumValues)
