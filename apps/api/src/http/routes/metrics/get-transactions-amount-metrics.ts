import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import z from 'zod'
import { getTransactionsAmount } from '../../../services/metrics/get-transactions-amount.ts'
import { centsToReal } from '../../../utils/amount-converter.ts'
import { getUserPermissions } from '../../../utils/get-user-permissions.ts'
import { ForbiddenError } from '../../errors/forbidden-error.ts'
import { auth } from '../../middlewares/auth.ts'
import {
  forbiddenResponseSchema,
  typeSchema,
  unauthorizedResponseSchema,
} from '../../schemas.ts'

export const getTransactionsAmountMetricsRoute: FastifyPluginAsyncZod = async (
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
          401: unauthorizedResponseSchema,
          403: forbiddenResponseSchema,
        },
      },
    },
    async (request, reply) => {
      const { slug } = request.params
      const { type, accumulated } = request.query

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
