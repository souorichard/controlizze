import { type Role, transactionSchema } from '@controlizze/rbac'
import { and, eq } from 'drizzle-orm'
import { db } from '../../db/index.ts'
import { schema } from '../../db/schema/index.ts'
import { NotFoundError } from '../../http/errors/not-found-error.ts'
import { UnauthorizedError } from '../../http/errors/unauthorized-error.ts'
import { getUserPermissions } from '../../utils/get-user-permissions.ts'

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
  const [transaction] = await db
    .select({
      id: schema.transactions.id,
      ownerId: schema.transactions.ownerId,
    })
    .from(schema.transactions)
    .where(target)
    .limit(1)

  if (!transaction) {
    throw new NotFoundError('Transaction not found')
  }

  if (cannot('delete', transactionSchema.parse(transaction))) {
    throw new UnauthorizedError(
      'You do not have permission to delete this transaction',
    )
  }

  await db.delete(schema.transactions).where(target)
}
