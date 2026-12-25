import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import z from 'zod'
import { requireRecurrenceWriteAccess } from '../../../services/recurrences/require-recurrence-write-access.ts'
import { updateRecurrence } from '../../../services/recurrences/update-recurrence.ts'
import { auth } from '../../middlewares/auth.ts'
import { recurrenceStatusSchema } from '../../schemas.ts'

export const updateRecurrenceStatusRoute: FastifyPluginAsyncZod = async (
  app,
) => {
  app.register(auth).patch(
    '/',
    {
      schema: {
        tags: ['Recurrence'],
        summary: 'Update recurrence status',
        security: [{ bearerAuth: [] }],
        params: z.object({
          slug: z.string(),
          recurrenceId: z.uuid(),
        }),
        body: z.strictObject({ status: recurrenceStatusSchema }),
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

      requireRecurrenceWriteAccess(userId, membership.role, 'update')

      await updateRecurrence({
        organizationId: org.id,
        recurrenceId,
        userId,
        status: request.body.status,
      })

      return reply.status(204).send()
    },
  )
}
