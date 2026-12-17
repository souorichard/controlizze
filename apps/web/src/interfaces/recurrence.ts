import { z } from 'zod/v3'

export const recurrenceTypeSchema = z.enum(['expense', 'income'])
export const recurrenceStatusSchema = z.enum(['active', 'paused', 'canceled'])
export const recurrenceFrequencySchema = z.enum([
  'daily',
  'weekly',
  'monthly',
  'yearly',
])

export type RecurrenceType = z.infer<typeof recurrenceTypeSchema>
export type RecurrenceStatus = z.infer<typeof recurrenceStatusSchema>
export type RecurrenceFrequency = z.infer<typeof recurrenceFrequencySchema>

export interface Recurrence {
  id: string
  title: string
  description: string | null
  type: RecurrenceType
  category: {
    id: string
    name: string
    color: string
  } | null
  amount: number
  status: RecurrenceStatus
  frequency: RecurrenceFrequency
  interval: number
  startDate: string
  endDate: string | null
  nextExecutionDate: string
  lastGeneratedAt: string | null
  isScheduleEnded: boolean
  owner: {
    id: string
    name: string | null
    avatarUrl: string | null
  } | null
  createdAt: string
}
