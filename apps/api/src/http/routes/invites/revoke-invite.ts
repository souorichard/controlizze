import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import z from 'zod'
import { revokeInvite as revokeInviteService } from '../../../services/invites/revoke-invite.ts'
import { auth } from '../../middlewares/auth.ts'
import {
  forbiddenResponseSchema,
  unauthorizedResponseSchema,
} from '../../schemas.ts'

export const revokeInvite: FastifyPluginAsyncZod = async (app) => {
  app.register(auth).delete(
    '/',
    {
      schema: {
        tags: ['Invite'],
        summary: 'Revoke invite',
        security: [{ bearerAuth: [] }],
        params: z.object({
          slug: z.string(),
          inviteId: z.uuid(),
        }),
        response: {
          204: z.void(),
          401: unauthorizedResponseSchema,
          403: forbiddenResponseSchema,
        },
      },
    },
    async (request, reply) => {
      const { slug, inviteId } = request.params

      const userId = await request.getCurrentUserId()
      await request.verifyEmailVerification(userId)
      await revokeInviteService({ slug, userId, inviteId })

      return reply.status(204).send()
    },
  )
}
