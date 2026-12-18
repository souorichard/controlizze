import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import z from 'zod'
import { getMetricsMonthPeriod } from '../../../services/metrics/get-metrics-month-period.ts'
import { getMonthlyTransactionTotals } from '../../../services/metrics/get-monthly-transaction-totals.ts'
import { centsToReal } from '../../../utils/amount-converter.ts'
import { getUserPermissions } from '../../../utils/get-user-permissions.ts'
import { ForbiddenError } from '../../errors/forbidden-error.ts'
import { auth } from '../../middlewares/auth.ts'
import {
  forbiddenResponseSchema,
  unauthorizedResponseSchema,
} from '../../schemas.ts'

export const getTransactionsPerMonthMetricsRoute: FastifyPluginAsyncZod =
  async (app) => {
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
            months: z.coerce
              .number()
              .int()
              .min(1)
              .max(12)
              .optional()
              .default(12),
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
            401: unauthorizedResponseSchema,
            403: forbiddenResponseSchema,
          },
        },
      },
      async (request) => {
        const { slug } = request.params
        const { months } = request.query

        const userId = await request.getCurrentUserId()
        await request.verifyEmailVerification(userId)
        const { org, membership } = await request.getUserMembership(
          slug,
          userId,
        )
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

        const period = getMetricsMonthPeriod(months)
        const { monthlyTotals } = await getMonthlyTransactionTotals({
          organizationId: org.id,
          period,
        })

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
