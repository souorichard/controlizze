import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import z from 'zod'
import { createCategory as createCategoryService } from '../../../services/categories/create-category.ts'
import { getUserPermissions } from '../../../utils/get-user-permissions.ts'
import { ForbiddenError } from '../../errors/forbidden-error.ts'
import { auth } from '../../middlewares/auth.ts'
import {
  forbiddenResponseSchema,
  unauthorizedResponseSchema,
} from '../../schemas.ts'

export const createCategory: FastifyPluginAsyncZod = async (app) => {
  app.register(auth).post(
    '/',
    {
      schema: {
        tags: ['Category'],
        summary: 'Create a new category',
        security: [{ bearerAuth: [] }],
        params: z.object({
          slug: z.string(),
        }),
        body: z.object({
          name: z.string(),
          color: z.string(),
        }),
        response: {
          201: z.object({
            categoryId: z.uuid(),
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

      if (cannot('create', 'Category')) {
        throw new ForbiddenError(
          'You do not have permission to create categories in this organization',
        )
      }

      const { name, color } = request.body

      const category = await createCategoryService({
        organizationId: org.id,
        userId,
        name,
        color,
      })

      return reply.status(201).send({
        categoryId: category.id,
      })
    },
  )
}
