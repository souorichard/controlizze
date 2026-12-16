import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import z from 'zod'
import { deleteRecurrence as deleteRecurrenceService } from '../../../services/recurrences/delete-recurrence.ts'
import { auth } from '../../middlewares/auth.ts'

export const deleteRecurrence: FastifyPluginAsyncZod = async (app) => {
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

      await deleteRecurrenceService({
        organizationId: org.id,
        recurrenceId,
        userId,
        role: membership.role,
      })

      return reply.status(204).send()
    },
  )
}
