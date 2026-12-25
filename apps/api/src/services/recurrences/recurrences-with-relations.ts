import { and, eq } from 'drizzle-orm'
import { db } from '../../db/index.ts'
import { schema } from '../../db/schema/index.ts'

const { recurrences, categories, users } = schema

export const recurrenceCategoryJoin = and(
  eq(recurrences.categoryId, categories.id),
  eq(recurrences.orgId, categories.orgId),
)

export function selectRecurrencesWithRelations() {
  return db
    .select({
      id: recurrences.id,
      title: recurrences.title,
      description: recurrences.description,
      type: recurrences.type,
      category: {
        id: categories.id,
        name: categories.name,
        color: categories.color,
      },
      amount: recurrences.amount,
      status: recurrences.status,
      frequency: recurrences.frequency,
      interval: recurrences.interval,
      startDate: recurrences.startDate,
      endDate: recurrences.endDate,
      nextExecutionDate: recurrences.nextExecutionDate,
      lastGeneratedAt: recurrences.lastGeneratedAt,
      owner: {
        id: users.id,
        name: users.name,
        avatarUrl: users.avatarUrl,
      },
      createdAt: recurrences.createdAt,
    })
    .from(recurrences)
    .leftJoin(categories, recurrenceCategoryJoin)
    .leftJoin(users, eq(recurrences.ownerId, users.id))
}

type RecurrenceWithRelations = Awaited<
  ReturnType<typeof selectRecurrencesWithRelations>
>[number]

export function withScheduleStatus(recurrence: RecurrenceWithRelations) {
  return {
    ...recurrence,
    isScheduleEnded:
      recurrence.endDate !== null &&
      recurrence.nextExecutionDate > recurrence.endDate,
  }
}
