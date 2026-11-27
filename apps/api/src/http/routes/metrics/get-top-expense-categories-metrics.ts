import { and, desc, eq, ne, sql } from 'drizzle-orm'
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import z from 'zod'

import { db } from '../../../db/index.ts'
import { schema } from '../../../db/schema/index.ts'
import { centsToReal } from '../../../utils/amount-converter.ts'
import { auth } from '../../middlewares/auth.ts'

const UNCATEGORIZED_COLOR = '#6b7280'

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
            categories: z.array(
              z.object({
                category: z.string(),
                color: z.string(),
                amount: z.number(),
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

      const amountSum = sql<number>`coalesce(sum(${schema.transactions.amount}), 0)`

      const topExpenses = await db
        .select({
          category: sql<string>`coalesce(${schema.categories.name}, 'Uncategorized')`,
          color: sql<string>`coalesce(${schema.categories.color}, ${UNCATEGORIZED_COLOR})`,
          amount: amountSum,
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
          ),
        )
        .groupBy(
          schema.categories.id,
          schema.categories.name,
          schema.categories.color,
        )
        .orderBy(desc(amountSum))
        .limit(5)

      return {
        categories: topExpenses.map((item) => ({
          category: item.category,
          color: item.color,
          amount: centsToReal(Number(item.amount) || 0),
        })),
      }
    },
  )
}
