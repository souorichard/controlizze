import { type Role, transactionSchema } from '@controlizze/rbac'
import { and, eq } from 'drizzle-orm'
import { db } from '../../db/index.ts'
import { schema } from '../../db/schema/index.ts'
import { ForbiddenError } from '../../http/errors/forbidden-error.ts'
import { NotFoundError } from '../../http/errors/not-found-error.ts'
import { getUserPermissions } from '../../utils/get-user-permissions.ts'
import { lockFinancialOrganization } from '../orgs/lock-financial-organization.ts'
import type {
  TransactionDetails,
  TransactionRecord,
} from './transaction-details.ts'
import { validateTransactionRelations } from './validate-transaction-relations.ts'

interface UpdateTransactionOptions {
  organizationId: string
  transactionId: string
  userId: string
  role: Role
  status: TransactionRecord['status']
  details?: TransactionDetails
}

export async function updateTransaction({
  organizationId,
  transactionId,
  userId,
  role,
  status,
  details,
}: UpdateTransactionOptions) {
  const { cannot } = getUserPermissions(userId, role)
  const target = and(
    eq(schema.transactions.orgId, organizationId),
    eq(schema.transactions.id, transactionId),
  )

  await db.transaction(async (tx) => {
    await lockFinancialOrganization(tx, { organizationId, userId })
    const [transaction] = await tx
      .select({
        id: schema.transactions.id,
        ownerId: schema.transactions.ownerId,
        status: schema.transactions.status,
      })
      .from(schema.transactions)
      .where(target)
      .for('update')

    if (!transaction) {
      throw new NotFoundError('Transaction not found')
    }

    if (cannot('update', transactionSchema.parse(transaction))) {
      throw new ForbiddenError(
        'You do not have permission to update this transaction',
      )
    }

    if (!details && transaction.status === status) return

    if (details) {
      await validateTransactionRelations(tx, organizationId, details)
    }

    await tx
      .update(schema.transactions)
      .set({
        ...details,
        status,
        transactionDate: details
          ? (details.transactionDate ?? new Date())
          : undefined,
      })
      .where(target)
  })
}
