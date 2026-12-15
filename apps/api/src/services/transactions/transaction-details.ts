import type { schema } from '../../db/schema/index.ts'

export type TransactionRecord = typeof schema.transactions.$inferSelect

export type TransactionDetails = Pick<
  TransactionRecord,
  'title' | 'type' | 'amount'
> & {
  categoryId: NonNullable<TransactionRecord['categoryId']>
  description?: TransactionRecord['description']
  transactionDate?: TransactionRecord['transactionDate']
  recurrenceId?: TransactionRecord['recurrenceId']
}
