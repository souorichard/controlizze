import { and, asc, eq, gt, isNull, lte, or } from 'drizzle-orm'
import { db } from '../../db/index.ts'
import { schema } from '../../db/schema/index.ts'
import { calculateNextExecutionDate } from './calculate-next-execution-date.ts'

const MAX_OCCURRENCES_PER_RECURRENCE = 10
const MAX_OCCURRENCES_PER_RUN = 100

export async function generateRecurrences() {
  const now = new Date()
  let processed = 0
  const eligible = and(
    eq(schema.recurrences.status, 'active'),
    gt(schema.recurrences.interval, 0),
    lte(schema.recurrences.nextExecutionDate, now),
    or(
      isNull(schema.recurrences.endDate),
      lte(schema.recurrences.nextExecutionDate, schema.recurrences.endDate),
    ),
  )

  const candidates = await db
    .select({
      id: schema.recurrences.id,
      orgId: schema.recurrences.orgId,
      nextExecutionDate: schema.recurrences.nextExecutionDate,
    })
    .from(schema.recurrences)
    .where(eligible)
    .orderBy(
      asc(schema.recurrences.nextExecutionDate),
      asc(schema.recurrences.id),
    )

  for (const candidate of candidates) {
    const limit = Math.min(
      MAX_OCCURRENCES_PER_RECURRENCE,
      MAX_OCCURRENCES_PER_RUN - processed,
    )
    if (limit === 0) break

    try {
      processed += await db.transaction(async (tx) => {
        const [organization] = await tx
          .select({ id: schema.organizations.id })
          .from(schema.organizations)
          .where(eq(schema.organizations.id, candidate.orgId))
          .for('share', { skipLocked: true })

        if (!organization) return 0

        const [recurrence] = await tx
          .select()
          .from(schema.recurrences)
          .where(
            and(
              eq(schema.recurrences.id, candidate.id),
              eq(
                schema.recurrences.nextExecutionDate,
                candidate.nextExecutionDate,
              ),
              eligible,
            ),
          )
          .for('update', { skipLocked: true })

        if (!recurrence) return 0

        let executionDate = recurrence.nextExecutionDate
        let lastGeneratedAt: Date | null = null
        let generated = 0

        while (
          generated < limit &&
          executionDate <= now &&
          (!recurrence.endDate || executionDate <= recurrence.endDate)
        ) {
          const nextExecutionDate = calculateNextExecutionDate({
            date: executionDate,
            startDate: recurrence.startDate,
            frequency: recurrence.frequency,
            interval: recurrence.interval,
          })

          const [entry] = await tx
            .insert(schema.transactions)
            .values({
              title: recurrence.title,
              description: recurrence.description,
              type: recurrence.type,
              categoryId: recurrence.categoryId,
              amount: recurrence.amount,
              status: 'pending',
              transactionDate: executionDate,
              recurrenceId: recurrence.id,
              ownerId: recurrence.ownerId,
              orgId: recurrence.orgId,
            })
            .onConflictDoNothing({
              target: [
                schema.transactions.recurrenceId,
                schema.transactions.transactionDate,
              ],
            })
            .returning({ id: schema.transactions.id })

          if (!entry) {
            console.error(
              `[RecurrencesJob] Occurrence already exists for recurrence ${recurrence.id}:`,
              executionDate,
            )
            break
          }

          generated++
          lastGeneratedAt = executionDate
          executionDate = nextExecutionDate
        }

        if (lastGeneratedAt) {
          await tx
            .update(schema.recurrences)
            .set({ lastGeneratedAt, nextExecutionDate: executionDate })
            .where(eq(schema.recurrences.id, recurrence.id))
        }

        return generated
      })
    } catch (error) {
      console.error(
        `[RecurrencesJob] Failed to generate recurrence ${candidate.id}:`,
        error,
      )
    }
  }

  return processed
}
