import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import z from 'zod'

import { getRecentTransactions } from '../../../services/metrics/get-recent-transactions.ts'
import { centsToReal } from '../../../utils/amount-converter.ts'
import { getUserPermissions } from '../../../utils/get-user-permissions.ts'
import { ForbiddenError } from '../../errors/forbidden-error.ts'
import { auth } from '../../middlewares/auth.ts'
import {
  forbiddenResponseSchema,
  statusSchema,
  typeSchema,
  unauthorizedResponseSchema,
} from '../../schemas.ts'

export const getRecentTransactionsMetricsRoute: FastifyPluginAsyncZod = async (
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
          limit: z.coerce.number().int().min(1).max(10).optional().default(5),
        }),
        response: {
          200: z.object({
            transactions: z.array(
              z.object({
                id: z.uuid(),
                title: z.string(),
                description: z.string().nullable(),
                type: typeSchema,
                category: z
                  .object({
                    id: z.uuid(),
                    name: z.string(),
                    color: z.string(),
                  })
                  .nullable(),
                amount: z.number(),
                status: statusSchema,
                transactionDate: z.date(),
              }),
            ),
          }),
          401: unauthorizedResponseSchema,
          403: forbiddenResponseSchema,
        },
      },
    },
    async (request) => {
      const { slug } = request.params
      const { limit } = request.query

      const userId = await request.getCurrentUserId()
      await request.verifyEmailVerification(userId)
      const { org, membership } = await request.getUserMembership(slug, userId)
      if (
        getUserPermissions(userId, membership.role).cannot(
          'read',
          'Transaction',
        )
      ) {
        throw new ForbiddenError(
          'You do not have permission to view transactions in this organization',
        )
      }

      const transactions = await getRecentTransactions(org.id, limit)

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
