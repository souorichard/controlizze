import { roleSchema } from '@controlizze/rbac'
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import z from 'zod'
import { createInvite as createInviteService } from '../../../services/invites/create-invite.ts'
import { getUserPermissions } from '../../../utils/get-user-permissions.ts'
import { ForbiddenError } from '../../errors/forbidden-error.ts'
import { auth } from '../../middlewares/auth.ts'
import {
  forbiddenResponseSchema,
  unauthorizedResponseSchema,
} from '../../schemas.ts'

export const createInvite: FastifyPluginAsyncZod = async (app) => {
  app.register(auth).post(
    '/',
    {
      schema: {
        tags: ['Invite'],
        summary: 'Create a new invite',
        security: [{ bearerAuth: [] }],
        params: z.object({
          slug: z.string(),
        }),
        body: z.object({
          email: z.email('Invalid email address').min(1, 'Email is required'),
          role: roleSchema,
        }),
        response: {
          201: z.object({
            inviteId: z.uuid(),
          }),
          401: unauthorizedResponseSchema,
          403: forbiddenResponseSchema,
          502: z.object({
            inviteId: z.uuid(),
            message: z.string(),
          }),
        },
      },
    },
    async (request, reply) => {
      const { slug } = request.params

      const userId = await request.getCurrentUserId()
      await request.verifyEmailVerification(userId)
      const { org, membership } = await request.getUserMembership(slug, userId)

      const { cannot } = getUserPermissions(userId, membership.role)

      if (cannot('create', 'Invite')) {
        throw new ForbiddenError('You do not have permission to create invites')
      }

      const { email, role } = request.body

      const { inviteId, emailAccepted } = await createInviteService({
        organizationId: org.id,
        organizationName: org.name,
        userId,
        email,
        role,
      })

      if (!emailAccepted) {
        return reply.status(502).send({
          inviteId,
          message: 'Invite created, but email delivery could not be confirmed',
        })
      }

      return reply.status(201).send({
        inviteId,
      })
    },
  )
}
