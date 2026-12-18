import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import z from 'zod'
import { getPendingTransactions } from '../../../services/metrics/get-pending-transactions.ts'
import { centsToReal } from '../../../utils/amount-converter.ts'
import { getUserPermissions } from '../../../utils/get-user-permissions.ts'
import { ForbiddenError } from '../../errors/forbidden-error.ts'
import { auth } from '../../middlewares/auth.ts'
import {
  forbiddenResponseSchema,
  unauthorizedResponseSchema,
} from '../../schemas.ts'

export const getPendingTransactionsMetricsRoute: FastifyPluginAsyncZod = async (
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
          401: unauthorizedResponseSchema,
          403: forbiddenResponseSchema,
        },
      },
    },
    async (request) => {
      const { slug } = request.params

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

      const result = await getPendingTransactions(org.id)

      return {
        amount: centsToReal(Number(result?.total ?? 0)),
        count: Number(result?.count ?? 0),
      }
    },
  )
}
