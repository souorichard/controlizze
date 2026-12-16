import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import z from 'zod'
import { deleteAccount as deleteAccountService } from '../../../services/users/delete-account.ts'
import { auth } from '../../middlewares/auth.ts'

export const deleteAccount: FastifyPluginAsyncZod = async (app) => {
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

      await deleteAccountService(userId)

      return reply.status(204).send()
    },
  )
}
