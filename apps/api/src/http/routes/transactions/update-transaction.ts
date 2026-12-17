import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import z from 'zod'
import { updateTransaction as updateTransactionService } from '../../../services/transactions/update-transaction.ts'
import { auth } from '../../middlewares/auth.ts'
import {
  amountInCentsSchema,
  forbiddenResponseSchema,
  statusSchema,
  transactionDateSchema,
  typeSchema,
  unauthorizedResponseSchema,
} from '../../schemas.ts'

export const updateTransaction: FastifyPluginAsyncZod = async (app) => {
  app.register(auth).put(
    '/',
    {
      schema: {
        tags: ['Transaction'],
        summary: 'Update transaction details',
        security: [{ bearerAuth: [] }],
        params: z.object({
          slug: z.string(),
          transactionId: z.uuid(),
        }),
        body: z.object({
          title: z.string(),
          description: z.string().nullable().optional(),
          type: typeSchema,
          categoryId: z.uuid(),
          amount: amountInCentsSchema,
          status: statusSchema,
          transactionDate: transactionDateSchema.optional(),
          recurrenceId: z.uuid().nullable().optional(),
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

      const { status, ...details } = request.body
      await updateTransactionService({
        organizationId: org.id,
        transactionId,
        userId,
        role: membership.role,
        status,
        details,
      })

      return reply.status(204).send()
    },
  )
}
