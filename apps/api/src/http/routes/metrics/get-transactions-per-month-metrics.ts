import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import z from 'zod'
import { getMetricsMonthPeriod } from '../../../services/metrics/get-metrics-month-period.ts'
import { getMonthlyTransactionTotals } from '../../../services/metrics/get-monthly-transaction-totals.ts'
import { centsToReal } from '../../../utils/amount-converter.ts'
import { auth } from '../../middlewares/auth.ts'

export const getTransactionsPerMonthMetrics: FastifyPluginAsyncZod = async (
  app,
) => {
  app.register(auth).get(
    '/',
    {
      schema: {
        tags: ['Metrics'],
        summary: 'Get organization transactions per month',
        security: [{ bearerAuth: [] }],
        params: z.object({
          slug: z.string(),
        }),
        querystring: z.object({
          months: z.coerce.number().int().min(1).max(12).optional().default(12),
        }),
        response: {
          200: z.object({
            transactions: z.array(
              z.object({
                date: z.date(),
                expenses: z.number(),
                incomes: z.number(),
              }),
            ),
          }),
        },
      },
    },
    async (request) => {
      const { slug } = request.params
      const { months } = request.query

      const userId = await request.getCurrentUserId()
      await request.verifyEmailVerification(userId)
      const { org } = await request.getUserMembership(slug, userId)

      const period = getMetricsMonthPeriod(months)
      const { monthlyTotals } = await getMonthlyTransactionTotals(
        org.id,
        period,
      )

      return {
        transactions: monthlyTotals.map(
          ({ date, incomesInCents, expensesInCents }) => ({
            date,
            incomes: centsToReal(Number(incomesInCents)),
            expenses: centsToReal(Number(expensesInCents)),
          }),
        ),
      }
    },
  )
}
