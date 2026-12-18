import { roleSchema } from '@controlizze/rbac'
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import z from 'zod'
import { auth } from '../../middlewares/auth.ts'

export const getOrgMembershipRoute: FastifyPluginAsyncZod = async (app) => {
  app.register(auth).get(
    '/',
    {
      schema: {
        tags: ['Organization'],
        summary: 'Get user membership on organization',
        security: [{ bearerAuth: [] }],
        params: z.object({
          slug: z.string(),
        }),
        response: {
          200: z.object({
            membership: z.object({
              id: z.uuid(),
              role: roleSchema,
              userId: z.uuid(),
              orgId: z.uuid(),
            }),
            organization: z.object({
              id: z.uuid(),
              ownerId: z.uuid(),
              name: z.string(),
            }),
          }),
        },
      },
    },
    async (request, reply) => {
      const { slug } = request.params

      const userId = await request.getCurrentUserId()
      await request.verifyEmailVerification(userId)
      const { org, membership } = await request.getUserMembership(slug, userId)

      return {
        organization: { id: org.id, ownerId: org.ownerId, name: org.name },
        membership: {
          id: membership.id,
          role: membership.role,
          userId: membership.userId,
          orgId: membership.orgId,
        },
      }
    },
  )
}
