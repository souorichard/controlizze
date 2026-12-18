import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import z from 'zod'
import { getTransactionsBalance } from '../../../services/metrics/get-transactions-balance.ts'
import { centsToReal } from '../../../utils/amount-converter.ts'
import { getUserPermissions } from '../../../utils/get-user-permissions.ts'
import { ForbiddenError } from '../../errors/forbidden-error.ts'
import { auth } from '../../middlewares/auth.ts'
import {
  forbiddenResponseSchema,
  unauthorizedResponseSchema,
} from '../../schemas.ts'

export const getTransactionsBalanceAmountMetricsRoute: FastifyPluginAsyncZod =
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
            401: unauthorizedResponseSchema,
            403: forbiddenResponseSchema,
          },
        },
      },
      async (request) => {
        const { slug } = request.params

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

        const { amountInCents, diffFromLastMonth } =
          await getTransactionsBalance(org.id)

        return {
          amount: centsToReal(Number(amountInCents)),
          diffFromLastMonth,
        }
      },
    )
  }
