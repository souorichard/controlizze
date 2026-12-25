import { and, count, desc, eq, ilike } from 'drizzle-orm'
import { db } from '../../db/index.ts'
import { schema } from '../../db/schema/index.ts'
import type { RecurrenceRecord } from './recurrence-details.ts'
import {
  recurrenceCategoryJoin,
  selectRecurrencesWithRelations,
  withScheduleStatus,
} from './recurrences-with-relations.ts'

interface GetRecurrencesOptions {
  organizationId: string
  title?: string
  type?: RecurrenceRecord['type']
  status?: RecurrenceRecord['status']
  frequency?: RecurrenceRecord['frequency']
  categorySlug?: string
  page: number
  perPage: number
}

export async function getRecurrences({
  organizationId,
  title,
  type,
  status,
  frequency,
  categorySlug,
  page,
  perPage,
}: GetRecurrencesOptions) {
  const { recurrences, categories } = schema
  const filters = and(
    eq(recurrences.orgId, organizationId),
    title ? ilike(recurrences.title, `%${title}%`) : undefined,
    type ? eq(recurrences.type, type) : undefined,
    status ? eq(recurrences.status, status) : undefined,
    frequency ? eq(recurrences.frequency, frequency) : undefined,
    categorySlug ? eq(categories.slug, categorySlug) : undefined,
  )

  const [{ total }] = await db
    .select({ total: count() })
    .from(recurrences)
    .leftJoin(categories, recurrenceCategoryJoin)
    .where(filters)

  const rows = await selectRecurrencesWithRelations()
    .where(filters)
    .limit(perPage)
    .offset((page - 1) * perPage)
    .orderBy(desc(recurrences.createdAt), desc(recurrences.id))

  return { recurrences: rows.map(withScheduleStatus), total }
}
