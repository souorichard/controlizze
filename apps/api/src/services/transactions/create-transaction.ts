import { db } from '../../db/index.ts'
import { schema } from '../../db/schema/index.ts'
import { lockFinancialOrganization } from '../orgs/lock-financial-organization.ts'
import type {
  TransactionDetails,
  TransactionRecord,
} from './transaction-details.ts'
import { validateTransactionRelations } from './validate-transaction-relations.ts'

interface CreateTransactionOptions {
  organizationId: string
  userId: string
  status: TransactionRecord['status']
  details: TransactionDetails
}

export async function createTransaction({
  organizationId,
  userId,
  status,
  details,
}: CreateTransactionOptions) {
  return db.transaction(async (tx) => {
    await lockFinancialOrganization(tx, { organizationId, userId })
    await validateTransactionRelations(tx, organizationId, details)

    const [transaction] = await tx
      .insert(schema.transactions)
      .values({
        ...details,
        status,
        transactionDate: details.transactionDate ?? new Date(),
        ownerId: userId,
        orgId: organizationId,
      })
      .returning({ id: schema.transactions.id })

    return transaction
  })
}
