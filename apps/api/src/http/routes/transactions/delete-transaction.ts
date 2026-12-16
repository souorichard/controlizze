import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import z from 'zod'
import { deleteTransaction as deleteTransactionService } from '../../../services/transactions/delete-transaction.ts'
import { auth } from '../../middlewares/auth.ts'
import {
  forbiddenResponseSchema,
  unauthorizedResponseSchema,
} from '../../schemas.ts'

export const deleteTransaction: FastifyPluginAsyncZod = async (app) => {
  app.register(auth).delete(
    '/',
    {
      schema: {
        tags: ['Transaction'],
        summary: 'Delete transaction',
        security: [{ bearerAuth: [] }],
        params: z.object({
          slug: z.string(),
          transactionId: z.uuid(),
        }),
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

      await deleteTransactionService({
        organizationId: org.id,
        transactionId,
        userId,
        role: membership.role,
      })

      return reply.status(204).send()
    },
  )
}
