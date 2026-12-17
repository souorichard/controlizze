import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import z from 'zod'
import { createTransaction as createTransactionService } from '../../../services/transactions/create-transaction.ts'
import { getUserPermissions } from '../../../utils/get-user-permissions.ts'
import { ForbiddenError } from '../../errors/forbidden-error.ts'
import { auth } from '../../middlewares/auth.ts'
import {
  amountInCentsSchema,
  forbiddenResponseSchema,
  statusSchema,
  transactionDateSchema,
  typeSchema,
  unauthorizedResponseSchema,
} from '../../schemas.ts'

export const createTransaction: FastifyPluginAsyncZod = async (app) => {
  app.register(auth).post(
    '/',
    {
      schema: {
        tags: ['Transaction'],
        summary: 'Create a new transaction',
        security: [{ bearerAuth: [] }],
        params: z.object({
          slug: z.string(),
        }),
        body: z.object({
          title: z.string(),
          description: z.string().nullable().optional(),
          type: typeSchema.default('expense'),
          categoryId: z.uuid(),
          amount: amountInCentsSchema,
          status: statusSchema.default('pending'),
          transactionDate: transactionDateSchema.optional(),
          recurrenceId: z.uuid().nullable().optional(),
        }),
        response: {
          201: z.object({
            transactionId: z.uuid(),
          }),
          401: unauthorizedResponseSchema,
          403: forbiddenResponseSchema,
        },
      },
    },
    async (request, reply) => {
      const { slug } = request.params

      const userId = await request.getCurrentUserId()
      await request.verifyEmailVerification(userId)
      const { org, membership } = await request.getUserMembership(slug, userId)

      const { cannot } = getUserPermissions(userId, membership.role)

      if (cannot('create', 'Transaction')) {
        throw new ForbiddenError(
          'You do not have permission to create transactions',
        )
      }

      const { status, ...details } = request.body
      const transaction = await createTransactionService({
        organizationId: org.id,
        userId,
        status,
        details,
      })

      return reply.status(201).send({
        transactionId: transaction.id,
      })
    },
  )
}
