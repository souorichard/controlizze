import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import z from 'zod'
import { rejectInvite as rejectInviteService } from '../../../services/invites/reject-invite.ts'
import { auth } from '../../middlewares/auth.ts'

export const rejectInvite: FastifyPluginAsyncZod = async (app) => {
  app.register(auth).post(
    '/',
    {
      schema: {
        tags: ['Invite'],
        summary: 'Reject invite',
        security: [{ bearerAuth: [] }],
        querystring: z.object({
          code: z.string(),
        }),
        response: {
          204: z.void(),
        },
      },
    },
    async (request, reply) => {
      const { code } = request.query

      const userId = await request.getCurrentUserId()
      await rejectInviteService({ code, userId })

      return reply.status(204).send()
    },
  )
}
