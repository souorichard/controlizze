import { and, eq } from 'drizzle-orm'
import { db } from '../../db/index.ts'
import { schema } from '../../db/schema/index.ts'
import { BadRequestError } from '../../http/errors/bad-request-error.ts'
import { lockFinancialOrganization } from '../orgs/lock-financial-organization.ts'
import { calculateNextExecutionDate } from './calculate-next-execution-date.ts'
import type {
  RecurrenceDetails,
  RecurrenceRecord,
} from './recurrence-details.ts'
import { requireRecurrenceWriteAccess } from './require-recurrence-write-access.ts'

interface CreateRecurrenceOptions {
  organizationId: string
  userId: string
  status: RecurrenceRecord['status']
  details: RecurrenceDetails
}

export async function createRecurrence({
  organizationId,
  userId,
  status,
  details,
}: CreateRecurrenceOptions) {
  const { categoryId, startDate, frequency, interval, endDate } = details
  return db.transaction(async (tx) => {
    const { role } = await lockFinancialOrganization(tx, {
      organizationId,
      userId,
    })
    requireRecurrenceWriteAccess(userId, role, 'create')

    const [category] = await tx
      .select({ id: schema.categories.id })
      .from(schema.categories)
      .where(
        and(
          eq(schema.categories.id, categoryId),
          eq(schema.categories.orgId, organizationId),
        ),
      )
      .limit(1)

    if (!category) throw new BadRequestError('Category not found')

    const now = new Date()
    const shouldCreateFirstTransaction = status === 'active' && startDate <= now

    let nextExecutionDate = startDate
    try {
      const following = calculateNextExecutionDate({
        date: startDate,
        frequency,
        interval,
      })
      if (shouldCreateFirstTransaction) nextExecutionDate = following
    } catch (error) {
      if (error instanceof RangeError) {
        throw new BadRequestError('Recurrence exceeds the supported date range')
      }
      throw error
    }

    const [recurrence] = await tx
      .insert(schema.recurrences)
      .values({
        ...details,
        status,
        endDate: endDate ?? null,
        lastGeneratedAt: shouldCreateFirstTransaction ? startDate : null,
        nextExecutionDate,
        ownerId: userId,
        orgId: organizationId,
      })
      .returning({ id: schema.recurrences.id })

    if (shouldCreateFirstTransaction) {
      await tx.insert(schema.transactions).values({
        title: details.title,
        description: details.description,
        type: details.type,
        categoryId,
        amount: details.amount,
        status: 'pending',
        transactionDate: startDate,
        recurrenceId: recurrence.id,
        ownerId: userId,
        orgId: organizationId,
      })
    }

    return recurrence
  })
}
