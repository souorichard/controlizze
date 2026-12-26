import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import z from 'zod'
import { requireCategoryWriteAccess } from '../../../services/categories/require-category-write-access.ts'
import { updateCategory } from '../../../services/categories/update-category.ts'
import { auth } from '../../middlewares/auth.ts'
import {
  conflictResponseSchema,
  forbiddenResponseSchema,
  unauthorizedResponseSchema,
} from '../../schemas.ts'
import { categorySchema } from './category-schema.ts'

export const updateCategoryRoute: FastifyPluginAsyncZod = async (app) => {
  app.register(auth).put(
    '/',
    {
      schema: {
        tags: ['Category'],
        summary: 'Update category details',
        security: [{ bearerAuth: [] }],
        params: z.object({
          slug: z.string(),
          categoryId: z.uuid(),
        }),
        body: categorySchema,
        response: {
          204: z.void(),
          401: unauthorizedResponseSchema,
          403: forbiddenResponseSchema,
          409: conflictResponseSchema,
        },
      },
    },
    async (request, reply) => {
      const { slug, categoryId } = request.params

      const userId = await request.getCurrentUserId()
      await request.verifyEmailVerification(userId)
      const { org, membership } = await request.getUserMembership(slug, userId)

      requireCategoryWriteAccess(userId, membership.role, 'update')

      const { name, color } = request.body
      await updateCategory({
        organizationId: org.id,
        categoryId,
        userId,
        name,
        color,
      })

      return reply.status(204).send()
    },
  )
}
