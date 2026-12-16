import { and, count, desc, eq, ilike, isNotNull, sql } from 'drizzle-orm'
import { db } from '../../db/index.ts'
import { schema } from '../../db/schema/index.ts'

interface GetCategoriesOptions {
  organizationId: string
  name?: string
  page: number
  perPage: number
}

export async function getCategories({
  organizationId,
  name,
  page,
  perPage,
}: GetCategoriesOptions) {
  const { categories, transactions, users } = schema
  const filters = and(
    eq(categories.orgId, organizationId),
    name ? ilike(categories.name, `%${name}%`) : undefined,
  )

  const [{ total }] = await db
    .select({ total: count() })
    .from(categories)
    .where(filters)

  const pageCategories = db.$with('page_categories').as(
    db
      .select({
        id: categories.id,
        name: categories.name,
        slug: categories.slug,
        color: categories.color,
        createdAt: categories.createdAt,
        ownerId: sql<string>`${users.id}`.as('owner_id'),
        ownerName: sql<string | null>`${users.name}`.as('owner_name'),
        ownerAvatarUrl: users.avatarUrl,
      })
      .from(categories)
      .innerJoin(users, eq(categories.ownerId, users.id))
      .where(filters)
      .orderBy(desc(categories.createdAt), desc(categories.id))
      .limit(perPage)
      .offset((page - 1) * perPage),
  )

  const eligibleTransactions = and(
    eq(transactions.orgId, organizationId),
    sql`${transactions.status} <> 'canceled'`,
    isNotNull(transactions.categoryId),
  )
  const usage = db
    .select({
      categoryId: transactions.categoryId,
      incomesCount:
        sql`count(*) filter (where ${eq(transactions.type, 'income')})`.as(
          'incomes_count',
        ),
      expensesCount:
        sql`count(*) filter (where ${eq(transactions.type, 'expense')})`.as(
          'expenses_count',
        ),
    })
    .from(transactions)
    .innerJoin(pageCategories, eq(transactions.categoryId, pageCategories.id))
    .where(eligibleTransactions)
    .groupBy(transactions.categoryId)
    .as('category_usage')

  const lastUsedCategory = db
    .select({ categoryId: transactions.categoryId })
    .from(transactions)
    .innerJoin(
      categories,
      and(
        eq(transactions.categoryId, categories.id),
        eq(categories.orgId, organizationId),
      ),
    )
    .where(eligibleTransactions)
    .orderBy(
      sql`${transactions.createdAt} desc nulls last`,
      sql`${transactions.id} desc nulls last`,
    )
    .limit(1)

  const incomesCount = sql`coalesce(${usage.incomesCount}, 0)`
  const expensesCount = sql`coalesce(${usage.expensesCount}, 0)`
  const rows = await db
    .with(pageCategories)
    .select({
      id: pageCategories.id,
      name: pageCategories.name,
      slug: pageCategories.slug,
      color: pageCategories.color,
      transactionsCount: sql`${incomesCount} + ${expensesCount}`.mapWith(
        Number,
      ),
      incomesCount: incomesCount.mapWith(Number),
      expensesCount: expensesCount.mapWith(Number),
      isLastUsed: sql<boolean>`coalesce(${pageCategories.id} = (${lastUsedCategory}), false)`,
      owner: {
        id: pageCategories.ownerId,
        name: pageCategories.ownerName,
        avatarUrl: pageCategories.ownerAvatarUrl,
      },
      createdAt: pageCategories.createdAt,
    })
    .from(pageCategories)
    .leftJoin(usage, eq(usage.categoryId, pageCategories.id))
    .orderBy(desc(pageCategories.createdAt), desc(pageCategories.id))

  console.log(rows)

  return { categories: rows, total }
}
