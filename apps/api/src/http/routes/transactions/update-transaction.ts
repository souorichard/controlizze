import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import z from 'zod'
import { updateTransaction as updateTransactionService } from '../../../services/transactions/update-transaction.ts'
import { ForbiddenError } from '../../errors/forbidden-error.ts'
import { UnauthorizedError } from '../../errors/unauthorized-error.ts'
import { auth } from '../../middlewares/auth.ts'
import { amountInCentsSchema, statusSchema, typeSchema } from '../../schemas.ts'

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
          transactionDate: z.coerce.date().optional(),
          recurrenceId: z.uuid().nullable().optional(),
        }),
        response: {
          204: z.void(),
        },
      },
    },
    async (request, reply) => {
      const { slug, transactionId } = request.params

      const userId = await request.getCurrentUserId()
      await request.verifyEmailVerification(userId)
      const { org, membership } = await request.getUserMembership(slug, userId)

      const { status, ...details } = request.body
      try {
        await updateTransactionService({
          organizationId: org.id,
          transactionId,
          userId,
          role: membership.role,
          status,
          details,
        })
      } catch (error) {
        if (error instanceof ForbiddenError) {
          throw new UnauthorizedError(error.message)
        }
        throw error
      }

      return reply.status(204).send()
    },
  )
}
