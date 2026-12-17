import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import z from 'zod'
import { updateCategory as updateCategoryService } from '../../../services/categories/update-category.ts'
import { getUserPermissions } from '../../../utils/get-user-permissions.ts'
import { ForbiddenError } from '../../errors/forbidden-error.ts'
import { auth } from '../../middlewares/auth.ts'
import {
  forbiddenResponseSchema,
  unauthorizedResponseSchema,
} from '../../schemas.ts'

export const updateCategory: FastifyPluginAsyncZod = async (app) => {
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
        body: z.object({
          name: z.string(),
          color: z.string(),
        }),
        response: {
          204: z.void(),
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

      if (cannot('update', 'Category')) {
        throw new ForbiddenError(
          'You do not have permission to update categories in this organization',
        )
      }

      const { name, color } = request.body
      await updateCategoryService({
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
