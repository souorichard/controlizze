import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import z from 'zod'
import { deleteRecurrence } from '../../../services/recurrences/delete-recurrence.ts'
import { requireRecurrenceWriteAccess } from '../../../services/recurrences/require-recurrence-write-access.ts'
import { auth } from '../../middlewares/auth.ts'

export const deleteRecurrenceRoute: FastifyPluginAsyncZod = async (app) => {
  app.register(auth).delete(
    '/',
    {
      schema: {
        tags: ['Recurrence'],
        summary: 'Delete recurrence',
        security: [{ bearerAuth: [] }],
        params: z.object({
          slug: z.string(),
          recurrenceId: z.uuid(),
        }),
        response: {
          204: z.void(),
        },
      },
    },
    async (request, reply) => {
      const { slug, recurrenceId } = request.params

      const userId = await request.getCurrentUserId()
      await request.verifyEmailVerification(userId)
      const { org, membership } = await request.getUserMembership(slug, userId)

      requireRecurrenceWriteAccess(userId, membership.role, 'delete')

      await deleteRecurrence({
        organizationId: org.id,
        recurrenceId,
        userId,
      })

      return reply.status(204).send()
    },
  )
}
