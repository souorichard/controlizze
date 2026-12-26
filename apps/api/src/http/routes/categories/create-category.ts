import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import z from 'zod'
import { createCategory } from '../../../services/categories/create-category.ts'
import { requireCategoryWriteAccess } from '../../../services/categories/require-category-write-access.ts'
import { auth } from '../../middlewares/auth.ts'
import {
  conflictResponseSchema,
  forbiddenResponseSchema,
  unauthorizedResponseSchema,
} from '../../schemas.ts'
import { categorySchema } from './category-schema.ts'

export const createCategoryRoute: FastifyPluginAsyncZod = async (app) => {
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
        body: categorySchema,
        response: {
          201: z.object({
            categoryId: z.uuid(),
          }),
          401: unauthorizedResponseSchema,
          403: forbiddenResponseSchema,
          409: conflictResponseSchema,
        },
      },
    },
    async (request, reply) => {
      const { slug } = request.params

      const userId = await request.getCurrentUserId()
      await request.verifyEmailVerification(userId)
      const { org, membership } = await request.getUserMembership(slug, userId)

      requireCategoryWriteAccess(userId, membership.role, 'create')

      const { name, color } = request.body

      const category = await createCategory({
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
