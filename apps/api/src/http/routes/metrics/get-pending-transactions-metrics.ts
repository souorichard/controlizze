import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import z from 'zod'
import { getPendingTransactions } from '../../../services/metrics/get-pending-transactions.ts'
import { centsToReal } from '../../../utils/amount-converter.ts'
import { auth } from '../../middlewares/auth.ts'

export const getPendingTransactionsMetrics: FastifyPluginAsyncZod = async (
  app,
) => {
  app.register(auth).get(
    '/',
    {
      schema: {
        tags: ['Metrics'],
        summary: 'Get organization pending transactions',
        security: [{ bearerAuth: [] }],
        params: z.object({
          slug: z.string(),
        }),
        response: {
          200: z.object({
            amount: z.number(),
            count: z.number(),
          }),
        },
      },
    },
    async (request) => {
      const { slug } = request.params

      const userId = await request.getCurrentUserId()
      await request.verifyEmailVerification(userId)
      const { org } = await request.getUserMembership(slug, userId)

      const result = await getPendingTransactions(org.id)

      return {
        amount: centsToReal(Number(result?.total ?? 0)),
        count: Number(result?.count ?? 0),
      }
    },
  )
}
