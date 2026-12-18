import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import z from 'zod'
import { updateTransaction } from '../../../services/transactions/update-transaction.ts'
import { auth } from '../../middlewares/auth.ts'
import {
  forbiddenResponseSchema,
  statusSchema,
  unauthorizedResponseSchema,
} from '../../schemas.ts'

export const updateTransactionStatusRoute: FastifyPluginAsyncZod = async (
  app,
) => {
  app.register(auth).patch(
    '/',
    {
      schema: {
        tags: ['Transaction'],
        summary: 'Update transaction status',
        security: [{ bearerAuth: [] }],
        params: z.object({
          slug: z.string(),
          transactionId: z.uuid(),
        }),
        body: z.strictObject({ status: statusSchema }),
        response: {
          204: z.void(),
          401: unauthorizedResponseSchema,
          403: forbiddenResponseSchema,
        },
      },
    },
    async (request, reply) => {
      const { slug, transactionId } = request.params
      const userId = await request.getCurrentUserId()
      await request.verifyEmailVerification(userId)
      const { org, membership } = await request.getUserMembership(slug, userId)

      await updateTransaction({
        organizationId: org.id,
        transactionId,
        userId,
        role: membership.role,
        status: request.body.status,
      })

      return reply.status(204).send()
    },
  )
}
