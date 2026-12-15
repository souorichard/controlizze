import { and, eq } from 'drizzle-orm'
import { schema } from '../../db/schema/index.ts'
import { NotFoundError } from '../../http/errors/not-found-error.ts'
import { selectTransactionsWithRelations } from './select-transactions-with-relations.ts'

interface GetTransactionOptions {
  organizationId: string
  transactionId: string
}

export async function getTransaction({
  organizationId,
  transactionId,
}: GetTransactionOptions) {
  const [transaction] = await selectTransactionsWithRelations()
    .where(
      and(
        eq(schema.transactions.orgId, organizationId),
        eq(schema.transactions.id, transactionId),
      ),
    )
    .limit(1)

  if (!transaction) {
    throw new NotFoundError('Transaction not found')
  }

  return transaction
}
