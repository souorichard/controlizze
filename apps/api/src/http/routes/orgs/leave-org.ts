import { organizationSchema } from '@controlizze/rbac'
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import z from 'zod'
import { leaveOrg as leaveOrgService } from '../../../services/orgs/leave-org.ts'
import { getUserPermissions } from '../../../utils/get-user-permissions.ts'
import { ForbiddenError } from '../../errors/forbidden-error.ts'
import { auth } from '../../middlewares/auth.ts'
import {
  forbiddenResponseSchema,
  unauthorizedResponseSchema,
} from '../../schemas.ts'

export const leaveOrg: FastifyPluginAsyncZod = async (app) => {
  app.register(auth).delete(
    '/',
    {
      schema: {
        tags: ['Organization'],
        summary: 'Leave organization',
        security: [{ bearerAuth: [] }],
        params: z.object({
          slug: z.string(),
        }),
        response: {
          204: z.void(),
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

      const authOrganization = organizationSchema.parse(org)

      const { cannot } = getUserPermissions(userId, membership.role)

      if (cannot('leave', authOrganization)) {
        throw new ForbiddenError(
          'You do not have permission to leave this organization',
        )
      }

      await leaveOrgService({
        organizationId: org.id,
        ownerId: org.ownerId,
        userId,
      })

      return reply.status(204).send()
    },
  )
}
