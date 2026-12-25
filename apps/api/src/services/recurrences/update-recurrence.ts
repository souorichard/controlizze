import { and, eq } from 'drizzle-orm'
import { db } from '../../db/index.ts'
import { schema } from '../../db/schema/index.ts'
import { BadRequestError } from '../../http/errors/bad-request-error.ts'
import { NotFoundError } from '../../http/errors/not-found-error.ts'
import { lockFinancialOrganization } from '../orgs/lock-financial-organization.ts'
import {
  calculateExecutionDateOnOrAfter,
  calculateNextExecutionDate,
} from './calculate-next-execution-date.ts'
import type {
  RecurrenceDetails,
  RecurrenceRecord,
} from './recurrence-details.ts'
import { requireRecurrenceWriteAccess } from './require-recurrence-write-access.ts'

interface UpdateRecurrenceOptions {
  organizationId: string
  recurrenceId: string
  userId: string
  status: RecurrenceRecord['status']
  details?: RecurrenceDetails
}

export async function updateRecurrence({
  organizationId,
  recurrenceId,
  userId,
  status,
  details,
}: UpdateRecurrenceOptions) {
  const target = and(
    eq(schema.recurrences.id, recurrenceId),
    eq(schema.recurrences.orgId, organizationId),
  )

  await db.transaction(async (tx) => {
    const { role } = await lockFinancialOrganization(tx, {
      organizationId,
      userId,
    })
    requireRecurrenceWriteAccess(userId, role, 'update')

    const [recurrence] = await tx
      .select({
        frequency: schema.recurrences.frequency,
        interval: schema.recurrences.interval,
        startDate: schema.recurrences.startDate,
        endDate: schema.recurrences.endDate,
        status: schema.recurrences.status,
        lastGeneratedAt: schema.recurrences.lastGeneratedAt,
      })
      .from(schema.recurrences)
      .where(target)
      .for('update')

    if (!recurrence) {
      throw new NotFoundError('Recurrence not found')
    }

    if (!details && recurrence.status === status) return

    if (details) {
      const [category] = await tx
        .select({ id: schema.categories.id })
        .from(schema.categories)
        .where(
          and(
            eq(schema.categories.id, details.categoryId),
            eq(schema.categories.orgId, organizationId),
          ),
        )
        .limit(1)

      if (!category) {
        throw new NotFoundError('Category not found')
      }
    }

    const { startDate, frequency, interval } = details ?? recurrence
    const endDate = details ? (details.endDate ?? null) : recurrence.endDate
    const scheduleChanged =
      recurrence.frequency !== frequency ||
      recurrence.interval !== interval ||
      recurrence.startDate.getTime() !== startDate.getTime() ||
      recurrence.endDate?.getTime() !== endDate?.getTime()
    const resumed = recurrence.status !== 'active' && status === 'active'
    let nextExecutionDate: Date | undefined

    if (scheduleChanged || resumed) {
      if (interval <= 0) {
        throw new BadRequestError(
          'Recurrence interval must be a positive integer',
        )
      }
      if (endDate && endDate <= startDate) {
        throw new BadRequestError('The end date must be after the start date')
      }

      const now = new Date()
      const referenceDate =
        recurrence.lastGeneratedAt && recurrence.lastGeneratedAt >= now
          ? new Date(recurrence.lastGeneratedAt.getTime() + 1)
          : now

      try {
        nextExecutionDate = calculateExecutionDateOnOrAfter(
          { startDate, frequency, interval },
          referenceDate,
        )
        calculateNextExecutionDate({
          date: nextExecutionDate,
          startDate,
          frequency,
          interval,
        })
      } catch (error) {
        if (error instanceof RangeError) {
          throw new BadRequestError(
            'Recurrence exceeds the supported date range',
          )
        }
        throw error
      }
    }

    await tx
      .update(schema.recurrences)
      .set({
        ...details,
        status,
        endDate: details ? endDate : undefined,
        nextExecutionDate,
      })
      .where(target)
  })
}
