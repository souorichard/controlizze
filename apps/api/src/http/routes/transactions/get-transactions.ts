import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import z from 'zod'
import { getTransactions as getTransactionsService } from '../../../services/transactions/get-transactions.ts'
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

export const getTransactions: FastifyPluginAsyncZod = async (app) => {
  app.register(auth).get(
    '/',
    {
      schema: {
        tags: ['Transaction'],
        summary: 'Get organization transactions',
        security: [{ bearerAuth: [] }],
        params: z.object({
          slug: z.string(),
        }),
        querystring: z.object({
          title: z
            .string()
            .min(3, 'Title must be at least 3 characters')
            .optional(),
          type: typeSchema.optional(),
          status: statusSchema.optional(),
          categorySlug: z.string().optional(),
          startDate: z.coerce.date().optional(),
          endDate: z.coerce.date().optional(),
          page: z.coerce.number().int().min(1).default(1),
          perPage: z.coerce.number().int().min(1).max(50).default(10),
        }),
        response: {
          200: z.object({
            transactions: z.array(
              z.object({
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
            ),
            meta: z.object({
              page: z.number(),
              perPage: z.number(),
              total: z.number(),
              totalPages: z.number(),
            }),
          }),
          401: unauthorizedResponseSchema,
          403: forbiddenResponseSchema,
        },
      },
    },
    async (request, reply) => {
      const { slug } = request.params
      const {
        title,
        type,
        status,
        categorySlug,
        startDate,
        endDate,
        page,
        perPage,
      } = request.query

      const userId = await request.getCurrentUserId()
      await request.verifyEmailVerification(userId)
      const { org, membership } = await request.getUserMembership(slug, userId)

      const { cannot } = getUserPermissions(userId, membership.role)

      if (cannot('read', 'Transaction')) {
        throw new ForbiddenError(
          'You do not have permission to view transactions in this organization',
        )
      }

      const { transactions, total } = await getTransactionsService({
        organizationId: org.id,
        title,
        type,
        status,
        categorySlug,
        startDate,
        endDate,
        page,
        perPage,
      })

      const transactionsWithFormattedAmount = transactions.map(
        (transaction) => {
          return {
            ...transaction,
            amount: centsToReal(transaction.amount),
            category: transaction.category?.id ? transaction.category : null,
          }
        },
      )

      return {
        transactions: transactionsWithFormattedAmount,
        meta: {
          page,
          perPage,
          total,
          totalPages: Math.ceil(total / perPage),
        },
      }
    },
  )
}
