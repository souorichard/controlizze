import { type Role, recurrenceSchema } from '@controlizze/rbac'
import { and, eq } from 'drizzle-orm'
import type z from 'zod'
import { db } from '../../../db/index.ts'
import { schema } from '../../../db/schema/index.ts'
import {
  calculateExecutionDateOnOrAfter,
  calculateNextExecutionDate,
} from '../../../services/recurrences/calculate-next-execution-date.ts'
import { getUserPermissions } from '../../../utils/get-user-permissions.ts'
import { BadRequestError } from '../../errors/bad-request-error.ts'
import { ForbiddenError } from '../../errors/forbidden-error.ts'
import { NotFoundError } from '../../errors/not-found-error.ts'
import type { updateRecurrenceBodySchema } from './recurrence-schemas.ts'

interface ApplyRecurrenceUpdate {
  orgId: string
  recurrenceId: string
  userId: string
  role: Role
  changes:
    | z.infer<typeof updateRecurrenceBodySchema>
    | Pick<typeof schema.recurrences.$inferSelect, 'status'>
}

export async function applyRecurrenceUpdate({
  orgId,
  recurrenceId,
  userId,
  role,
  changes,
}: ApplyRecurrenceUpdate) {
  const { cannot } = getUserPermissions(userId, role)
  const target = and(
    eq(schema.recurrences.id, recurrenceId),
    eq(schema.recurrences.orgId, orgId),
  )

  await db.transaction(async (tx) => {
    const [recurrence] = await tx
      .select({
        id: schema.recurrences.id,
        ownerId: schema.recurrences.ownerId,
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

    if (cannot('update', recurrenceSchema.parse(recurrence))) {
      throw new ForbiddenError(
        'You do not have permission to update this recurrence',
      )
    }

    const details = 'startDate' in changes ? changes : undefined
    if (!details && recurrence.status === changes.status) return

    if (details) {
      const [category] = await tx
        .select({ id: schema.categories.id })
        .from(schema.categories)
        .where(
          and(
            eq(schema.categories.id, details.categoryId),
            eq(schema.categories.orgId, orgId),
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
    const resumed =
      recurrence.status !== 'active' && changes.status === 'active'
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
      .set(
        details
          ? { ...details, endDate, nextExecutionDate }
          : { status: changes.status, nextExecutionDate },
      )
      .where(target)
  })
}
