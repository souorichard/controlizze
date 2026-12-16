import { roleSchema } from '@controlizze/rbac'
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import z from 'zod'
import { updateMemberRole as updateMemberRoleService } from '../../../services/members/update-member-role.ts'
import { auth } from '../../middlewares/auth.ts'
import {
  forbiddenResponseSchema,
  unauthorizedResponseSchema,
} from '../../schemas.ts'

export const updateMemberRole: FastifyPluginAsyncZod = async (app) => {
  app.register(auth).put(
    '/',
    {
      schema: {
        tags: ['Member'],
        summary: 'Update member role',
        security: [{ bearerAuth: [] }],
        params: z.object({
          slug: z.string(),
          memberId: z.uuid(),
        }),
        body: z.object({
          role: roleSchema,
        }),
        response: {
          204: z.void(),
          401: unauthorizedResponseSchema,
          403: forbiddenResponseSchema,
        },
      },
    },
    async (request, reply) => {
      const { slug, memberId } = request.params

      const userId = await request.getCurrentUserId()
      await request.verifyEmailVerification(userId)
      await updateMemberRoleService({
        slug,
        userId,
        memberId,
        role: request.body.role,
      })

      return reply.status(204).send()
    },
  )
}
