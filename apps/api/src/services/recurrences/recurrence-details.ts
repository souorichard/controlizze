import type { schema } from '../../db/schema/index.ts'

export type RecurrenceRecord = typeof schema.recurrences.$inferSelect

export type RecurrenceDetails = Pick<
  RecurrenceRecord,
  'title' | 'type' | 'amount' | 'frequency' | 'interval' | 'startDate'
> & {
  categoryId: NonNullable<RecurrenceRecord['categoryId']>
  description?: RecurrenceRecord['description']
  endDate?: NonNullable<RecurrenceRecord['endDate']>
}
