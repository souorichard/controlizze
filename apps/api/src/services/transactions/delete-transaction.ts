import { type Role, transactionSchema } from '@controlizze/rbac'
import { and, eq } from 'drizzle-orm'
import { db } from '../../db/index.ts'
import { schema } from '../../db/schema/index.ts'
import { ForbiddenError } from '../../http/errors/forbidden-error.ts'
import { NotFoundError } from '../../http/errors/not-found-error.ts'
import { getUserPermissions } from '../../utils/get-user-permissions.ts'
import { lockFinancialOrganization } from '../orgs/lock-financial-organization.ts'

interface DeleteTransactionOptions {
  organizationId: string
  transactionId: string
  userId: string
  role: Role
}

export async function deleteTransaction({
  organizationId,
  transactionId,
  userId,
  role,
}: DeleteTransactionOptions) {
  const { cannot } = getUserPermissions(userId, role)
  const target = and(
    eq(schema.transactions.id, transactionId),
    eq(schema.transactions.orgId, organizationId),
  )
  await db.transaction(async (tx) => {
    await lockFinancialOrganization(tx, { organizationId, userId })
    const [transaction] = await tx
      .select({
        id: schema.transactions.id,
        ownerId: schema.transactions.ownerId,
      })
      .from(schema.transactions)
      .where(target)
      .for('update')

    if (!transaction) {
      throw new NotFoundError('Transaction not found')
    }

    if (cannot('delete', transactionSchema.parse(transaction))) {
      throw new ForbiddenError(
        'You do not have permission to delete this transaction',
      )
    }

    await tx.delete(schema.transactions).where(target)
  })
}
