import { eq } from 'drizzle-orm'
import { db } from '../../db/index.ts'
import { schema } from '../../db/schema/index.ts'

export function selectRecurrencesWithRelations() {
  const { recurrences, categories, users } = schema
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
    .leftJoin(categories, eq(recurrences.categoryId, categories.id))
    .innerJoin(users, eq(recurrences.ownerId, users.id))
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
