import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import z from 'zod'
import { deleteAccount } from '../../../services/users/delete-account.ts'
import { auth } from '../../middlewares/auth.ts'

export const deleteAccountRoute: FastifyPluginAsyncZod = async (app) => {
  app.register(auth).delete(
    '/',
    {
      schema: {
        tags: ['User'],
        summary: 'Delete account',
        security: [{ bearerAuth: [] }],
        response: {
          204: z.void(),
          409: z.object({ message: z.string() }),
        },
      },
    },
    async (request, reply) => {
      const userId = await request.getCurrentUserId()

      await request.verifyEmailVerification(userId)

      await deleteAccount(userId)

      return reply.status(204).send()
    },
  )
}
