import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import z from 'zod'
import { getTransactionsAmount } from '../../../services/metrics/get-transactions-amount.ts'
import { centsToReal } from '../../../utils/amount-converter.ts'
import { auth } from '../../middlewares/auth.ts'
import { typeSchema } from '../../schemas.ts'

export const getTransactionsAmountMetrics: FastifyPluginAsyncZod = async (
  app,
) => {
  app.register(auth).get(
    '/',
    {
      schema: {
        tags: ['Metrics'],
        summary: 'Get organization transactions amount',
        security: [{ bearerAuth: [] }],
        params: z.object({
          slug: z.string(),
        }),
        querystring: z.object({
          type: typeSchema,
          accumulated: z.stringbool().default(false),
        }),
        response: {
          200: z.object({
            amount: z.number(),
            diffFromLastMonth: z.number().nullable(),
          }),
        },
      },
    },
    async (request, reply) => {
      const { slug } = request.params
      const { type, accumulated } = request.query

      const userId = await request.getCurrentUserId()
      await request.verifyEmailVerification(userId)
      const { org } = await request.getUserMembership(slug, userId)

      const { amountInCents, diffFromLastMonth } = await getTransactionsAmount(
        org.id,
        { type, accumulated },
      )

      return {
        amount: centsToReal(Number(amountInCents)),
        diffFromLastMonth,
      }
    },
  )
}
