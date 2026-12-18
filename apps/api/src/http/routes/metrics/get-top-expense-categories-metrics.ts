import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import z from 'zod'
import { getTopExpenseCategories } from '../../../services/metrics/get-top-expense-categories.ts'
import { centsToReal } from '../../../utils/amount-converter.ts'
import { getUserPermissions } from '../../../utils/get-user-permissions.ts'
import { ForbiddenError } from '../../errors/forbidden-error.ts'
import { auth } from '../../middlewares/auth.ts'
import {
  forbiddenResponseSchema,
  unauthorizedResponseSchema,
} from '../../schemas.ts'

export const getTopExpenseCategoriesMetricsRoute: FastifyPluginAsyncZod =
  async (app) => {
    app.register(auth).get(
      '/',
      {
        schema: {
          tags: ['Metrics'],
          summary: 'Get organization top expense categories',
          security: [{ bearerAuth: [] }],
          params: z.object({
            slug: z.string(),
          }),
          response: {
            200: z.object({
              totalAmount: z.number(),
              categories: z.array(
                z.object({
                  category: z.string(),
                  color: z.string(),
                  amount: z.number(),
                  percentage: z.number().min(0).max(100),
                }),
              ),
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

        const { totalInCents, categories } = await getTopExpenseCategories(
          org.id,
        )

        return {
          totalAmount: centsToReal(Number(totalInCents)),
          categories: categories.map(
            ({ category, color, amountInCents, percentage }) => ({
              category,
              color,
              amount: centsToReal(Number(amountInCents)),
              percentage,
            }),
          ),
        }
      },
    )
  }
