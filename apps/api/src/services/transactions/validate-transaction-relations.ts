import { and, eq } from 'drizzle-orm'
import type { db } from '../../db/index.ts'
import { schema } from '../../db/schema/index.ts'
import { BadRequestError } from '../../http/errors/bad-request-error.ts'
import type { TransactionDetails } from './transaction-details.ts'

export async function validateTransactionRelations(
  database: Pick<typeof db, 'select'>,
  organizationId: string,
  {
    categoryId,
    recurrenceId,
  }: Pick<TransactionDetails, 'categoryId' | 'recurrenceId'>,
) {
  const [category] = await database
    .select({ id: schema.categories.id })
    .from(schema.categories)
    .where(
      and(
        eq(schema.categories.id, categoryId),
        eq(schema.categories.orgId, organizationId),
      ),
    )
    .limit(1)

  if (!category) {
    throw new BadRequestError('Category not found')
  }

  if (recurrenceId === null || recurrenceId === undefined) return

  const [recurrence] = await database
    .select({ id: schema.recurrences.id })
    .from(schema.recurrences)
    .where(
      and(
        eq(schema.recurrences.id, recurrenceId),
        eq(schema.recurrences.orgId, organizationId),
      ),
    )
    .limit(1)

  if (!recurrence) {
    throw new BadRequestError('Recurrence not found')
  }
}
