import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import z from 'zod'
import { getTransaction as getTransactionService } from '../../../services/transactions/get-transaction.ts'
import { centsToReal } from '../../../utils/amount-converter.ts'
import { getUserPermissions } from '../../../utils/get-user-permissions.ts'
import { ForbiddenError } from '../../errors/forbidden-error.ts'
import { auth } from '../../middlewares/auth.ts'
import {
  forbiddenResponseSchema,
  statusSchema,
  typeSchema,
  unauthorizedResponseSchema,
} from '../../schemas.ts'

export const getTransaction: FastifyPluginAsyncZod = async (app) => {
  app.register(auth).get(
    '/',
    {
      schema: {
        tags: ['Transaction'],
        summary: 'Get organization transaction details',
        security: [{ bearerAuth: [] }],
        params: z.object({
          slug: z.string(),
          transactionId: z.uuid(),
        }),
        response: {
          200: z.object({
            transaction: z.object({
              id: z.uuid(),
              title: z.string(),
              description: z.string().nullable(),
              type: typeSchema,
              category: z
                .object({
                  id: z.uuid(),
                  name: z.string(),
                  color: z.string(),
                })
                .nullable(),
              amount: z.number(),
              status: statusSchema,
              transactionDate: z.date(),
              owner: z
                .object({
                  id: z.uuid(),
                  name: z.string().nullable(),
                  avatarUrl: z.url().nullable(),
                })
                .nullable(),
              createdAt: z.date(),
            }),
          }),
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

      const { cannot } = getUserPermissions(userId, membership.role)

      if (cannot('read', 'Transaction')) {
        throw new ForbiddenError(
          'You do not have permission to view this transaction in this organization',
        )
      }

      const transaction = await getTransactionService({
        organizationId: org.id,
        transactionId,
      })

      return {
        transaction: {
          ...transaction,
          amount: centsToReal(transaction.amount),
        },
      }
    },
  )
}
