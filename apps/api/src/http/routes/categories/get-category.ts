import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import z from 'zod'
import { getCategory as getCategoryService } from '../../../services/categories/get-category.ts'
import { getUserPermissions } from '../../../utils/get-user-permissions.ts'
import { ForbiddenError } from '../../errors/forbidden-error.ts'
import { auth } from '../../middlewares/auth.ts'
import {
  forbiddenResponseSchema,
  unauthorizedResponseSchema,
} from '../../schemas.ts'

export const getCategory: FastifyPluginAsyncZod = async (app) => {
  app.register(auth).get(
    '/',
    {
      schema: {
        tags: ['Category'],
        summary: 'Get category details',
        security: [{ bearerAuth: [] }],
        params: z.object({
          slug: z.string(),
          categoryId: z.uuid(),
        }),
        response: {
          200: z.object({
            category: z.object({
              id: z.uuid(),
              name: z.string(),
              slug: z.string(),
              color: z.string(),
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
      const { slug, categoryId } = request.params

      const userId = await request.getCurrentUserId()
      await request.verifyEmailVerification(userId)
      const { org, membership } = await request.getUserMembership(slug, userId)

      const { cannot } = getUserPermissions(userId, membership.role)

      if (cannot('read', 'Category')) {
        throw new ForbiddenError(
          'You do not have permission to view categories in this organization',
        )
      }

      const category = await getCategoryService({
        organizationId: org.id,
        categoryId,
      })

      return {
        category,
      }
    },
  )
}
