import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import z from 'zod'
import { getTransactionsBalance } from '../../../services/metrics/get-transactions-balance.ts'
import { centsToReal } from '../../../utils/amount-converter.ts'
import { auth } from '../../middlewares/auth.ts'

export const getTransactionsBalanceAmountMetrics: FastifyPluginAsyncZod =
  async (app) => {
    app.register(auth).get(
      '/',
      {
        schema: {
          tags: ['Metrics'],
          summary: 'Get organization transactions balance amount',
          security: [{ bearerAuth: [] }],
          params: z.object({
            slug: z.string(),
          }),
          response: {
            200: z.object({
              amount: z.number(),
              diffFromLastMonth: z.number().nullable(),
            }),
          },
        },
      },
      async (request) => {
        const { slug } = request.params

        const userId = await request.getCurrentUserId()
        await request.verifyEmailVerification(userId)
        const { org } = await request.getUserMembership(slug, userId)

        const { amountInCents, diffFromLastMonth } =
          await getTransactionsBalance(org.id)

        return {
          amount: centsToReal(Number(amountInCents)),
          diffFromLastMonth,
        }
      },
    )
  }
