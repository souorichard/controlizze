import { desc, eq } from 'drizzle-orm'
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import z from 'zod'

import { db } from '../../../db/index.ts'
import { schema } from '../../../db/schema/index.ts'
import { centsToReal } from '../../../utils/amount-converter.ts'
import { auth } from '../../middlewares/auth.ts'
import { statusSchema, typeSchema } from '../../schemas.ts'

export const getRecentTransactionsMetrics: FastifyPluginAsyncZod = async (
  app,
) => {
  app.register(auth).get(
    '/',
    {
      schema: {
        tags: ['Metrics'],
        summary: 'Get organization most recent transactions',
        security: [{ bearerAuth: [] }],
        params: z.object({
          slug: z.string(),
        }),
        querystring: z.object({
          limit: z.coerce.number().min(1).max(10).optional().default(5),
        }),
        response: {
          200: z.object({
            transactions: z.array(
              z.object({
                id: z.uuid(),
                title: z.string(),
                description: z.string().nullable(),
                type: typeSchema.transform((v) => v.toLowerCase()),
                category: z
                  .object({
                    id: z.uuid(),
                    name: z.string(),
                    color: z.string(),
                  })
                  .nullable(),
                amount: z.number(),
                status: statusSchema.transform((v) => v.toLowerCase()),
                transactionDate: z.date(),
              }),
            ),
          }),
        },
      },
    },
    async (request) => {
      const { slug } = request.params
      const { limit } = request.query

      const userId = await request.getCurrentUserId()
      await request.verifyEmailVerification(userId)
      const { org } = await request.getUserMembership(slug, userId)

      const transactions = await db
        .select({
          id: schema.transactions.id,
          title: schema.transactions.title,
          description: schema.transactions.description,
          type: schema.transactions.type,
          category: {
            id: schema.categories.id,
            name: schema.categories.name,
            color: schema.categories.color,
          },
          amount: schema.transactions.amount,
          status: schema.transactions.status,
          transactionDate: schema.transactions.transactionDate,
        })
        .from(schema.transactions)
        .leftJoin(
          schema.categories,
          eq(schema.transactions.categoryId, schema.categories.id),
        )
        .where(eq(schema.transactions.orgId, org.id))
        .orderBy(
          desc(schema.transactions.transactionDate),
          desc(schema.transactions.createdAt),
        )
        .limit(limit)

      return {
        transactions: transactions.map((transaction) => ({
          ...transaction,
          amount: centsToReal(transaction.amount),
          category: transaction.category?.id ? transaction.category : null,
        })),
      }
    },
  )
}
