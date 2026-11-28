import dayjs from 'dayjs'
import { and, desc, eq, gte, lt, ne, sql } from 'drizzle-orm'
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import z from 'zod'

import { db } from '../../../db/index.ts'
import { schema } from '../../../db/schema/index.ts'
import { centsToReal } from '../../../utils/amount-converter.ts'
import { auth } from '../../middlewares/auth.ts'

const NEUTRAL_CATEGORY_COLOR = '#6b7280'

export const getTopExpenseCategoriesMetrics: FastifyPluginAsyncZod = async (
  app,
) => {
  app.register(auth).get(
    '/',
    {
      schema: {
        tags: ['Metrics'],
        summary: 'Get organization top expense categories',
        security: [{ bearerAuth: [] }],
        params: z.object({
          slug: z.string(),
        }),
        response: {
          200: z.object({
            totalAmount: z.number(),
            categories: z.array(
              z.object({
                category: z.string(),
                color: z.string(),
                amount: z.number(),
                percentage: z.number().min(0).max(100),
              }),
            ),
          }),
        },
      },
    },
    async (request) => {
      const { slug } = request.params

      const userId = await request.getCurrentUserId()
      await request.verifyEmailVerification(userId)
      const { org } = await request.getUserMembership(slug, userId)

      const currentMonth = dayjs().startOf('month')
      const nextMonth = currentMonth.add(1, 'month').startOf('month')

      const amountSum =
        sql`coalesce(sum(${schema.transactions.amount}), 0)`.mapWith(BigInt)

      const topExpenses = await db
        .select({
          category: sql<string>`coalesce(${schema.categories.name}, 'Uncategorized')`,
          color: sql<string>`coalesce(${schema.categories.color}, ${NEUTRAL_CATEGORY_COLOR})`,
          amountInCents: amountSum,
          totalInCents: sql`sum(${amountSum}) over ()`.mapWith(BigInt),
          categoryCount: sql`count(*) over ()`.mapWith(Number),
        })
        .from(schema.transactions)
        .leftJoin(
          schema.categories,
          eq(schema.transactions.categoryId, schema.categories.id),
        )
        .where(
          and(
            eq(schema.transactions.orgId, org.id),
            eq(schema.transactions.type, 'EXPENSE'),
            ne(schema.transactions.status, 'CANCELED'),
            gte(schema.transactions.transactionDate, currentMonth.toDate()),
            lt(schema.transactions.transactionDate, nextMonth.toDate()),
          ),
        )
        .groupBy(
          schema.categories.id,
          schema.categories.name,
          schema.categories.color,
        )
        .orderBy(desc(amountSum))
        .limit(5)

      const [firstCategory] = topExpenses
      if (!firstCategory) return { totalAmount: 0, categories: [] }

      const { totalInCents, categoryCount } = firstCategory
      const categories = topExpenses.map(
        ({ category, color, amountInCents }) => ({
          category,
          color,
          amountInCents,
        }),
      )

      if (categoryCount > topExpenses.length) {
        const topAmountInCents = categories.reduce(
          (total, item) => total + item.amountInCents,
          0n,
        )

        categories.push({
          category: 'Others',
          color: NEUTRAL_CATEGORY_COLOR,
          amountInCents: totalInCents - topAmountInCents,
        })
      }

      return {
        totalAmount: centsToReal(Number(totalInCents)),
        categories: categories.map(({ category, color, amountInCents }) => {
          const percentage =
            totalInCents === 0n
              ? 0
              : (Number(amountInCents) / Number(totalInCents)) * 100

          return {
            category,
            color,
            amount: centsToReal(Number(amountInCents)),
            // Negative expenses can place a share of the net total outside the range.
            percentage: Math.min(100, Math.max(0, percentage)),
          }
        }),
      }
    },
  )
}
