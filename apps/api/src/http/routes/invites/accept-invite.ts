import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import z from 'zod'
import { acceptInvite as acceptInviteService } from '../../../services/invites/accept-invite.ts'
import { auth } from '../../middlewares/auth.ts'
import {
  forbiddenResponseSchema,
  unauthorizedResponseSchema,
} from '../../schemas.ts'

export const acceptInvite: FastifyPluginAsyncZod = async (app) => {
  app.register(auth).post(
    '/',
    {
      schema: {
        tags: ['Invite'],
        summary: 'Accept invite',
        security: [{ bearerAuth: [] }],
        querystring: z.object({
          code: z.string(),
        }),
        response: {
          204: z.void(),
          401: unauthorizedResponseSchema,
          403: forbiddenResponseSchema,
        },
      },
    },
    async (request, reply) => {
      const { code } = request.query

      const userId = await request.getCurrentUserId()
      await request.verifyEmailVerification(userId, { allowGracePeriod: false })
      await acceptInviteService({ code, userId })

      return reply.status(204).send()
    },
  )
}
